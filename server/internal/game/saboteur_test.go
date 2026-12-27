package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func TestSaboteurNeedsFourPeople(t *testing.T) {
	for people := MinPlayers; people <= MaxPlayers; people++ {
		g := newTestGame(t, people)
		_, bell := g.objects[kindBell]
		if want := people >= saboteurFrom; (g.saboteur != 0) != want || bell != want {
			t.Errorf("com %d pessoas: sabotador %d, sino %v", people, g.saboteur, bell)
		}
	}
}

func TestSaboteurChanges(t *testing.T) {
	g, seen := newTestGame(t, 4), map[int]bool{}
	for range 60 {
		seen[g.saboteur] = true
		g.finish(false)
		g.telling = 0
		g.Handle(1, Action{Kind: "again"})
	}
	if len(seen) != 4 {
		t.Fatalf("o sorteio só passou por %v", seen)
	}
}

// solveFor resolve um enigma e devolve as duas pistas dele.
func solveFor(g *Game, puzzle string) []Clue {
	g.solve(puzzle, g.players[0])
	return slices.DeleteFunc(slices.Clone(g.plot.Clues), func(c Clue) bool { return c.Puzzle != puzzle })
}

func TestOnlyTheSaboteurGetsALie(t *testing.T) {
	g := newTestGame(t, 4)
	clues := solveFor(g, puzzleSafe)
	honest := g.players[0]
	if honest.id == g.saboteur {
		honest = g.players[1]
	}
	put(g, g.saboteur, clues[0].ID)
	put(g, honest.id, clues[1].ID)
	g.Drain()
	g.Handle(g.saboteur, Action{Kind: "use", ID: clues[0].ID})
	g.Handle(honest.id, Action{Kind: "use", ID: clues[1].ID})
	lies := 0
	for _, o := range g.Drain() {
		var lie string
		switch m := o.Msg.(type) {
		case Read:
			lie = m.Lie
		case Notebook:
			for _, c := range m.Clues {
				lie += c.Lie
			}
		}
		if lie == "" {
			continue
		}
		if lies++; o.To != g.saboteur || lie != g.file.lies[clues[0].ID] {
			t.Fatalf("a mentira foi para %d: %q", o.To, lie)
		}
	}
	if lies < 2 {
		t.Fatal("o sabotador deveria receber a mentira na hora e no caderno")
	}
	g.share(clues[0].ID, honest.id)
	if n := g.notebook(g.player(g.saboteur)); slices.ContainsFunc(n.Clues, func(c ClueState) bool { return c.Lie != "" }) {
		t.Fatal("com o original aberto a todos, a mentira não serve mais")
	}
}

// A mentira nunca cita a verdade, e cruzada com a outra pista deixa uma resposta só, a errada.
func TestLiesPointToOneWrongAnswer(t *testing.T) {
	eachPlot(t, func(t *testing.T, _ Scenario, s Plot) {
		r := rand.New(rand.NewPCG(5, 6))
		for range 200 {
			c := s.drawCrime(r)
			for i, q := range s.Questions {
				var pair []Clue
				for _, clue := range s.Clues {
					if clue.Question == q.ID {
						pair = append(pair, clue)
					}
				}
				for n, clue := range pair {
					other := pair[1-n]
					var left []int
					for o, name := range q.Options {
						// Um nome citado está de pé, menos nas pistas que citam quem está fora de perigo.
						if strings.Contains(c.lies[clue.ID], name) != clue.clears && strings.Contains(c.pages[other.ID].Text, name) != other.clears {
							left = append(left, o)
						}
					}
					if len(left) != 1 || left[0] == c.truth[i] {
						t.Fatalf("mentindo em %s, sobra %v; a verdade é %d", clue.ID, left, c.truth[i])
					}
				}
			}
		}
	})
}

func TestNobodyHoldsBothCluesOfAQuestion(t *testing.T) {
	for _, people := range []int{3, 4} {
		g := newTestGame(t, people)
		var pair []Clue
		for _, c := range g.plot.Clues {
			if c.Question == g.plot.Questions[0].ID {
				pair = append(pair, c)
			}
		}
		for _, c := range pair {
			g.done.done[c.Puzzle] = true
			put(g, 1, c.ID)
			g.Handle(1, Action{Kind: "use", ID: c.ID})
		}
		if both := g.file.owner[pair[1].ID] == 1; both != (people < saboteurFrom) {
			t.Errorf("com %d pessoas, pegou as duas: %v", people, both)
		}
	}
}

func TestSaboteurRanksByTheCrime(t *testing.T) {
	g := newTestGame(t, 4)
	s := g.player(g.saboteur)
	s.right = true
	if lost, won := g.score(s, false), g.score(s, true); lost != 150 || won != 0 {
		t.Fatalf("perdendo a vítima %d, salvando %d", lost, won)
	}
	g.finish(false)
	if g.result.Saboteur != g.saboteur || g.result.Ranking[0].ID != g.saboteur || g.result.Ranking[0].Title != "Cúmplice do ano" {
		t.Fatalf("o fim deveria contar quem era: %+v", g.result)
	}
}
