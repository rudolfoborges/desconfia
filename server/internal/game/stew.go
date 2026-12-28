package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
)

// The general's soup: find the recipe pages, work out each ingredient and throw it in the cauldron, in order.
// Each person carries one at a time and can leave it anywhere. When the killer goes, he puts everything back.

const puzzleStew = "soup"

type stew struct {
	pot    []string       // what is in the cauldron, in order
	strewn map[string]Vec // what was left out of its place
}

func newStew() stew { return stew{strewn: map[string]Vec{}} }

func (g *Game) takeItem(p *player, id string) {
	if p.holding || p.peel || p.load {
		g.note(p, "hands-full", "")
		return
	}
	g.dropItem(p) // whoever was already carrying one leaves it there and takes the other
	delete(g.objects, id)
	delete(g.stew.strewn, id)
	p.item = id
	g.all(Event{Kind: "take", Who: p.id, ID: id})
	g.all(g.progress())
}

// dropItem leaves the ingredient at the person's feet.
func (g *Game) dropItem(p *player) {
	if p.item == "" {
		return
	}
	g.stew.strewn[p.item] = p.pos
	g.lay(p.item)
	p.item = ""
	g.all(g.progress())
}

// lay puts the ingredient in the house: in its place, or where it was left.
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

// layAll places all of them again, after the house was rebuilt.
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

// tidy puts back what was left on the floor. The killer is an orderly man.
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

// useSoup throws in what the person carries, shows the letter at the bottom or serves a sip.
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
			g.note(p, "soup-early", "")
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
	p.knows[puzzleStew] = true // whoever brought it helped, even without having read the recipe
	g.news()
	if len(g.stew.pot) == len(g.mystery.recipe) {
		g.solve(puzzleStew, p)
	}
}

type ingredient struct{ id, label, riddle string }

// recipe draws what goes in the pot and leaves one page for each ingredient, with a riddle.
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

// drawRecipe picks what goes in the soup and where each ingredient starts. Of the right ones, one is in the cellar and another in
// the attic, so that both doors are needed. The wrong ones are spread too, so that the place gives nothing away.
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
	// In the order of the list, or the first ones in the message would be the recipe.
	slices.SortFunc(objects, func(a, b Object) int { return strings.Compare(a.ID, b.ID) })
	return recipe, objects
}
