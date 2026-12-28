package game

import (
	"math"
)

// The rubber heart of the practice dummy: in anybody's hands it panics, and beats faster and faster until it jumps out and goes
// bouncing back to its drawer. So the group spreads out along the basement and throws it from one to the next. Whoever is not
// looking gets it on the head.

const (
	puzzleHeart = "heart"

	heartCalm    = 4.6 // seconds in the first pair of hands
	heartLess    = 0.35
	heartWorst   = 2.8
	heartThrow   = 8.0 // meters
	heartShort   = 0.8
	heartAim     = 0.7 // radians to each side of where the thrower is looking
	heartEyes    = 1.4 // and of where the catcher is
	heartFlight  = 0.3 // seconds, plus the distance
	heartSpeed   = 11.0
	heartArms    = 2.6 // how far the catcher may have walked meanwhile
	heartRest    = 2.0 // seconds until the same person can hold it again
	heartBounce  = 3.4 // meters per second
	heartRuns    = 9.0 // meters it goes back each time
	heartBan     = 3
	heartNear    = 1.7
	heartPassing = 2 // the dummy only takes it warm: this many throws in a row, at least
)

const (
	kindHeart      = "rubber-heart"
	kindHeartDummy = "heart-dummy"
)

var (
	heartHome = Vec{30.3, 11.87, -1} // in front of a drawer of the cold room
	heartBed  = Vec{5.6, 3.6, -1}
)

func heartObjects() []Object {
	return []Object{place(-1, kindHeartDummy, kindHeartDummy, "o boneco sem coração", heartBed.X, 1, heartBed.Z)}
}

// Heart is where it is, who has it and how nervous it is.
type Heart struct {
	On     bool
	At     Vec
	By     int
	Beat   float64 // seconds in these hands
	Passes int     // throws in a row
	To     int     // who it is flying to
	From   Vec
	Fly    float64
	Way    []Vec // where it is bouncing to
	Run    float64
	Rest   map[int]float64
	Blame  map[int]int
	Crew   map[int]bool
}

func (d *draw) heart() {
	t := &d.toys.Heart
	t.On, t.At = true, heartHome
	d.thing(slot(-1, heartHome.X, 0.6, heartHome.Z), kindHeart, kindHeart, "o coração de borracha")
}

func (t *Heart) limit() float64 {
	return math.Max(heartWorst, heartCalm-heartLess*float64(t.Passes))
}

