package game

import (
	"math"
	"slices"
	"strings"
)

// The magnet: the island pulls every compass aboard, and in the engine room who tries to go forward goes sideways. The
// compass by the door shows which way the directions turned. Who carries a part has to get it to the engine without
// touching the pipes: a touch knocks the part out of the hand and turns the directions again.
// The turn is applied by each person's own browser, in web/src/main.ts, as the push of the wave is.

const (
	puzzleMagnet = "magnet"

	magnetEvery  = 11.0 // seconds with the directions turned the same way
	magnetWarn   = 3.0  // the compass shows the next turn this long before it comes
	magnetNotice = 1.0  // how often the compass is told the time
	pipeTouch    = 0.5
	pipeClear    = 0.8
	partHold     = 90.0 // seconds until the island pulls a part back from who does not fit it
)

// magnetRoom is where the directions turn.
var magnetRoom = Area{4, 0, 16.9, 13}

type Magnet struct {
	Need int
	In   []string // the parts already in the engine
	Turn int      // quarters of a turn, from 1 to 3
	Next int
	Left float64
	Look float64
	Told map[int]int // the last turn told to each person
	Near map[int]bool
	Held map[string]float64 // how long each part has been in a hand
}

// Spin is how many quarters of a turn the directions are off for one person. 0 is back to normal.
type Spin struct{ Turn int }

type sparePart struct{ id, label string }

var spareParts = []sparePart{{"spark-plug", "a vela de ignição"}, {"fan-belt", "a correia do motor"}, {"extra-screw", "o parafuso que sobrou"}}

func (d *draw) magnet(at func() Object) {
	t := &d.toys.Magnet
	if t.Need = 3; d.people == 2 {
		t.Need = 2
	}
	for _, i := range d.r.Perm(len(spareParts))[:t.Need] {
		d.thing(at(), spareParts[i].id, kindItem, spareParts[i].label)
	}
	t.Turn, t.Left = 1+d.r.IntN(3), magnetEvery
	t.Next = 1 + (t.Turn+d.r.IntN(2))%3
}

func isPart(id string) bool {
	return slices.ContainsFunc(spareParts, func(s sparePart) bool { return s.id == id })
}

func (g *Game) useCompass(p *player) {
	switch {
	case g.solvedNote(p, puzzleMagnet):
	case !g.canSolve(puzzleMagnet):
		g.note(p, "magnet-early", "")
	default:
		p.knows[puzzleMagnet] = true
		g.open(p, kindCompass, Open{})
		g.showCompass()
	}
}

func (g *Game) showCompass() {
	t := &g.toys.Magnet
	next := 0
	if t.Left <= magnetWarn {
		next = t.Next
	}
	g.show(kindCompass, Show{Kind: kindCompass, Nums: []int{t.Turn, next, int(math.Ceil(t.Left * 10)), int(magnetEvery * 10), len(t.In), t.Need}})
}

// useMotor fits the part in hand.
func (g *Game) useMotor(p *player) {
	t := &g.toys.Magnet
	switch {
	case g.solvedNote(p, puzzleMagnet):
	case !g.canSolve(puzzleMagnet):
		g.note(p, "magnet-early", "")
	case !isPart(p.item):
		g.note(p, "magnet-part", "")
	default:
		id := p.item
		p.item = ""
		t.In = append(t.In, id)
		p.knows[puzzleMagnet] = true
		at := g.objects[kindMotor]
		g.all(Event{Kind: "part", Who: p.id, ID: id, F: at.F, X: at.X, Z: at.Z, Turn: len(t.In)})
		if len(t.In) == t.Need {
			actors := []*player{p}
			if q := g.at(kindCompass); q != nil {
				actors = append(actors, q)
			}
			g.solve(puzzleMagnet, actors...)
			return
		}
		g.showCompass()
		g.news()
	}
}

// flip turns the directions again, never to where they already were.
func (g *Game) flip() {
	t := &g.toys.Magnet
	t.Turn, t.Left, t.Look = t.Next, magnetEvery, magnetNotice
	t.Next = 1 + (t.Turn+g.rng.IntN(2))%3
}

