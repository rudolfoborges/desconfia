package game

import (
	"fmt"
	"math/rand/v2"
)

// draw junta tudo que um enredo sorteia para uma partida: respostas, papéis e peças dos enigmas.
type draw struct {
	r      *rand.Rand
	people int
	m      Mystery
	toys   Toys
	papers []written
	things []Object // o que não é papel, com o ID que o enredo deu
}

type written struct {
	at Object
	page
}

func newDraw(r *rand.Rand, people int) *draw {
	return &draw{r: r, people: people, m: Mystery{pages: map[string]page{}, answers: map[string]string{}}, toys: newToys()}
}

// put deixa algo escrito em um lugar da casa.
func (d *draw) put(o Object, kind, label string, p page) {
	o.Kind, o.Label = kind, label
	d.papers = append(d.papers, written{o, p})
}

// letter é put para o achado mais comum, um papel.
func (d *draw) letter(o Object, p page) { d.put(o, kindLetter, "um papel", p) }

// thing põe uma peça de enigma em um lugar sorteado.
func (d *draw) thing(o Object, id, kind, label string) {
	o.ID, o.Kind, o.Label = id, kind, label
	d.things = append(d.things, o)
}

// finish embaralha os papéis antes de dar nome, para o número não entregar qual achado vale.
func (d *draw) finish() (Mystery, []Object, Toys) {
	d.r.Shuffle(len(d.papers), func(i, j int) { d.papers[i], d.papers[j] = d.papers[j], d.papers[i] })
	objects := make([]Object, len(d.papers))
	for i, f := range d.papers {
		f.at.ID = fmt.Sprintf("achado-%d", i)
		d.m.pages[f.at.ID], objects[i] = f.page, f.at
	}
	return d.m, append(objects, d.things...), d.toys
}

func clueFor(puzzle, title, text string) page { return page{title, text, puzzle, true} }

// slot é um lugar onde algo pode aparecer.
func slot(f int, x, y, z float64) Object { return Object{F: f, X: x, Y: y, Z: z} }

// spots são lugares no chão de um andar, em pares x, z.
func spots(f int, xz ...float64) []Object {
	out := make([]Object, 0, len(xz)/2)
	for i := 0; i < len(xz); i += 2 {
		out = append(out, slot(f, xz[i], 0, xz[i+1]))
	}
	return out
}

// deal embaralha os lugares e entrega um de cada vez.
func deal(r *rand.Rand, slots []Object) func() Object {
	order, next := r.Perm(len(slots)), 0
	return func() Object {
		next++
		return slots[order[next-1]]
	}
}

func pick[T any](r *rand.Rand, list []T) T { return list[r.IntN(len(list))] }
