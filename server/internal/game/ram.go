package game

import (
	"fmt"
	"math"
)

// The ram: the basement door has been stuck since 1994, and a gurney does the job of a battering ram. Somebody lies down on
// it, to give it weight, somebody else pushes, and the rest take out of the lane what always rolls back into it. It only
// counts at a run. Hitting something halfway throws whoever was lying down. When the door gives in, the gurney goes on,
// down the stairs, with the patient on top.

const (
	puzzleRam = "ram"
	ramExit   = "door-basement"

	ramLane  = 10.92 // the gurney only rolls along x, at this z
	ramFace  = 14.7  // the face of the door
	ramStart = 27.5
	ramFoot  = 9.15 // where it ends, at the bottom of the stairs
	ramHalf  = 1.0  // from the middle of the gurney to one of its ends
	ramWide  = 0.6  // how far to the side a person still touches it: whoever stands beside it is at 0.68, and does not push

	ramSpring = 14.0 // meters per second squared, for each meter that somebody leans into it
	ramDeep   = 0.5
	ramArm    = 0.35 // from the middle of a person to the gurney
	ramDrag   = 0.12 // per second
	ramSlope  = 0.5  // the floor is crooked, and it rolls back by itself
	ramBack   = 1.8
	ramRun    = 4.8 // as fast as somebody running can get it
	ramWalk   = 2.3
	ramSpeed  = 3.2 // a walk does not break a door
	ramFalls  = 1.5 // hitting something slower than this only stops it
	ramKnock  = 2.2 // and faster than this it knocks down whoever is in front
	ramHits   = 2
	ramCrew   = 4.0 // seconds in which somebody who pushed still counts as crew
	ramDive   = 3.0 // meters per second down the stairs

	clutterHalf = 0.35
	clutterSide = 1.15 // how far to the side it is pushed
	clutterFrom = 18.2
	clutterTo   = 24.6
)

const (
	kindRam     = "ram"
	kindClutter = "clutter"
)

// Ram is the gurney. V is negative on the way to the door.
type Ram struct {
	On      bool
	X, V    float64
	Rider   int
	Dents   int
	Clutter []Clutter
	Crew    map[int]float64 // who has just pushed
	Grudge  map[int]float64 // who it has just run over
	Told    float64         // until it complains again about a weak hit
	Diving  bool
	Landed  bool
}

// Clutter is something in the way: in the middle of the lane when Side is 0, and pushed to one side for Left seconds.
type Clutter struct {
	ID   string
	X    float64
	Side float64
	Left float64
}

func (d *draw) ram() {
	t := &d.toys.Ram
	t.On, t.X = true, ramStart
	n := min(4, max(2, d.people))
	gap := (clutterTo - clutterFrom) / float64(n)
	for i := range n {
		c := Clutter{ID: fmt.Sprintf("clutter-%d", i), X: clutterFrom + gap*(float64(i)+0.3+0.4*d.r.Float64())}
		t.Clutter = append(t.Clutter, c)
		d.thing(slot(0, c.X, 0.5, ramLane), c.ID, kindClutter, clutterNames[i])
	}
}

var clutterNames = []string{"o soro", "o balde", "a cadeira de rodas", "a planta"}

// clear is how long something stays out of the way. The more people there are to do it, the less.
func (g *Game) clearTime() float64 { return max(10, 26-3*float64(g.Connected())) }

func (g *Game) riding(p *player) bool { return p.id == g.toys.Ram.Rider && p.id != 0 }

func (g *Game) useRam(p *player) {
	t := &g.toys.Ram
	switch {
	case g.riding(p):
		g.getOff()
	case g.solvedNote(p, puzzleRam):
	case t.Rider != 0:
		if q := g.player(t.Rider); q != nil {
			g.note(p, "ram-taken", q.name)
		}
	case g.killer.state != resting:
		g.note(p, "ram-dark", "")
	case p.busy():
		g.note(p, "maos-cheias", "")
	default:
		t.Rider = p.id
		p.pos, p.run, p.fall = Vec{t.X, ramLane, 0}, false, false
		p.knows[puzzleRam] = true
		g.done.idle = 0
		g.all(Event{Kind: "ram-on", Who: p.id})
	}
}

