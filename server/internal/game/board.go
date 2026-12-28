package game

import (
	"fmt"
	"math"
	"strings"
)

// The board: a single pointer, pushed by every hand at once. Wherever it stops, that letter joins the word.
// One hand pulling the wrong way gets in the way of all, and nobody knows whose it is.

const (
	puzzleBoard = "board"

	boardCols  = 7.0
	boardRows  = 4.0
	boardErase = 26  // the cell that erases the last letter
	boardSpeed = 2.1 // cells per second, with everybody pushing the same way
	boardStill = 0.3 // below this, the pointer counts as stopped
	boardStay  = 0.9
	boardHands = 2
)

var letterOrdinals = []string{"primeira", "segunda", "terceira", "quarta", "quinta", "sexta"}

// word picks the word by the size of the group and leaves one letter on each paper. A letter never repeats in a row,
// because the pointer has to move away before it counts again.
func (d *draw) word(words []string, at func(i int) Object, titles []string, line string) {
	size := chestSize(d.people)
	var fit []string
	for _, w := range words {
		if len(w) == size {
			fit = append(fit, w)
		}
	}
	w := pick(d.r, fit)
	d.toys.Board.Word = w
	order, title := d.r.Perm(size), d.r.Perm(len(titles))
	for i, n := range order {
		d.letter(at(i), clueFor(puzzleBoard, titles[title[i]], fmt.Sprintf(line, letterOrdinals[n], w[n:n+1])))
	}
	d.m.answers[puzzleBoard] = "A palavra era " + w + "."
}

type Push struct{ X, Z float64 }

type Board struct {
	Word  string
	Typed string
	X, Z  float64
	Over  int // the cell where it last stopped, so as not to repeat the letter by accident
	For   float64
	Push  map[int]Push
}

func (b Board) cell() int { return int(b.Z)*int(boardCols) + int(b.X) }

func (g *Game) touching() int {
	n := 0
	for _, p := range g.players {
		if p.panel == kindBoard {
			n++
		}
	}
	return n
}

func (g *Game) useBoard(p *player) {
	switch {
	case g.done.done[puzzleBoard]:
		g.solvedNote(p, puzzleBoard)
	case !g.canSolve(puzzleBoard):
		g.note(p, "board-early", "")
	default:
		p.panel = kindBoard
		g.to(p.id, Open{Kind: kindBoard, Size: len(g.toys.Board.Word)})
		g.to(p.id, Show{Kind: kindBoard, Text: g.toys.Board.Typed})
	}
}

func (g *Game) push(p *player, x, z float64) {
	if p.panel != kindBoard || !finite(x, z) {
		return
	}
	if d := math.Hypot(x, z); d > 1 {
		x, z = x/d, z/d
	}
	g.toys.Board.Push[p.id] = Push{x, z}
}

func (g *Game) slidePointer(dt float64) {
	t, hands := &g.toys.Board, g.touching()
	if g.done.done[puzzleBoard] || t.Word == "" {
		return
	}
	if hands < boardHands { // the cell where it rests does not count. At first, it is the one with no letter
		t.Over, t.For = t.cell(), 0
		return
	}
	var x, z float64
	for _, p := range g.players {
		if p.panel == kindBoard {
			x += t.Push[p.id].X / float64(hands)
			z += t.Push[p.id].Z / float64(hands)
		}
	}
	t.X = math.Max(0.1, math.Min(boardCols-0.1, t.X+x*boardSpeed*dt))
	t.Z = math.Max(0.1, math.Min(boardRows-0.1, t.Z+z*boardSpeed*dt))
	cell := t.cell()
	if cell != t.Over && t.Over >= 0 {
		t.Over, t.For = -1, 0
	}
	if math.Hypot(x, z) > boardStill || cell == t.Over || cell > boardErase {
		t.For = 0
		return
	}
	if t.For += dt; t.For < boardStay {
		return
	}
	t.Over, t.For = cell, 0
	if cell == boardErase {
		t.Typed = t.Typed[:max(0, len(t.Typed)-1)]
	} else {
		t.Typed += string(rune('A' + cell))
	}
	g.all(Event{Kind: "letter", ID: strings.ToLower(string(rune('A' + min(cell, 26))))})
	if len(t.Typed) == len(t.Word) && t.Typed != t.Word {
		g.all(Event{Kind: "cackle", Text: t.Typed})
		t.Typed = ""
	}
	var hold []*player
	for _, p := range g.players {
		if p.panel == kindBoard {
			hold = append(hold, p)
			g.to(p.id, Show{Kind: kindBoard, Text: t.Typed})
		}
	}
	if t.Typed == t.Word {
		for _, p := range hold {
			p.panel = ""
		}
		t.Push = map[int]Push{}
		g.solve(puzzleBoard, hold...)
	}
}
