package game

import (
	"math"
	"slices"
	"strconv"
	"strings"
)

// The dance: only whoever reads the book sees the steps, and another person stands on each drawing of the rug, in order.

const (
	puzzleDance = "dance"
	tileHalf    = 0.47
	tileGap     = 0.95
	danceStay   = 0.55 // seconds standing on it before it counts, or crossing the rug would already be a mistake
)

type Dance struct {
	Steps []int
	Step  int
	Who   int
	Tile  int // where the person is standing, or -1
	For   float64
	Told  []int // who peeked and has already been told
}

// dance puts the eight drawings around at, with the middle free.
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
	if g.solvedNote(p, puzzleDance) {
		return
	}
	g.open(p, kindSteps, Open{})
	if len(g.toys.Dance.Steps) == 0 {
		g.drawSteps()
	}
	g.showSteps()
}

func (g *Game) drawSteps() {
	t := &g.toys.Dance
	t.Steps, t.Step, t.Told = nil, 0, nil
	for len(t.Steps) < danceSize(len(g.players)) {
		n := g.rng.IntN(symbolCount)
		if last := len(t.Steps) - 1; last < 0 || t.Steps[last] != n {
			t.Steps = append(t.Steps, n)
		}
	}
	g.redrawn(kindSteps)
}

func (g *Game) showSteps() {
	g.show(kindSteps, Show{Kind: kindSteps, Nums: append([]int{g.toys.Dance.Step}, g.toys.Dance.Steps...)})
}

func (g *Game) stopDance() {
	g.toys.Dance = Dance{Tile: -1}
	g.redrawn(kindSteps)
}

// scold tells off whoever peeked at the book and went to dance: that person's steps do not count.
func (g *Game) scold() {
	t := &g.toys.Dance
	for _, p := range g.players {
		on := p.free() && slices.Contains(p.peeked, kindSteps) && g.tileUnder(p.pos) >= 0
		if on && !slices.Contains(t.Told, p.id) && g.spoiled(p, kindSteps) {
			t.Told = append(t.Told, p.id)
		}
	}
}

// tileUnder is the drawing under somebody's feet, or -1.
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
	g.scold()
	dancer := g.player(t.Who)
	if dancer == nil || !dancer.free() || dancer == reader || g.tileUnder(dancer.pos) < 0 && t.For > danceStay {
		i := slices.IndexFunc(g.players, func(p *player) bool {
			return p != reader && p.free() && !slices.Contains(p.peeked, kindSteps) && g.tileUnder(p.pos) >= 0
		})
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
		g.showSteps()
		return
	}
	t.Step++
	g.all(Event{Kind: "step", Who: dancer.id, ID: at.ID, F: at.F, X: at.X, Z: at.Z, Turn: t.Step})
	if t.Step < len(t.Steps) {
		g.showSteps()
		return
	}
	g.stopDance()
	g.solve(puzzleDance, dancer, reader)
}
