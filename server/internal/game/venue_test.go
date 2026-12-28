package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// replay is everybody going back to the lobby, and the host starting another match in the place that is picked.
func replay(g *Game) {
	for _, p := range g.players {
		g.Handle(p.id, Action{Kind: "back"})
	}
	g.findHost()
	g.Handle(g.host, Action{Kind: "start"})
}

func emptyRoom(names ...string) *Game {
	g := New(Default, Scenario{}, rand.New(rand.NewPCG(1, 2)))
	for _, n := range names {
		id, _ := g.Join(n, tokenOf(n))
		g.Remember(id, map[string]int{})
	}
	return g
}

func lastVenues(t *testing.T, g *Game) Venues {
	t.Helper()
	var last *Venues
	for _, o := range g.Drain() {
		if v, ok := o.Msg.(Venues); ok {
			if o.To != 0 {
				t.Fatal("the places went to one person only")
			}
			last = &v
		}
	}
	if last == nil {
		t.Fatal("nobody was told about the places")
	}
	return *last
}

func TestTheRoomIsBornWithoutAPlace(t *testing.T) {
	g := emptyRoom("Ana", "Bia")
	if v := lastVenues(t, g); v.Pick != "" || len(v.List) != len(Scenarios) {
		t.Fatalf("%+v", v)
	}
	if g.Handle(1, Action{Kind: "start"}); g.Phase() != Lobby {
		t.Fatal("started without a place")
	}
	if g.Handle(2, Action{Kind: "choose", ID: "hotel"}); g.pick != "" {
		t.Fatal("a guest picked the place")
	}
	if g.Handle(1, Action{Kind: "choose", ID: "moon"}); g.pick != "" {
		t.Fatal("picked a place that does not exist")
	}
	g.Handle(1, Action{Kind: "choose", ID: "mansion"})
	g.Handle(1, Action{Kind: "choose", ID: "hotel"}) // changes their mind
	if v := lastVenues(t, g); v.Pick != "hotel" {
		t.Fatalf("%+v", v)
	}
	if g.Handle(1, Action{Kind: "start"}); g.Phase() != Playing || g.scenario.ID != "hotel" {
		t.Fatalf("%v in %q", g.Phase(), g.scenario.ID)
	}
	if !has(g, func(to int, s Start) bool { return to == 0 && s.Scenario == "hotel" && len(s.House.Boxes) > 0 }) {
		t.Fatal("the page was not told about the house")
	}
	if g.Handle(1, Action{Kind: "choose", ID: "mansion"}); g.pick != "hotel" {
		t.Fatal("picked in the middle of the match")
	}
}

// A server that has just come back finds the room as it was, with a place or not.
func TestSaveKeepsTheLobby(t *testing.T) {
	g := emptyRoom("Ana", "Bia")
	for _, pick := range []string{"", "cruise"} {
		g.Handle(1, Action{Kind: "choose", ID: pick})
		r, err := Restore(g.cfg, g.Save(), g.rng)
		if err != nil {
			t.Fatal(err)
		}
		if r.pick != pick || r.scenario.ID != "" || r.Phase() != Lobby {
			t.Fatalf("came back with %q in %q, %v", r.pick, r.scenario.ID, r.Phase())
		}
	}
	g.Handle(1, Action{Kind: "start"})
	old := g.Save()
	old.Pick = "" // a room from before the lobby
	if r, err := Restore(g.cfg, old, g.rng); err != nil || r.pick != "cruise" {
		t.Fatalf("%v, %v", r, err)
	}
}

// Each one leaves the ranking in their own time, and the host may already be picking the next place.
func TestNobodyLosesTheRanking(t *testing.T) {
	g := newTestGame(t, 3)
	g.finish(true)
	g.telling = 0
	g.Handle(1, Action{Kind: "back"})
	g.Handle(1, Action{Kind: "choose", ID: "hotel"})
	g.Tick(dt)
	if g.Phase() != Over || g.scenario.ID != "mansion" || g.pick != "hotel" {
		t.Fatalf("%v in %q, next %q", g.Phase(), g.scenario.ID, g.pick)
	}
	if s := g.State(); s.Players[0].Reading || !s.Players[1].Reading || s.Host != 1 {
		t.Fatalf("%+v", s.Players)
	}
	g.Drain()
	for id, want := range map[int]Phase{1: Lobby, 2: Over} { // both reload the page
		g.Leave(id)
		g.Join("Ana", g.player(id).token)
		if !has(g, func(to int, w Welcome) bool { return to == id && w.Phase == want && (w.End != nil) == (want == Over) }) {
			t.Errorf("person %d did not come back to %v", id, want)
		}
	}
	late, _ := g.Join("Duda", tokenOf("Duda")) // who comes now has nothing to read
	if g.phaseOf(g.player(late)) != Lobby {
		t.Error("somebody new was sent to the ranking of the others")
	}
	g.Handle(2, Action{Kind: "back"})
	if g.Phase() != Over {
		t.Error("cut the ranking of the last one")
	}
	g.Leave(3) // closed the page at the ranking
	if pass(g, idleTimeout+1); g.Phase() != Lobby {
		t.Error("the room waits for whoever left")
	}
	if g.Handle(1, Action{Kind: "start"}); g.Phase() != Playing || g.scenario.ID != "hotel" {
		t.Fatalf("%v in %q", g.Phase(), g.scenario.ID)
	}
}

