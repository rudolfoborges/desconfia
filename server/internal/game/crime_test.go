package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// openCase solves every puzzle at once, to test only the crime.
func openCase(t *testing.T, players int) *Game {
	t.Helper()
	g := newTestGame(t, players)
	for _, z := range g.plot.Puzzles {
		g.solve(z.ID, g.players[0])
	}
	g.Drain()
	return g
}

func take(g *Game, id int, clue string) {
	put(g, id, clue)
	g.Handle(id, Action{Kind: "use", ID: clue})
}

func book(g *Game, id int) Notebook { return g.notebook(g.player(id)) }

func (n Notebook) clue(id string) ClueState {
	return n.Clues[slices.IndexFunc(n.Clues, func(c ClueState) bool { return c.ID == id })]
}

// From the text of the clues alone, one answer is left for each question, and it is the right one.
func TestCluesLeaveOneAnswer(t *testing.T) {
	eachPlot(t, func(t *testing.T, _ Scenario, s Plot) {
		seen := map[string]bool{}
		for seed := range uint64(300) {
			c := s.drawCrime(rand.New(rand.NewPCG(seed, 5)))
			for i, q := range s.Questions {
				alive := make([]bool, len(q.Options))
				for o := range alive {
					alive[o] = true
				}
				count := 0
				for _, clue := range s.Clues {
					if clue.Question != q.ID {
						continue
					}
					count++
					cited := 0
					for o, name := range q.Options {
						named := strings.Contains(c.pages[clue.ID].Text, name)
						if named {
							cited++
						}
						alive[o] = alive[o] && named != clue.clears
					}
					if cited != 3 {
						t.Fatalf("%s names %d options: %s", clue.ID, cited, c.pages[clue.ID].Text)
					}
				}
				left := 0
				for o := range alive {
					if alive[o] {
						left++
					}
				}
				if count != 2 || left != 1 || !alive[c.truth[i]] {
					t.Fatalf("seed %d, %s: %d clues leave %v, and the right one is %d", seed, q.ID, count, alive, c.truth[i])
				}
				seen[q.Options[c.truth[i]]] = true
			}
		}
		for _, q := range s.Questions {
			for _, o := range q.Options {
				if !seen[o] {
					t.Errorf("%q is never the answer", o)
				}
			}
		}
	})
}

// Each puzzle, except the last, releases two clues to different questions, and each one has its object.
func TestCluesFollowPuzzles(t *testing.T) {
	eachPlot(t, func(t *testing.T, _ Scenario, s Plot) {
		asks := map[string][]string{}
		for _, c := range s.Clues {
			asks[c.Puzzle] = append(asks[c.Puzzle], c.Question)
			if !slices.ContainsFunc(s.Objects, func(o Object) bool { return o.ID == c.ID && o.Kind == kindClue }) {
				t.Errorf("clue %q has no object in the plot", c.ID)
			}
		}
		for _, z := range s.Puzzles[:len(s.Puzzles)-1] {
			if q := asks[z.ID]; len(q) != 2 || q[0] == q[1] {
				t.Errorf("%s releases %v", z.ID, q)
			}
		}
	})
}

func TestOnlyTheOwnerReadsAClue(t *testing.T) {
	g := newTestGame(t, 3)
	take(g, 1, "portrait")
	if g.file.owner["portrait"] != 0 {
		t.Fatal("the clue showed up before the puzzle")
	}
	g.solve(puzzleClock, g.players[0])
	g.Drain()
	take(g, 1, "portrait")
	text := g.file.pages["portrait"].Text
	read := 0
	for _, o := range g.Drain() {
		switch m := o.Msg.(type) {
		case Read:
			read++
			if o.To != 1 || m.Text != text {
				t.Errorf("person %d read %q", o.To, m.Text)
			}
		case Notebook:
			c := m.clue("portrait")
			if c.Owner != 1 || c.Open || (c.Text != "") != (o.To == 1) {
				t.Errorf("notebook of person %d: %+v", o.To, c)
			}
		}
	}
	if read != 1 {
		t.Fatalf("the clue was read %d times", read)
	}

	// One per person in each puzzle, and nobody takes somebody else's.
	take(g, 1, "note")
	if g.file.owner["note"] != 0 || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "one-clue-only" }) {
		t.Fatal("the same person took both clues")
	}
	take(g, 2, "portrait")
	take(g, 2, "note")
	if g.file.owner["portrait"] != 1 || g.file.owner["note"] != 2 {
		t.Fatalf("wrong owners: %v", g.file.owner)
	}

	// Whoever comes back through the same link finds what they had read, and only that.
	g.Leave(1)
	g.Drain()
	g.Join("Ana", strings.Repeat("a", 16))
	if !has(g, func(to int, n Notebook) bool {
		return to == 1 && n.clue("portrait").Text == text && n.clue("note").Text == ""
	}) {
		t.Fatal("the notebook did not come back with the person")
	}
}