// getOff puts whoever was lying down back on their feet, beside the gurney.
func (g *Game) getOff() {
	t := &g.toys.Ram
	p := g.player(t.Rider)
	t.Rider = 0
	if p == nil {
		return
	}
	for _, at := range []Vec{{p.pos.X, ramLane + 0.85, p.pos.F}, {p.pos.X, ramLane - 0.85, p.pos.F}, {p.pos.X + 1.5, ramLane, p.pos.F}, {p.pos.X - 1.5, ramLane, p.pos.F}} {
		if !g.house.blocked(at, bodyWidth) {
			p.pos = at
			break
		}
	}
	g.fix(p)
}

func (g *Game) useClutter(p *player, id string) {
	t := &g.toys.Ram
	if g.solvedNote(p, puzzleRam) {
		return
	}
	for i := range t.Clutter {
		if c := &t.Clutter[i]; c.ID == id && c.Side == 0 {
			c.Side, c.Left = 1, g.clearTime()
			if p.pos.Z > ramLane {
				c.Side = -1
			}
			p.knows[puzzleRam] = true
			g.done.idle = 0
			g.all(Event{Kind: "clutter", Who: p.id, ID: id, X: round2(c.X), Z: ramLane})
		}
	}
	g.layRam()
}

func (g *Game) tickRam(dt float64) {
	t := &g.toys.Ram
	switch {
	case !t.On:
		return
	case t.Diving:
		g.dive(dt)
		return
	case g.done.done[puzzleRam]:
		return
	}
	for _, m := range []map[int]float64{t.Crew, t.Grudge} {
		for id := range m {
			if m[id] -= dt; m[id] <= 0 {
				delete(m, id)
			}
		}
	}
	t.Told = math.Max(0, t.Told-dt)
	if p := g.player(t.Rider); t.Rider != 0 && (p == nil || !p.free()) {
		t.Rider = 0
	} else if t.Rider != 0 && g.killer.state != resting {
		g.getOff()
	}
	for i := range t.Clutter {
		if c := &t.Clutter[i]; c.Side != 0 {
			c.Left -= dt
			if c.Left <= 0 && math.Abs(c.X-t.X) > ramHalf+clutterHalf+0.3 { // not under the gurney
				c.Side, c.Left = 0, 0
				g.all(Event{Kind: "clutter-back", ID: c.ID, X: round2(c.X), Z: ramLane})
			}
		}
	}
	g.pushRam(dt)
	if p := g.player(t.Rider); p != nil {
		p.pos = Vec{t.X, ramLane, 0}
	}
	g.layRam()
}

// lean is how much the group pushes the gurney to the door and away from it, and how fast it can go like this.
func (g *Game) lean() (to, from, top float64) {
	t := &g.toys.Ram
	for _, p := range g.players {
		if !p.free() || p.fall || p.pos.F != 0 || g.riding(p) || math.Abs(p.pos.Z-ramLane) > ramWide {
			continue
		}
		deep := math.Min(ramDeep, ramHalf+ramArm-math.Abs(p.pos.X-t.X))
		switch {
		case deep <= 0:
		case p.pos.X > t.X:
			to += deep
			if t.Crew[p.id] = ramCrew; p.run {
				top = ramRun
			}
		case t.V < -ramKnock && t.Grudge[p.id] == 0:
			t.Grudge[p.id] = 5
			p.mess++
			g.all(Event{Kind: "ram-over", Who: p.id, X: round2(p.pos.X), Z: round2(p.pos.Z)})
		default:
			from += deep
		}
	}
	return min(to, 1.6*ramDeep), min(from, ramDeep), max(top, ramWalk)
}

func (g *Game) pushRam(dt float64) {
	t := &g.toys.Ram
	to, from, top := g.lean()
	switch {
	case to > 0: // who pushes to the door always wins, or one person could hold everybody
		t.V = math.Min(t.V, math.Max(-top, t.V-ramSpring*to*dt))
	case from > 0:
		t.V += ramSpring * from * dt
	case t.V > -ramFalls: // a good shove goes all the way
		t.V += ramSlope * dt
	}
	t.V = math.Min(ramBack, t.V*(1-ramDrag*dt))
	was := t.X
	t.X = math.Min(ramStart, t.X+t.V*dt)
	if t.X == ramStart {
		t.V = math.Min(0, t.V)
	}
	for i := range t.Clutter {
		c := &t.Clutter[i]
		if c.Side != 0 {
			continue
		}
		front, back := ramHalf+clutterHalf+c.X, c.X-ramHalf-clutterHalf
		switch {
		case t.V < 0 && was >= front && t.X < front:
			t.X = front
			g.crash(c)
			return
		case t.V > 0 && was <= back && t.X > back: // on its way back it pushes things aside, and they come right back
			c.Side, c.Left = 1, 1
		}
	}
	if t.X <= ramFace+ramHalf {
		t.X = ramFace + ramHalf
		g.hitDoor()
	}
}

