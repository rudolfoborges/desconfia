package game

import "math"

// The toast: take a tray of glasses from the wine cellar to the table. It wobbles at every step, on stairs and in turns;
// stopping calms it, and somebody alongside holds half of it. Running, falling, being caught or hiding breaks it all.

const (
	puzzleToast = "toast"

	swayStep   = 0.11 // per metre walked; at 1, the glasses fall
	swayRun    = 4.0  // running, this many times more
	swayStairs = 1.4  // on stairs too
	swayTurn   = 0.08 // per radian turned
	swayHelp   = 0.5  // with somebody alongside
	swayCalm   = 0.45 // per second standing still
	helpReach  = 2.6  // metres to whoever helps
	restAfter  = 0.2  // seconds without walking before it counts as standing still
)

type tray struct {
	holding bool
	sway    float64 // from 0 to 1
	rest    float64 // how long the person has not walked
}

func (g *Game) takeTray(p *player) {
	if g.done.done[puzzleToast] {
		return
	}
	for _, other := range g.players {
		if other.holding {
			g.note(p, "tray-outside", other.name)
			return
		}
	}
	if p.busy() {
		g.note(p, "hands-full", "")
		return
	}
	p.tray = tray{holding: true}
	g.all(Event{Kind: "tray", Who: p.id})
	g.note(p, "tray", "")
}

// busy says whether the person has something in their hands. They hold one thing at a time.
func (p *player) busy() bool { return p.holding || p.item != "" || p.peel || p.load }

// helper is whoever is nearest to the tray, within reach.
func (g *Game) helper(p *player) *player {
	var best *player
	near := helpReach
	for _, other := range g.players {
		if other == p || !other.free() || other.fall {
			continue
		}
		if d := dist(other.pos, p.pos); d <= near {
			best, near = other, d
		}
	}
	return best
}

// wobble shakes the tray of somebody who walked d metres and turned turn radians.
func (g *Game) wobble(p *player, d, turn float64) {
	if !p.holding {
		return
	}
	push := d * swayStep
	if p.run {
		push *= swayRun
	}
	for _, s := range g.house.Stairs {
		if s.holds(p.pos) {
			push *= swayStairs
			break
		}
	}
	push += math.Abs(turn) * swayTurn
	if g.helper(p) != nil {
		push *= swayHelp
	}
	if d > 0 {
		p.rest = 0
	}
	if p.sway += push; p.sway >= 1 || p.fall {
		g.spill(p)
	}
}

// steady calms the tray of whoever stopped.
func (g *Game) steady(dt float64) {
	for _, p := range g.players {
		if !p.holding {
			continue
		}
		if p.rest += dt; p.rest > restAfter {
			p.sway = math.Max(0, p.sway-swayCalm*dt)
		}
	}
}

// spill breaks the glasses, and another tray shows up in the wine cellar.
func (g *Game) spill(p *player) {
	if !p.holding {
		return
	}
	p.tray = tray{}
	p.broken++
	g.remake()
	g.all(Event{Kind: "crash", Who: p.id, F: p.pos.F, X: p.pos.X, Z: p.pos.Z})
}

func (g *Game) serve(p *player) {
	if !p.holding {
		return
	}
	p.tray = tray{}
	if h := g.helper(p); h != nil {
		g.solve(puzzleToast, p, h)
		return
	}
	g.solve(puzzleToast, p)
}
