package game

import (
	"math"
	"slices"
)

// The melon: the ship is crooked, and the salon leans to the side the group is on. Running from one side to the other,
// everybody together makes the melon of the buffet roll into the drain of the dance floor. It runs over who is in the way.

const (
	puzzleMelon = "melon"

	melonRadius = 0.3
	melonPull   = 3.0  // meters per second squared, with everybody at the far end
	melonWave   = 1.5  // the same, from a wave
	melonDrag   = 0.7  // per second
	melonStop   = 0.12 // the slope it takes to get it going
	melonBounce = 0.45
	melonReach  = 0.62 // from the middle of the melon to the middle of who gets run over
	melonHurts  = 1.3  // slower than this, it only bumps
	melonWait   = 2.0  // seconds back at the start
	melonGrudge = 30.0 // seconds in which it ignores who it has already run over, times how often
	drainMouth  = 0.45
	drainPull   = 1.1 // how far the floor around the drain sinks
	drainSpeed  = 3.4 // faster than this, it jumps over
	leanRate    = 2.5
	leanID      = "lean"
)

// Area is a part of a floor.
type Area struct{ X1, Z1, X2, Z2 float64 }

// middle is the center of the area, on floor 0.
func (a Area) middle() Vec { return Vec{X: (a.X1 + a.X2) / 2, Z: (a.Z1 + a.Z2) / 2} }

func (a Area) holds(p Vec) bool { return p.X > a.X1 && p.X < a.X2 && p.Z > a.Z1 && p.Z < a.Z2 }

type Melon struct {
	Area   Area   // where the weight of people counts
	Rooms  []Area // where the melon stays
	At     Vec
	Start  Vec
	Drain  Vec
	VX, VZ float64
	LeanX  float64 // from -1 to 1
	LeanZ  float64
	Wait   float64
	Grudge map[int]float64
	Hits   map[int]int
}

func (d *draw) melon(area Area, rooms []Area, start, drain Object) {
	t := &d.toys.Melon
	t.Area, t.Rooms = area, rooms
	t.Start, t.At, t.Drain = start.pos(), start.pos(), drain.pos()
	d.thing(start, kindMelon, kindMelon, "a melancia")
	d.thing(drain, kindDrain, kindDrain, "o ralo da pista de dança")
}

// weight is where the group pulls the floor to, and who is on it.
func (g *Game) weight() (x, z float64, on []*player) {
	a := g.toys.Melon.Area
	cx, cz := (a.X1+a.X2)/2, (a.Z1+a.Z2)/2
	for _, p := range g.players {
		if p.free() && p.pos.F == g.toys.Melon.At.F && a.holds(p.pos) {
			x += (p.pos.X - cx) / (a.X2 - cx)
			z += (p.pos.Z - cz) / (a.Z2 - cz)
			on = append(on, p)
		}
	}
	n := float64(max(2, len(on))) // alone, a person weighs half
	return x / n, z / n, on
}

func (g *Game) tickMelon(dt float64) {
	t := &g.toys.Melon
	if t.Area == (Area{}) || g.done.done[puzzleMelon] {
		return
	}
	for id := range t.Grudge {
		t.Grudge[id] = math.Max(0, t.Grudge[id]-dt)
	}
	x, z, on := g.weight()
	rate := math.Min(1, dt*leanRate)
	t.LeanX += (x - t.LeanX) * rate
	t.LeanZ += (z - t.LeanZ) * rate
	if t.Wait > 0 {
		t.Wait -= dt
		return
	}
	g.pushMelon(dt)
	speed := math.Hypot(t.VX, t.VZ)
	if flat(t.At, t.Drain) <= drainMouth && speed <= drainSpeed && len(on) > 0 {
		t.At = t.Drain
		g.solve(puzzleMelon, on...)
		return
	}
	if speed < melonHurts {
		return
	}
	if k := &g.killer; k.state == walking && k.fall <= 0 && dist(k.pos, t.At) <= melonReach {
		g.topple(nil)
	}
	for _, p := range on {
		if p.fall || t.Grudge[p.id] > 0 || dist(p.pos, t.At) > melonReach {
			continue
		}
		p.mess++
		t.Hits[p.id]++
		t.Grudge[p.id] = melonGrudge * float64(t.Hits[p.id])
		g.all(Event{Kind: "squash", Who: p.id, F: t.At.F, X: round2(t.At.X), Z: round2(t.At.Z)})
		t.At, t.VX, t.VZ, t.Wait = t.Start, 0, 0, melonWait
		return
	}
}

