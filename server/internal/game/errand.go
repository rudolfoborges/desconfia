package game

import (
	"fmt"
	"math"
	"slices"
)

// The errand: the impostor only opens a clue after a prank. When the lights come back, the game points a corner of the house
// to them, and only to them. The prank stays on display until the end, whoever is around hears it being made, and a failure
// is told to everybody.

const (
	errandTime  = 75.0 // seconds to get there and finish
	errandHold  = 6.0  // seconds with the button down
	errandEarly = 2    // chances before any clue shows up, one in each blackout
	errandLate  = 2    // one more after each of the first puzzles with a clue
	errandAway  = 8.0  // metres on foot: closer than this, there would be no way to catch them on the way
	prankEvery  = 1.5  // seconds between two noises
	prankHeard  = 9.0  // metres
)

const errandLines = 4 // lines hint-errand-failed-<n>, in web/src/lines.json

const kindPrank = "prank"

// prank is a corner of a scenario where the impostor can be up to something. The page has its drawing, by the same id.
func prank(id string, f int, x, y, z float64) Object {
	o := slot(f, x, y, z)
	o.ID, o.Kind = id, kindPrank
	return o
}

// Errand belongs to the impostor. Only Done is for everybody to see.
type Errand struct {
	Prank  string  // the one to make now, or empty
	Left   float64 // seconds of the deadline
	Held   float64 // seconds already spent on it
	Busy   bool    // the button is down
	Still  bool    // the deadline waits: the impostor is locked up or away, or the lights are out
	Given  int     // chances so far
	Rights int     // clues that can be opened
	Past   []string
	Done   []string
}

// Task is what the impostor gets to know about their errand.
type Task struct {
	Prank      string
	F          int
	X, Y, Z    float64
	Left, Held float64
	Busy       bool
	Still      bool
	Rights     int
}

func (g *Game) prank(id string) (Object, bool) {
	i := slices.IndexFunc(g.scenario.pranks, func(o Object) bool { return o.ID == id })
	if i < 0 {
		return Object{}, false
	}
	return g.scenario.pranks[i], true
}

func (g *Game) tellErrand() {
	if g.saboteur == 0 {
		return
	}
	e := g.errand
	t := Task{Prank: e.Prank, Left: round2(e.Left), Held: round2(e.Held), Busy: e.Busy, Still: e.Still, Rights: e.Rights}
	if o, ok := g.prank(e.Prank); ok {
		t.F, t.X, t.Y, t.Z = o.F, o.X, o.Y, o.Z
	}
	g.to(g.saboteur, t)
}

// chances is how many errands the match has had room for until now.
func (g *Game) chances() int {
	solved := map[string]bool{}
	for _, c := range g.plot.Clues {
		if g.done.done[c.Puzzle] {
			solved[c.Puzzle] = true
		}
	}
	return errandEarly + min(errandLate, len(solved))
}

// sendErrand points a new prank to the impostor, away from where they are.
func (g *Game) sendErrand() {
	e, p := &g.errand, g.player(g.saboteur)
	if p == nil || !p.connected || e.Prank != "" || e.Given >= g.chances() {
		return
	}
	far := g.walks.from(p.pos)
	var away, close []string
	for _, o := range g.scenario.pranks {
		d := to(far, o.pos())
		switch {
		case slices.Contains(e.Past, o.ID) || math.IsInf(d, 1):
		case d < errandAway:
			close = append(close, o.ID)
		default:
			away = append(away, o.ID)
		}
	}
	if len(away) == 0 {
		away = close
	}
	if len(away) == 0 {
		return
	}
	e.Prank, e.Left, e.Held, e.Busy = away[g.rng.IntN(len(away))], errandTime, 0, false
	e.Still = p.closet != ""
	e.Given++
	e.Past = append(e.Past, e.Prank)
	g.tellErrand()
}

func (g *Game) atPrank(p *player) bool {
	o, ok := g.prank(g.errand.Prank)
	return ok && p.free() && !p.fall && dist(p.pos, o.pos()) <= reach
}

// makePrank is the button going down. Whoever is not the impostor has nothing to do there.
func (g *Game) makePrank(p *player) {
	e := &g.errand
	if p.id != g.saboteur || e.Busy || !g.atPrank(p) {
		return
	}
	e.Busy = true
	g.rustle()
	g.tellErrand()
}

func (g *Game) stopPrank() {
	if g.errand.Busy {
		g.errand.Busy = false
		g.tellErrand()
	}
}

// rustle is the noise of the prank. It says where, and never who.
func (g *Game) rustle() {
	o, _ := g.prank(g.errand.Prank)
	for _, p := range g.players {
		if p.connected && p.pos.F == o.F && flat(p.pos, o.pos()) <= prankHeard {
			g.to(p.id, Event{Kind: kindPrank, ID: o.ID, F: o.F, X: o.X, Y: o.Y, Z: o.Z})
		}
	}
}

func (g *Game) tickErrand(dt float64) {
	e, p := &g.errand, g.player(g.saboteur)
	if e.Prank == "" || p == nil {
		return
	}
	if e.Busy && !g.atPrank(p) {
		g.stopPrank()
	}
	if still := !p.connected || p.closet != "" || g.killer.state != resting; still != e.Still {
		e.Still = still
		g.tellErrand()
	}
	if e.Busy {
		before := e.Held
		if e.Held += dt; e.Held >= errandHold {
			e.Done = append(e.Done, e.Prank)
			e.Rights++
			g.dropErrand()
			return
		}
		if int(before/prankEvery) != int(e.Held/prankEvery) {
			g.rustle()
		}
	}
	if e.Still {
		return
	}
	if e.Left -= dt; e.Left <= 0 {
		g.dropErrand()
		g.announce("errand-failed", errandLines)
	}
}

func (g *Game) dropErrand() {
	e := &g.errand
	e.Prank, e.Left, e.Held, e.Busy, e.Still = "", 0, 0, false, false
	g.tellErrand()
}

// announce makes the butler say one of the lines hint-<kind>-<n> to the whole house.
func (g *Game) announce(kind string, count int) {
	g.all(Event{Kind: "news", ID: fmt.Sprintf("%s-%d", kind, g.rng.IntN(count))})
}
