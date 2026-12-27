package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
)

// A sopa do general: achar as páginas da receita, decifrar cada ingrediente e jogar no caldeirão, na ordem.
// Cada pessoa carrega um por vez e pode largar em qualquer lugar. Ao ir embora, o assassino devolve tudo.

const puzzleStew = "sopa"

type stew struct {
	pot    []string       // o que já está no caldeirão, na ordem
	strewn map[string]Vec // o que largaram fora do lugar
}

func newStew() stew { return stew{strewn: map[string]Vec{}} }

func (g *Game) takeItem(p *player, id string) {
	if p.holding || p.peel || p.load {
		g.note(p, "maos-cheias", "")
		return
	}
	g.dropItem(p) // quem já levava um deixa ali e fica com o outro
	delete(g.objects, id)
	delete(g.stew.strewn, id)
	p.item = id
	g.all(Event{Kind: "take", Who: p.id, ID: id})
	g.all(g.progress())
}

// dropItem larga o ingrediente nos pés da pessoa.
func (g *Game) dropItem(p *player) {
	if p.item == "" {
		return
	}
	g.stew.strewn[p.item] = p.pos
	g.lay(p.item)
	p.item = ""
	g.all(g.progress())
}

// lay põe o ingrediente na casa: no lugar dele, ou onde o largaram.
func (g *Game) lay(id string) {
	i := slices.IndexFunc(g.finds, func(o Object) bool { return o.ID == id })
	if i < 0 {
		return
	}
	o := g.finds[i]
	if at, ok := g.stew.strewn[id]; ok {
		o.F, o.X, o.Y, o.Z = at.F, at.X, 0, at.Z
	}
	g.objects[id] = o
}

// layAll refaz o lugar de todos, depois que a casa foi montada de novo.
func (g *Game) layAll() {
	for id := range g.stew.strewn {
		g.lay(id)
	}
	for _, id := range g.stew.pot {
		delete(g.objects, id)
	}
	for _, p := range g.players {
		delete(g.objects, p.item)
	}
}

// tidy devolve ao lugar o que ficou pelo chão. O assassino é organizado.
func (g *Game) tidy() {
	if len(g.stew.strewn) == 0 {
		return
	}
	ids := g.stew.strewn
	g.stew.strewn = map[string]Vec{}
	for id := range ids {
		g.lay(id)
	}
	g.all(g.progress())
	g.all(Event{Kind: "tidy"})
}

// useSoup joga o que a pessoa leva, mostra a carta do fundo ou serve um gole.
func (g *Game) useSoup(p *player) {
	switch {
	case p.item != "" && len(g.stew.pot) < len(g.mystery.recipe):
		g.throwIn(p)
	default:
		g.drink(p)
	}
}

func (g *Game) throwIn(p *player) {
	for _, z := range g.plot.Puzzles {
		if z.ID == puzzleStew && !g.ready(z) {
			g.note(p, "sopa-cedo", "")
			return
		}
	}
	id := p.item
	p.item = ""
	if id != g.mystery.recipe[len(g.stew.pot)] {
		g.lay(id)
		p.burps++
		g.all(Event{Kind: "burp", Who: p.id, ID: id})
		g.all(g.progress())
		if p.taste == "" {
			g.pour(p)
		}
		return
	}
	g.stew.pot = append(g.stew.pot, id)
	g.all(Event{Kind: "plop", Who: p.id, ID: id})
	p.knows[puzzleStew] = true // quem trouxe ajudou, mesmo sem ter lido a receita
	g.news()
	if len(g.stew.pot) == len(g.mystery.recipe) {
		g.solve(puzzleStew, p)
	}
}

type ingredient struct{ id, label, riddle string }

// recipe sorteia o que vai na panela e espalha uma página para cada ingrediente, com uma charada.
func (d *draw) recipe(title string, all []ingredient, at func() Object, cellar, attic, rest []Object) {
	size := chestSize(d.people)
	pantry := make([]Object, len(all))
	riddles, labels := map[string]string{}, map[string]string{}
	for i, in := range all {
		pantry[i] = Object{ID: in.id, Label: in.label}
		riddles[in.id], labels[in.id] = in.riddle, in.label
	}
	var items []Object
	d.m.recipe, items = drawRecipe(d.r, pantry, size, cellar, attic, rest)
	order := make([]string, size)
	for i, id := range d.m.recipe {
		order[i] = labels[id]
		d.letter(at(), clueFor(puzzleStew, title+", página "+fmt.Sprint(i+1), fmt.Sprintf(
			"%s ingrediente: %s.\n\nMexa sem olhar para dentro.", capital(ordinals[i]), riddles[id])))
	}
	d.things = append(d.things, items...)
	d.m.answers[puzzleStew] = "A panela pedia, nesta ordem, " + listed(order) + "."
}

// drawRecipe escolhe o que vai na sopa e onde cada ingrediente começa. Dos que valem, um fica no porão e outro no sótão,
// para as duas portas fazerem falta. Os que não valem também se espalham, para o lugar não entregar nada.
func drawRecipe(r *rand.Rand, all []Object, size int, cellar, attic, rest []Object) (recipe []string, objects []Object) {
	order := r.Perm(len(all))
	below, above, around := deal(r, cellar), deal(r, attic), deal(r, rest)
	hidden := r.Perm(size)[:2]
	for i, n := range order {
		at := around
		if i < size {
			recipe = append(recipe, all[n].ID)
			switch i {
			case hidden[0]:
				at = below
			case hidden[1]:
				at = above
			}
		} else if i == size {
			at = below
		} else if i == size+1 {
			at = above
		}
		spot := at()
		spot.ID, spot.Kind, spot.Label = all[n].ID, kindItem, all[n].Label
		objects = append(objects, spot)
	}
	// Na ordem da lista, senão os primeiros da mensagem seriam a receita.
	slices.SortFunc(objects, func(a, b Object) int { return strings.Compare(a.ID, b.ID) })
	return recipe, objects
}
