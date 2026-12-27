// Package game tem as regras de uma partida. Não conhece rede nem relógio de parede:
// quem chama entrega mensagens em Handle, avança o tempo em Tick e envia o que Drain devolver.
package game

import (
	"math"
	"math/rand/v2"
	"slices"
)

const (
	MinPlayers = 2
	MaxPlayers = 6

	reach       = 2.2 // distância para interagir
	runSpeed    = 4.4
	bodyRadius  = 0.2 // o navegador usa um raio maior, então isto só pega quem trapaceia
	seatTimeout = 120 // segundos fora até a vaga poder ir para outra pessoa
	idleTimeout = 20  // o mesmo, fora de partida
)

type Phase string

const (
	Lobby   Phase = "lobby"
	Playing Phase = "playing"
	Over    Phase = "over"
)

type Config struct {
	Duration  float64 // segundos até a meia-noite
	FirstPass float64 // quando as luzes caem pela primeira vez
	PassEvery float64 // intervalo entre uma passagem e outra
	Warning   float64 // tempo entre as luzes caírem e o assassino entrar
}

var Default = Config{Duration: 2100, FirstPass: 120, PassEvery: 130, Warning: 10}

type Game struct {
	cfg      Config
	rng      *rand.Rand
	scenario Scenario
	plot     Plot  // o enredo da partida de agora, ou o da última
	house    House // a planta de agora, com as portas que já abriram e o elevador no andar dele
	base     House // a mesma, com o elevador fechado em todos os andares
	objects  map[string]Object
	finds    []Object // livros, cartas e rabiscos desta partida
	walks    *walks
	toHide   map[string]map[square]float64

	phase   Phase
	round   int
	left    float64
	players []*player
	nextID  int
	creator string // the token of whoever created the room
	host    int    // who picks the place and starts the match, 0 with nobody here
	pick    string // the scenario of the next match, empty until the host picks one

	mystery  Mystery
	file     caseFile
	done     progress
	lever    int // id de quem segura, 0 se ninguém
	hands    int
	wires    wires
	band     band
	stew     stew
	toys     Toys
	hides    []string // os esconderijos que valem neste apagão
	peels    []Peel   // cascas de banana no chão
	killer   killer
	wave     Wave
	outbreak Outbreak
	result   End     // da última partida
	telling  float64 // seconds until the last secret of the ranking is told

	saboteur int // 0 se não há
	meeting  meeting
	crowns   Crowns
	sheet    Sheet

	out []Out
}

// New opens a room. Without a scenario, the group still has to pick one.
func New(cfg Config, s Scenario, rng *rand.Rand) *Game {
	g := &Game{cfg: cfg, rng: rng, pick: s.ID, stew: newStew(), toys: newToys(), done: newProgress(), phase: Lobby, left: cfg.Duration}
	if s.ID != "" {
		g.moveTo(s)
	}
	return g
}

func (g *Game) Phase() Phase { return g.phase }
func (g *Game) Round() int   { return g.round }

func (g *Game) start() {
	next, picked := FindScenario(g.pick)
	if g.phase == Playing || g.Connected() < MinPlayers || !picked {
		return
	}
	if next.ID != g.scenario.ID {
		g.moveTo(next)
	}
	for g.evict(0) {
	}
	g.round++
	g.phase = Playing
	g.left = g.cfg.Duration
	g.plot = g.pickPlot()
	d := newDraw(g.rng, len(g.players))
	g.plot.mystery(d)
	g.mystery, g.finds, g.toys = d.finish()
	g.file = newCase(g.plot.drawCrime(g.rng))
	g.done, g.lever, g.hands, g.wires, g.hides, g.peels = newProgress(), 0, 0, wires{}, nil, nil
	for _, id := range g.plot.cleared {
		g.done.open[id] = true
	}
	g.band, g.stew = band{}, newStew()
	g.shuffleWires()
	g.meeting = meeting{}
	if g.saboteur = g.drawSaboteur(); g.saboteur != 0 {
		g.finds = append(g.finds, g.placeBell())
	}
	g.killer = killer{state: resting, timer: g.cfg.FirstPass}
	g.sheet = Sheet{}
	g.sail()
	g.seedOutbreak()
	for i, p := range g.players {
		if p.plays != nil {
			p.plays[g.plot.ID] = min(p.plays[g.plot.ID]+1, manyPlays)
		}
		*p = player{id: p.id, name: p.name, character: p.character, chose: p.chose, token: p.token, connected: true, knows: map[string]bool{}, plays: p.plays, pos: g.scenario.spawns[i%len(g.scenario.spawns)]}
	}
	g.setHouse()
	g.all(Start{Round: g.round, Scenario: g.scenario.ID, House: g.scenario.house, Plot: g.plot, Finds: g.finds})
	g.all(g.progress())
	g.tellCase()
	if g.toys.Scrawl.On {
		g.all(g.painted())
	}
	for _, p := range g.players {
		g.tellRole(p)
		g.fix(p)
	}
}

// setHouse põe o enredo e os achados na casa e abre as portas que já destrancaram.
func (g *Game) setHouse() {
	g.rebuild()
	g.objects = map[string]Object{}
	for _, o := range slices.Concat(g.house.Objects, g.plot.Objects, g.finds) {
		g.objects[o.ID] = o
	}
	g.layAll()
	g.layToys()
}

func (g *Game) finish(won bool) {
	g.phase = Over
	g.lever = 0
	g.sheet = Sheet{}
	g.killer.state = resting
	for _, p := range g.players {
		p.hide, p.closet, p.panel, p.watch, p.peel, p.soup = "", "", "", "", false, soup{}
		p.tray, p.item, p.load = tray{}, "", false
	}
	g.result = End{Won: won, Left: g.left, Solved: len(g.done.done), Total: len(g.plot.Puzzles), Crime: g.verdicts(), Ranking: g.ranking(won), Saboteur: g.saboteur}
	if !won {
		g.result.Answer = g.answer()
	}
	g.result.King = g.crowns.Killer
	g.telling = tellTime(g.result)
	g.all(g.result)
	g.tellVenues()
}

// Tick avança a partida em dt segundos.
func (g *Game) Tick(dt float64) {
	for _, p := range g.players {
		speed := runSpeed * 1.3
		if g.tilting() {
			speed += waveDrift
		}
		p.budget = math.Min(p.budget+speed*dt, 3)
		if !p.connected {
			p.gone += dt
		}
	}
	if g.phase != Playing {
		g.telling = math.Max(0, g.telling-dt)
		g.evict(idleTimeout)
		g.regroup()
		g.findHost()
		return
	}
	g.openAbandoned()
	if g.paused() {
		return
	}
	if g.meeting.active() {
		g.talk(dt)
		return
	}
	g.left -= dt
	if g.left <= 0 {
		g.left = 0
		g.finish(false)
		return
	}
	if p := g.player(g.lever); g.lever != 0 && (p == nil || !p.free() || !g.near(p, "alavanca")) {
		g.dropLever()
	}
	g.help(dt)
	g.digest(dt)
	g.steady(dt)
	g.roll(dt)
	g.spread(dt)
	g.tickShapes(dt)
	g.tickToys(dt)
	g.moveKiller(dt)
	g.watchPanels(dt) // depois do assassino, para quem foi preso soltar o painel na hora
	g.countVotes()
}

// Running diz se o tempo da partida está andando.
func (g *Game) Running() bool { return g.phase == Playing && !g.paused() }

func (g *Game) paused() bool { return g.phase == Playing && g.Connected() < MinPlayers }
