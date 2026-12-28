package game

import (
	"math"
	"testing"
)

// drop makes the person take a peel and leave it somewhere, already far from it.
func drop(g *Game, id int, fruit string, at Vec) {
	put(g, id, fruit)
	g.Handle(id, Action{Kind: "use", ID: fruit})
	g.Handle(id, Action{Kind: "drop"})
	c := &g.peels[len(g.peels)-1]
	c.At, c.Fresh = at, false
}

// walk goes to a point in steps that the server accepts.
func walk(g *Game, p *player, to Vec) {
	for flat(p.pos, to) > 0.01 {
		d := flat(p.pos, to)
		step := math.Min(d, 0.2)
		p.budget = 1
		g.Handle(p.id, Action{Kind: "move", X: p.pos.X + (to.X-p.pos.X)/d*step, Z: p.pos.Z + (to.Z-p.pos.Z)/d*step, Yaw: heading(p.pos, to)})
	}
}

func TestPeelDropsWhoStepsOnIt(t *testing.T) {
	g := newTestGame(t, 2)
	ana, bia := g.player(1), g.player(2)
	slipped := func(who int) bool {
		return has(g, func(_ int, e Event) bool { return e.Kind == "slip" && e.Who == who })
	}

	if g.Handle(1, Action{Kind: "drop"}); len(g.peels) != 0 {
		t.Fatal("dropped a peel they did not have")
	}
	put(g, 1, "fruit-bowl-dinner")
	g.Handle(1, Action{Kind: "use", ID: "fruit-bowl-dinner"})
	if !g.State().Players[0].Peel {
		t.Fatal("the peel should show in the hand")
	}
	ana.pos, ana.yaw = Vec{6, 11.4, 0}, -math.Pi/2 // in the corridor, facing east
	g.Handle(1, Action{Kind: "drop"})
	if len(g.State().Peels) != 1 || g.State().Players[0].Peel {
		t.Fatal("the peel should go from the hand to the floor")
	}
	if walk(g, ana, Vec{6.8, 11.4, 0}); slipped(1) {
		t.Fatal("slipped on the peel they had just dropped")
	}
	bia.pos = Vec{9, 11.4, 0}
	if walk(g, bia, Vec{5, 11.4, 0}); !slipped(2) || len(g.peels) != 0 {
		t.Fatal("they should slip, and the peel should vanish")
	}
	if ana.tricks != 1 || ana.toppled != 0 || ana.open() != 0 {
		t.Fatalf("tripping a friend earns a title, not points: %+v", ana.stats)
	}
}

func TestOwnPeelWorksLater(t *testing.T) {
	g := newTestGame(t, 2)
	ana := g.player(1)
	put(g, 1, "fruit-bowl-kitchen")
	g.Handle(1, Action{Kind: "use", ID: "fruit-bowl-kitchen"})
	ana.pos, ana.yaw = Vec{6, 11.4, 0}, -math.Pi/2
	g.Handle(1, Action{Kind: "drop"})
	walk(g, ana, Vec{4, 11.4, 0})
	g.Drain()
	walk(g, ana, Vec{8, 11.4, 0})
	if !has(g, func(_ int, e Event) bool { return e.Kind == "slip" && e.Who == 1 }) || ana.tricks != 0 {
		t.Fatal("whoever comes back should slip on their own peel, without a title for it")
	}
}

func TestOnePeelEach(t *testing.T) {
	g := newTestGame(t, 2)
	drop(g, 1, "fruit-bowl-dinner", Vec{6, 11.4, 0})
	drop(g, 2, "fruit-bowl-dinner", Vec{8, 11.4, 0})
	put(g, 1, "fruit-bowl-general")
	g.Handle(1, Action{Kind: "use", ID: "fruit-bowl-general"})
	if len(g.peels) != 1 || g.peels[0].Owner != 2 {
		t.Fatalf("taking another should only pick up the first one: %+v", g.peels)
	}
	g.Drain()
	g.Handle(1, Action{Kind: "use", ID: "fruit-bowl-general"})
	if !has(g, func(_ int, n Note) bool { return n.ID == "peel-in-hand" }) {
		t.Fatal("took two peels")
	}
}

func TestPeelDropsTheKiller(t *testing.T) {
	g := newTestGame(t, 2)
	runUntil(t, g, 200, func() bool { return g.killer.state == walking })
	k := &g.killer
	for _, p := range g.players {
		p.pos = Vec{23, 18.8, 0}
	}
	a, b := k.pos, k.route.Path[1]
	drop(g, 1, "fruit-bowl-dinner", Vec{a.X + (b.X-a.X)*0.6, a.Z + (b.Z-a.Z)*0.6, a.F})
	runUntil(t, g, 10, func() bool { return k.fall > 0 })
	if !k.blind() || len(g.peels) != 0 || g.player(1).toppled != 1 || (stats{toppled: 1}).open() != 20 {
		t.Fatalf("tripping the killer is worth 20 points: %+v", g.player(1).stats)
	}
	runUntil(t, g, 120, func() bool { return k.state == resting })
}
