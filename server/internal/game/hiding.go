package game

import (
	"math"
	"sort"
)

// Esconderijos, onde se entra para fugir, e armários, onde o assassino tranca quem pegou.

const (
	awayFrom    = 14.0 // metros a pé entre a entrada do assassino e um esconderijo longe dele
	awayChance  = 0.75 // com que frequência ficam longe; no resto ficam perto, senão o grupo decora
	escapeSpeed = 4.0  // metros por segundo de quem corre
)

// drawHides sorteia os esconderijos que valem neste apagão: sempre um a menos do que pessoas.
// Valem os que dão tempo de chegar. Os da última vez só voltam quando não há outro por perto,
// e quase sempre ficam longe de onde o assassino vai entrar.
func (g *Game) drawHides() {
	limit := escapeSpeed * g.cfg.Warning * 0.75
	away := g.rng.Float64() < awayChance
	type option struct {
		id    string
		used  bool // valeu da última vez
		wrong bool // do lado que este apagão não quer
		far   float64
	}
	last := map[string]bool{}
	for _, id := range g.hides {
		last[id] = true
	}
	var options []option
	for _, o := range g.house.Objects {
		if o.Kind != kindHide {
			continue
		}
		far := math.Inf(1)
		for _, p := range g.players {
			if p.connected && p.closet == "" {
				far = math.Min(far, g.walkTo(o.ID, p.pos))
			}
		}
		if !math.IsInf(far, 1) {
			options = append(options, option{o.ID, last[o.ID], away == g.nearEntry(o.ID), far})
		}
	}
	g.rng.Shuffle(len(options), func(i, j int) { options[i], options[j] = options[j], options[i] })
	rank := func(o option) int {
		n := 0
		if o.far > limit {
			n += 4
		}
		if o.used {
			n += 2
		}
		if o.wrong {
			n++
		}
		return n
	}
	sort.SliceStable(options, func(i, j int) bool { return rank(options[i]) < rank(options[j]) })
	g.hides = nil
	for _, o := range options[:min(len(options), max(1, g.Connected()-1))] {
		g.hides = append(g.hides, o.id)
	}
}

// nearEntry diz se o esconderijo fica perto de onde o assassino vai entrar.
func (g *Game) nearEntry(hide string) bool {
	path := g.killer.route.Path
	return len(path) > 0 && g.walkTo(hide, path[0]) < awayFrom
}

func (g *Game) enterHide(p *player, o Object) {
	open := false
	for _, id := range g.hides {
		open = open || id == o.ID
	}
	switch other := g.occupant(o.ID); {
	case g.covered(p):
		g.note(p, "sheet-hide", "")
		return
	case g.killer.state == resting:
		g.note(p, "esconder-cedo", "")
		return
	case !open:
		g.note(p, "esconderijo-fechado", "")
		return
	case other != nil:
		g.note(p, "ocupado", other.name)
		g.note(other, "visita", p.name)
		return
	}
	g.spill(p) // não cabe uma bandeja aí dentro
	p.back, p.hide, p.pos = p.pos, o.ID, o.pos()
	p.run, p.fall = false, false
}

func (g *Game) leaveHide(p *player) {
	if p.hide == "" {
		return
	}
	p.hide, p.pos, p.budget = "", p.back, 0
	g.fix(p)
}

func (g *Game) useCloset(p *player, id string) {
	other := g.occupant(id)
	if other == nil {
		g.note(p, "armario-vazio", "")
		return
	}
	g.unlock(other)
	p.freed++
	g.all(Event{Kind: "freed", Who: other.id, Text: p.name})
}

func (g *Game) bang(p *player) {
	if p.closet != "" {
		p.bangs++
		g.all(Event{Kind: "bang", Who: p.id, ID: p.closet})
	}
}

func (g *Game) occupant(id string) *player {
	for _, p := range g.players {
		if p.closet == id || p.hide == id {
			return p
		}
	}
	return nil
}

func (g *Game) lock(p *player) {
	best, bestD := "", math.Inf(1)
	for _, o := range g.house.Objects {
		if o.Kind != kindCloset || g.occupant(o.ID) != nil {
			continue
		}
		if d := dist(o.pos(), p.pos); d < bestD {
			best, bestD = o.ID, d
		}
	}
	if best == "" {
		return
	}
	g.spill(p)
	g.dropItem(p)
	p.closet, p.lockedPass = best, g.killer.pass
	p.hidNow, p.loose = false, false
	p.caught++
	g.sheet.Lean = false
	if g.covered(p) {
		g.washSheet()
	}
	p.pos = g.scenario.closetFronts[best]
	g.all(Event{Kind: "caught", Who: p.id, ID: best})
	g.shake(p)
}

func (g *Game) unlock(p *player) {
	if p.closet == "" {
		return
	}
	p.pos = g.scenario.closetFronts[p.closet]
	p.closet, p.budget, p.grace = "", 0, 2 // um respiro para correr
	g.fix(p)
	g.admit(p)
}
