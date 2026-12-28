package game

import (
	"math"
	"slices"
)

// The lift: it takes several people at once, but it is slow, noisy and complains about the weight.
// In a blackout it stops at the nearest level, opens its door and only works again with the lights on.

const (
	liftDoor  = 0.9 // seconds to close the door
	liftFloor = 3.0 // seconds per level
	liftMax   = 4   // people
	liftWait  = 4.0 // how long it stays still before it answers another call
	doorway   = 0.4 // half the width of the opening where nobody can be when the door closes
	kindGate  = "elevator-door"
)

// Shaft is the well: the car takes up the same rectangle at every level.
type Shaft struct {
	X1, Z1, X2, Z2 float64
	Needs          map[int]string // the stairs door that has to be open for it to go to a level
}

func (s Shaft) holds(p Vec) bool { return p.X > s.X1 && p.X < s.X2 && p.Z > s.Z1 && p.Z < s.Z2 }

type Lift struct {
	At     int
	To     int
	Moving bool
	Left   float64 // until the next level
	Rest   float64 // how long it has been still
	Calls  []int
}

func (g *Game) aboard(p Vec) bool {
	return g.scenario.lift != nil && p.F == g.toys.Lift.At && g.scenario.lift.holds(p)
}

func (g *Game) useLift(p *player, floor int) {
	t := &g.toys.Lift
	switch {
	case g.killer.state != resting:
		g.note(p, "elevator-blackout", "")
	case g.aboard(p.pos) && !t.Moving:
		names := make([]string, 0, len(g.house.Floors))
		for _, f := range g.floors() {
			names = append(names, f.Name)
		}
		g.to(p.id, Open{Kind: kindLift, Names: names, Size: g.floors()[0].F})
	case !t.Moving && t.At == floor:
		g.note(p, "elevator-here", "")
	case slices.Contains(t.Calls, floor) || t.Moving && t.To == floor:
		g.note(p, "elevator-coming", "")
	default:
		t.Calls = append(t.Calls, floor)
		g.all(Event{Kind: "call", Who: p.id, F: floor})
	}
}

// floors are the levels, from the bottom up.
func (g *Game) floors() []Floor {
	list := slices.Clone(g.house.Floors)
	slices.SortFunc(list, func(a, b Floor) int { return a.F - b.F })
	return list
}

func (g *Game) ride(p *player, floor int) {
	t := &g.toys.Lift
	if !g.aboard(p.pos) || !p.free() || t.Moving || floor == t.At || !slices.ContainsFunc(g.house.Floors, func(f Floor) bool { return f.F == floor }) {
		return
	}
	if g.killer.state != resting {
		g.note(p, "elevator-blackout", "")
		return
	}
	if need := g.scenario.lift.Needs[floor]; need != "" && !g.done.open[need] {
		g.note(p, "elevator-locked", "")
		return
	}
	if len(g.riders()) > liftMax {
		g.all(Event{Kind: "overweight", F: t.At})
		return
	}
	if who := g.doorstop(); who != nil {
		g.all(Event{Kind: "doorstop", Who: who.id, F: t.At})
		return
	}
	g.sendLift(floor)
}

// doorstop is whoever stands right in the doorway, because the door does not close on anybody.
func (g *Game) doorstop() *player {
	s := g.scenario.lift
	for _, p := range g.players {
		if p.pos.F == g.toys.Lift.At && p.hide == "" && p.closet == "" && p.pos.X > s.X1 && p.pos.X < s.X2 && math.Abs(p.pos.Z-s.Z2-halfWall/2) < doorway {
			return p
		}
	}
	return nil
}

func (g *Game) riders() []*player {
	var list []*player
	for _, p := range g.players {
		if p.hide == "" && p.closet == "" && g.aboard(p.pos) {
			list = append(list, p)
		}
	}
	return list
}

func (g *Game) sendLift(floor int) {
	t := &g.toys.Lift
	t.To, t.Moving, t.Left, t.Rest = floor, true, liftDoor+liftFloor, 0
	t.Calls = slices.DeleteFunc(t.Calls, func(f int) bool { return f == floor })
	g.refit()
	g.all(Event{Kind: "lift", F: t.At, Turn: floor})
}

func (g *Game) runLift(dt float64) {
	t := &g.toys.Lift
	if g.scenario.lift == nil {
		return
	}
	if !t.Moving {
		if t.Rest += dt; t.Rest > liftWait && len(t.Calls) > 0 && g.killer.state == resting {
			if g.doorstop() != nil {
				t.Rest = 0
				return
			}
			next := t.Calls[0]
			t.Calls = t.Calls[1:]
			if next != t.At {
				g.sendLift(next)
			}
		}
		return
	}
	if t.Left -= dt; t.Left > 0 {
		return
	}
	riders, step := g.riders(), 1
	if t.To < t.At {
		step = -1
	}
	load := g.toys.Load.On && g.aboard(g.toys.Load.At)
	t.At += step
	for _, p := range riders {
		p.pos.F = t.At
		g.fix(p)
	}
	if load {
		g.toys.Load.At.F = t.At
		g.layLoad()
	}
	if t.At != t.To {
		t.Left = liftFloor
		return
	}
	t.Moving, t.Rest = false, 0
	g.refit()
	g.all(Event{Kind: "ding", F: t.At})
}

// cutLift stops the lift at the next level when the lights fail.
func (g *Game) cutLift() {
	t := &g.toys.Lift
	if g.scenario.lift == nil {
		return
	}
	t.Calls = nil
	if t.Moving {
		if t.To > t.At {
			t.To = t.At + 1
		} else {
			t.To = t.At - 1
		}
		t.Left = min(t.Left, 0.8)
	}
}

// refit opens the lift door only at the level where it is standing.
func (g *Game) refit() {
	g.house = g.base
	if g.scenario.lift == nil {
		return
	}
	t := g.toys.Lift
	boxes := make([]Box, 0, len(g.base.Boxes))
	for _, b := range g.base.Boxes {
		if b.Kind != kindGate || t.Moving || b.F != t.At {
			boxes = append(boxes, b)
		}
	}
	g.house.Boxes = boxes
}