// crash is the gurney against something that was in the way.
func (g *Game) crash(c *Clutter) {
	t := &g.toys.Ram
	speed := -t.V
	t.V = 0
	if speed < ramFalls {
		return
	}
	t.V = speed * 0.3
	c.Side, c.Left = 1, g.clearTime()/2
	thrown := t.Rider
	if p := g.player(thrown); p != nil {
		t.Rider = 0
		p.mess++
		p.pos = Vec{c.X - 0.9, ramLane, 0}
		g.fix(p)
	}
	g.all(Event{Kind: "ram-crash", Who: thrown, ID: c.ID, X: round2(c.X), Z: ramLane})
}

func (g *Game) hitDoor() {
	t := &g.toys.Ram
	speed := -t.V
	t.V = speed * 0.35
	rider := g.player(t.Rider)
	switch {
	case speed < 0.6:
		t.V = 0
	case rider == nil || speed < ramSpeed:
		why := "slow"
		if rider == nil {
			why = "empty"
		}
		if t.Told == 0 {
			t.Told = 4
			g.all(Event{Kind: "ram-weak", Text: why, X: ramFace, Z: ramLane})
		}
	default:
		t.Dents++
		g.done.idle = 0
		g.all(Event{Kind: "ram-hit", Who: rider.id, Turn: t.Dents, X: ramFace, Z: ramLane})
		if t.Dents < ramHits {
			g.news()
			return
		}
		actors := []*player{rider}
		for _, p := range g.players {
			if t.Crew[p.id] > 0 && p != rider {
				actors = append(actors, p)
			}
		}
		t.Diving, t.V = true, 0
		g.done.open[ramExit] = true
		g.rebuild()
		g.all(Event{Kind: "door", ID: ramExit, Who: rider.id})
		g.solve(puzzleRam, actors...)
	}
}

// dive takes the gurney, and whoever is on it, down the stairs behind the door.
func (g *Game) dive(dt float64) {
	t := &g.toys.Ram
	t.X -= ramDive * dt
	p := g.player(t.Rider)
	if p != nil && !p.free() {
		t.Rider, p = 0, nil
	}
	at := g.house.settle(Vec{t.X, ramLane, g.objects[kindRam].F})
	if p != nil {
		p.pos = at
	}
	if t.X <= ramFoot+0.6 {
		t.X, t.Diving, t.Landed, t.Rider = ramFoot, false, true, 0
		at = Vec{ramFoot, ramLane, -1}
		if p != nil {
			p.pos = Vec{ramFoot + 0.15, ramLane - 0.9, -1}
			g.fix(p)
			g.all(Event{Kind: "ram-landed", Who: p.id, F: -1, X: p.pos.X, Z: p.pos.Z})
		}
	}
	g.place(kindRam, at)
}

// place moves an object to where it is now.
func (g *Game) place(id string, at Vec) {
	if o, ok := g.objects[id]; ok {
		o.F, o.X, o.Z = at.F, at.X, at.Z
		g.objects[id] = o
	}
}

// layRam puts the gurney and what is in its way where they are now.
func (g *Game) layRam() {
	t := &g.toys.Ram
	if !t.On {
		return
	}
	at := Vec{t.X, ramLane, 0}
	if t.Landed {
		at.F = -1
	} else if t.Diving {
		at = g.house.settle(Vec{t.X, ramLane, 0})
	}
	g.place(kindRam, at)
	for _, c := range t.Clutter {
		g.place(c.ID, Vec{c.X, ramLane + c.Side*clutterSide, 0})
	}
}

func (g *Game) ramThings() []ThingState {
	t := &g.toys.Ram
	if !t.On {
		return nil
	}
	o := g.objects[kindRam]
	ram := ThingState{ID: kindRam, F: o.F, X: round2(o.X), Z: ramLane, N: t.Rider}
	if t.Landed {
		ram.Yaw = 1.5
	}
	list := []ThingState{ram}
	for _, c := range t.Clutter {
		list = append(list, ThingState{ID: c.ID, X: round2(c.X), Z: round2(ramLane + c.Side*clutterSide), Yaw: c.Side * 0.9})
	}
	return list
}
