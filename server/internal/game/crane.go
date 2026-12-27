package game

import (
	"fmt"
	"math"
)

// The crane: a claw machine the size of the hold. Each lever moves the hook to one side only, and only while somebody
// holds it. The hook swings with every start and stop, and with the waves. If it swings too much, the cheese slips.

const (
	puzzleCrane = "crane"
	craneGrab   = "crane-grab"

	cranePush  = 2.2 // meters per second squared
	craneSpeed = 1.15
	hookPull   = 8.1 // how fast the hook swings back
	hookDrag   = 0.7
	hookWave   = 1.6 // what a wave does to it
	hookSlip   = 0.62
	clawReach  = 0.5
	chuteReach = 0.75
	clawRest   = 1.0 // seconds the claw takes to open or close
	wheelRoll  = 2.0 // the cheese rolls at least this far
	wheelWide  = 0.75
	craneSlice = 0.02
	leverTires = 15.0 // seconds holding a lever: from one end of the rails to the other takes 9
	leverRest  = 8.0
)

// craneArea is where the rails go, over the hold.
var craneArea = Area{17.7, 0.9, 22.5, 11}

// craneWays is where each lever takes the hook.
var craneWays = map[string]Vec{"crane-w": {X: -1}, "crane-e": {X: 1}, "crane-n": {Z: 1}, "crane-s": {Z: -1}}

// wheelSpots are where a cheese can stop rolling.
var wheelSpots = []Vec{{18.4, 1.6, -1}, {21.7, 1.7, -1}, {20.2, 4.2, -1}, {21.9, 6.9, -1}}

type Crane struct {
	Need, Got int
	At, V     Vec // the trolley, up on the rails
	Off, W    Vec // how far the hook hangs from under it, and how fast it swings
	Wheels    []Vec
	Carry     int // the cheese on the hook, or -1
	Hold      map[string]int
	Tired     map[string]float64 // by grip
	Claw      float64
}

func (d *draw) crane() {
	t := &d.toys.Crane
	if t.Need = 2; d.people == 2 {
		t.Need = 1
	}
	t.Carry, t.At = -1, Vec{X: 20.2, Z: 8.8, F: -1}
	for _, i := range d.r.Perm(len(wheelSpots))[:t.Need] {
		t.Wheels = append(t.Wheels, wheelSpots[i])
	}
}

func (t *Crane) hook() Vec { return Vec{t.At.X + t.Off.X, t.At.Z + t.Off.Z, t.At.F} }

func (g *Game) useCrane(p *player, id string) {
	t := &g.toys.Crane
	switch {
	case g.solvedNote(p, puzzleCrane):
	case !g.canSolve(puzzleCrane):
		g.note(p, "crane-early", "")
	case id == craneGrab:
		g.clutch(p)
	case t.Tired[grip(id, p.id)] < 0:
		g.note(p, "crane-tired", "")
	case t.Hold[id] == 0:
		t.letGo(p.id) // one lever for each pair of hands
		t.Hold[id] = p.id
		p.knows[puzzleCrane] = true
		g.done.idle = 0
	}
}

func (t *Crane) letGo(id int) {
	for lever, who := range t.Hold {
		if who == id {
			delete(t.Hold, lever)
		}
	}
}

// grip is one person at one lever. In a pair, somebody runs from one lever to another, and each one counts by itself.
func grip(lever string, id int) string { return fmt.Sprintf("%s/%d", lever, id) }

// clutch closes the claw over a cheese or opens it.
func (g *Game) clutch(p *player) {
	t := &g.toys.Crane
	if t.Claw > 0 {
		return
	}
	t.Claw = clawRest
	p.knows[puzzleCrane] = true
	g.done.idle = 0
	hook := t.hook()
	e := Event{Kind: "claw", Who: p.id, F: hook.F, X: round2(hook.X), Z: round2(hook.Z)}
	if t.Carry >= 0 {
		if flat(hook, g.objects[kindChute].pos()) <= chuteReach {
			g.deliverWheel(p)
			return
		}
		g.all(e)
		g.dropWheel(p)
		return
	}
	for i, w := range t.Wheels {
		if flat(hook, w) <= clawReach {
			t.Carry, e.Turn = i, 1
		}
	}
	g.all(e)
}

func (g *Game) deliverWheel(p *player) {
	t := &g.toys.Crane
	t.Wheels = append(t.Wheels[:t.Carry:t.Carry], t.Wheels[t.Carry+1:]...)
	t.Carry = -1
	t.Got++
	at := g.objects[kindChute]
	g.all(Event{Kind: "chute", Who: p.id, ID: kindChute, F: at.F, X: at.X, Z: at.Z, Turn: t.Got})
	if t.Got == t.Need {
		actors := []*player{p}
		for _, id := range t.Hold {
			actors = append(actors, g.player(id))
		}
		clear(t.Hold)
		g.solve(puzzleCrane, actors...)
		return
	}
	g.news()
}

