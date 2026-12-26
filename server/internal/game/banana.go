package game

import (
	"math"
	"slices"
)

// A casca de banana: sai de uma fruteira, vai na mão de quem pegou e derruba o primeiro que pisar, até o assassino.
// Cada pessoa tem uma casca por vez: pegar outra faz sumir a que ela deixou no chão.

const (
	peelReach = 0.45 // a que distância do meio a casca ainda derruba
	peelAhead = 0.6  // quanto à frente de quem larga ela cai
	peelLeave = 1.0  // quem largou só escorrega nela depois de se afastar isso
	peelFall  = 3.2  // segundos que o assassino leva para se levantar
)

const peelLines = 3 // falas casca-<n>, em web/src/lines.json

// Peel é uma casca no chão. Fresh vale até o dono se afastar, para ele não cair no próprio ato de largar.
type Peel struct {
	Owner int
	Fresh bool
	At    Vec
}

func (g *Game) takePeel(p *player) {
	if p.peel {
		g.note(p, "casca-na-mao", "")
		return
	}
	if p.busy() {
		g.note(p, "maos-cheias", "")
		return
	}
	p.peel = true
	g.peels = slices.DeleteFunc(g.peels, func(c Peel) bool { return c.Owner == p.id })
	g.all(Event{Kind: "peel", Who: p.id})
	g.note(p, "casca", "")
}

// drop larga o que a pessoa tem na mão.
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

// slip derruba quem acabou de andar para cima de uma casca. O tombo quem encena é o navegador da pessoa.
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

// slipKiller diz se o assassino acabou de pisar em uma casca. No chão, ele não enxerga ninguém.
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
	g.say("casca", peelLines)
	return true
}
