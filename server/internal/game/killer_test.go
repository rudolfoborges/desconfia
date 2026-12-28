package game

import (
	"math"
	"math/rand/v2"
	"strings"
	"testing"
)

func TestOneHidingPlaceShort(t *testing.T) {
	for people := 2; people <= MaxPlayers; people++ {
		g := newTestGame(t, people)
		seen := map[string]int{}
		last := map[string]bool{}
		for range 12 {
			g.drawHides()
			if len(g.hides) != people-1 {
				t.Fatalf("%d hiding places for %d people", len(g.hides), people)
			}
			now := map[string]bool{}
			for _, id := range g.hides {
				if now[id] || g.objects[id].Kind != kindHide {
					t.Fatalf("repeated or strange hiding place: %q", id)
				}
				if last[id] {
					t.Fatalf("%q counted twice in a row", id)
				}
				now[id] = true
				seen[id]++
			}
			last = now
		}
		if len(seen) < people {
			t.Fatalf("with %d people, only %d hiding places took turns", people, len(seen))
		}
	}
}

func TestHidesAreMostlyFarFromTheKiller(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		surprises := 0
		for _, r := range s.routes {
			g := newTestGame(t, 3)
			for door := range s.Plots[0].doors {
				g.done.open[door] = true
			}
			g.rebuild()
			g.killer.route = r
			away, near := 0, 0
			for range 300 {
				g.drawHides()
				for _, id := range g.hides {
					if g.nearEntry(id) {
						near++
					} else {
						away++
					}
				}
			}
			if share := float64(away) / float64(away+near); share < 0.65 {
				t.Errorf("route %s: only %.0f%% of the hiding places are far from the killer", r.ID, share*100)
			}
			surprises += near
		}
		if surprises == 0 {
			t.Error("the hiding places are always far from the killer, and the group would learn it by heart")
		}
	})
}

func TestHidingRules(t *testing.T) {
	g := newTestGame(t, 3)
	ana, bia := g.player(1), g.player(2)
	try := func(id int, object string) {
		put(g, id, object)
		g.Handle(id, Action{Kind: "use", ID: object})
	}
	said := func(id string) bool { return has(g, func(_ int, n Note) bool { return n.ID == id }) }

	if try(1, "sofa"); ana.hide != "" || !said("hide-early") {
		t.Fatal("hid with the lights on")
	}
	g.killer.state, g.hides = warning, []string{"sofa"}
	if try(1, "drape"); ana.hide != "" || !said("hideout-closed") {
		t.Fatal("used a hiding place that does not count in this blackout")
	}
	if try(1, "sofa"); ana.hide != "sofa" {
		t.Fatal("should fit in the sofa")
	}
	if try(2, "sofa"); bia.hide != "" || !said("busy") {
		t.Fatal("more than one person fit in the hiding place")
	}
}

func TestLockedPeopleKeepTheHideCount(t *testing.T) {
	g := newTestGame(t, 3)
	g.lock(g.player(1))
	g.drawHides()
	if len(g.hides) != 2 {
		t.Fatalf("%d hiding places with 3 people in the room", len(g.hides))
	}
}

func TestKillerSight(t *testing.T) {
	h := mansion.house
	k := killer{pos: Vec{3, 11.4, 0}, yaw: -math.Pi / 2} // in the corridor, facing east
	for name, c := range map[string]struct {
		at   Vec
		want bool
	}{
		"in front":                                 {Vec{8, 11.4, 0}, true},
		"too far away":                             {Vec{10.6, 11.4, 0}, false},
		"behind his back":                          {Vec{1, 11.4, 0}, false},
		"right behind his back":                    {Vec{2.2, 11.4, 0}, true},
		"behind the wall":                          {Vec{7.5, 14.5, 0}, false},
		"upstairs":                                 {Vec{6, 11.4, 1}, false},
		"in the corner of his eye":                 {Vec{5, 12.6, 0}, true},
		"out of the corner of his eye":             {Vec{3.4, 12.8, 0}, false},
		"right next to him, but in the other room": {Vec{2.5, 13.4, 0}, false},
	} {
		if got := k.notices(h, c.at); got != c.want {
			t.Errorf("%s: viu = %v", name, got)
		}
	}
	// On the stairs, whoever is below and whoever is above see each other.
	k = killer{pos: Vec{12.6, 1, 1}, yaw: math.Pi / 2}
	if !k.notices(h, Vec{8.5, 1, 0}) {
		t.Error("did not see somebody going up the stairs")
	}
	if k.notices(h, Vec{6.6, 1, 0}) {
		t.Error("saw the lower level with nobody on the stairs")
	}
}

