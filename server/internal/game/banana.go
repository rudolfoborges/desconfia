package game

import (
	"math"
	"slices"
)

// The banana peel: it comes from a fruit bowl, stays in the hand of whoever took it and trips the first one to step on it,
// even the killer. Each person has one peel at a time: taking another removes the one they left on the floor.

const (
	peelReach = 0.45 // how far from its centre the peel still trips somebody
	peelAhead = 0.6  // how far ahead of the person it lands
	peelLeave = 1.0  // whoever dropped it only slips after walking this far away
	peelFall  = 3.2  // seconds the killer takes to get up
)

const peelLines = 3 // lines peel-<n>, in web/src/lines.json

// Peel is a peel on the floor. Fresh lasts until its owner walks away, so that they do not slip while dropping it.
type Peel struct {
	Owner int
	Fresh bool
	At    Vec
}

func (g *Game) takePeel(p *player) {
	if p.peel {
		g.note(p, "peel-in-hand", "")
		return
	}
	if p.busy() {
		g.note(p, "hands-full", "")
		return
	}
	p.peel = true
	g.peels = slices.DeleteFunc(g.peels, func(c Peel) bool { return c.Owner == p.id })
	g.all(Event{Kind: "peel", Who: p.id})
	g.note(p, "peel", "")
}

func (g *Game) drop(p *player) {
	switch {
	case !p.free():
	case p.load:
		g.letGo("")
	case p.holding:
		g.spill(p)
	case p.item != "":
		g.dropItem(p)
	case p.peel:
		g.dropPeel(p)
	}
}

func (g *Game) dropPeel(p *player) {
	at := g.house.settle(Vec{p.pos.X - math.Sin(p.yaw)*peelAhead, p.pos.Z - math.Cos(p.yaw)*peelAhead, p.pos.F})
	if g.house.blocked(at, bodyRadius) || g.house.crosses(p.pos, at, Box.solid) {
		at = p.pos
	}
	p.peel = false
	g.peels = append(g.peels, Peel{p.id, true, at})
	g.all(Event{Kind: "drop", Who: p.id, F: at.F, X: at.X, Z: at.Z})
}

func (c Peel) under(p Vec) bool { return c.At.F == p.F && flat(c.At, p) <= peelReach }

// slip trips whoever has just walked onto a peel. The person's own browser acts out the fall.
func (g *Game) slip(p *player) {
	for i, c := range g.peels {
		if c.Fresh && c.Owner == p.id {
			g.peels[i].Fresh = c.At.F == p.pos.F && flat(c.At, p.pos) <= peelLeave
			continue
		}
		if p.fall || !c.under(p.pos) {
			continue
		}
		g.peels = slices.Delete(g.peels, i, i+1)
		if owner := g.player(c.Owner); owner != nil && owner != p {
			owner.tricks++
		}
		g.all(Event{Kind: "slip", Who: p.id, F: c.At.F, X: c.At.X, Z: c.At.Z})
		g.spill(p)
		return
	}
}

// slipKiller says whether the killer has just stepped on a peel. On the floor, he sees nobody.
func (g *Game) slipKiller() bool {
	k := &g.killer
	i := slices.IndexFunc(g.peels, func(c Peel) bool { return c.under(k.pos) })
	if i < 0 {
		return false
	}
	c := g.peels[i]
	g.peels = slices.Delete(g.peels, i, i+1)
	if owner := g.player(c.Owner); owner != nil {
		owner.tricks++
		owner.toppled++
	}
	k.fall = peelFall
	g.all(Event{Kind: "slip", F: c.At.F, X: c.At.X, Z: c.At.Z})
	g.say("peel", peelLines)
	return true
}
