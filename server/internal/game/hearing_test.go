package game

import "testing"

// hunted puts the killer at the point of the route nearest to a hiding place, and person 1 inside it.
func hunted(t *testing.T, hide string) *Game {
	t.Helper()
	g := newTestGame(t, 3)
	runUntil(t, g, 200, func() bool { return g.killer.state == warning })
	g.killer.route = g.scenario.routes[0]
	runUntil(t, g, 20, func() bool { return g.killer.state == walking })
	k, ana := &g.killer, g.player(1)
	ana.back, ana.hide, ana.pos = g.scenario.spawns[0], hide, g.objects[hide].pos()
	for _, id := range []int{2, 3} {
		g.player(id).pos = Vec{12, 12, 1}
	}
	k.trip = 0 // no stumbling, so that the test does not depend on it
	runUntil(t, g, 60, func() bool { return g.walkTo(hide, k.pos) < 6 })
	g.Drain()
	return g
}

func TestLaughterBringsTheKiller(t *testing.T) {
	g := hunted(t, "sofa")
	k, ana := &g.killer, g.player(1)
	from, next := k.pos, k.next
	g.Handle(1, Action{Kind: "noise"})
	if !has(g, event("heard")) || ana.giggles != 1 {
		t.Fatal("he should hear it")
	}
	runUntil(t, g, 15, func() bool { return k.sniff > 0 })
	if d := g.walkTo("sofa", k.pos); d > 1 || !g.State().Killer.Sniff {
		t.Fatalf("stopped to sniff %.1f m from the sofa", d)
	}
	runUntil(t, g, sniffing+1, func() bool { return k.sniff == 0 })
	if ana.closet != "" {
		t.Fatal("whoever held the laugh should not be caught")
	}
	runUntil(t, g, 15, func() bool { return !k.detour.active() })
	if flat(k.pos, from) > 0.3 || k.next != next {
		t.Fatalf("did not go back to where he was: %v and %v", from, k.pos)
	}
	runUntil(t, g, 60, func() bool { return k.state == resting })
	if ana.hid != 1 || ana.open() != 20 {
		t.Fatalf("escaped by hiding: %+v", ana.stats)
	}
}

func TestLaughingAgainIsCaught(t *testing.T) {
	g := hunted(t, "sofa")
	k, ana := &g.killer, g.player(1)
	g.Handle(1, Action{Kind: "noise"})
	runUntil(t, g, 15, func() bool { return k.sniff > 0 })
	if g.Handle(1, Action{Kind: "noise"}); ana.closet != "" {
		t.Fatal("the end of the first laugh should not count yet")
	}
	runUntil(t, g, sniffing, func() bool { return k.sniff < sniffing-mercy })
	g.Handle(1, Action{Kind: "noise"})
	if ana.closet == "" || ana.hide != "" || ana.caught != 1 {
		t.Fatal("laughing again in front of him should mean the closet")
	}
	runUntil(t, g, 90, func() bool { return k.state == resting })
	if ana.hid != 0 || ana.closet == "" {
		t.Fatalf("it is not time to leave or to score: %+v", ana.stats)
	}
}

func TestNoiseThatDoesNotCount(t *testing.T) {
	g := newTestGame(t, 2)
	if g.Handle(1, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("heard it with the lights on")
	}
	g = hunted(t, "sofa")
	if g.Handle(2, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("heard somebody who is not in a hiding place")
	}
	g.player(1).hide = "bed" // upstairs
	if g.Handle(1, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("heard on another level")
	}
	g.player(1).hide = "sofa"
	g.killer.visits = sniffsPerPass
	if g.Handle(1, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("never gets tired of sniffing")
	}
}

// From any point of any route, the detour to a hiding place goes through nothing and comes back to the same place.
func TestDetoursAreClear(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		g := newTestGame(t, 2)
		for door := range s.Plots[0].doors {
			g.done.open[door] = true
		}
		g.rebuild()
		tried := map[string]bool{}
		for _, r := range s.routes {
			for _, from := range r.Path {
				for _, o := range s.house.Objects {
					if o.Kind != kindHide || g.walkTo(o.ID, from) > earshot {
						continue
					}
					way := g.walks.path(g.toHide[o.ID], from)
					if len(way) == 0 {
						continue // the way goes through a staircase
					}
					tried[o.ID] = true
					if end := way[len(way)-1]; g.walkTo(o.ID, end) > 0.8 {
						t.Errorf("from %v, stopped far from %s: %v", from, o.ID, end)
					}
					at := from
					for _, v := range way {
						if !g.house.straight(at, v) && at != from {
							t.Errorf("from %v to %s, scrapes between %v and %v", from, o.ID, at, v)
						}
						at = v
					}
				}
			}
		}
		if len(tried) < 8 {
			t.Errorf("only %d hiding places are within his hearing", len(tried))
		}
	})
}
