package game

// O relógio do hall: uma pessoa segura a alavanca e outra acerta os ponteiros.

const puzzleClock = "relogio"

func (g *Game) useClock(p *player) {
	if g.done.done[puzzleClock] {
		g.note(p, "relogio-certo", "")
		return
	}
	g.to(p.id, Open{Kind: kindClock})
}

func (g *Game) useLever(p *player) {
	switch {
	case g.done.done[puzzleClock]:
		g.note(p, "relogio-certo", "")
	case g.lever == 0:
		g.lever = p.id
		g.all(Event{Kind: "lever", Who: p.id})
	case g.lever != p.id:
		g.note(p, "alavanca-ocupada", "")
	}
}

func (g *Game) dropLever() {
	g.lever = 0
	if g.hands != 0 && !g.done.done[puzzleClock] {
		g.hands = 0
		g.all(Event{Kind: "twang"})
	}
}

// canTurn exige as duas pessoas: uma no relógio e outra segurando a alavanca.
func (g *Game) canTurn(p *player) bool {
	if g.done.done[puzzleClock] || !p.free() || !g.near(p, kindClock) || g.lever == p.id {
		return false
	}
	if g.lever == 0 {
		g.note(p, "ponteiros-travados", "")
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
	g.lever, g.hands = 0, 0 // o cuco também cospe quem segurava a alavanca
}
