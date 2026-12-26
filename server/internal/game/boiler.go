package game

import (
	"math/bits"
	"slices"
)

// A caldeira: cada aquecedor pesa diferente na pressão, e só quem está na frente do ponteiro vê quanto.
// Os outros abrem e fecham até acertar o alvo. Passou do limite, tudo se fecha.

const (
	puzzleBoiler = "caldeira"
	boilerHold   = 3.0 // segundos no alvo
	boilerSlack  = 5   // quanto dá para passar do alvo antes do apito
)

type Boiler struct {
	Weights map[string]int
	Open    map[string]bool
	Target  int
	Limit   int
	Hold    float64
}

// boiler escolhe pesos em que só uma combinação de aquecedores dá o alvo.
func (d *draw) boiler(heaters []string) {
	t := &d.toys.Boiler
	n := len(heaters)
	for {
		weights := make([]int, n)
		for i, w := range d.r.Perm(14)[:n] {
			weights[i] = w + 2
		}
		count := map[int]int{}
		for set := range 1 << n {
			count[sum(weights, set)]++
		}
		var good []int
		for set := range 1 << n {
			if size := bits.OnesCount(uint(set)); size >= 2 && size <= n-2 && count[sum(weights, set)] == 1 {
				good = append(good, set)
			}
		}
		if len(good) == 0 {
			continue
		}
		t.Target = sum(weights, pick(d.r, good))
		t.Limit = t.Target + boilerSlack
		for i, id := range heaters {
			t.Weights[id] = weights[i]
		}
		return
	}
}

func sum(weights []int, set int) int {
	total := 0
	for i, w := range weights {
		if set>>i&1 == 1 {
			total += w
		}
	}
	return total
}

func (g *Game) pressure() int {
	total := 0
	for id := range g.toys.Boiler.Open {
		total += g.toys.Boiler.Weights[id]
	}
	return total
}

func (g *Game) useBoiler(p *player) {
	switch {
	case g.solvedNote(p, puzzleBoiler):
	case !g.canSolve(puzzleBoiler):
		g.note(p, "caldeira-cedo", "")
	default:
		p.panel = kindBoiler
		g.to(p.id, Open{Kind: kindBoiler})
		g.showPressure()
	}
}

func (g *Game) showPressure() {
	t := &g.toys.Boiler
	for _, p := range g.players {
		if p.panel == kindBoiler {
			g.to(p.id, Show{Kind: kindBoiler, Nums: []int{g.pressure(), t.Target, t.Limit}})
		}
	}
}

func (g *Game) useHeater(p *player, id string) {
	t := &g.toys.Boiler
	switch {
	case g.solvedNote(p, puzzleBoiler):
		return
	case t.Weights[id] == 0:
		g.note(p, "aquecedor-enfeite", "")
		return
	case !g.canSolve(puzzleBoiler):
		g.note(p, "aquecedor-frio", "")
		return
	}
	if t.Open[id] {
		delete(t.Open, id)
	} else {
		t.Open[id] = true
	}
	t.Hold, g.done.idle = 0, 0
	p.knows[puzzleBoiler] = true
	g.all(Event{Kind: "hiss", Who: p.id, ID: id})
	if g.pressure() > t.Limit {
		p.mess++
		t.Open = map[string]bool{}
		g.all(Event{Kind: "whistle", Who: p.id})
	}
	g.showPressure()
}

func (g *Game) holdPressure(dt float64) {
	t := &g.toys.Boiler
	if t.Target == 0 || g.done.done[puzzleBoiler] {
		return
	}
	i := slices.IndexFunc(g.players, func(p *player) bool { return p.panel == kindBoiler })
	if i < 0 || g.pressure() != t.Target {
		t.Hold = 0
		return
	}
	if t.Hold += dt; t.Hold < boilerHold {
		return
	}
	reader := g.players[i]
	for _, p := range g.players {
		if p.panel == kindBoiler {
			p.panel = ""
		}
	}
	g.solve(puzzleBoiler, reader)
}
