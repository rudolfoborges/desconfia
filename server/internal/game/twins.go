package game

import (
	"fmt"
	"maps"
)

// Os quartos iguais: cada quarto de cima deveria ser igual ao de baixo. Um grupo olha em cima, outro embaixo,
// e a plaquinha vai na porta dos que têm algo diferente.

const (
	puzzleTwins = "quartos"
	twinRooms   = 6
	twinLooks   = 4 // variações de cada enfeite; o desenho delas fica no navegador
)

// twinDecor são os enfeites que podem mudar em cada quarto.
var twinDecor = []string{"quadro", "abajur", "colcha", "vaso"}

type Twins struct {
	Odd   map[string]bool // as plaquinhas dos quartos diferentes
	Signs map[string]bool // as penduradas
}

func signID(room int) string { return fmt.Sprintf("plaquinha-%d", room) }

// twins sorteia os enfeites dos dois andares. at diz onde fica um enfeite de um quarto, de 1 a 6.
func (d *draw) twins(at func(f, room int, decor string) Object) {
	odd := 2 + d.r.IntN(3)
	different := d.r.Perm(twinRooms)[:odd]
	for room := 1; room <= twinRooms; room++ {
		change := -1
		for _, n := range different {
			if n == room-1 {
				change = d.r.IntN(len(twinDecor))
				d.toys.Twins.Odd[signID(room)] = true
			}
		}
		for i, decor := range twinDecor {
			look := d.r.IntN(twinLooks)
			d.thing(at(1, room, decor), fmt.Sprintf("%s-1-%d-%d", decor, room, look), kindDecor, "o enfeite")
			if i == change {
				look = (look + 1 + d.r.IntN(twinLooks-1)) % twinLooks
			}
			d.thing(at(2, room, decor), fmt.Sprintf("%s-2-%d-%d", decor, room, look), kindDecor, "o enfeite")
		}
	}
}

func (g *Game) hangSign(p *player, id string) {
	if g.solvedNote(p, puzzleTwins) {
		return
	}
	t := &g.toys.Twins
	if t.Signs[id] {
		delete(t.Signs, id)
	} else {
		t.Signs[id] = true
	}
	p.knows[puzzleTwins] = true
	g.done.idle = 0
	g.all(Event{Kind: "sign", Who: p.id, ID: id})
}

func (g *Game) compare(p *player) {
	t := &g.toys.Twins
	switch {
	case g.solvedNote(p, puzzleTwins):
	case len(t.Signs) == 0:
		g.note(p, "campainha-vazia", "")
	case maps.Equal(t.Signs, t.Odd):
		g.solve(puzzleTwins, p)
	default:
		p.mess++
		t.Signs = map[string]bool{}
		g.all(Event{Kind: "alarm", Who: p.id})
	}
}
