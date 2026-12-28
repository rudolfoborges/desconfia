package game

import "testing"

// enter puts the person in the lift car, at their own level.
func enter(g *Game, id int) {
	s := g.scenario.lift
	g.player(id).pos = Vec{(s.X1 + s.X2) / 2, s.Z1 + 0.8, g.toys.Lift.At}
}

func newHotel(t *testing.T, people int) *Game {
	g := newPlay(t, hotel, "checkout", people, 1)
	g.killer.timer = 900
	return g
}

func TestLiftCarriesPeople(t *testing.T) {
	g := newHotel(t, 3)
	gate := func(f int) bool {
		for _, b := range g.house.Boxes {
			if b.Kind == kindGate && b.F == f {
				return true
			}
		}
		return false
	}
	if gate(0) || !gate(1) || !gate(2) || !gate(-1) {
		t.Fatal("the lift should start open on the ground floor, and only there")
	}
	enter(g, 1)
	enter(g, 2)
	g.Handle(1, Action{Kind: "use", ID: "elevator-car-0"})
	if !has(g, func(to int, o Open) bool { return to == 1 && o.Kind == kindLift && len(o.Names) == 4 && o.Size == -1 }) {
		t.Fatal("the panel should list the levels")
	}
	g.Handle(1, Action{Kind: "ride", Turn: -1})
	if g.toys.Lift.Moving || !has(g, func(to int, n Note) bool { return n.ID == "elevator-locked" }) {
		t.Fatal("went down to the service floor with the door locked")
	}
	g.Handle(1, Action{Kind: "ride", Turn: 2})
	if !g.toys.Lift.Moving || !gate(0) {
		t.Fatal("should close the door and go up")
	}
	ticks(g, liftDoor+liftFloor+0.2)
	if g.player(1).pos.F != 1 || g.player(2).pos.F != 1 || !gate(1) {
		t.Fatal("halfway, both should be passing the first floor, with the door closed")
	}
	ticks(g, liftFloor)
	if g.player(1).pos.F != 2 || g.player(3).pos.F != 0 || gate(2) || !has(g, event("ding")) {
		t.Fatal("should reach the second floor and open")
	}

	// Whoever stayed below calls it, and it comes.
	use(g, 3, "elevator-0")
	enter(g, 1)
	g.player(1).pos.Z = 3.4 // left
	g.player(2).pos = Vec{11.2, 2.5, 2}
	ticks(g, liftWait+1)
	if g.toys.Lift.Moving {
		t.Fatal("closed the door on somebody")
	}
	g.player(2).pos.Z = 3.4
	ticks(g, liftWait+liftDoor+2*liftFloor+0.5)
	if g.toys.Lift.At != 0 || g.toys.Lift.Moving || g.player(1).pos.F != 2 {
		t.Fatal("should answer the call, empty")
	}
}

func TestLiftHatesACrowd(t *testing.T) {
	g := newHotel(t, 6)
	for i := range 5 {
		enter(g, i+1)
	}
	g.Handle(1, Action{Kind: "ride", Turn: 1})
	if g.toys.Lift.Moving || !has(g, event("overweight")) {
		t.Fatal("went up with five people")
	}
}

// In a blackout it opens at the next level and only works again with the lights on.
func TestLiftStopsInTheDark(t *testing.T) {
	g := newHotel(t, 3)
	enter(g, 1)
	g.Handle(1, Action{Kind: "ride", Turn: 2})
	ticks(g, 1)
	g.killer.timer = dt / 2
	ticks(g, 1.5)
	if g.killer.state == resting || g.toys.Lift.Moving || g.toys.Lift.At != 1 || g.player(1).pos.F != 1 {
		t.Fatalf("should stop open on the first floor: %+v", g.toys.Lift)
	}
	g.Handle(1, Action{Kind: "ride", Turn: 2})
	if g.toys.Lift.Moving {
		t.Fatal("moved without power")
	}
}