// useHeart takes it, or throws it.
func (g *Game) useHeart(p *player) {
	t := &g.toys.Heart
	switch {
	case g.solvedNote(p, puzzleHeart):
		return
	case !g.canSolve(puzzleHeart):
		g.note(p, "heart-early", "")
		return
	case t.By == p.id:
		g.throwHeart(p)
		return
	case g.killer.state != resting:
		g.note(p, "heart-dark", "")
		return
	case t.By != 0 || t.To != 0:
		return
	case p.busy():
		g.note(p, "maos-cheias", "")
		return
	case t.Rest[p.id] > 0:
		g.note(p, "heart-tired", "")
		return
	case t.Blame[p.id] >= heartBan && g.fair(t.Blame, heartBan) >= MinPlayers:
		g.note(p, "heart-banned", "")
		return
	}
	p.knows[puzzleHeart] = true
	g.done.idle = 0
	g.holdHeart(p)
	g.all(Event{Kind: "heart-take", Who: p.id, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
}

func (g *Game) holdHeart(p *player) {
	t := &g.toys.Heart
	t.By, t.Beat, t.To, t.Way, t.Fly = p.id, 0, 0, nil, 0
	t.At = p.pos
	t.Crew[p.id] = true
	g.layHeart()
}

// off is how far to the side of somebody's eyes a point is, in radians.
func off(p *player, at Vec) float64 { return math.Abs(turned(p.yaw, heading(p.pos, at))) }

// throwHeart sends it to whoever is in front. With nobody there, it falls on the floor.
func (g *Game) throwHeart(p *player) {
	t := &g.toys.Heart
	if t.Beat < 0.35 {
		return // the same press that caught it
	}
	var to *player
	best := heartAim
	for _, q := range g.players {
		if q == p || !q.free() || q.pos.F != p.pos.F {
			continue
		}
		d := flat(p.pos, q.pos)
		if a := off(p, q.pos); d > heartShort && d <= heartThrow && a < best && !g.house.crosses(p.pos, q.pos, Box.tall) {
			to, best = q, a
		}
	}
	if to == nil {
		g.note(p, "heart-nobody", "")
		return
	}
	g.done.idle = 0
	t.Rest[p.id] = heartRest
	t.By, t.To, t.From = 0, to.id, p.pos
	t.Fly = heartFlight + flat(p.pos, to.pos)/heartSpeed
	g.all(Event{Kind: "heart-throw", Who: p.id, Turn: to.id, F: p.pos.F, X: round2(p.pos.X), Y: round2(t.Fly), Z: round2(p.pos.Z)})
}

// caught is the heart getting to somebody.
func (g *Game) caught(q *player) {
	t := &g.toys.Heart
	t.To, t.Fly = 0, 0
	e := Event{Who: q.id, F: q.pos.F, X: round2(q.pos.X), Z: round2(q.pos.Z)}
	if !q.busy() && t.Rest[q.id] <= 0 && off(q, t.From) <= heartEyes && !(t.Blame[q.id] >= heartBan && g.fair(t.Blame, heartBan) >= MinPlayers) {
		t.Passes++
		g.holdHeart(q)
		e.Kind, e.Turn = "heart-catch", t.Passes
		g.all(e)
		return
	}
	t.At = q.pos
	e.Kind = "heart-bonk"
	g.all(e)
	g.heartEscapes()
}

// heartEscapes sends it bouncing back to where it came from.
func (g *Game) heartEscapes() {
	t := &g.toys.Heart
	t.By, t.To, t.Fly, t.Beat, t.Passes = 0, 0, 0, 0, 0
	w := newWalks(g.house)
	t.Way, t.Run = w.path(w.from(heartHome), t.At), heartRuns
	g.layHeart()
}

func (g *Game) useHeartDummy(p *player) {
	t := &g.toys.Heart
	switch {
	case g.solvedNote(p, puzzleHeart):
	case !g.canSolve(puzzleHeart):
		g.note(p, "heart-early", "")
	case t.By != p.id:
		p.knows[puzzleHeart] = true
		g.note(p, "heart-dummy", "")
	default:
		g.heartIn(p)
	}
}

func (g *Game) heartIn(p *player) {
	t := &g.toys.Heart
	if t.Passes < heartPassing {
		g.note(p, "heart-cold", "")
		return
	}
	t.By = 0
	t.At = heartBed
	g.all(Event{Kind: "heart-in", Who: p.id, F: heartBed.F, X: heartBed.X, Z: heartBed.Z})
	g.solve(puzzleHeart, g.team(p, t.Crew)...)
}

func (g *Game) tickHeart(dt float64) {
	t := &g.toys.Heart
	if !t.On {
		return
	}
	if g.done.done[puzzleHeart] {
		g.layHeart()
		return
	}
	for id := range t.Rest {
		if t.Rest[id] -= dt; t.Rest[id] <= 0 {
			delete(t.Rest, id)
		}
	}
	defer g.layHeart()
	if t.To != 0 {
		q := g.player(t.To)
		switch t.Fly -= dt; {
		case q == nil || !q.free() || q.pos.F != t.From.F:
			t.At = t.From
			g.heartEscapes()
		case t.Fly <= 0:
			g.caught(q)
		default:
			t.At = q.pos
		}
		return
	}
	dark := g.killer.state != resting
	if p := g.player(t.By); t.By != 0 {
		if p == nil || !p.free() || p.pos.F != heartHome.F {
			// It is afraid of him too, and stays where it was left.
			if t.By, t.Beat = 0, 0; !dark {
				g.heartEscapes()
			}
			return
		}
		t.At = p.pos
		if dark {
			return
		}
		if t.Beat += dt; t.Beat >= t.limit() {
			t.Rest[p.id] = heartRest
			t.Blame[p.id]++
			p.mess++
			g.all(Event{Kind: "heart-loose", Who: p.id, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
			g.heartEscapes()
		}
		return
	}
	for step := heartBounce * dt; !dark && step > 0 && len(t.Way) > 0; {
		d := flat(t.At, t.Way[0])
		if d <= step {
			t.At, t.Way = t.Way[0], t.Way[1:]
			step, t.Run = step-d, t.Run-d
		} else {
			t.At.X += (t.Way[0].X - t.At.X) * step / d
			t.At.Z += (t.Way[0].Z - t.At.Z) * step / d
			t.Run -= step
			step = 0
		}
		if t.Run <= 0 {
			t.Way = nil
		}
	}
}

func (g *Game) layHeart() {
	t := &g.toys.Heart
	if o, ok := g.objects[kindHeart]; ok {
		if g.done.done[puzzleHeart] {
			delete(g.objects, kindHeart)
			return
		}
		o.F, o.X, o.Z = t.At.F, t.At.X, t.At.Z
		g.objects[kindHeart] = o
	}
}

// heartThings has the heart: who holds it, or is about to, and how close it is to panic.
func (g *Game) heartThings() []ThingState {
	t := &g.toys.Heart
	if !t.On || g.done.done[puzzleHeart] {
		return nil
	}
	n := 0 // still
	switch {
	case t.By != 0:
		n = 1
	case t.To != 0:
		n = 2
	case len(t.Way) > 0:
		n = 3
	}
	return []ThingState{{ID: kindHeart, F: t.At.F, X: round2(t.At.X), Z: round2(t.At.Z), Yaw: round2(math.Min(1, t.Beat/t.limit())), N: n | max(t.By, t.To)<<2}}
}
