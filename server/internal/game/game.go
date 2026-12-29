// Package game has the rules of a match. It knows no network and no wall clock:
// the caller hands messages to Handle, moves time with Tick and sends what Drain returns.
package game

import (
	"math"
	"math/rand/v2"
	"slices"
)

const (
	MinPlayers = 2
	MaxPlayers = 6

	reach       = 2.2 // how far a person can use something from
	runSpeed    = 4.4
	bodyRadius  = 0.2 // the browser uses a bigger radius, so this only catches cheaters
	seatTimeout = 120 // seconds away until the seat can go to somebody else
	idleTimeout = 20  // the same, outside a match
)

type Phase string

const (
	Lobby   Phase = "lobby"
	Playing Phase = "playing"
	Over    Phase = "over"
)

type Config struct {
	Duration  float64 // seconds until midnight
	FirstPass float64 // when the lights fail for the first time
	PassEvery float64 // time between one pass and the next
	Warning   float64 // time between the lights failing and the killer coming in
}

var Default = Config{Duration: 2100, FirstPass: 120, PassEvery: 130, Warning: 10}

type Game struct {
	cfg      Config
	rng      *rand.Rand
	scenario Scenario
	plot     Plot  // the plot of the current match, or of the last one
	house    House // the current plan, with the doors that have opened and the lift at its floor
	base     House // the same, with the lift closed at every floor
	objects  map[string]Object
	finds    []Object // books, letters and scribbles of this match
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
	lever    int // id of whoever is holding it, 0 if nobody
	hands    int
	wires    wires
	band     band
	stew     stew
	toys     Toys
	hides    []string // the hiding places that count in this blackout
	peels    []Peel
	killer   killer
	wave     Wave
	outbreak Outbreak
	result   End     // from the last match
	telling  float64 // seconds until the last secret of the ranking is told

	saboteur int  // 0 if there is none
	fallen   int  // who was the saboteur until the match went on without one
	harmony  bool // the host wants a match without a saboteur
	errand   Errand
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
	g.meeting, g.errand, g.fallen = meeting{}, Errand{}, 0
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

// setHouse puts the plot and the finds in the house and opens the doors already unlocked.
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
	g.result = End{Won: won, Left: g.left, Solved: len(g.done.done), Total: len(g.plot.Puzzles), Crime: g.verdicts(), Ranking: g.ranking(won), Saboteur: g.saboteur, Fallen: g.fallen}
	if !won {
		g.result.Answer = g.answer()
	}
	g.result.King = g.crowns.Killer
	g.telling = tellTime(g.result)
	g.all(g.result)
	g.tellVenues()
}

// Tick moves the match forward by dt seconds.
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
	g.missImpostor()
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
	if p := g.player(g.lever); g.lever != 0 && (p == nil || !p.free() || !g.near(p, "lever")) {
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
	g.tickErrand(dt)
	g.waitForClues(dt)
	g.watchPanels(dt) // after the killer, so that whoever was caught lets go of the panel at once
	g.countVotes()
}

// Running says whether the match clock is moving.
func (g *Game) Running() bool { return g.phase == Playing && !g.paused() }

func (g *Game) paused() bool { return g.phase == Playing && g.Connected() < MinPlayers }
