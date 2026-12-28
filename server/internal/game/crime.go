package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
)

// The crime of the match: who, where and how. Each question has two clues, and only one option survives both.

// Question is one part of the crime. The options never change; the right one is drawn.
type Question struct {
	ID      string
	Label   string
	Options []string
}

// Clue is a clue to the crime. It is in the object with the same ID and shows up when its puzzle is solved.
type Clue struct {
	ID       string
	Label    string
	Puzzle   string
	Question string

	clears bool   // the text names who is in the clear, instead of who it could still be
	text   string // with %s in place of the three options
}

type crime struct {
	truth []int             // the right option of each question
	pages map[string]page   // the text of each clue
	lies  map[string]string // the same text with a lie in it, for the saboteur
}

func (p Plot) drawCrime(r *rand.Rand) crime {
	c := crime{pages: map[string]page{}, lies: map[string]string{}}
	for _, q := range p.Questions {
		order := r.Perm(len(q.Options))
		c.truth = append(c.truth, order[0])
		// Each clue leaves three options standing, and the right one is the only one in both.
		standing := [][]int{{order[0], order[1], order[2]}, {order[0], order[3], order[4]}}
		// The lie shares a single option with the other clue, and it is a wrong one.
		lie := []int{order[1], order[3], order[5]}
		for _, clue := range p.Clues {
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

// tell writes the clue that leaves these options standing.
func (c Clue) tell(q Question, standing []int) string {
	var cited []string // in the order of the options, which gives nothing away
	for i, name := range q.Options {
		if slices.Contains(standing, i) != c.clears {
			cited = append(cited, name)
		}
	}
	return fmt.Sprintf(c.text, listed(cited))
}

// listed joins names as in speech: "a, b e c".
func listed(names []string) string {
	last := len(names) - 1
	return strings.Join(names[:last], ", ") + " e " + names[last]
}

// caseFile is what the group already knows about the crime.
type caseFile struct {
	crime
	owner  map[string]int  // who took each clue
	open   map[string]bool // clues that everybody can read
	letter bool            // the killer's letter has already shown a clue
	vote
}

func newCase(c crime) caseFile {
	return caseFile{crime: c, owner: map[string]int{}, open: map[string]bool{}, vote: vote{marks: map[int][]int{}}}
}

func (p Plot) clue(id string) Clue {
	return p.Clues[slices.IndexFunc(p.Clues, func(c Clue) bool { return c.ID == id })]
}

// loose says whether the clue has shown up and nobody has taken it yet.
func (g *Game) loose(c Clue) bool {
	return g.done.done[c.Puzzle] && g.file.owner[c.ID] == 0
}

// takeClue gives the clue to whoever took it. Each person gets at most one from each puzzle.
func (g *Game) takeClue(p *player, id string) {
	clue := g.plot.clue(id)
	if !g.loose(clue) {
		return
	}
	for _, other := range g.plot.Clues {
		if other.Puzzle == clue.Puzzle && g.file.owner[other.ID] == p.id {
			g.note(p, "one-clue-only", "")
			return
		}
	}
	if g.sameQuestion(p, clue) {
		g.note(p, "clue-repeated", "")
		return
	}
	g.file.owner[id] = p.id
	g.done.idle = 0
	g.all(Event{Kind: "clue", Who: p.id, ID: id})
	page := g.file.pages[id]
	g.to(p.id, Read{page.Title, page.Text, g.lieFor(p, id)})
	g.tellCase()
}

func (g *Game) share(id string, who int) {
	g.file.open[id] = true
	g.tellCase() // the text has to arrive before the event
	g.all(Event{Kind: "shared", Who: who, ID: id})
}

// readLetter uses the letter of the last puzzle, once per match, so that everybody can check a clue that somebody took.
func (g *Game) readLetter(p *player, id string) {
	if !g.file.voting || g.file.letter || !p.free() || !g.near(p, g.plot.Letter) || g.file.owner[id] == 0 || g.file.open[id] {
		return
	}
	g.file.letter = true
	g.done.idle = 0
	g.share(id, p.id)
}

// openAbandoned opens the clues of whoever dropped out and did not come back, so that nobody goes without them.
func (g *Game) openAbandoned() {
	for _, c := range g.plot.Clues {
		id := g.file.owner[c.ID]
		if id == 0 || g.file.open[c.ID] {
			continue
		}
		if p := g.player(id); p == nil || !p.connected && p.gone >= seatTimeout {
			g.share(c.ID, 0)
		}
	}
}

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
	for _, c := range g.plot.Clues {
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
