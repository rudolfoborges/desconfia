package game

import (
	"fmt"
	"math"
)

// The jelly of 1994 has grown, and now it is a trampoline. Whoever lands on one side sends up whoever is standing on the other,
// and higher each time, as long as that one pushes at the right moment. The keys of the closed ward are stuck to the ceiling.
// Pushing too early sticks: up to the knees, for a while. Whoever takes a key loses the swing, and the two start again from low.

const (
	puzzleJelly = "jelly"

	jellyKeys   = 3
	jellyPush   = 0.5  // seconds before the other one lands in which a push counts
	jellySquash = 0.15 // and after it, while the jelly is still going down
	jellyStuck  = 3.0
	jellySide   = 1.4 // meters, for each half
	jellyDeep   = 1.7
)

const (
	kindJelly    = "jelly"
	kindJellyKey = "jelly-key"
)

var (
	jellyAt = Vec{21.3, 11.3, 0} // the middle, where the two halves meet

	jellyHigh = []float64{0.3, 0.5, 0.75, 1, 1.25} // meters, so that nobody goes through the ceiling
	jellyAir  = []float64{0.7, 0.85, 1, 1.1, 1.2}  // seconds
)

// jellyHalf is the middle of one of the sides.
func jellyHalf(side int) Vec {
	return Vec{jellyAt.X + (float64(side)-0.5)*jellySide, jellyAt.Z, jellyAt.F}
}

func jellyID(side int) string  { return fmt.Sprintf("jelly-%d", side) }
func jellyKeyID(n int) string  { return fmt.Sprintf("jelly-key-%d", n) }
func jellyLevels(key int) int  { return key + 2 }
func jellyReach(l int) float64 { return 1.75 + jellyHigh[l] }

func jellyObjects() []Object {
	var out []Object
	for side := range 2 {
		at := jellyHalf(side)
		out = append(out, place(0, jellyID(side), kindJelly, "a gelatina", at.X, 0.3, at.Z))
	}
	return out
}

// Flier is somebody on the jelly. Left is how much of the jump is still ahead, and zero is standing.
type Flier struct {
	Level  int
	Left   float64
	Ready  bool    // has pushed at the right time
	Squash float64 // until this one goes up
	Next   int     // to which level
	Stuck  float64
}

// Jelly has who is on it and which side each key is stuck over.
type Jelly struct {
	On   bool
	Keys []int // the side of each one, or -1 when somebody has it
	Got  int
	Best int
	Up   map[int]Flier
	Crew map[int]bool
}

func (d *draw) jelly() {
	t := &d.toys.Jelly
	t.On = true
	first := d.r.IntN(2)
	for i := range jellyKeys {
		side := (first + i) % 2
		t.Keys = append(t.Keys, side)
		at := jellyHalf(side)
		d.thing(slot(at.F, at.X+(float64(i)-1)*0.2, jellyReach(jellyLevels(i)), at.Z), jellyKeyID(i), kindJellyKey, "a chave no teto")
	}
}

// jellyUnder is the side somebody is standing on, or -1.
func jellyUnder(p Vec) int {
	if p.F != jellyAt.F || math.Abs(p.Z-jellyAt.Z) > jellyDeep/2 || math.Abs(p.X-jellyAt.X) > jellySide {
		return -1
	}
	if p.X < jellyAt.X {
		return 0
	}
	return 1
}

