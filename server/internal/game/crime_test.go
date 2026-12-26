package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// openCase resolve todos os enigmas de uma vez, para testar só o crime.
func openCase(t *testing.T, players int) *Game {
	t.Helper()
	g := newTestGame(t, players)
	for _, z := range g.scenario.Puzzles {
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

// Lendo só o texto das pistas, sobra uma resposta para cada pergunta, e ela é a certa.
func TestCluesLeaveOneAnswer(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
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
						t.Fatalf("%s cita %d opções: %s", clue.ID, cited, c.pages[clue.ID].Text)
					}
				}
				left := 0
				for o := range alive {
					if alive[o] {
						left++
					}
				}
				if count != 2 || left != 1 || !alive[c.truth[i]] {
					t.Fatalf("semente %d, %s: %d pistas deixam %v, e a certa é %d", seed, q.ID, count, alive, c.truth[i])
				}
				seen[q.Options[c.truth[i]]] = true
			}
		}
		for _, q := range s.Questions {
			for _, o := range q.Options {
				if !seen[o] {
					t.Errorf("%q nunca é a resposta", o)
				}
			}
		}
	})
}

// Cada enigma, menos o último, solta duas pistas de perguntas diferentes, e cada uma tem o seu objeto.
func TestCluesFollowPuzzles(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		asks := map[string][]string{}
		for _, c := range s.Clues {
			asks[c.Puzzle] = append(asks[c.Puzzle], c.Question)
			if !slices.ContainsFunc(s.house.Objects, func(o Object) bool { return o.ID == c.ID && o.Kind == kindClue }) {
				t.Errorf("a pista %q não tem objeto na casa", c.ID)
			}
		}
		for _, z := range s.Puzzles[:len(s.Puzzles)-1] {
			if q := asks[z.ID]; len(q) != 2 || q[0] == q[1] {
				t.Errorf("%s solta %v", z.ID, q)
			}
		}
	})
}

func TestOnlyTheOwnerReadsAClue(t *testing.T) {
	g := newTestGame(t, 3)
	take(g, 1, "retrato")
	if g.file.owner["retrato"] != 0 {
		t.Fatal("a pista apareceu antes do enigma")
	}
	g.solve(puzzleClock, g.players[0])
	g.Drain()
	take(g, 1, "retrato")
	text := g.file.pages["retrato"].Text
	read := 0
	for _, o := range g.Drain() {
		switch m := o.Msg.(type) {
		case Read:
			read++
			if o.To != 1 || m.Text != text {
				t.Errorf("a pessoa %d leu %q", o.To, m.Text)
			}
		case Notebook:
			c := m.clue("retrato")
			if c.Owner != 1 || c.Open || (c.Text != "") != (o.To == 1) {
				t.Errorf("caderno da pessoa %d: %+v", o.To, c)
			}
		}
	}
	if read != 1 {
		t.Fatalf("a pista foi lida %d vezes", read)
	}

	// Uma por pessoa em cada enigma, e ninguém toma a do outro.
	take(g, 1, "bilhete")
	if g.file.owner["bilhete"] != 0 || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "uma-pista-so" }) {
		t.Fatal("a mesma pessoa levou as duas pistas")
	}
	take(g, 2, "retrato")
	take(g, 2, "bilhete")
	if g.file.owner["retrato"] != 1 || g.file.owner["bilhete"] != 2 {
		t.Fatalf("donos errados: %v", g.file.owner)
	}

	// Quem volta pelo mesmo link reencontra o que já leu, e só isso.
	g.Leave(1)
	g.Drain()
	g.Join("Ana", strings.Repeat("a", 16))
	if !has(g, func(to int, n Notebook) bool {
		return to == 1 && n.clue("retrato").Text == text && n.clue("bilhete").Text == ""
	}) {
		t.Fatal("o caderno não voltou com a pessoa")
	}
}

func TestAbandonedCluesOpenToAll(t *testing.T) {
	g := openCase(t, 3)
	take(g, 3, "planta")
	g.Leave(3)
	g.Tick(seatTimeout - 1)
	if book(g, 1).clue("planta").Text != "" {
		t.Fatal("a pista abriu cedo demais")
	}
	g.Tick(2)
	if book(g, 1).clue("planta").Text == "" || book(g, 2).clue("planta").Text == "" {
		t.Fatal("a pista de quem sumiu deveria abrir para todos")
	}
}

func TestLetterShowsOneClue(t *testing.T) {
	g := openCase(t, 3)
	take(g, 1, "diario")
	take(g, 2, "arvore")
	letter := func(id int, clue string) { g.Handle(id, Action{Kind: "letter", ID: clue}) }
	letter(3, "diario")
	if g.file.letter {
		t.Fatal("leu a carta de longe")
	}
	put(g, 3, "arca")
	letter(3, "planta")
	letter(3, "nada")
	if g.file.letter {
		t.Fatal("a carta mostrou uma pista que ninguém pegou")
	}
	letter(3, "diario")
	if book(g, 2).clue("diario").Text == "" || book(g, 3).clue("diario").Text == "" {
		t.Fatal("a carta deveria mostrar a pista a todos")
	}
	letter(3, "arvore")
	if book(g, 3).clue("arvore").Text != "" {
		t.Fatal("a carta valeu duas vezes")
	}
}

func TestVoteNeedsTheChest(t *testing.T) {
	g := newTestGame(t, 2)
	g.Handle(1, Action{Kind: "vote", Code: truth(g)})
	g.Handle(2, Action{Kind: "vote", Code: truth(g)})
	g.Tick(dt)
	if g.Phase() != Playing || len(g.file.marks) != 0 {
		t.Fatal("deu para responder antes de abrir a arca")
	}
}

func TestMajorityDecides(t *testing.T) {
	// wrong troca a resposta de uma pergunta.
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
		t.Fatalf("aceitou voto torto: %v", g.file.marks)
	}
	cast(g, truth(g), truth(g))
	if g.Phase() != Playing {
		t.Fatal("contou sem o voto de todos")
	}
	if n := book(g, 3); len(n.Voted) != 2 || n.Mine != nil {
		t.Fatalf("caderno durante a votação: %+v", n)
	}
	g.Handle(3, Action{Kind: "vote", Code: wrong(g, 0)})
	g.Tick(dt)
	if g.Phase() != Over || !g.result.Won || !g.player(1).right || g.player(3).right {
		t.Fatalf("a maioria acertou e o grupo perdeu: %+v", g.result)
	}

	g = openCase(t, 3)
	cast(g, truth(g), wrong(g, 2), wrong(g, 2))
	if v := g.result.Crime; g.Phase() != Over || g.result.Won || v[0].Said != v[0].Truth || v[2].Said == v[2].Truth || v[2].Said == "" {
		t.Fatalf("a maioria errou: %+v", g.result)
	}

	// Empate zera os votos e diz só em que pergunta.
	g = openCase(t, 2)
	cast(g, truth(g), wrong(g, 1))
	if n := book(g, 1); g.Phase() != Playing || !slices.Equal(n.Tied, []string{"onde"}) || len(n.Voted) != 0 || n.Mine != nil {
		t.Fatalf("empate: %+v", n)
	}
	if !has(g, func(_ int, e Event) bool { return e.Kind == "tie" }) {
		t.Fatal("ninguém soube do empate")
	}
	cast(g, truth(g), truth(g))
	if !g.result.Won {
		t.Fatal("deveria dar para votar de novo depois do empate")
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
		t.Fatal("não esperou quem caiu")
	}
	g.Tick(2)
	if g.Phase() != Over || !g.result.Won {
		t.Fatal("quem sumiu travou a votação")
	}
}
