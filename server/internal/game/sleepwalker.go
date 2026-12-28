package game

import (
	"fmt"
	"math"
	"slices"
	"strings"
)

// The sleepwalker: a patient walks around the basement in his sleep, always straight ahead, and only turns when he bumps into
// something, always to the right. The group takes him to bed with the doors, which shut by themselves, and with their own
// bodies: whoever stands still is just another wall. Whoever bumps into him on the move wakes him up, and he wants coffee.

const (
	puzzleSleeper = "sleepwalker"

	sleeperSpeed = 0.85
	sleeperWide  = 0.3  // half of him
	sleeperBump  = 0.75 // seconds with the nose against something
	sleeperTouch = 0.62 // meters between him and somebody
	sleeperAwake = 7.0  // seconds of coffee
	sleeperLight = 3    // after waking up this many times, only somebody running wakes him
	standing     = 0.35 // seconds without moving to count as a wall
	doorHeld     = 8.0  // seconds until a door shuts by itself
	doorSense    = 0.95 // it does not shut on anybody closer than this
	doorPull     = 0.6  // he goes through the middle of a door that is this close to his way
	bedReach     = 0.45
	shoulder     = 0.06 // he goes around a corner that only holds him by the shoulder
)

const (
	kindSleeper   = "sleeper"
	kindNightDoor = "night-door"
	nightDoorTall = 2.3
)

var (
	sleeperStart = Vec{6.9, 9.2, -1}
	sleeperBed   = Area{27, 10.2, 29, 10.95} // the gurney of the cold room
)

// nightDoor is a doorway of the basement: its middle, half of its width, and if the wall runs along x.
type nightDoor struct {
	x, z, half float64
	along      bool
}

var nightDoors = []nightDoor{
	{6.15, hallSouth, 0.75, true}, {13, hallSouth, 1, true}, {20.15, hallSouth, 0.75, true}, {28.75, hallSouth, 0.75, true},
	{18, 6.95, 0.75, false}, {wellWest, 12.95, 0.75, false}, {wellEast, 9.2, 0.7, false}, {25.5, 12.25, 0.75, false},
}

func nightDoorID(n int) string { return fmt.Sprintf("night-door-%d", n) }

func isNightDoor(id string) bool { return strings.HasPrefix(id, "night-door-") }

func (d nightDoor) at() Vec { return Vec{d.x, d.z, -1} }

func nightDoorBoxes() []Box {
	var out []Box
	for i, d := range nightDoors {
		const t = 0.05
		b := item(kindNightDoor, d.x-t, d.z-d.half, d.x+t, d.z+d.half, nightDoorTall)
		if d.along {
			b = item(kindNightDoor, d.x-d.half, d.z-t, d.x+d.half, d.z+t, nightDoorTall)
		}
		b.ID = nightDoorID(i)
		out = append(out, b)
	}
	return out
}

func nightDoorObjects() []Object {
	var out []Object
	for i, d := range nightDoors {
		out = append(out, place(-1, nightDoorID(i), kindNightDoor, "a porta de mola", d.x, 1.15, d.z))
	}
	return out
}

// nightDoorsAway is what the plots without a sleepwalker take out of the house.
func nightDoorsAway() []string {
	var out []string
	for i := range nightDoors {
		out = append(out, nightDoorID(i))
	}
	return out
}

// Sleeper is the patient. Way is where he is going: 0 to the north, and one more for each turn to the right.
type Sleeper struct {
	On    bool
	Up    bool // he only gets up when there is somebody in the basement
	At    Vec
	Way   int
	Bump  float64
	Awake float64
	Wakes int
	Doors []float64       // for how long each door stays open
	Still map[int]float64 // for how long each person has been standing still
	Last  map[int]Vec
	Crew  map[int]bool
}

func (d *draw) sleeper() {
	t := &d.toys.Sleeper
	t.On, t.At, t.Way = true, sleeperStart, 1
	t.Doors = make([]float64, len(nightDoors))
	d.thing(slot(-1, sleeperStart.X, 1.1, sleeperStart.Z), kindSleeper, kindSleeper, "o sonâmbulo")
}

// stride is one step to where he is going.
func stride(way int) (x, z float64) {
	switch way % 4 {
	case 0:
		return 0, -1
	case 1:
		return 1, 0
	case 2:
		return 0, 1
	}
	return -1, 0
}

func (t *Sleeper) yaw() float64 { return math.Remainder(-float64(t.Way%4)*math.Pi/2, 2*math.Pi) }

