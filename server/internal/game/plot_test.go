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
				t.Errorf("dois enredos com o id %q", p.ID)
			}
			seen[p.ID] = true
			ids := map[string]bool{}
			for _, o := range slices.Concat(s.house.Objects, p.Objects) {
				if ids[o.ID] {
					t.Errorf("%s: dois objetos com o id %q", p.ID, o.ID)
				}
				ids[o.ID] = true
			}
			if !ids[p.Letter] {
				t.Errorf("%s: a carta fica em %q, que não existe", p.ID, p.Letter)
			}
			if p.Light != "" && !p.has(p.Light) {
				t.Errorf("%s: a luz depende de %q, que não existe", p.ID, p.Light)
			}
			for _, b := range s.house.Boxes {
				if b.ID != "" && b.ID != poolID && !isTrack(b.ID) && !isAirlock(b.ID) && !isNightDoor(b.ID) && !isPillar(b.ID) && len(p.doors[b.ID]) == 0 {
					t.Errorf("%s: nenhum enigma abre a %s", p.ID, b.ID)
				}
			}
			for door, needs := range p.doors {
				for _, id := range needs {
					if !p.has(id) {
						t.Errorf("%s: %s pede %q, que não existe", p.ID, door, id)
					}
				}
			}
		}
	})
}

// O jogo dá preferência ao que o grupo menos jogou, ganhando ou perdendo, e quem é novo começa pelo primeiro.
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
		{"ninguém jogou", []map[string]int{none, none}, first},
		{"todos jogaram o primeiro", []map[string]int{{first: 1}, {first: 3}}, second},
		{"só uma pessoa jogou o primeiro", []map[string]int{{first: 1}, none}, second},
		{"todos jogaram os dois, e um mais", []map[string]int{{first: 2, second: 1}, {first: 1, second: 1}}, second},
		{"mais gente conhece o segundo", []map[string]int{{second: 1}, {second: 1}, {first: 9}}, first},
		{"número absurdo", []map[string]int{{first: 1 << 40}, {second: 1}, {second: 1}}, first},
		{"página aberta desde antes dos enredos", []map[string]int{{first: 1}, nil}, first},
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
			t.Fatal("o começo da partida não disse qual é o enredo")
		}
		g.finish(len(seen)%2 == 0)
		replay(g)
	}
	if want := []string{"crime", "jantar", "testamento", "sessao", "crime", "jantar"}; !slices.Equal(seen, want) {
		t.Fatalf("a sequência foi %v", seen)
	}
}
