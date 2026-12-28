package game

import "slices"

// The guinea pig: vials without labels, and the only way to know what each one does is to drink it. Whoever drinks feels
// nothing different; it is everybody else who sees the change. It lasts until this person drinks the opposite. The labels are
// written by somebody who is still normal, and a wrong set of labels spills a surprise on whoever is around.

const (
	puzzleGuinea = "guinea"

	guineaWait  = 5.0 // seconds between two checks of the labels
	guineaSpill = 4.5 // meters
	noLabel     = -1
)

const (
	kindVials     = "vials"
	kindVialChart = "vial-chart"
)

// brew is what a vial does: one step to one side in one part of the body. The placebo does nothing.
type brew struct {
	id         string
	part, step int
}

const (
	partHead = iota
	partHeight
	partGirth
	bodyParts
)

var brews = []brew{{"big-head", partHead, 1}, {"small-head", partHead, -1}, {"tall", partHeight, 1}, {"short", partHeight, -1}, {"wide", partGirth, 1}, {"thin", partGirth, -1}, {"placebo", 0, 0}}

// Build is how much each part of a body has changed, from -1 to 1.
type Build [bodyParts]int

func (b Build) normal() bool { return b == Build{} }

// drink takes the body one step to the side of the brew, and no further than one step from normal.
func (b *Build) drink(i int) {
	w := brews[i]
	b[w.part] = max(-1, min(1, b[w.part]+w.step))
}

// text is how the state carries it: a sign for each part, or nothing for a normal body.
func (b Build) text() string {
	if b.normal() {
		return ""
	}
	out := ""
	for _, n := range b {
		out += []string{"-", "0", "+"}[n+1]
	}
	return out
}

// Guinea is the rack of vials.
type Guinea struct {
	On     bool
	Vials  []int // what each vial does, as a place in the list of brews
	Labels []int // what is written on each one
	Wait   float64
	Crew   map[int]bool
}

func (d *draw) guinea() {
	t := &d.toys.Guinea
	t.On, t.Vials = true, d.r.Perm(len(brews))
	t.Labels = slices.Repeat([]int{noLabel}, len(brews))
}

func (t *Guinea) labeled() int {
	n := 0
	for _, l := range t.Labels {
		if l != noLabel {
			n++
		}
	}
	return n
}

// useVials opens the rack. It goes on after the puzzle, now with the labels, for whoever is still deformed.
func (g *Game) useVials(p *player) {
	t := &g.toys.Guinea
	p.knows[puzzleGuinea] = true
	g.open(p, kindVials, Open{Size: len(t.Vials)})
	s := Show{Kind: kindVials, Nums: t.Labels}
	g.show(kindVials, s)
}

func (g *Game) sip(p *player, vial int) {
	t := &g.toys.Guinea
	if !t.On || !g.handling(p, kindVials) || vial < 0 || vial >= len(t.Vials) {
		return
	}
	g.touch(p)
	p.build.drink(t.Vials[vial])
	t.Crew[p.id] = true
	g.done.idle = 0
	g.all(Event{Kind: "sipped", Who: p.id, Turn: vial, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
	g.leavePanel(p) // everybody has to look at this person before the next one; the browser closes it by the event
}

func (g *Game) useVialChart(p *player) {
	switch {
	case g.solvedNote(p, puzzleGuinea):
		return
	case !p.build.normal():
		g.note(p, "vials-dizzy", "")
		return
	}
	p.knows[puzzleGuinea] = true
	g.open(p, kindVialChart, Open{Size: len(brews)})
	g.showVialChart()
}

func (g *Game) showVialChart() {
	g.show(kindVialChart, Show{Kind: kindVialChart, Nums: g.toys.Guinea.Labels})
}

// labelVial writes on a vial. Turn is the place of the vial times ten, plus the brew. A brew is only on one vial at a time.
func (g *Game) labelVial(p *player, turn int) {
	t := &g.toys.Guinea
	vial, what := turn/10, turn%10
	if turn < 0 || vial >= len(t.Labels) || what >= len(brews) || !g.handling(p, kindVialChart) {
		return
	}
	g.touch(p)
	if t.Labels[vial] == what {
		t.Labels[vial] = noLabel
	} else {
		if i := slices.Index(t.Labels, what); i >= 0 {
			t.Labels[i] = noLabel
		}
		t.Labels[vial] = what
	}
	t.Crew[p.id] = true
	g.showVialChart()
	g.news()
}

func (g *Game) checkVials(p *player) {
	t := &g.toys.Guinea
	if !g.handling(p, kindVialChart) || t.Wait > 0 {
		return
	}
	g.touch(p)
	if t.labeled() < len(brews) {
		g.note(p, "vials-blank", "")
		return
	}
	right := 0
	for i, l := range t.Labels {
		if t.Vials[i] == l {
			right++
		}
	}
	at := g.objects[kindVialChart]
	g.all(Event{Kind: "vials-checked", Who: p.id, Turn: right, F: at.F, X: at.X, Z: at.Z})
	if right == len(brews) {
		g.solve(puzzleGuinea, g.team(p, t.Crew)...)
		return
	}
	t.Wait = guineaWait
	for _, q := range g.players {
		if q.free() && dist(q.pos, at.pos()) <= guineaSpill {
			q.build.drink(g.rng.IntN(len(brews) - 1)) // the placebo would be no surprise
			q.mess++
		}
	}
	g.leavePanel(p) // whoever splashed the chart cannot write on it any more; the browser closes it by the event
}

// team is who has worked on a puzzle, starting with who finished it.
func (g *Game) team(p *player, by map[int]bool) []*player {
	actors := []*player{p}
	for _, q := range g.players {
		if q != p && by[q.id] {
			actors = append(actors, q)
		}
	}
	return actors
}

// guineaThings shows on the chart which vials have a label, and not which one.
func (g *Game) guineaThings() []ThingState {
	t, o := &g.toys.Guinea, g.objects[kindVialChart]
	if !t.On {
		return nil
	}
	n := 0
	for i, l := range t.Labels {
		if l != noLabel {
			n |= 1 << i
		}
	}
	return []ThingState{{ID: kindVialChart, F: o.F, X: o.X, Z: o.Z, N: n}}
}

func (g *Game) tickGuinea(dt float64) {
	if t := &g.toys.Guinea; t.Wait > 0 {
		t.Wait -= dt
	}
}