func TestSeenIsCaught(t *testing.T) {
	g := newTestGame(t, 3)
	runUntil(t, g, 200, func() bool { return g.killer.state == walking })
	hidden, unseen, seen := g.player(1), g.player(2), g.player(3)
	hidden.hide = "sofa"
	unseen.pos = Vec{23, 18.8, 0}
	if g.killer.pos.F == 0 {
		unseen.pos = Vec{12, 12, 1}
	}
	k := g.killer
	seen.pos = Vec{k.pos.X - math.Sin(k.yaw)*1.1, k.pos.Z - math.Cos(k.yaw)*1.1, k.pos.F}
	g.Tick(dt)
	if seen.closet == "" || seen.caught != 1 {
		t.Fatal("whoever was seen should be caught at once")
	}
	if !g.State().Killer.Blind {
		t.Fatal("he should stop to celebrate")
	}
	runUntil(t, g, 90, func() bool { return g.killer.state == resting })
	if hidden.hid != 1 || hidden.escaped != 0 || hidden.open() != 20 || hidden.hide != "" {
		t.Fatalf("whoever hid gets 20 and leaves the hiding place: %+v", hidden.stats)
	}
	if unseen.escaped != 1 || unseen.open() != 10 {
		t.Fatalf("whoever got away gets 10: %+v", unseen.stats)
	}
	if seen.closet == "" || seen.open() != -30 {
		t.Fatal("the closet should not open in the same pass")
	}
	// Nobody lets them out: it opens after his next pass.
	for _, p := range []*player{hidden, unseen} {
		p.pos = Vec{23, 18.8, 0}
	}
	runUntil(t, g, 300, func() bool { return seen.closet == "" })
	if g.killer.pass != 2 {
		t.Fatalf("opened on pass %d", g.killer.pass)
	}
}

func TestKillerChangesHisWayAndWarns(t *testing.T) {
	g := newTestGame(t, 2)
	g.done.open = map[string]bool{"door-cellar": true, "door-attic": true}
	g.rebuild()
	last, seen := "", map[string]bool{}
	for range 60 {
		for i, p := range g.players {
			p.pos = Vec{12, 12, 1 - i%2}
		}
		r := g.drawRoute()
		if r.ID == last {
			t.Fatalf("repeated route %q", last)
		}
		g.killer.route = r
		last, seen[r.ID] = r.ID, true
	}
	if len(seen) != len(mansion.routes) {
		t.Fatalf("only used %d of the %d routes", len(seen), len(mansion.routes))
	}

	g = newTestGame(t, 2)
	for range 60 {
		if r := g.drawRoute(); r.Needs != "" {
			t.Fatalf("route %q uses a locked door", r.ID)
		}
	}
	runUntil(t, g, 200, func() bool { return g.killer.state == warning })
	g.Drain()
	cue := func(_ int, e Event) bool { return e.Kind == "cue" && e.ID == g.killer.route.ID }
	runUntil(t, g, 5, func() bool { return has(g, cue) })
	if g.killer.timer < 4 {
		t.Fatalf("the noise only came %.1f s before", g.killer.timer)
	}
}

func TestButlerHelpsWhoIsStuck(t *testing.T) {
	g := New(Config{Duration: 2000, FirstPass: 1500, PassEvery: 100, Warning: 10}, mansion, rand.New(rand.NewPCG(1, 2)))
	g.Join("Ana", strings.Repeat("a", 16))
	g.Join("Bia", strings.Repeat("b", 16))
	g.Handle(1, Action{Kind: "start"})
	help := func(id string) func(int, Event) bool {
		return func(_ int, e Event) bool { return e.Kind == "help" && e.ID == id }
	}
	runUntil(t, g, firstHelp+1, func() bool { return has(g, help("help-clock-find")) })
	runUntil(t, g, nextHelp+1, func() bool { return has(g, help("help-safe-find")) })
	for id, p := range g.mystery.pages {
		if p.helps == puzzleClock {
			put(g, 1, id)
			g.Handle(1, Action{Kind: "use", ID: id})
		}
	}
	if g.done.idle != 0 {
		t.Fatal("finding a clue should reset the wait")
	}
	runUntil(t, g, firstHelp+1, func() bool { return has(g, help("help-clock-use")) })
}
