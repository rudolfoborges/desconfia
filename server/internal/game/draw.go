package game

import (
	"fmt"
	"math/rand/v2"
)

// draw gathers everything that a plot draws for a match: answers, papers and puzzle pieces.
type draw struct {
	r      *rand.Rand
	people int
	m      Mystery
	toys   Toys
	papers []written
	things []Object // what is not a paper, with the ID that the plot gave it
}

type written struct {
	at Object
	page
}

func newDraw(r *rand.Rand, people int) *draw {
	return &draw{r: r, people: people, m: Mystery{pages: map[string]page{}, answers: map[string]string{}}, toys: newToys()}
}

// put leaves something written somewhere in the house.
func (d *draw) put(o Object, kind, label string, p page) {
	o.Kind, o.Label = kind, label
	d.papers = append(d.papers, written{o, p})
}

// letter is put for the most common find, a paper.
func (d *draw) letter(o Object, p page) { d.put(o, kindLetter, "um papel", p) }

func (d *draw) thing(o Object, id, kind, label string) {
	o.ID, o.Kind, o.Label = id, kind, label
	d.things = append(d.things, o)
}

// finish shuffles the papers before naming them, so that the number does not give away which find matters.
func (d *draw) finish() (Mystery, []Object, Toys) {
	d.r.Shuffle(len(d.papers), func(i, j int) { d.papers[i], d.papers[j] = d.papers[j], d.papers[i] })
	objects := make([]Object, len(d.papers))
	for i, f := range d.papers {
		f.at.ID = fmt.Sprintf("find-%d", i)
		d.m.pages[f.at.ID], objects[i] = f.page, f.at
	}
	return d.m, append(objects, d.things...), d.toys
}

func clueFor(puzzle, title, text string) page { return page{title, text, puzzle, true} }

// slot is a place where something may show up.
func slot(f int, x, y, z float64) Object { return Object{F: f, X: x, Y: y, Z: z} }

// spots are places on the floor of a level, in x, z pairs.
func spots(f int, xz ...float64) []Object {
	out := make([]Object, 0, len(xz)/2)
	for i := 0; i < len(xz); i += 2 {
		out = append(out, slot(f, xz[i], 0, xz[i+1]))
	}
	return out
}

// deal shuffles the places and hands out one at a time.
func deal(r *rand.Rand, slots []Object) func() Object {
	order, next := r.Perm(len(slots)), 0
	return func() Object {
		next++
		return slots[order[next-1]]
	}
}

func pick[T any](r *rand.Rand, list []T) T { return list[r.IntN(len(list))] }
