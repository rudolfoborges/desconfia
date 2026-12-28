package game

// The clock in the hall: one person holds the lever and another sets the hands.

const puzzleClock = "clock"

func (g *Game) useClock(p *player) {
	if g.done.done[puzzleClock] {
		g.note(p, "clock-correct", "")
		return
	}
	g.open(p, kindClock, Open{})
}

func (g *Game) useLever(p *player) {
	switch {
	case g.done.done[puzzleClock]:
		g.note(p, "clock-correct", "")
	case g.lever == 0:
		g.lever = p.id
		g.all(Event{Kind: "lever", Who: p.id})
	case g.lever != p.id:
		g.note(p, "lever-busy", "")
	}
}

func (g *Game) dropLever() {
	g.lever = 0
	if g.hands != 0 && !g.done.done[puzzleClock] {
		g.hands = 0
		g.all(Event{Kind: "twang"})
	}
}

// canTurn needs both people: one at the clock and another holding the lever.
func (g *Game) canTurn(p *player) bool {
	if g.done.done[puzzleClock] || !g.handling(p, kindClock) || g.lever == p.id {
		return false
	}
	g.touch(p)
	if g.lever == 0 {
		g.note(p, "pointers-stuck", "")
		return false
	}
	return true
}

func (g *Game) turn(p *player, minutes int) {
	if minutes%5 != 0 || minutes < -60 || minutes > 60 || !g.canTurn(p) {
		return
	}
	g.hands = ((g.hands+minutes)%720 + 720) % 720
	g.all(Event{Kind: "tick", Who: p.id})
}

func (g *Game) ring(p *player) {
	if !g.canTurn(p) {
		return
	}
	if g.hands == g.mystery.hands {
		helper := g.player(g.lever)
		g.solve(puzzleClock, p, helper)
		g.lever = 0
		return
	}
	p.cuckoo++
	g.all(Event{Kind: "cuckoo", Who: p.id})
	g.lever, g.hands = 0, 0 // the cuckoo also throws out whoever was holding the lever
}
