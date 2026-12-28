package game

import (
	"math/bits"
	"slices"
	"strings"
)

// The blend: two diseases in the same body become a third one. The microscope says which germ it wants, only by the colour, and
// the dishes in the basement have the three simple ones. A dish does not work on who is already ill, so it takes two people:
// each one catches one, and they bump into each other. What nobody asked for goes off, and everybody gets it.

const (
	puzzleBlend = "blend"

	blendWait    = 0.5  // seconds with a disease before it can blend
	blendBurst   = 12.0 // seconds that a wrong one lasts, in everybody
	blendTired   = 3    // after going off this many times, it only hits who made it
	blendJoin    = "+"
	dishCount    = 3
	germRed      = 1
	germYellow   = 2
	germBlue     = 4
	kindDish     = "dish"
	kindMicro    = "microscope"
	germAllThree = germRed | germYellow | germBlue
)

// germs are the diseases that blend, in the order they go in the name of a blend. Sleep has no colour.
var germs = []struct {
	kind string
	bit  int
}{{illJelly, germRed}, {illSneeze, germYellow}, {illEcho, germBlue}}

// Blend is what the microscope wants.
type Blend struct {
	On   bool
	Want []int
	At   int
	Bad  int
	Crew map[int]bool
}

func (d *draw) blend() {
	t := &d.toys.Blend
	pairs := []int{germRed | germYellow, germYellow | germBlue, germRed | germBlue}
	d.r.Shuffle(len(pairs), func(i, j int) { pairs[i], pairs[j] = pairs[j], pairs[i] })
	t.On, t.Want = true, []int{pairs[0], pairs[1], germAllThree}
}

// carries tells if a disease is, or is made of, this simple one.
func carries(kind, simple string) bool {
	return slices.Contains(strings.Split(kind, blendJoin), simple)
}

func germsOf(kind string) int {
	n := 0
	for _, g := range germs {
		if carries(kind, g.kind) {
			n |= g.bit
		}
	}
	return n
}

func diseaseOf(mask int) string {
	var parts []string
	for _, g := range germs {
		if mask&g.bit != 0 {
			parts = append(parts, g.kind)
		}
	}
	return strings.Join(parts, blendJoin)
}

func (g *Game) blending() bool {
	return g.toys.Blend.On && !g.done.done[puzzleBlend] && g.canSolve(puzzleBlend)
}

func (g *Game) useDish(p *player, id string) {
	switch {
	case g.solvedNote(p, puzzleBlend):
		return
	case !g.canSolve(puzzleBlend):
		g.note(p, "blend-early", "")
		return
	case p.ail.ill():
		g.note(p, "dish-ill", "")
		return
	}
	i := int(id[len(id)-1] - '0')
	g.sicken(p, germs[i].kind, illnessLasts)
	p.knows[puzzleBlend] = true
	g.toys.Blend.Crew[p.id] = true
	g.done.idle = 0
	g.all(Event{Kind: "dish", Who: p.id, ID: p.ail.Kind, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
	g.explain(p)
}

// blend joins the diseases of two people who bump into each other. It stays with whoever fell ill last.
func (g *Game) blend() {
	if !g.blending() {
		return
	}
	for i, p := range g.players {
		for _, q := range g.players[i+1:] {
			a, b := germsOf(p.ail.Kind), germsOf(q.ail.Kind)
			if a == 0 || b == 0 || a|b == a || a|b == b || p.ail.Bad || q.ail.Bad || min(p.ail.Held, q.ail.Held) < blendWait ||
				!p.free() || !q.free() || dist(p.pos, q.pos) > contagion || g.house.crosses(p.pos, q.pos, Box.wall) {
				continue
			}
			with, without := p, q
			if q.ail.Held < p.ail.Held {
				with, without = q, p
			}
			g.mix(with, without, a|b)
		}
	}
}

func (g *Game) mix(with, without *player, mask int) {
	t := &g.toys.Blend
	kind := diseaseOf(mask)
	without.ail = Illness{Safe: immunity}
	without.spread++
	t.Crew[with.id], t.Crew[without.id] = true, true
	g.done.idle = 0
	e := Event{Who: with.id, Turn: without.id, ID: kind, F: with.pos.F, X: round2(with.pos.X), Z: round2(with.pos.Z)}
	if want := t.Want[t.At]; mask&want == mask {
		g.sicken(with, kind, illnessLasts)
		e.Kind = "blended"
		g.all(e)
		g.note(with, "ill-mixed", "")
		return
	}
	t.Bad++
	e.Kind = "blend-wrong"
	g.all(e)
	for _, p := range g.players {
		if p == with || p == without || t.Bad <= blendTired && p.free() {
			g.sicken(p, kind, blendBurst)
			p.ail.Bad = true
		}
	}
	with.mess++
	without.mess++
}

// useMicro shows the germ that is wanted, and takes it from whoever brings it.
func (g *Game) useMicro(p *player) {
	t := &g.toys.Blend
	switch {
	case g.solvedNote(p, puzzleBlend):
		return
	case !g.canSolve(puzzleBlend):
		g.note(p, "blend-early", "")
		return
	}
	p.knows[puzzleBlend] = true
	if germsOf(p.ail.Kind) != t.Want[t.At] || p.ail.Bad {
		g.open(p, kindMicro, Open{})
		g.showMicro()
		return
	}
	t.At++
	t.Crew[p.id] = true
	at := g.objects[kindMicro]
	g.all(Event{Kind: "blend-right", Who: p.id, ID: p.ail.Kind, Turn: t.At, F: at.F, X: at.X, Z: at.Z})
	p.ail = Illness{Safe: immunity}
	if t.At == len(t.Want) {
		g.solve(puzzleBlend, g.team(p, t.Crew)...)
		return
	}
	g.showMicro()
	g.news()
}

func (g *Game) blendThings() []ThingState {
	t, o := &g.toys.Blend, g.objects[kindMicro]
	if !t.On {
		return nil
	}
	return []ThingState{{ID: kindMicro, F: o.F, X: o.X, Z: o.Z, N: t.At}}
}

func (g *Game) showMicro() {
	t := &g.toys.Blend
	want := t.Want[min(t.At, len(t.Want)-1)]
	g.show(kindMicro, Show{Kind: kindMicro, Nums: []int{t.At, len(t.Want), want, bits.OnesCount(uint(want))}})
}
