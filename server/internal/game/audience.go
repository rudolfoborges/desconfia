package game

import (
	"slices"
	"strings"
)

// The audience: the first person to reach a puzzle operates it. Whoever comes later opens the same panel and watches,
// with no limit of people. When the operator leaves, the turn goes to somebody in the audience.

const (
	idleSeat  = 15 // seconds without touching it until the audience can take the turn
	draftSize = 40
)

type panel struct {
	puzzle string
	swap   bool // it can change hands halfway, without losing anything
	secret bool // shows the answer that somebody has to carry out elsewhere
	shared bool // everybody operates together, and nobody watches
	alone  bool // there is a single seat, and the others do not see the panel
}

// panels are the puzzle panels, by the kind of the object.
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

// Audience tells the people at a panel who operates it and who watches. By 0 closes the panel of whoever was watching.
// Idle says that the operator stopped, and the audience can take the turn.
type Audience struct {
	By   int
	Who  []int
	Idle bool
}

// Draft is what the person already picked on the panel and has not confirmed. Only their audience gets it.
type Draft struct{ Code string }

func (g *Game) panelAt(id string) panel { return panels[g.objects[id].Kind] }

// at is whoever is operating the panel of an object.
func (g *Game) at(id string) *player {
	for _, p := range g.players {
		if id != "" && p.panel == id {
			return p
		}
	}
	return nil
}

// handling says whether it is the person's turn at this panel. Whoever watches is also
// close, so the distance alone is not enough.
func (g *Game) handling(p *player, kind string) bool {
	return p.free() && p.panel == kind && g.near(p, kind)
}

// vacant says whether the person would operate the panel, instead of only watching.
func (g *Game) vacant(p *player, id string) bool {
	other := g.at(id)
	return other == nil || other == p
}

// open shows the panel of an object: to whoever arrived first, to operate it; to the others, to watch.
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

// show sends a message to the people at a panel, operating or watching.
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

// sketch passes on to the audience what the person picked and has not confirmed. Only numbers get through.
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

func (g *Game) touch(p *player) {
	was := p.still
	if p.still = 0; p.panel != "" && was >= idleSeat {
		g.tellAudience(p.panel)
	}
}

// watchPanels lets go of whoever walked away, was caught or hid, and tells the audience when the operator stopped.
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

// leavePanel takes the person away from the panel. If they were operating it, the turn goes to the audience.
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

// passOn gives the turn to the first person in the audience who can operate it.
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

// takeSeat replaces an operator who stopped. Without it, somebody distracted or the saboteur would block the puzzle.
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

// release closes the panel of an object for everybody, without passing the turn on.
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

// closePanels takes everybody away from the panels of a finished puzzle. The browser closes them by itself.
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

// spoiled stops whoever watched the panel that shows the answer. Without it, a peek and a run to the other side
// would do, and nobody would have to describe anything.
func (g *Game) spoiled(p *player, kind string) bool {
	if !slices.Contains(p.peeked, kind) {
		return false
	}
	g.note(p, "peeked", "")
	return true
}

// redrawn forgives whoever peeked, because the answer changed. Whoever is still looking has seen the new one.
func (g *Game) redrawn(kind string) {
	for _, p := range g.players {
		if p.watch != kind {
			p.peeked = slices.DeleteFunc(p.peeked, func(k string) bool { return k == kind })
		}
	}
}
