package game

import (
	"math"
	"math/bits"
)

// The message in the sand: the pool is full of it, and who stops there sinks and leaves a mark. From the springboard,
// somebody sees from above what the plane needs to read and guides the others. Stopping again on a mark smooths it out.

const (
	puzzleSand = "sand"
	poolID     = "pool" // the box of the house that this plot takes away

	sandCols = 6
	sandRows = 4

	sandSink   = 0.7  // seconds standing still until the feet go down
	sandStill  = 0.25 // moving less than this is standing still
	sandAgain  = 0.6  // how far to go before sinking again
	sandLimit  = 3    // the plane misreads with more wrong marks than this
	crabHold   = 35.0 // how long the crab hangs on
	sandGrace  = 3.0  // seconds after a misreading in which nobody sinks
	planeReads = 6    // what the plane understands, in web/src/lines.json
)

var sandPit = Area{11.4, 4.3, 16.8, 7.7}

type Sand struct {
	Sign   int          // which drawing the plane needs
	Marks  int          // one bit for each cell
	Wrong  map[int]int  // cells marked out of place, by person
	Feet   map[int]Foot // who is on the sand
	Crab   int          // who has a crab on the foot, and for how long
	For    float64
	Grace  float64
	Misled int
}

// Foot is where somebody stopped, and for how long.
type Foot struct {
	At    Vec
	Still float64
	Down  bool // already sunk there
}

func (d *draw) sand() {
	size := 0
	switch {
	case d.people > 4:
		size = 2
	case d.people > 2:
		size = 1
	}
	var fit []int
	for i, s := range sandSigns {
		if s.size == size {
			fit = append(fit, i)
		}
	}
	d.toys.Sand.Sign, d.toys.Sand.Misled = pick(d.r, fit), d.r.IntN(planeReads)
}

func sandCell(p Vec) int {
	col := int((p.X - sandPit.X1) / (sandPit.X2 - sandPit.X1) * sandCols)
	row := int((p.Z - sandPit.Z1) / (sandPit.Z2 - sandPit.Z1) * sandRows)
	return min(row, sandRows-1)*sandCols + min(col, sandCols-1)
}

func (g *Game) useSpringboard(p *player) {
	if g.solvedNote(p, puzzleSand) {
		return
	}
	p.knows[puzzleSand] = true
	g.open(p, kindSpringboard, Open{})
	g.showSand()
}

// sandSlack is how many wrong marks the plane forgives.
func (g *Game) sandSlack() int {
	if g.saboteur != 0 {
		return 2
	}
	return 1
}

// showSand draws the sand from above, only for who is on the springboard.
func (g *Game) showSand() {
	t := &g.toys.Sand
	target := sandSigns[t.Sign].cells()
	nums := []int{sandCols, sandRows, bits.OnesCount(uint(t.Marks &^ target)), sandLimit, t.Crab}
	for i := range sandCols * sandRows {
		nums = append(nums, target>>i&1|t.Marks>>i&1<<1)
	}
	g.show(kindSpringboard, Show{Kind: kindSpringboard, Nums: nums})
}

// tickSand sinks who stops on the sand. The plane only comes by while somebody is on the springboard.
func (g *Game) tickSand(dt float64) {
	t := &g.toys.Sand
	if !g.plot.has(puzzleSand) || g.done.done[puzzleSand] {
		return
	}
	t.Grace = math.Max(0, t.Grace-dt)
	if t.For -= dt; t.Crab != 0 && t.For <= 0 {
		t.Crab, t.For = 0, 0
		g.showSand()
	}
	watched := g.at(kindSpringboard) != nil
	for _, p := range g.players {
		f, on := t.Feet[p.id]
		if !watched || t.Grace > 0 || g.killer.state != resting || !p.free() || p.pos.F != g.objects[kindSpringboard].F || !sandPit.holds(p.pos) {
			delete(t.Feet, p.id)
			continue
		}
		moved := flat(f.At, p.pos)
		switch {
		case !on || f.Down && moved > sandAgain || !f.Down && moved > sandStill:
			f = Foot{At: p.pos}
		case !f.Down:
			if f.Still += dt; f.Still >= sandSink {
				f.Down = true
				t.Feet[p.id] = f
				if g.sink(p); g.done.done[puzzleSand] || t.Grace > 0 {
					return
				}
			}
		}
		t.Feet[p.id] = f
	}
}

// sink marks the cell under somebody, or smooths it out.
func (g *Game) sink(p *player) {
	t := &g.toys.Sand
	if t.Crab == p.id {
		return
	}
	cell := sandCell(p.pos)
	t.Marks ^= 1 << cell
	p.knows[puzzleSand] = true
	g.done.idle = 0
	target := sandSigns[t.Sign].cells()
	down := t.Marks >> cell & 1
	if down == 1 && target>>cell&1 == 0 {
		t.Wrong[p.id]++
	}
	g.all(Event{Kind: "sink", Who: p.id, F: p.pos.F, X: p.pos.X, Z: p.pos.Z, Turn: down})
	wrong := bits.OnesCount(uint(t.Marks &^ target))
	switch {
	case target&^t.Marks == 0 && wrong <= g.sandSlack():
		actors := []*player{p}
		if q := g.at(kindSpringboard); q != nil {
			actors = append(actors, q)
		}
		g.solve(puzzleSand, actors...)
		return
	case wrong > sandLimit:
		g.misread(p)
	}
	g.showSand()
}

// misread is the plane understanding something else. It clears the sand and leaves a crab on whoever got lost the most.
func (g *Game) misread(p *player) {
	t := &g.toys.Sand
	worst := p.id
	for _, q := range g.players {
		if q.connected && t.Wrong[q.id] > t.Wrong[worst] {
			worst = q.id
		}
	}
	if q := g.player(worst); q != nil {
		q.mess++
	}
	t.Misled = (t.Misled + 1) % planeReads
	t.Marks, t.Grace = 0, sandGrace
	clear(t.Wrong)
	clear(t.Feet)
	if g.sandWalkers() > 1 { // alone, there would be nobody left to walk
		t.Crab, t.For = worst, crabHold
		g.note(g.player(worst), "sand-crab", "")
	}
	pool := sandPit.middle()
	g.all(Event{Kind: "misread", Who: worst, F: g.objects[kindSpringboard].F, X: pool.X, Z: pool.Z, Turn: t.Misled, Text: crabbed(t.Crab)})
}

func crabbed(who int) string {
	if who == 0 {
		return ""
	}
	return "crab"
}

// sandWalkers is how many people can be on the sand while one is on the springboard.
func (g *Game) sandWalkers() int { return g.Connected() - 1 }

func (g *Game) sandThings() []ThingState {
	t := &g.toys.Sand
	if !g.plot.has(puzzleSand) {
		return nil
	}
	list := []ThingState{{ID: kindSand, F: g.objects[kindSand].F, X: g.objects[kindSand].X, Z: g.objects[kindSand].Z, N: t.Marks}}
	if p := g.player(t.Crab); p != nil {
		list = append(list, ThingState{ID: "crab", F: p.pos.F, X: p.pos.X, Z: p.pos.Z, Yaw: t.For, N: p.id})
	}
	return list
}
