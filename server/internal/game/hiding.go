package game

import (
	"math"
	"sort"
)

// Hiding places, where people go to get away, and closets, where the killer locks whoever he caught.

const (
	awayFrom    = 14.0 // metres on foot between where the killer comes in and a hiding place far from him
	awayChance  = 0.75 // how often they are far; otherwise they are near, or the group would learn it by heart
	escapeSpeed = 4.0  // metres per second of somebody running
)

// drawHides draws the hiding places that count in this blackout: always one fewer than the people.
// They are the ones that can be reached in time. The last ones only come back when there is no other nearby,
// and they are almost always far from where the killer will come in.
func (g *Game) drawHides() {
	limit := escapeSpeed * g.cfg.Warning * 0.75
	away := g.rng.Float64() < awayChance
	type option struct {
		id    string
		used  bool // it counted last time
		wrong bool // on the side that this blackout does not want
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

// nearEntry says whether the hiding place is close to where the killer will come in.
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
		g.note(p, "hide-early", "")
		return
	case !open:
		g.note(p, "hideout-closed", "")
		return
	case other != nil:
		g.note(p, "busy", other.name)
		g.note(other, "visit", p.name)
		return
	}
	g.spill(p) // a tray does not fit in there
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
		g.note(p, "wardrobe-empty", "")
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
	p.closet, p.budget, p.grace = "", 0, 2 // a moment to run
	g.fix(p)
	g.admit(p)
}
