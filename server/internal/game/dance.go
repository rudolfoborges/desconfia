package game

import (
	"math"
	"slices"
	"strconv"
	"strings"
)

// A dança: só quem lê o livro vê os passos, e outra pessoa para em cima de cada desenho do tapete, na ordem.

const (
	puzzleDance = "danca"
	tileHalf    = 0.47
	tileGap     = 0.95
	danceStay   = 0.55 // segundos parado em cima para valer, senão atravessar o tapete já erraria
)

type Dance struct {
	Steps []int
	Step  int
	Who   int
	Tile  int // onde a pessoa está pisando, ou -1
	For   float64
}

// dance põe os oito desenhos em volta de at, com o meio livre.
func (d *draw) dance(at Object) {
	order, n := d.r.Perm(symbolCount), 0
	for i := range 9 {
		if i == 4 {
			continue
		}
		tile := slot(at.F, at.X+float64(i%3-1)*tileGap, 0, at.Z+float64(i/3-1)*tileGap)
		d.thing(tile, kindTile+"-"+strconv.Itoa(order[n]), kindTile, symbolNames[order[n]])
		n++
	}
}

func danceSize(people int) int { return min(7, 3+people) }

func (g *Game) useSteps(p *player) {
	if g.solvedNote(p, puzzleDance) || !g.sit(p, kindSteps) {
		return
	}
	if len(g.toys.Dance.Steps) == 0 {
		g.drawSteps()
	}
	g.to(p.id, Open{Kind: kindSteps})
	g.showSteps(p)
}

func (g *Game) drawSteps() {
	t := &g.toys.Dance
	t.Steps, t.Step = nil, 0
	for len(t.Steps) < danceSize(len(g.players)) {
		n := g.rng.IntN(symbolCount)
		if last := len(t.Steps) - 1; last < 0 || t.Steps[last] != n {
			t.Steps = append(t.Steps, n)
		}
	}
}

func (g *Game) showSteps(p *player) {
	g.to(p.id, Show{Kind: kindSteps, Nums: append([]int{g.toys.Dance.Step}, g.toys.Dance.Steps...)})
}

func (g *Game) stopDance() { g.toys.Dance = Dance{Tile: -1} }

// tileUnder é o desenho debaixo dos pés, ou -1.
func (g *Game) tileUnder(p Vec) int {
	for _, o := range g.finds {
		if o.Kind == kindTile && o.F == p.F && math.Abs(o.X-p.X) <= tileHalf && math.Abs(o.Z-p.Z) <= tileHalf {
			n, _ := strconv.Atoi(strings.TrimPrefix(o.ID, kindTile+"-"))
			return n
		}
	}
	return -1
}

func (g *Game) followDance(dt float64) {
	t := &g.toys.Dance
	if len(t.Steps) == 0 || g.done.done[puzzleDance] {
		return
	}
	reader := g.at(kindSteps)
	if reader == nil {
		return
	}
	dancer := g.player(t.Who)
	if dancer == nil || !dancer.free() || dancer == reader || g.tileUnder(dancer.pos) < 0 && t.For > danceStay {
		i := slices.IndexFunc(g.players, func(p *player) bool { return p != reader && p.free() && g.tileUnder(p.pos) >= 0 })
		if i < 0 {
			t.Who, t.Tile, t.For = 0, -1, 0
			return
		}
		dancer = g.players[i]
		if t.Who != dancer.id {
			t.Who, t.Tile, t.For = dancer.id, -1, 0
		}
	}
	tile := g.tileUnder(dancer.pos)
	if tile != t.Tile {
		t.Tile, t.For = tile, 0
		return
	}
	was := t.For
	if t.For += dt; tile < 0 || was >= danceStay || t.For < danceStay {
		return
	}
	at := g.objects[kindTile+"-"+strconv.Itoa(tile)]
	if tile != t.Steps[t.Step] {
		dancer.mess++
		g.drawSteps()
		g.all(Event{Kind: "misstep", Who: dancer.id, ID: at.ID, F: at.F, X: at.X, Z: at.Z})
		g.showSteps(reader)
		return
	}
	t.Step++
	g.all(Event{Kind: "step", Who: dancer.id, ID: at.ID, F: at.F, X: at.X, Z: at.Z, Turn: t.Step})
	if t.Step < len(t.Steps) {
		g.showSteps(reader)
		return
	}
	reader.panel = ""
	g.stopDance()
	g.solve(puzzleDance, dancer, reader)
}
