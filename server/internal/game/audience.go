package game

import (
	"slices"
	"strings"
)

// A plateia: a primeira pessoa que chega a um enigma mexe nele. Quem chega depois abre o mesmo painel e assiste,
// sem limite de gente. Quando quem mexe sai, a vez passa para alguém da plateia.

const (
	idleSeat  = 15 // segundos sem mexer até a plateia poder pegar a vez
	draftSize = 40
)

type panel struct {
	puzzle string
	swap   bool // dá para trocar de mão no meio, sem perder nada
	secret bool // mostra a resposta que alguém precisa executar em outro lugar
	shared bool // todo mundo mexe junto, e ninguém assiste
	alone  bool // there is a single seat, and the others do not see the panel
}

// panels são os painéis dos enigmas, pelo tipo do objeto.
var panels = map[string]panel{
	kindSafe:        {puzzle: puzzleSafe, swap: true},
	kindClock:       {puzzle: puzzleClock, swap: true},
	kindChest:       {puzzle: puzzleChest, swap: true},
	kindSeats:       {puzzle: puzzleSeats, swap: true},
	kindPiano:       {puzzle: puzzleBand, swap: true},
	kindEasel:       {puzzle: puzzleFace, swap: true},
	kindCounter:     {puzzle: puzzleOrder, swap: true},
	kindTill:        {puzzle: puzzleBill, swap: true},
	kindDisc:        {puzzle: puzzleBand, secret: true},
	kindLocket:      {puzzle: puzzleFace, secret: true},
	kindSteps:       {puzzle: puzzleDance, secret: true},
	kindPhone:       {puzzle: puzzleOrder, secret: true},
	kindPanel:       {puzzle: puzzleWires},
	kindBall:        {puzzle: puzzleGhost},
	kindAlbum:       {puzzle: puzzleGhost},
	kindWasher:      {puzzle: puzzleSocks},
	kindKeys:        {puzzle: puzzleWake},
	kindCamera:      {puzzle: puzzlePhoto},
	kindHelm:        {puzzle: puzzleHelm, swap: true},
	kindPrompter:    {puzzle: puzzleKaraoke, swap: true, secret: true},
	kindKaraoke:     {puzzle: puzzleKaraoke, swap: true},
	kindScanner:     {puzzle: puzzleXRay, swap: true},
	kindHotline:     {puzzle: puzzleCustoms},
	kindCompass:     {puzzle: puzzleMagnet, swap: true},
	kindTide:        {puzzle: puzzleRefloat, swap: true},
	kindMapTable:    {puzzle: puzzleMap, shared: true},
	kindSpringboard: {puzzle: puzzleSand, swap: true, secret: true},
	kindBottles:     {puzzle: puzzleScrawl, swap: true},
	kindCrank:       {puzzle: puzzleShelves, swap: true},
	kindDummy:       {puzzle: puzzleSurgery, swap: true},
	kindVials:       {puzzle: puzzleGuinea, swap: true},
	kindVialChart:   {puzzle: puzzleGuinea, swap: true},
	kindMicro:       {puzzle: puzzleBlend, swap: true},
	kindFile:        {puzzle: puzzleCotton, swap: true},
	kindConsult:     {puzzle: puzzleCotton, alone: true},
	kindBoard:       {puzzle: puzzleBoard, shared: true},
	kindBoiler:      {puzzle: puzzleBoiler, shared: true},
}

// Audience diz a quem está em um painel quem mexe nele e quem assiste. By 0 fecha o painel de quem assistia.
// Idle avisa que quem mexe parou, e a plateia pode pegar a vez.
type Audience struct {
	By   int
	Who  []int
	Idle bool
}

// Draft é o que a pessoa já escolheu no painel e ainda não confirmou. Só a plateia dela recebe.
type Draft struct{ Code string }

func (g *Game) panelAt(id string) panel { return panels[g.objects[id].Kind] }

// at diz quem está mexendo no painel de um objeto.
func (g *Game) at(id string) *player {
	for _, p := range g.players {
		if id != "" && p.panel == id {
			return p
		}
	}
	return nil
}

// handling diz se é a vez da pessoa nesse painel. Quem assiste também está
// perto, então só a distância não basta.
func (g *Game) handling(p *player, kind string) bool {
	return p.free() && p.panel == kind && g.near(p, kind)
}

// vacant diz se a pessoa mexeria no painel, em vez de só assistir.
func (g *Game) vacant(p *player, id string) bool {
	other := g.at(id)
	return other == nil || other == p
}

// open mostra o painel de um objeto: a quem chegou primeiro, para mexer; aos outros, para assistir.
func (g *Game) open(p *player, id string, o Open) {
	o.Kind = g.objects[id].Kind
	if g.vacant(p, id) {
		o.Next = p.watch == id
		p.panel, p.watch, p.draft, p.still = id, "", "", 0
		g.to(p.id, o)
		return
	}
	by := g.at(id)
	o.By, p.watch = by.id, id
	if g.panelAt(id).secret && !slices.Contains(p.peeked, o.Kind) {
		p.peeked = append(p.peeked, o.Kind)
	}
	g.to(p.id, o)
	if by.draft != "" {
		g.to(p.id, Draft{by.draft})
	}
	g.tellAudience(id)
}

