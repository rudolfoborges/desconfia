package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func eachPlot(t *testing.T, check func(*testing.T, Scenario, Plot)) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		for _, p := range s.Plots {
			t.Run(p.ID, func(t *testing.T) { check(t, s, p) })
		}
	})
}

func TestPlotsFitTheHouse(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		seen := map[string]bool{}
		for _, p := range s.Plots {
			if seen[p.ID] {
				t.Errorf("two plots with id %q", p.ID)
			}
			seen[p.ID] = true
			ids := map[string]bool{}
			for _, o := range slices.Concat(s.house.Objects, p.Objects) {
				if ids[o.ID] {
					t.Errorf("%s: two objects with id %q", p.ID, o.ID)
				}
				ids[o.ID] = true
			}
			if !ids[p.Letter] {
				t.Errorf("%s: the letter is in %q, which does not exist", p.ID, p.Letter)
			}
			if p.Light != "" && !p.has(p.Light) {
				t.Errorf("%s: the lights depend on %q, which does not exist", p.ID, p.Light)
			}
			for _, b := range s.house.Boxes {
				if b.ID != "" && b.ID != poolID && !isTrack(b.ID) && !isAirlock(b.ID) && !isNightDoor(b.ID) && !isPillar(b.ID) && len(p.doors[b.ID]) == 0 {
					t.Errorf("%s: no puzzle opens %s", p.ID, b.ID)
				}
			}
			for door, needs := range p.doors {
				for _, id := range needs {
					if !p.has(id) {
						t.Errorf("%s: %s asks for %q, which does not exist", p.ID, door, id)
					}
				}
			}
		}
	})
}

// The game prefers what the group has played least, won or lost, and newcomers start with the first one.
func TestLeastPlayedPlotComesNext(t *testing.T) {
	two := mansion
	two.Plots = mansion.Plots[:2]
	first, second := two.Plots[0].ID, two.Plots[1].ID
	pick := func(plays ...map[string]int) string {
		g := New(Default, two, rand.New(rand.NewPCG(1, 2)))
		for i, p := range plays {
			id, _ := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16))
			g.Remember(id, p)
		}
		return g.pickPlot().ID
	}
	none := map[string]int{}
	for _, c := range []struct {
		why   string
		plays []map[string]int
		want  string
	}{
		{"nobody has played", []map[string]int{none, none}, first},
		{"everybody played the first one", []map[string]int{{first: 1}, {first: 3}}, second},
		{"only one person played the first one", []map[string]int{{first: 1}, none}, second},
		{"everybody played both, and one of them more", []map[string]int{{first: 2, second: 1}, {first: 1, second: 1}}, second},
		{"more people know the second one", []map[string]int{{second: 1}, {second: 1}, {first: 9}}, first},
		{"absurd number", []map[string]int{{first: 1 << 40}, {second: 1}, {second: 1}}, first},
		{"page opened since before the plots existed", []map[string]int{{first: 1}, nil}, first},
	} {
		if got := pick(c.plays...); got != c.want {
			t.Errorf("%s: saiu %q", c.why, got)
		}
	}
}

func TestPlayAgainChangesThePlot(t *testing.T) {
	g := New(Default, mansion, rand.New(rand.NewPCG(1, 2)))
	for i := range 2 {
		id, _ := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16))
		g.Remember(id, map[string]int{})
	}
	g.Handle(1, Action{Kind: "start"})
	var seen []string
	for range 6 {
		seen = append(seen, g.plot.ID)
		if !has(g, func(_ int, s Start) bool { return s.Plot.ID == g.plot.ID }) {
			t.Fatal("the start of the match did not say which plot it is")
		}
		g.finish(len(seen)%2 == 0)
		replay(g)
	}
	if want := []string{"crime", "dinner", "will", "seance", "crime", "dinner"}; !slices.Equal(seen, want) {
		t.Fatalf("the sequence was %v", seen)
	}
}
