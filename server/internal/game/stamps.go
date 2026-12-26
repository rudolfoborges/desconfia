package game

import (
	"slices"
	"strings"
)

// O cartório: o papel precisa dos carimbos na ordem, e quem carimbou não pode carimbar o próximo.
// Ele passa de mão em mão até a mesa em que tudo é registrado.

const (
	puzzleStamps = "cartorio"
	paperID      = "papelada" // anda pela casa como os ingredientes da sopa
)

type Stamps struct {
	Order []string // os guichês que valem, na ordem
	Done  []string
	Last  int // quem deu o último carimbo
}

// station é um guichê. Os que ficam atrás das portas trancadas valem sempre, para as duas fazerem falta.
type station struct {
	id, name string
	always   bool
}

var stampLines = map[string][]string{
	gossipNext: {
		"Primeiro %[3]s carimba e, logo em seguida, %[2]s. Sem ninguém no meio.",
		"Assim que %[3]s carimbar, corram: o próximo é %[2]s.",
	},
	gossipApart: {
		"%[1]s e %[2]s não se falam. Nunca um carimbo logo depois do outro.",
		"Se %[3]s carimbar colado %[4]s, em qualquer ordem, o papel pega fogo.",
	},
	gossipGap: {
		"Entre %[3]s e %[2]s vai um carimbo só, de outra mesa.",
		"%[1]s e %[2]s carimbam com exatamente uma pessoa entre os dois, para não dar briga.",
	},
	gossipFirst: {"%[1]s carimba antes de todo mundo. É questão de hierarquia."},
	gossipLast:  {"%[1]s só carimba no fim, depois de reclamar da fila inteira."},
	gossipInner: {
		"%[1]s não abre nem fecha a fila. Tem trauma de ponta.",
		"Nada de começar ou terminar por %[3]s. Já deu processo.",
	},
	gossipSide: {
		"%[1]s carimba em algum momento antes %[4]s. Quando, ninguém garante.",
		"%[1]s passa na frente %[4]s, e não precisa ser logo na frente.",
	},
}

// stamps sorteia os guichês que valem, a ordem deles e os avisos que levam a ela.
func (d *draw) stamps(all []station, at func() Object, titles []string) {
	size := chestSize(d.people)
	var chosen, rest []station
	for _, s := range all {
		if s.always {
			chosen = append(chosen, s)
		} else {
			rest = append(rest, s)
		}
	}
	for _, i := range d.r.Perm(len(rest))[:size-len(chosen)] {
		chosen = append(chosen, rest[i])
	}
	slices.SortFunc(chosen, func(a, b station) int { return strings.Compare(a.id, b.id) })
	order, list := drawSeats(d.r, size)
	names := make([]string, size)
	for i, n := range order {
		d.toys.Stamps.Order = append(d.toys.Stamps.Order, chosen[n].id)
		names[i] = chosen[n].name
	}
	used, title := map[string]int{}, d.r.Perm(len(titles))
	for i, f := range list {
		lines := stampLines[f.kind]
		line := lines[used[f.kind]%len(lines)]
		used[f.kind]++
		d.letter(at(), clueFor(puzzleStamps, titles[title[i]], fill4(line, chosen[f.a].name, chosen[f.b].name)))
	}
	var out []string
	for _, s := range all {
		if !slices.Contains(chosen, s) {
			out = append(out, capital(s.name)+" está de férias.")
		}
	}
	if len(out) > 0 {
		d.letter(at(), clueFor(puzzleStamps, "Aviso de férias", strings.Join(out, "\n")))
	}
	d.m.answers[puzzleStamps] = "Os carimbos eram, nesta ordem, " + listed(names) + "."
}

func (g *Game) stamp(p *player, id string) {
	t := &g.toys.Stamps
	switch {
	case g.solvedNote(p, puzzleStamps):
		return
	case p.item != paperID:
		g.note(p, "carimbo-sem-papel", "")
		return
	case !slices.Contains(t.Order, id):
		g.note(p, "carimbo-almoco", "")
		return
	case slices.Contains(t.Done, id):
		g.note(p, "carimbo-ja", "")
		return
	case t.Last == p.id:
		g.note(p, "carimbo-conflito", "")
		return
	}
	if len(t.Done) < len(t.Order) && t.Order[len(t.Done)] != id {
		p.mess++
		t.Last = 0
		if n := len(t.Done); n > 0 {
			t.Done = t.Done[:n-1]
		}
		g.all(Event{Kind: "denied", Who: p.id, ID: id})
		g.news()
		return
	}
	t.Done, t.Last = append(t.Done, id), p.id
	p.knows[puzzleStamps] = true
	g.all(Event{Kind: "stamp", Who: p.id, ID: id})
	g.news()
}

func (g *Game) deliverPaper(p *player) {
	t := &g.toys.Stamps
	switch {
	case g.solvedNote(p, puzzleStamps):
	case p.item != paperID:
		g.note(p, "tabeliao-sem-papel", "")
	case len(t.Done) < len(t.Order) || !g.canSolve(puzzleStamps):
		g.note(p, "tabeliao-falta", "")
	default:
		p.item = ""
		delete(g.stew.strewn, paperID)
		g.solve(puzzleStamps, p)
	}
}

// canSolve diz se os enigmas que vêm antes já caíram.
func (g *Game) canSolve(puzzle string) bool {
	for _, z := range g.plot.Puzzles {
		if z.ID == puzzle {
			return g.ready(z)
		}
	}
	return false
}