func (g *Game) pushMelon(dt float64) {
	t := &g.toys.Melon
	ax, az := t.LeanX*melonPull, t.LeanZ*melonPull
	if g.tilting() {
		az += g.wave.Side * melonWave
	}
	if math.Hypot(ax, az) < melonStop*melonPull && math.Hypot(t.VX, t.VZ) < 0.15 {
		ax, az, t.VX, t.VZ = 0, 0, 0, 0
	}
	if d := flat(t.At, t.Drain); d < drainPull && d > 0.01 {
		ax += (t.Drain.X - t.At.X) / d * melonPull
		az += (t.Drain.Z - t.At.Z) / d * melonPull
	}
	keep := math.Max(0, 1-melonDrag*dt)
	t.VX, t.VZ = (t.VX+ax*dt)*keep, (t.VZ+az*dt)*keep
	next, hit := Vec{t.At.X + t.VX*dt, t.At.Z + t.VZ*dt, t.At.F}, false
	for range 3 { // a corner touches two walls
		nx, nz, deep := g.house.pressed(next, melonRadius)
		if deep <= 0 {
			break
		}
		next.X, next.Z = next.X+nx*deep, next.Z+nz*deep
		if v := t.VX*nx + t.VZ*nz; v < 0 {
			hit = hit || v < -melonHurts
			t.VX, t.VZ = t.VX-(1+melonBounce)*v*nx, t.VZ-(1+melonBounce)*v*nz
		}
	}
	if !slices.ContainsFunc(t.Rooms, func(a Area) bool { return a.holds(next) }) || g.house.blocked(next, melonRadius-0.02) {
		t.VX, t.VZ = -t.VX*melonBounce, -t.VZ*melonBounce
	} else {
		t.At = next
	}
	if hit {
		g.all(Event{Kind: "thump", F: t.At.F, X: round2(t.At.X), Z: round2(t.At.Z)})
	}
}

// pressed is which way, and how much, something round has to move to stop touching the solid it is deepest in.
func (h House) pressed(p Vec, r float64) (nx, nz, deep float64) {
	for _, b := range h.Boxes {
		if b.F != p.F || !b.solid() {
			continue
		}
		dx := p.X - math.Max(b.X1, math.Min(p.X, b.X2))
		dz := p.Z - math.Max(b.Z1, math.Min(p.Z, b.Z2))
		if d := math.Hypot(dx, dz); d > 1e-6 && r-d > deep {
			nx, nz, deep = dx/d, dz/d, r-d
		}
	}
	return nx, nz, deep
}

// topple knocks the killer down. thanks goes to whoever did it, if anybody did.
func (g *Game) topple(by *player) {
	k := &g.killer
	k.fall = peelFall
	if by != nil {
		by.toppled++
	}
	g.all(Event{Kind: "trip"})
	g.say("tumble", tripLines)
}

func (g *Game) melonThings() []ThingState {
	t := &g.toys.Melon
	if t.Area == (Area{}) || g.done.done[puzzleMelon] {
		return nil
	}
	return []ThingState{
		{ID: kindMelon, F: t.At.F, X: round2(t.At.X), Z: round2(t.At.Z), N: int(10 * math.Hypot(t.VX, t.VZ))},
		{ID: leanID, F: t.At.F, X: round2(t.LeanX), Z: round2(t.LeanZ)},
	}
}