// useJelly climbs on it, jumps, or pushes to go up with the other one coming down.
func (g *Game) useJelly(p *player, id string) {
	t := &g.toys.Jelly
	switch {
	case g.solvedNote(p, puzzleJelly):
		return
	case g.killer.state != resting:
		g.note(p, "jelly-dark", "")
		return
	}
	p.knows[puzzleJelly] = true
	g.done.idle = 0
	side := jellyUnder(p.pos)
	if side < 0 {
		side = int(id[len(id)-1] - '0')
		p.pos = jellyHalf(side)
		g.fix(p)
		t.Up[p.id] = Flier{}
		t.Crew[p.id] = true
		g.all(Event{Kind: "jelly-on", Who: p.id, Turn: side, F: p.pos.F, X: p.pos.X, Z: p.pos.Z})
		return
	}
	f := t.Up[p.id]
	if f.Left > 0 || f.Stuck > 0 || f.Squash > 0 {
		if f.Squash > 0 && !f.Ready {
			f.Ready, f.Next = true, min(f.Next+2, len(jellyHigh)-1)
			t.Up[p.id] = f
		}
		return
	}
	t.Crew[p.id] = true
	soon, flying := math.Inf(1), false
	for _, q := range g.players {
		if o, ok := t.Up[q.id]; ok && q != p && o.Left > 0 {
			flying = true
			if jellyUnder(q.pos) != side {
				soon = math.Min(soon, o.Left)
			}
		}
	}
	switch {
	case !flying:
		g.launch(p, 0)
	case soon <= jellyPush:
		f.Ready = true
		t.Up[p.id] = f
	case !math.IsInf(soon, 1):
		f.Stuck, f.Ready = jellyStuck, false
		t.Up[p.id] = f
		p.mess++
		g.all(Event{Kind: "jelly-stuck", Who: p.id, Turn: side, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
	}
}

// launch sends somebody up. The browser draws the jump from here to the landing.
func (g *Game) launch(p *player, level int) {
	t := &g.toys.Jelly
	t.Up[p.id] = Flier{Level: level, Left: jellyAir[level]}
	t.Best = max(t.Best, level)
	g.all(Event{Kind: "jelly-jump", Who: p.id, Turn: level, F: p.pos.F, X: round2(p.pos.X), Y: jellyHigh[level], Z: round2(p.pos.Z)})
}

func (g *Game) tickJelly(dt float64) {
	t := &g.toys.Jelly
	if !t.On || g.done.done[puzzleJelly] {
		return
	}
	if g.killer.state != resting {
		clear(t.Up)
		return
	}
	for _, p := range g.players {
		side := jellyUnder(p.pos)
		f, ok := t.Up[p.id]
		if side < 0 || !p.free() {
			delete(t.Up, p.id)
			continue
		}
		if !ok {
			t.Up[p.id] = Flier{} // walked onto it
			continue
		}
		f.Stuck = math.Max(0, f.Stuck-dt)
		if f.Squash > 0 {
			if f.Squash -= dt; f.Squash <= 0 {
				if f.Squash = 0; f.Next >= 0 {
					g.launch(p, f.Next)
					continue
				}
				f.Ready = false
			}
			t.Up[p.id] = f
			continue
		}
		if f.Left == 0 {
			t.Up[p.id] = f
			continue
		}
		top := jellyAir[f.Level] / 2
		was := f.Left
		f.Left = math.Max(0, f.Left-dt)
		t.Up[p.id] = f
		if was > top && f.Left <= top && g.grabKey(p, side, f.Level) {
			return
		}
		if f.Left == 0 {
			g.land(p, side, f.Level)
		}
	}
}

// land is the jelly going down on one side and up on the other.
func (g *Game) land(p *player, side, level int) {
	t := &g.toys.Jelly
	for _, q := range g.players {
		if f := t.Up[q.id]; f.Left > 0 && f.Level > level {
			return // the big wave wins over the small one
		}
	}
	g.all(Event{Kind: "jelly-land", Who: p.id, Turn: level, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
	for _, q := range g.players {
		f, ok := t.Up[q.id]
		if !ok || q == p || f.Left > 0 || f.Stuck > 0 || f.Squash > 0 || jellyUnder(q.pos) == side {
			continue
		}
		f.Squash, f.Next = jellySquash, level-1
		if f.Ready {
			f.Next = min(level+1, len(jellyHigh)-1)
		}
		t.Up[q.id] = f
	}
}

// grabKey is somebody at the top of the jump. It tells if that was the last key.
func (g *Game) grabKey(p *player, side, level int) bool {
	t := &g.toys.Jelly
	for i, s := range t.Keys {
		if s != side || level < jellyLevels(i) {
			continue
		}
		t.Keys[i] = -1
		t.Got++
		t.Crew[p.id] = true
		f := t.Up[p.id]
		f.Level = 0 // it comes down like a feather
		t.Up[p.id] = f
		delete(g.objects, jellyKeyID(i))
		g.all(Event{Kind: "jelly-key", Who: p.id, ID: jellyKeyID(i), Turn: t.Got, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
		if t.Got >= len(t.Keys) {
			clear(t.Up)
			g.solve(puzzleJelly, g.team(p, t.Crew)...)
			return true
		}
		g.news()
		return false
	}
	return false
}

// layJelly takes the keys that somebody already has out of the house.
func (g *Game) layJelly() {
	for i, s := range g.toys.Jelly.Keys {
		if s < 0 {
			delete(g.objects, jellyKeyID(i))
		}
	}
}

// jellyThings has the keys that are left, and who is standing on it: whether they are ready, stuck or in the air.
func (g *Game) jellyThings() []ThingState {
	t := &g.toys.Jelly
	if !t.On {
		return nil
	}
	list := []ThingState{}
	for i, s := range t.Keys {
		if s >= 0 {
			list = append(list, ThingState{ID: jellyKeyID(i), N: 1})
		}
	}
	for _, p := range g.players {
		f, ok := t.Up[p.id]
		if !ok {
			continue
		}
		n := 0
		switch {
		case f.Stuck > 0:
			n = 1
		case f.Left > 0:
			n = 2
		case f.Ready:
			n = 3
		}
		list = append(list, ThingState{ID: fmt.Sprintf("on-jelly-%d", p.id), X: float64(jellyUnder(p.pos)), Yaw: round2(f.Left), N: n | f.Level<<2})
	}
	return list
}