func TestAbandonedCluesOpenToAll(t *testing.T) {
	g := openCase(t, 3)
	take(g, 3, "plant")
	g.Leave(3)
	g.Tick(seatTimeout - 1)
	if book(g, 1).clue("plant").Text != "" {
		t.Fatal("the clue opened too early")
	}
	g.Tick(2)
	if book(g, 1).clue("plant").Text == "" || book(g, 2).clue("plant").Text == "" {
		t.Fatal("the clue of whoever vanished should open for everybody")
	}
}

func TestLetterShowsOneClue(t *testing.T) {
	g := openCase(t, 3)
	take(g, 1, "diary")
	take(g, 2, "tree")
	letter := func(id int, clue string) { g.Handle(id, Action{Kind: "letter", ID: clue}) }
	letter(3, "diary")
	if g.file.letter {
		t.Fatal("read the letter from far away")
	}
	put(g, 3, "chest")
	letter(3, "plant")
	letter(3, "nothing")
	if g.file.letter {
		t.Fatal("the letter showed a clue that nobody took")
	}
	letter(3, "diary")
	if book(g, 2).clue("diary").Text == "" || book(g, 3).clue("diary").Text == "" {
		t.Fatal("the letter should show the clue to everybody")
	}
	letter(3, "tree")
	if book(g, 3).clue("tree").Text != "" {
		t.Fatal("the letter counted twice")
	}
}

func TestVoteNeedsTheChest(t *testing.T) {
	g := newTestGame(t, 2)
	g.Handle(1, Action{Kind: "vote", Code: truth(g)})
	g.Handle(2, Action{Kind: "vote", Code: truth(g)})
	g.Tick(dt)
	if g.Phase() != Playing || len(g.file.marks) != 0 {
		t.Fatal("the answer could be given before opening the chest")
	}
}

func TestMajorityDecides(t *testing.T) {
	// wrong changes the answer to one question.
	wrong := func(g *Game, question int) string {
		code := []byte(truth(g))
		code[question] = '0' + (code[question]-'0'+1)%6
		return string(code)
	}
	cast := func(g *Game, codes ...string) {
		for i, code := range codes {
			g.Handle(i+1, Action{Kind: "vote", Code: code})
		}
		g.Tick(dt)
	}

	g := openCase(t, 3)
	for _, bad := range []string{"", "12", "0000", "9ab", "006", "0-1"} {
		cast(g, bad)
	}
	if len(g.file.marks) != 0 {
		t.Fatalf("accepted a bad vote: %v", g.file.marks)
	}
	cast(g, truth(g), truth(g))
	if g.Phase() != Playing {
		t.Fatal("counted without everybody's vote")
	}
	if n := book(g, 3); len(n.Voted) != 2 || n.Mine != nil {
		t.Fatalf("notebook during the vote: %+v", n)
	}
	g.Handle(3, Action{Kind: "vote", Code: wrong(g, 0)})
	g.Tick(dt)
	if g.Phase() != Over || !g.result.Won || !g.player(1).right || g.player(3).right {
		t.Fatalf("the majority was right and the group lost: %+v", g.result)
	}

	g = openCase(t, 3)
	cast(g, truth(g), wrong(g, 2), wrong(g, 2))
	if v := g.result.Crime; g.Phase() != Over || g.result.Won || v[0].Said != v[0].Truth || v[2].Said == v[2].Truth || v[2].Said == "" {
		t.Fatalf("the majority was wrong: %+v", g.result)
	}

	// A tie clears the votes and only says which question tied.
	g = openCase(t, 2)
	cast(g, truth(g), wrong(g, 1))
	if n := book(g, 1); g.Phase() != Playing || !slices.Equal(n.Tied, []string{"where"}) || len(n.Voted) != 0 || n.Mine != nil {
		t.Fatalf("tie: %+v", n)
	}
	if !has(g, func(_ int, e Event) bool { return e.Kind == "tie" }) {
		t.Fatal("nobody was told about the tie")
	}
	cast(g, truth(g), truth(g))
	if !g.result.Won {
		t.Fatal("it should be possible to vote again after the tie")
	}
}

func TestVoteWaitsForWhoJustFell(t *testing.T) {
	g := openCase(t, 3)
	g.Leave(3)
	for id := range 2 {
		g.Handle(id+1, Action{Kind: "vote", Code: truth(g)})
	}
	g.Tick(idleTimeout - 1)
	if g.Phase() != Playing {
		t.Fatal("did not wait for whoever dropped out")
	}
	g.Tick(2)
	if g.Phase() != Over || !g.result.Won {
		t.Fatal("whoever vanished blocked the vote")
	}
}
