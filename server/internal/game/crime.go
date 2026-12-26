package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
)

// O crime da partida: quem, onde e como. Cada pergunta tem duas pistas, e só uma opção sobrevive às duas.

// Question é uma parte do crime. As opções nunca mudam; a certa é sorteada.
type Question struct {
	ID      string
	Label   string
	Options []string
}

// Clue é uma pista do crime. Fica no objeto de mesmo ID e aparece quando o enigma dela é resolvido.
type Clue struct {
	ID       string
	Label    string
	Puzzle   string
	Question string

	clears bool   // o texto cita quem está fora de perigo, em vez de quem ainda pode ser
	text   string // com %s no lugar das três opções
}

type crime struct {
	truth []int             // a opção certa de cada pergunta
	pages map[string]page   // o texto de cada pista
	lies  map[string]string // o mesmo texto com uma mentira, para o sabotador
}

func (s Scenario) drawCrime(r *rand.Rand) crime {
	c := crime{pages: map[string]page{}, lies: map[string]string{}}
	for _, q := range s.Questions {
		order := r.Perm(len(q.Options))
		c.truth = append(c.truth, order[0])
		// Cada pista deixa três opções de pé, e a única em comum é a certa.
		standing := [][]int{{order[0], order[1], order[2]}, {order[0], order[3], order[4]}}
		// A mentira cruza com a outra pista em uma opção só, e é a errada.
		lie := []int{order[1], order[3], order[5]}
		for _, clue := range s.Clues {
			if clue.Question != q.ID {
				continue
			}
			c.pages[clue.ID] = page{Title: clue.Label, Text: clue.tell(q, standing[0])}
			c.lies[clue.ID] = clue.tell(q, lie)
			standing = standing[1:]
		}
	}
	return c
}

// tell escreve a pista que deixa estas opções de pé.
func (c Clue) tell(q Question, standing []int) string {
	var cited []string // na ordem das opções, que não entrega nada
	for i, name := range q.Options {
		if slices.Contains(standing, i) != c.clears {
			cited = append(cited, name)
		}
	}
	return fmt.Sprintf(c.text, listed(cited))
}

// listed junta nomes como na fala: "a, b e c".
func listed(names []string) string {
	last := len(names) - 1
	return strings.Join(names[:last], ", ") + " e " + names[last]
}

// caseFile é o que o grupo já sabe do crime.
type caseFile struct {
	crime
	owner  map[string]int  // quem pegou cada pista
	open   map[string]bool // pistas que todos podem ler
	letter bool            // a carta do assassino já mostrou uma pista
	vote
}

func newCase(c crime) caseFile {
	return caseFile{crime: c, owner: map[string]int{}, open: map[string]bool{}, vote: vote{marks: map[int][]int{}}}
}

func (s Scenario) clue(id string) Clue {
	return s.Clues[slices.IndexFunc(s.Clues, func(c Clue) bool { return c.ID == id })]
}

// loose diz se a pista já apareceu e ainda não tem dono.
func (g *Game) loose(c Clue) bool {
	return g.done.done[c.Puzzle] && g.file.owner[c.ID] == 0
}

// takeClue dá a pista a quem pegou. Cada pessoa leva no máximo uma de cada enigma.
func (g *Game) takeClue(p *player, id string) {
	clue := g.scenario.clue(id)
	if !g.loose(clue) {
		return
	}
	for _, other := range g.scenario.Clues {
		if other.Puzzle == clue.Puzzle && g.file.owner[other.ID] == p.id {
			g.note(p, "uma-pista-so", "")
			return
		}
	}
	if g.sameQuestion(p, clue) {
		g.note(p, "pista-repetida", "")
		return
	}
	g.file.owner[id] = p.id
	g.done.idle = 0
	g.all(Event{Kind: "clue", Who: p.id, ID: id})
	page := g.file.pages[id]
	g.to(p.id, Read{page.Title, page.Text, g.lieFor(p, id)})
	g.tellCase()
}

// share abre uma pista para todos lerem.
func (g *Game) share(id string, who int) {
	g.file.open[id] = true
	g.tellCase() // o texto chega antes do aviso
	g.all(Event{Kind: "shared", Who: who, ID: id})
}

// readLetter usa a carta da arca, uma vez por partida, para todos conferirem uma pista que alguém pegou.
func (g *Game) readLetter(p *player, id string) {
	if !g.file.voting || g.file.letter || !p.free() || !g.near(p, kindChest) || g.file.owner[id] == 0 || g.file.open[id] {
		return
	}
	g.file.letter = true
	g.done.idle = 0
	g.share(id, p.id)
}

// openAbandoned abre as pistas de quem caiu e não voltou, para ninguém ficar sem elas.
func (g *Game) openAbandoned() {
	for _, c := range g.scenario.Clues {
		id := g.file.owner[c.ID]
		if id == 0 || g.file.open[c.ID] {
			continue
		}
		if p := g.player(id); p == nil || !p.connected && p.gone >= seatTimeout {
			g.share(c.ID, 0)
		}
	}
}

// tellCase manda a cada pessoa o caderno dela.
func (g *Game) tellCase() {
	for _, p := range g.players {
		if p.connected {
			g.to(p.id, g.notebook(p))
		}
	}
}

func (g *Game) notebook(p *player) Notebook {
	f := g.file
	n := Notebook{Voting: f.voting, Letter: f.letter, Voted: []int{}, Tied: append([]string{}, f.tied...), Mine: f.marks[p.id], Memos: append([]Memo{}, p.memos...)}
	for _, c := range g.scenario.Clues {
		s := ClueState{ID: c.ID, Out: g.done.done[c.Puzzle], Owner: f.owner[c.ID], Open: f.open[c.ID]}
		if s.Open || s.Owner == p.id {
			s.Text = f.pages[c.ID].Text
		}
		if s.Owner == p.id && !s.Open {
			s.Lie = g.lieFor(p, c.ID)
		}
		n.Clues = append(n.Clues, s)
	}
	for _, other := range g.players {
		if f.marks[other.id] != nil {
			n.Voted = append(n.Voted, other.id)
		}
	}
	return n
}