func (g *Game) useNightDoor(p *player, id string) {
	t := &g.toys.Sleeper
	n := int(id[len(id)-1] - '0')
	if !t.On || g.done.done[puzzleSleeper] || t.Doors[n] > 0 {
		return
	}
	p.knows[puzzleSleeper] = true
	t.Crew[p.id] = true
	t.Doors[n] = doorHeld
	at := g.objects[id]
	g.all(Event{Kind: "night-door", Who: p.id, ID: id, F: at.F, X: at.X, Z: at.Z})
	g.swing()
}

// handle is the side of a door that this person can touch.
func (g *Game) handle(p *player, at Vec) Vec {
	for _, d := range nightDoors {
		if d.at() != at {
			continue
		}
		if d.along {
			at.Z += math.Copysign(0.15, p.pos.Z-at.Z)
		} else {
			at.X += math.Copysign(0.15, p.pos.X-at.X)
		}
	}
	return at
}

// useSleeper is somebody trying to talk to him.
func (g *Game) useSleeper(p *player) {
	if g.solvedNote(p, puzzleSleeper) {
		return
	}
	p.knows[puzzleSleeper] = true
	if g.toys.Sleeper.Awake > 0 {
		g.note(p, "sleeper-coffee", "")
		return
	}
	g.note(p, "sleeper-hush", "")
}

// swing opens and shuts the doors of the plan. All of them are open for the killer, and after he is in bed.
func (g *Game) swing() {
	t := &g.toys.Sleeper
	changed := false
	for i, left := range t.Doors {
		id, open := nightDoorID(i), left > 0 || g.done.done[puzzleSleeper] || g.killer.state != resting
		if g.done.open[id] == open {
			continue
		}
		changed = true
		if g.done.open[id] = open; !open {
			delete(g.done.open, id)
			g.stepAside(nightDoors[i])
		}
	}
	if changed {
		// The ways around the house are measured with these doors open, so they do not change.
		g.base = g.scenario.house.without(g.done.open)
		g.refit()
		g.all(g.progress())
	}
}

// stepAside takes whoever lost the connection in a doorway out of it. The door does not wait for them.
func (g *Game) stepAside(d nightDoor) {
	for _, p := range g.players {
		if off := p.pos.X - d.x; p.pos.F == -1 && !p.connected && dist(p.pos, d.at()) < doorSense {
			if d.along {
				p.pos = Vec{d.x, d.z + math.Copysign(0.6, p.pos.Z-d.z), -1}
			} else {
				p.pos = Vec{d.x + math.Copysign(0.6, off), d.z, -1}
			}
		}
	}
}

// doorway tells if there is somebody in a doorway, or the sleepwalker himself.
func (g *Game) doorway(d nightDoor) bool {
	at := d.at()
	return dist(g.toys.Sleeper.At, at) < doorSense || slices.ContainsFunc(g.players, func(p *player) bool {
		return p.connected && p.closet == "" && p.hide == "" && dist(p.pos, at) < doorSense
	})
}

func (g *Game) tickSleeper(dt float64) {
	t := &g.toys.Sleeper
	if !t.On {
		return
	}
	if g.done.done[puzzleSleeper] {
		g.swing()
		return
	}
	for i := range t.Doors {
		if t.Doors[i] -= dt; t.Doors[i] <= 0 {
			if t.Doors[i] = 0; g.doorway(nightDoors[i]) && g.done.open[nightDoorID(i)] {
				t.Doors[i] = 0.4
			}
		}
	}
	for _, p := range g.players {
		// A trembling thumb is not a step.
		if last, ok := t.Last[p.id]; ok && dist(last, p.pos) < 0.02 {
			t.Still[p.id] += dt
		} else {
			t.Still[p.id], t.Last[p.id] = 0, p.pos
		}
	}
	g.swing()
	if g.killer.state != resting {
		return // even asleep, he does not move with that one around
	}
	if !t.Up {
		if !g.canSolve(puzzleSleeper) || !slices.ContainsFunc(g.players, func(p *player) bool { return p.free() && p.pos.F == -1 }) {
			return
		}
		t.Up = true
	}
	switch {
	case t.Awake > 0:
		if t.Awake -= dt; t.Awake <= 0 {
			t.Awake, t.At, t.Way, t.Bump = 0, sleeperStart, 1, 0
		}
	case t.Bump > 0:
		if t.Bump -= dt; t.Bump <= 0 {
			t.Bump = 0
			t.Way = (t.Way + 1) % 4
		}
	default:
		g.sleepwalk(dt)
	}
	g.laySleeper()
}