// show manda uma mensagem a quem está em um painel, mexendo ou assistindo.
func (g *Game) show(id string, msg any) {
	for _, p := range g.players {
		if p.panel == id || p.watch == id {
			g.to(p.id, msg)
		}
	}
}

func (g *Game) tellAudience(id string) {
	by := g.at(id)
	if by == nil || g.panelAt(id).shared {
		return
	}
	a := Audience{By: by.id, Idle: g.panelAt(id).swap && by.still >= idleSeat}
	for _, p := range g.players {
		if p.watch == id {
			a.Who = append(a.Who, p.id)
		}
	}
	g.show(id, a)
}

// sketch repassa para a plateia o que a pessoa escolheu e ainda não confirmou. Só passam números.
func (g *Game) sketch(p *player, code string) {
	other := func(r rune) bool { return !strings.ContainsRune("0123456789,-", r) }
	if p.panel == "" || len(code) > draftSize || strings.ContainsFunc(code, other) {
		return
	}
	p.draft = code
	g.touch(p)
	for _, q := range g.players {
		if q.watch == p.panel {
			g.to(q.id, Draft{code})
		}
	}
}

// touch registra que a pessoa mexeu no painel agora.
func (g *Game) touch(p *player) {
	was := p.still
	if p.still = 0; p.panel != "" && was >= idleSeat {
		g.tellAudience(p.panel)
	}
}

// watchPanels solta quem se afastou, foi preso ou se escondeu, e avisa a plateia de quem parou de mexer.
func (g *Game) watchPanels(dt float64) {
	for _, p := range g.players {
		if id := p.watch; id != "" && (!p.free() || !g.near(p, id)) {
			g.leavePanel(p)
			g.to(p.id, Audience{})
		}
		if p.panel == "" {
			continue
		}
		if !p.free() || !g.near(p, p.panel) {
			g.leavePanel(p)
			continue
		}
		was := p.still
		if p.still += dt; was < idleSeat && p.still >= idleSeat && g.panelAt(p.panel).swap {
			g.tellAudience(p.panel)
		}
	}
}

// leavePanel tira a pessoa do painel. Se era ela que mexia, a vez passa para a plateia.
func (g *Game) leavePanel(p *player) {
	if id := p.watch; id != "" {
		p.watch = ""
		g.tellAudience(id)
	}
	if id := p.panel; id != "" {
		p.panel = ""
		g.clean(p, id)
		g.passOn(id, p.draft)
	}
}

// passOn dá a vez à primeira pessoa da plateia que puder mexer.
func (g *Game) passOn(id, draft string) {
	if g.phase != Playing {
		return
	}
	for _, p := range g.players {
		if p.watch != id {
			continue
		}
		if g.use(p, id); p.panel == id {
			p.draft = draft
			g.tellAudience(id)
			return
		}
		p.watch = ""
		g.to(p.id, Audience{})
	}
}

// takeSeat troca quem mexe quando a pessoa parou. Sem isso, um distraído ou o sabotador travaria o enigma.
func (g *Game) takeSeat(p *player) {
	id := p.watch
	was := g.at(id)
	if id == "" || was == nil || was.still < idleSeat || !g.panelAt(id).swap {
		return
	}
	was.panel = ""
	if g.use(p, id); p.panel != id {
		was.panel = id
		return
	}
	p.draft = was.draft
	g.use(was, id)
}

// release fecha o painel de um objeto para todo mundo, sem passar a vez.
func (g *Game) release(id string) {
	for _, p := range g.players {
		if p.panel == id {
			p.panel = ""
		}
		if p.watch == id {
			p.watch = ""
			g.to(p.id, Audience{})
		}
	}
}

// closePanels tira todo mundo dos painéis de um enigma que acabou. O navegador fecha sozinho.
func (g *Game) closePanels(puzzle string) {
	for _, p := range g.players {
		if g.panelAt(p.panel).puzzle == puzzle {
			p.panel = ""
		}
		if g.panelAt(p.watch).puzzle == puzzle {
			p.watch = ""
		}
	}
}

// spoiled barra quem assistiu ao painel que mostra a resposta. Sem isso, bastaria espiar e correr para o outro lado,
// e ninguém precisaria descrever nada.
func (g *Game) spoiled(p *player, kind string) bool {
	if !slices.Contains(p.peeked, kind) {
		return false
	}
	g.note(p, "espiou", "")
	return true
}

// redrawn perdoa quem espiou, porque a resposta mudou. Quem continua olhando já viu a nova.
func (g *Game) redrawn(kind string) {
	for _, p := range g.players {
		if p.watch != kind {
			p.peeked = slices.DeleteFunc(p.peeked, func(k string) bool { return k == kind })
		}
	}
}
