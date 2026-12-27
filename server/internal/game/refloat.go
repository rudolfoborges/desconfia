package game

import "math"

// The refloating: the group makes its own wave. From the bridge, somebody sees which side the tide pulls and for how
// long. Everybody else runs to that side of the deck together. One surge missed, and the ship settles back on the sand.

const (
	puzzleRefloat = "refloat"

	surges       = 5
	surgeFirst   = 5.4  // seconds to get to the other side
	surgeHurry   = 0.35 // less for each one
	surgeRest    = 1.2  // between one surge and the next
	surgeSettle  = 3.0  // after the ship goes back down
	surgeRepeats = 0.25 // now and then the tide pulls the same side again
	surgeLook    = 0.2

	portSide      = 9.2 // from here to +z
	starboardSide = 2.8 // from here to -z
)

type Refloat struct {
	Need, Count int
	Side        int // 1 to port, -1 to starboard, 0 between surges
	Last        int
	Left        float64
	Look        float64
	In, Out     int // who is in place, and who is on the deck out of place
}

func (d *draw) refloat() {
	d.toys.Refloat.Need, d.toys.Refloat.Left = surges, surgeRest
	d.toys.Refloat.Last = 2*d.r.IntN(2) - 1
}

func (g *Game) useTide(p *player) {
	switch {
	case g.solvedNote(p, puzzleRefloat):
	case !g.canSolve(puzzleRefloat):
		g.note(p, "refloat-early", "")
	default:
		p.knows[puzzleRefloat] = true
		g.open(p, kindTide, Open{})
		g.showTide()
	}
}

func (g *Game) surgeTime() float64 { return surgeFirst - surgeHurry*float64(g.toys.Refloat.Count) }

func (g *Game) showTide() {
	t := &g.toys.Refloat
	g.show(kindTide, Show{Kind: kindTide, Nums: []int{t.Count, t.Need, t.Side, int(math.Ceil(t.Left * 10)), int(g.surgeTime() * 10), t.In, t.Out}})
}

func (g *Game) tickRefloat(dt float64) {
	t := &g.toys.Refloat
	if t.Need == 0 || g.done.done[puzzleRefloat] || !g.canSolve(puzzleRefloat) {
		return
	}
	if g.killer.state != resting { // the ship waits, and nobody pays for a surge that the blackout cut in half
		t.Left = surgeSettle
		if t.Side != 0 {
			t.Side = 0
			g.showTide()
		}
		return
	}
	caller := g.at(kindTide)
	if caller == nil { // nobody reads the tide, nobody runs
		t.Side, t.Left = 0, surgeRest
		return
	}
	t.Left -= dt
	if t.Side == 0 {
		if t.Left <= 0 {
			g.surge()
		}
		return
	}
	if t.Look -= dt; t.Look <= 0 {
		t.Look = surgeLook
		if in, out, _ := g.crew(caller); in != t.In || out != t.Out {
			t.In, t.Out = in, out
			g.showTide()
		}
	}
	if t.Left <= 0 {
		g.heave(caller)
	}
}

// surge is the tide starting to pull one side.
func (g *Game) surge() {
	t := &g.toys.Refloat
	if t.Side = -t.Last; g.rng.Float64() < surgeRepeats {
		t.Side = t.Last
	}
	t.Last, t.Left, t.Look = t.Side, g.surgeTime(), 0
	t.In, t.Out, _ = g.crew(g.at(kindTide))
	g.showTide()
}

// crew counts who is on the right side of the deck and who is on the deck out of place. The first one out of place
// takes the blame.
func (g *Game) crew(caller *player) (in, out int, late *player) {
	for _, p := range g.players {
		if p == caller || !p.connected || p.pos.F != g.objects[kindTide].F {
			continue
		}
		if g.toys.Refloat.Side > 0 && p.pos.Z >= portSide || g.toys.Refloat.Side < 0 && p.pos.Z <= starboardSide {
			in++
			continue
		}
		if out++; late == nil {
			late = p
		}
	}
	return in, out, late
}

// heave is the end of a surge: the ship moves if the group was in place. Who stayed on another floor does not get in the
// way, but at least half of the others have to run. With a saboteur, one may be out of place.
func (g *Game) heave(caller *player) {
	t := &g.toys.Refloat
	in, out, late := g.crew(caller)
	slack := 0
	if g.saboteur != 0 {
		slack = 1
	}
	side := t.Side
	t.Side = 0
	g.done.idle = 0
	if in == 0 || out > slack || 2*in < g.Connected()-1-slack {
		if t.Count, t.Left = 0, surgeSettle; late != nil {
			late.mess++
			g.all(Event{Kind: "aground", Who: late.id, X: float64(side)})
		} else {
			g.all(Event{Kind: "aground", X: float64(side)})
		}
		g.showTide()
		return
	}
	t.Count++
	t.Left = surgeRest
	for _, p := range g.players {
		if p.connected && p.pos.F == g.objects[kindTide].F {
			p.knows[puzzleRefloat] = true
		}
	}
	g.all(Event{Kind: "heave", X: float64(side), Turn: t.Count})
	if t.Count == t.Need {
		g.solve(puzzleRefloat, caller)
		return
	}
	g.showTide()
	g.news()
}