func (g *Game) sleepwalk(dt float64) {
	t := &g.toys.Sleeper
	dx, dz := stride(t.Way)
	next := Vec{t.At.X + dx*sleeperSpeed*dt, t.At.Z + dz*sleeperSpeed*dt, -1}
	// An open door pulls him to its middle, so nobody has to be exact.
	for i, d := range nightDoors {
		if !g.done.open[nightDoorID(i)] || d.along == (dx != 0) {
			continue
		}
		off, away := d.x-t.At.X, (d.z-t.At.Z)*dz
		if !d.along {
			off, away = d.z-t.At.Z, (d.x-t.At.X)*dx
		}
		if away < -0.4 || away > 1.6 || math.Abs(off) > doorPull+d.half-sleeperWide-0.4 {
			continue
		}
		step := math.Max(-0.6*dt, math.Min(0.6*dt, off))
		if d.along {
			next.X += step
		} else {
			next.Z += step
		}
	}
	for _, p := range g.players {
		if !p.free() || p.pos.F != -1 {
			continue
		}
		rx, rz := p.pos.X-next.X, p.pos.Z-next.Z
		away := math.Hypot(rx, rz)
		if away > sleeperTouch {
			continue
		}
		if t.Still[p.id] < standing && (t.Wakes < sleeperLight || p.run) {
			g.wake(p)
			return
		}
		if front := rx*dx + rz*dz; front > 0.2 && math.Abs(rx*dz-rz*dx) < 0.5 {
			t.Crew[p.id] = true
			g.bumped(p.id)
			return
		}
	}
	for _, s := range g.house.Stairs {
		if s.holds(next) {
			g.sleeperGone()
			return
		}
	}
	if g.house.blocked(next, sleeperWide) {
		for _, side := range []float64{-shoulder, shoulder} {
			if v := (Vec{next.X + dz*side, next.Z + dx*side, -1}); !g.house.blocked(v, sleeperWide) {
				t.At = v
				return
			}
		}
		if a := sleeperBed; next.X > a.X1-bedReach && next.X < a.X2+bedReach && next.Z > a.Z1-bedReach && next.Z < a.Z2+bedReach {
			g.toBed()
			return
		}
		g.bumped(0)
		return
	}
	t.At = next
}

// bumped is him with the nose against something. Who is the person that was in the way, if it was one.
func (g *Game) bumped(who int) {
	t := &g.toys.Sleeper
	t.Bump = sleeperBump
	g.all(Event{Kind: "sleeper-bump", Who: who, F: -1, X: round2(t.At.X), Z: round2(t.At.Z)})
}

func (g *Game) wake(p *player) {
	t := &g.toys.Sleeper
	t.Awake = sleeperAwake
	t.Wakes++
	p.mess++
	g.done.idle = 0
	g.all(Event{Kind: "sleeper-awake", Who: p.id, F: -1, X: round2(t.At.X), Z: round2(t.At.Z)})
}

// sleeperGone is him going up the stairs and out of the building.
func (g *Game) sleeperGone() {
	t := &g.toys.Sleeper
	t.Awake = sleeperAwake
	g.all(Event{Kind: "sleeper-out", F: -1, X: round2(t.At.X), Z: round2(t.At.Z)})
}

func (g *Game) toBed() {
	t := &g.toys.Sleeper
	t.At, t.Bump = Vec{(sleeperBed.X1 + sleeperBed.X2) / 2, (sleeperBed.Z1 + sleeperBed.Z2) / 2, -1}, 0
	g.laySleeper()
	var first *player
	for _, p := range g.players {
		if p.connected && (first == nil || t.Crew[p.id] && !t.Crew[first.id]) {
			first = p
		}
	}
	g.solve(puzzleSleeper, g.team(first, t.Crew)...)
	g.swing()
}

func (g *Game) laySleeper() {
	if o, ok := g.objects[kindSleeper]; ok {
		o.X, o.Z = g.toys.Sleeper.At.X, g.toys.Sleeper.At.Z
		g.objects[kindSleeper] = o
	}
}

// sleeperThings is where he is. N is 1 with the nose against something, 2 with the coffee, 3 before he gets up and 4 in bed.
func (g *Game) sleeperThings() []ThingState {
	t := &g.toys.Sleeper
	if !t.On {
		return nil
	}
	n := 0
	switch {
	case g.done.done[puzzleSleeper]:
		n = 4
	case t.Awake > 0:
		n = 2
	case !t.Up:
		n = 3
	case t.Bump > 0:
		n = 1
	}
	return []ThingState{{ID: kindSleeper, F: -1, X: round2(t.At.X), Z: round2(t.At.Z), Yaw: round2(t.yaw()), N: n}}
}
