package game

import "math"

// The leak: every hole in the hull needs somebody standing on it, and one person works the pump. Who steps out takes
// a jet, and the water comes back up. From time to time a hole gives up and another one opens somewhere else.

const (
	puzzleLeak = "leak"

	holeReach  = 0.75
	leakDrain  = 1.0 / 16 // of the water per second, with every hole covered and the pump going
	leakRise   = 1.0 / 30 // of the water per second, for each open hole
	leakJet    = 0.08     // what comes in when somebody steps out
	holesApart = 3.0
)

// leakBursts are the marks, in water left, at which a hole moves.
var leakBursts = []float64{0.72, 0.4}

type Leak struct {
	Water  float64
	Open   []string       // the holes leaking now
	By     map[string]int // who is on each one
	Pump   int            // who works the pump
	Bursts int
}

func (d *draw) leak() { d.toys.Leak.Water = 1 }

func (g *Game) holes() []Object {
	var list []Object
	for _, o := range g.plot.Objects {
		if o.Kind == kindHole {
			list = append(list, o)
		}
	}
	return list
}

// leaks is how many holes the group can hold: all but who pumps and, with a saboteur, one to spare.
func (g *Game) leaks() int {
	n := g.Connected() - 1
	if g.saboteur != 0 {
		n--
	}
	return max(1, n)
}

func (g *Game) usePump(p *player) {
	t := &g.toys.Leak
	switch {
	case g.solvedNote(p, puzzleLeak):
	case !g.canSolve(puzzleLeak):
		g.note(p, "leak-early", "")
	case t.Pump == 0:
		t.Pump = p.id
		p.knows[puzzleLeak] = true
		g.done.idle = 0
	}
}

// openHole opens a hole far from the one that closed.
func (g *Game) openHole(from Vec) {
	t := &g.toys.Leak
	var far, any []string
	for _, o := range g.holes() {
		if t.leaking(o.ID) {
			continue
		}
		any = append(any, o.ID)
		if flat(o.pos(), from) >= holesApart {
			far = append(far, o.ID)
		}
	}
	if len(far) > 0 {
		any = far
	}
	if len(any) > 0 {
		t.Open = append(t.Open, pick(g.rng, any))
	}
}

func (l Leak) leaking(id string) bool {
	for _, open := range l.Open {
		if open == id {
			return true
		}
	}
	return false
}

func (g *Game) closeHole(i int) Vec {
	t := &g.toys.Leak
	id := t.Open[i]
	t.Open = append(t.Open[:i:i], t.Open[i+1:]...)
	delete(t.By, id)
	return g.objects[id].pos()
}

func (g *Game) tickLeak(dt float64) {
	t := &g.toys.Leak
	if t.Water == 0 || g.done.done[puzzleLeak] || !g.canSolve(puzzleLeak) {
		return
	}
	for len(t.Open) < g.leaks() && len(t.Open) < len(g.holes()) {
		g.openHole(Vec{X: -99})
	}
	for len(t.Open) > g.leaks() {
		g.closeHole(len(t.Open) - 1)
	}
	if p := g.player(t.Pump); t.Pump != 0 && (p == nil || !p.free() || !g.near(p, kindPump)) {
		t.Pump = 0
	}
	dry := g.plug()
	switch {
	case dry > 0:
		t.Water = math.Min(1, t.Water+float64(dry)*leakRise*dt)
	case t.Pump != 0:
		t.Water -= leakDrain * dt
	}
	if t.Water <= 0 {
		t.Water = 0
		actors := []*player{g.player(t.Pump)}
		for _, id := range t.By {
			actors = append(actors, g.player(id))
		}
		g.solve(puzzleLeak, actors...)
		return
	}
	if t.Bursts < len(leakBursts) && t.Water < leakBursts[t.Bursts] {
		t.Bursts++
		g.openHole(g.closeHole(g.rng.IntN(len(t.Open))))
		id := t.Open[len(t.Open)-1]
		at := g.objects[id]
		g.all(Event{Kind: "burst", ID: id, F: at.F, X: at.X, Z: at.Z})
	}
}

// plug finds who is on each hole and says how many are still open.
func (g *Game) plug() int {
	t := &g.toys.Leak
	open := 0
	taken := map[int]bool{t.Pump: true}
	for _, id := range t.Open {
		at, was, now := g.objects[id].pos(), t.By[id], 0
		for _, p := range g.players {
			if p.free() && !p.fall && !taken[p.id] && dist(p.pos, at) <= holeReach && (now == 0 || p.id == was) {
				now = p.id
			}
		}
		if now != 0 {
			taken[now], t.By[id] = true, now
			if was == 0 {
				g.player(now).knows[puzzleLeak] = true
				g.done.idle = 0
				g.all(Event{Kind: "plug", Who: now, ID: id, F: at.F, X: at.X, Z: at.Z})
			}
			continue
		}
		open++
		delete(t.By, id)
		if p := g.player(was); p != nil && p.free() && !p.fall {
			t.Water = math.Min(1, t.Water+leakJet)
			p.mess++
			g.all(Event{Kind: "jet", Who: p.id, ID: id, F: at.F, X: at.X, Z: at.Z})
		}
	}
	return open
}

func (g *Game) leakThings() []ThingState {
	t := &g.toys.Leak
	if t.Water == 0 || g.done.done[puzzleLeak] {
		return nil
	}
	pump := ThingState{ID: kindPump, N: int(math.Ceil(100 * t.Water))}
	if t.Pump != 0 {
		pump.X = 1
	}
	list := []ThingState{pump}
	for _, id := range t.Open {
		n := 1
		if t.By[id] != 0 {
			n = 2
		}
		list = append(list, ThingState{ID: id, N: n})
	}
	return list
}