// Whoever stops reading late does not hold the others: the host may start.
func TestTheHostDoesNotWaitForever(t *testing.T) {
	g := newTestGame(t, 3)
	g.finish(false)
	g.telling = 0
	g.Handle(1, Action{Kind: "back"})
	if g.Handle(1, Action{Kind: "start"}); g.Phase() != Playing {
		t.Fatal("could not start")
	}
	g.finish(false)
	for _, p := range g.State().Players {
		if !p.Reading {
			t.Fatalf("%s did not see the second ranking", p.Name)
		}
	}
}

func TestPlayedStories(t *testing.T) {
	ids := map[string]string{}
	for _, s := range Scenarios {
		for _, p := range s.Plots {
			if ids[p.ID] != "" {
				t.Errorf("%q is a story of %s and of %s: the count of one would be the count of both", p.ID, ids[p.ID], s.ID)
			}
			ids[p.ID] = s.ID
		}
	}
	g := emptyRoom("Ana", "Bia")
	first, second := mansion.Plots[0].ID, mansion.Plots[1].ID
	g.Remember(1, map[string]int{first: 2, hotel.Plots[0].ID: 1})
	g.Remember(2, map[string]int{first: 1, second: 1, "nothing": 5})
	played := func() []int {
		var n []int
		for _, v := range lastVenues(t, g).List[:2] {
			n = append(n, v.Played)
		}
		return n
	}
	if got := played(); !slices.Equal(got, []int{2, 1}) {
		t.Fatalf("%v", got)
	}
	if g.Leave(1); !slices.Equal(played(), []int{2, 0}) {
		t.Fatal("counted who is not here")
	}
	g.Join("Ana", tokenOf("Ana"))
	g.Remember(1, map[string]int{})
	g.Handle(1, Action{Kind: "choose", ID: "mansion"})
	g.Handle(1, Action{Kind: "start"})
	g.Drain()
	if g.finish(false); !slices.Equal(played(), []int{3, 0}) { // the new one was the third
		t.Fatal("the match that has just ended does not count")
	}
}

// From any house to any other: nothing of the first may stay in the second.
func TestEveryHouseAfterEveryOther(t *testing.T) {
	for _, from := range Scenarios {
		for _, to := range Scenarios {
			t.Run(from.ID+"-"+to.ID, func(t *testing.T) {
				t.Parallel()
				g := New(Default, from, rand.New(rand.NewPCG(4, 4)))
				for i := range 4 {
					id, _ := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16))
					g.Remember(id, map[string]int{})
				}
				g.Handle(1, Action{Kind: "start"})
				for i := 0; i < 15*220 && g.Phase() == Playing; i++ {
					g.Tick(dt)
				}
				g.finish(false)
				g.telling = 0
				g.Handle(1, Action{Kind: "choose", ID: to.ID})
				replay(g)
				if g.Phase() != Playing || g.scenario.ID != to.ID {
					t.Fatalf("%v in %q", g.Phase(), g.scenario.ID)
				}
				own := map[string]bool{}
				for _, o := range slices.Concat(to.house.Objects, g.plot.Objects, g.finds) {
					own[o.ID] = true
				}
				for id := range g.objects {
					if !own[id] {
						t.Errorf("%s stayed", id)
					}
				}
				for _, p := range g.players {
					if !slices.Contains(to.spawns, p.pos) || g.house.blocked(p.pos, bodyRadius) {
						t.Errorf("%d starts at %v", p.id, p.pos)
					}
				}
				if g.wave != (Wave{}) && !to.sails || g.outbreak != (Outbreak{}) && !to.catches {
					t.Error("the sea or the disease came along")
				}
				for i := 0; i < 15*160 && g.Phase() == Playing; i++ {
					g.Tick(dt)
				}
				for _, id := range g.hides {
					if _, ok := g.objects[id]; !ok {
						t.Errorf("the hiding place %s is not in this house", id)
					}
				}
				if _, err := load(g.cfg, g.Save(), g.rng); err != nil {
					t.Error(err)
				}
			})
		}
	}
}