func (g *Game) tickMagnet(dt float64) {
	t := &g.toys.Magnet
	if t.Need == 0 {
		return
	}
	// With the killer aboard, everybody runs straight.
	on := !g.done.done[puzzleMagnet] && g.canSolve(puzzleMagnet) && g.killer.state == resting
	if on {
		warned := t.Left <= magnetWarn
		t.Left -= dt
		t.Look -= dt
		switch {
		case t.Left <= 0:
			g.flip()
			g.showCompass()
		case t.Look <= 0 || !warned && t.Left <= magnetWarn:
			t.Look = magnetNotice
			g.showCompass()
		}
		g.clank()
		g.pullParts(dt)
	}
	for _, p := range g.players {
		if !p.connected {
			delete(t.Told, p.id)
			delete(t.Near, p.id)
			continue
		}
		turn := 0
		if on && g.dizzy(p) {
			turn = t.Turn
		}
		if t.Told[p.id] != turn {
			t.Told[p.id] = turn
			g.to(p.id, Spin{turn})
		}
	}
}

// dizzy says if somebody is where the directions turn.
func (g *Game) dizzy(p *player) bool {
	return p.pos.F == g.objects[kindMotor].F && magnetRoom.holds(p.pos)
}

// clank is somebody with a part in hand touching a pipe.
func (g *Game) clank() {
	t := &g.toys.Magnet
	for _, p := range g.players {
		pipe, far := g.nearestPipe(p.pos)
		switch {
		case !p.free() || far > pipeClear:
			delete(t.Near, p.id)
		case far <= pipeTouch && !t.Near[p.id]:
			if t.Near[p.id] = true; !isPart(p.item) {
				continue
			}
			part := p.item
			p.mess++
			g.dropItem(p)
			g.flip()
			g.done.idle = 0
			g.all(Event{Kind: "zap", Who: p.id, ID: pipe, F: p.pos.F, X: p.pos.X, Z: p.pos.Z, Text: part})
			g.showCompass()
		}
	}
}

// pullParts takes back the part that somebody carries for too long, and leaves it where the parts start.
func (g *Game) pullParts(dt float64) {
	t := &g.toys.Magnet
	ease(t.Held, dt, func(id string) bool {
		return slices.ContainsFunc(g.players, func(p *player) bool { return p.item == id })
	})
	for _, p := range g.players {
		id := p.item
		if !isPart(id) || !tire(t.Held, id, dt, partHold, 0) {
			continue
		}
		delete(t.Held, id)
		p.item = ""
		g.stew.strewn[id] = pick(g.rng, partSlots).pos()
		g.lay(id)
		g.note(p, "magnet-pull", "")
		g.all(Event{Kind: "pulled", Who: p.id, ID: id, F: p.pos.F, X: p.pos.X, Z: p.pos.Z})
		g.all(g.progress())
	}
}

func (g *Game) nearestPipe(p Vec) (string, float64) {
	id, best := "", math.Inf(1)
	for _, o := range g.plot.Objects {
		if o.Kind != kindPipe {
			continue
		}
		if d := dist(p, o.pos()); d < best {
			id, best = o.ID, d
		}
	}
	return id, best
}

// magnetThings has one bit for each part already in the engine and, three places up, one for each part that is not in
// this match, in the order of spareParts.
func (g *Game) magnetThings() []ThingState {
	at, ok := g.objects[kindMotor]
	if !ok {
		return nil
	}
	n := 0
	for i, part := range spareParts {
		if slices.Contains(g.toys.Magnet.In, part.id) {
			n |= 1 << i
		}
		if _, here := g.objects[part.id]; !here {
			n |= 1 << (i + len(spareParts))
		}
	}
	if n == 0 {
		return nil
	}
	return []ThingState{{ID: kindMotor, F: at.F, X: at.X, Z: at.Z, N: n}}
}

func isPipe(id string) bool { return strings.HasPrefix(id, kindPipe+"-") }