// dropWheel lets the cheese fall. It rolls to another corner and flattens who is on the way.
func (g *Game) dropWheel(p *player) {
	t := &g.toys.Crane
	from := t.hook()
	to := pick(g.rng, t.restingPlaces(from))
	t.Wheels[t.Carry], t.Carry = to, -1
	who := 0
	if p != nil {
		who = p.id
		p.mess++
	}
	g.all(Event{Kind: "slip-wheel", Who: who, F: from.F, X: round2(from.X), Z: round2(from.Z)})
	for _, q := range g.players {
		if q.free() && !q.fall && q.pos.F == from.F && offLine(q.pos, from, to) <= wheelWide {
			g.all(Event{Kind: "squash", Who: q.id, F: q.pos.F, X: q.pos.X, Z: q.pos.Z})
		}
	}
}

// restingPlaces are the empty corners a cheese rolls to. When all of them are close, the farthest one will do.
func (t *Crane) restingPlaces(from Vec) []Vec {
	var far []Vec
	last := Vec{}
	for _, s := range wheelSpots {
		if t.taken(s) {
			continue
		}
		if flat(s, from) >= wheelRoll {
			far = append(far, s)
		}
		if last == (Vec{}) || flat(s, from) > flat(last, from) {
			last = s
		}
	}
	if len(far) == 0 {
		return []Vec{last}
	}
	return far
}

func (t *Crane) taken(s Vec) bool {
	for i, w := range t.Wheels {
		if i != t.Carry && w == s {
			return true
		}
	}
	return false
}

// offLine is how far a point is from the segment between two others.
func offLine(p, a, b Vec) float64 {
	dx, dz := b.X-a.X, b.Z-a.Z
	along := ((p.X-a.X)*dx + (p.Z-a.Z)*dz) / math.Max(1e-9, dx*dx+dz*dz)
	along = math.Max(0, math.Min(1, along))
	return math.Hypot(p.X-a.X-along*dx, p.Z-a.Z-along*dz)
}

func (g *Game) tickCrane(dt float64) {
	t := &g.toys.Crane
	if t.Need == 0 || g.done.done[puzzleCrane] || !g.canSolve(puzzleCrane) {
		return
	}
	t.Claw = math.Max(0, t.Claw-dt)
	ease(t.Tired, dt, func(hand string) bool {
		for lever, id := range t.Hold {
			if grip(lever, id) == hand {
				return true
			}
		}
		return false
	})
	var way Vec
	for lever, id := range t.Hold {
		p := g.player(id)
		if p == nil || !p.free() || !g.near(p, lever) {
			delete(t.Hold, lever)
			continue
		}
		if tire(t.Tired, grip(lever, id), dt, leverTires, leverRest) {
			delete(t.Hold, lever)
			g.note(p, "crane-tired", "")
			continue
		}
		way.X += craneWays[lever].X
		way.Z += craneWays[lever].Z
	}
	wave := 0.0
	if g.tilting() {
		wave = g.wave.Side * hookWave
	}
	for left := dt; left > 1e-9; left -= craneSlice {
		t.swing(math.Min(left, craneSlice), way, wave)
	}
	if t.Carry >= 0 {
		t.Wheels[t.Carry] = t.hook()
		if math.Hypot(t.Off.X, t.Off.Z) > hookSlip {
			g.dropWheel(nil)
		}
	}
}

// swing moves the trolley and lets the hook hang from it.
func (t *Crane) swing(dt float64, way Vec, wave float64) {
	t.At.X, t.V.X, t.Off.X, t.W.X = swingAxis(dt, t.At.X, t.V.X, t.Off.X, t.W.X, way.X, 0, craneArea.X1, craneArea.X2)
	t.At.Z, t.V.Z, t.Off.Z, t.W.Z = swingAxis(dt, t.At.Z, t.V.Z, t.Off.Z, t.W.Z, way.Z, wave, craneArea.Z1, craneArea.Z2)
}

func swingAxis(dt, at, v, off, w, way, wave, lo, hi float64) (float64, float64, float64, float64) {
	was := v
	v += math.Max(-cranePush*dt, math.Min(cranePush*dt, way*craneSpeed-v))
	if at += v * dt; at < lo || at > hi {
		at, v = math.Max(lo, math.Min(hi, at)), 0
		was = 0 // the buffers at the end of the rails take the blow
	}
	w += (-hookPull*off-hookDrag*w+wave)*dt - (v - was)
	return at, v, off + w*dt, w
}

func (g *Game) craneThings() []ThingState {
	t := &g.toys.Crane
	if t.Need == 0 {
		return nil
	}
	hook, n := t.hook(), 0
	if t.Carry >= 0 {
		n = 1
	}
	list := []ThingState{
		{ID: "trolley", F: t.At.F, X: round2(t.At.X), Z: round2(t.At.Z)},
		{ID: "hook", F: t.At.F, X: round2(hook.X), Z: round2(hook.Z), N: n},
	}
	for i, w := range t.Wheels {
		n := 0
		if i == t.Carry {
			n = 1
		}
		list = append(list, ThingState{ID: wheelID(i), F: w.F, X: round2(w.X), Z: round2(w.Z), N: n})
	}
	for lever := range craneWays {
		if t.Hold[lever] != 0 {
			list = append(list, ThingState{ID: lever, N: 1})
		}
	}
	return list
}

func wheelID(i int) string { return "wheel-" + string(rune('0'+i)) }
