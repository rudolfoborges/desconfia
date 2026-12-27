package game

import (
	"fmt"
	"math"
	"math/rand/v2"
	"slices"
)

// The x-ray: bags go by on a belt that does not stop. On the screen, in the next room, only what is inside shows up,
// without the color. By the belt, only the color. A sign says which contents are forbidden in which color, so it takes
// both to pull the right ones out.

const (
	puzzleXRay = "xray"

	bagThings = 8 // what can be inside, in web/src/bags.ts
	bagColors = 5
	bagRules  = 3

	beltFrom   = 26.35 // the bags come in at the stern
	beltTo     = 22.25
	beltSpeed  = 0.42
	beltEvery  = 4.4 // seconds between one bag and the next
	bagReach   = 1.6 // how far along the belt an arm goes
	bagOutrage = 4.5 // seconds the belt stops while the owner complains
	bagTricky  = 0.42
)

type Bag struct {
	N           int // the number of the bag, from the start of the match
	What, Color int
	X           float64
}

type XRay struct {
	Need, Caught int
	Rules        [][2]int // forbidden: what, in which color
	Bags         []Bag
	Count        int
	Next         float64 // seconds to the next bag
	Halt         float64 // how long the owner still complains
	Clean        int     // allowed bags in a row
}

func (d *draw) xray() {
	t := &d.toys.XRay
	if t.Need = 5; d.people <= 3 {
		t.Need = 4
	}
	what, color := d.r.Perm(bagThings), d.r.Perm(bagColors)
	for i := range bagRules {
		t.Rules = append(t.Rules, [2]int{what[i], color[i]})
	}
}

func (t *XRay) forbidden(what, color int) bool { return slices.Contains(t.Rules, [2]int{what, color}) }

// pack fills the next bag. The allowed ones share the content or the color of a forbidden one most of the time.
func (t *XRay) pack(r *rand.Rand) Bag {
	t.Count++
	b := Bag{N: t.Count, X: beltFrom}
	if t.Clean >= 3 || r.Float64() < bagTricky {
		t.Clean = 0
		rule := pick(r, t.Rules)
		b.What, b.Color = rule[0], rule[1]
		return b
	}
	t.Clean++
	for {
		b.What, b.Color = r.IntN(bagThings), r.IntN(bagColors)
		switch rule := pick(r, t.Rules); r.IntN(4) {
		case 0, 1:
			b.What = rule[0]
		case 2:
			b.Color = rule[1]
		}
		if !t.forbidden(b.What, b.Color) {
			return b
		}
	}
}

func (g *Game) useScanner(p *player) {
	if g.solvedNote(p, puzzleXRay) {
		return
	}
	p.knows[puzzleXRay] = true
	g.open(p, kindScanner, Open{})
	g.showScan()
}

// showScan tells the screen what is inside each bag, and never the color.
func (g *Game) showScan() {
	t := &g.toys.XRay
	s := Show{Kind: kindScanner, Nums: []int{t.Caught, t.Need, int(math.Ceil(10 * t.Halt))}}
	for _, b := range t.Bags {
		s.Nums = append(s.Nums, b.N, b.What, int(math.Round(100*b.X)))
	}
	g.show(kindScanner, s)
}

// pullBag takes a bag from the belt: the one the person chose, if the arm gets there, or the nearest.
func (g *Game) pullBag(p *player, n int) {
	t := &g.toys.XRay
	if !p.free() || !g.near(p, kindBelt) || p.holding || g.solvedNote(p, puzzleXRay) {
		return
	}
	if g.at(kindScanner) == nil && len(t.Bags) == 0 {
		g.note(p, "xray-off", "")
		return
	}
	best := -1
	for i, b := range t.Bags {
		far := math.Abs(b.X - p.pos.X)
		if far > bagReach {
			continue
		}
		if b.N == n {
			best = i
			break
		}
		if best < 0 || far < math.Abs(t.Bags[best].X-p.pos.X) {
			best = i
		}
	}
	if best < 0 || t.Halt > 0 || n > 0 && t.Bags[best].N != n { // somebody was faster, and the next bag is not to blame
		return
	}
	b := t.Bags[best]
	t.Bags = slices.Delete(t.Bags, best, best+1)
	at := g.objects[kindBelt]
	g.done.idle = 0
	p.knows[puzzleXRay] = true
	e := Event{Kind: "seized", Who: p.id, ID: bagID(b), F: at.F, X: round2(b.X), Z: at.Z, Turn: b.What}
	if !t.forbidden(b.What, b.Color) {
		e.Kind, t.Halt = "outrage", bagOutrage
		t.Caught = max(0, t.Caught-1)
		p.mess++
		g.all(e)
		g.showScan()
		g.news()
		return
	}
	t.Caught++
	g.all(e)
	if t.Caught >= t.Need {
		t.Bags = nil
		actors := []*player{p}
		if eyes := g.at(kindScanner); eyes != nil {
			actors = append(actors, eyes)
		}
		g.solve(puzzleXRay, actors...)
		return
	}
	g.showScan()
	g.news()
}

func bagID(b Bag) string { return fmt.Sprintf("bag-%d", b.N) }

// tickXRay moves the belt while there is somebody at the screen.
func (g *Game) tickXRay(dt float64) {
	t := &g.toys.XRay
	if t.Need == 0 || g.done.done[puzzleXRay] || g.at(kindScanner) == nil {
		return
	}
	if t.Halt > 0 {
		if t.Halt = math.Max(0, t.Halt-dt); t.Halt == 0 {
			g.showScan()
		}
		return
	}
	for i := range t.Bags {
		t.Bags[i].X -= beltSpeed * dt
	}
	changed := false
	if len(t.Bags) > 0 && t.Bags[0].X < beltTo {
		b := t.Bags[0]
		t.Bags, changed = slices.Delete(t.Bags, 0, 1), true
		if t.forbidden(b.What, b.Color) {
			g.all(Event{Kind: "smuggled", ID: bagID(b), F: g.objects[kindBelt].F, X: beltTo, Z: g.objects[kindBelt].Z})
		}
	}
	if t.Next -= dt; t.Next <= 0 {
		t.Next, changed = beltEvery, true
		t.Bags = append(t.Bags, t.pack(g.rng))
	}
	if changed {
		g.showScan()
	}
}

// xrayThings is the color of each bag, which everybody sees, and the sign with what is forbidden.
func (g *Game) xrayThings() []ThingState {
	t := &g.toys.XRay
	if t.Need == 0 {
		return nil
	}
	f := g.objects[kindBelt].F
	running := 0
	if g.at(kindScanner) != nil && t.Halt == 0 && !g.done.done[puzzleXRay] {
		running = 1
	}
	list := []ThingState{{ID: kindBelt, F: f, N: running}}
	for i, r := range t.Rules {
		list = append(list, ThingState{ID: fmt.Sprintf("rule-%d", i), F: f, X: float64(r[0]), N: r[1]})
	}
	for _, b := range t.Bags {
		list = append(list, ThingState{ID: bagID(b), F: f, X: round2(b.X), N: b.Color})
	}
	return list
}
