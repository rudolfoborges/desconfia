package game

import "math"

// O brinde: levar uma bandeja de taças da adega até a mesa. Ela balança a cada passo, na escada e na curva;
// parar acalma, e ter alguém do lado segura metade. Correr, cair, ser pego ou se esconder quebra tudo.

const (
	puzzleToast = "brinde"

	swayStep   = 0.11 // por metro andado; com 1, as taças caem
	swayRun    = 4.0  // correndo, tantas vezes mais
	swayStairs = 1.4  // na escada também
	swayTurn   = 0.08 // por radiano virado
	swayHelp   = 0.5  // com alguém do lado
	swayCalm   = 0.45 // por segundo parado
	helpReach  = 2.6  // metros até quem ajuda
	restAfter  = 0.2  // segundos sem andar até contar como parado
)

type tray struct {
	holding bool
	sway    float64 // de 0 a 1
	rest    float64 // há quanto tempo a pessoa não anda
}

func (g *Game) takeTray(p *player) {
	if g.done.done[puzzleToast] {
		return
	}
	for _, other := range g.players {
		if other.holding {
			g.note(p, "bandeja-fora", other.name)
			return
		}
	}
	if p.busy() {
		g.note(p, "maos-cheias", "")
		return
	}
	p.tray = tray{holding: true}
	g.all(Event{Kind: "tray", Who: p.id})
	g.note(p, "bandeja", "")
}

// busy diz se a pessoa já tem algo nas mãos. Cabe uma coisa por vez.
func (p *player) busy() bool { return p.holding || p.item != "" || p.peel || p.load }

// helper é quem está mais perto da bandeja, ao alcance do braço.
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

// wobble balança a bandeja de quem andou d metros e virou turn radianos.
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

// steady acalma a bandeja de quem parou.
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

// spill quebra as taças, e outra bandeja aparece na adega.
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
