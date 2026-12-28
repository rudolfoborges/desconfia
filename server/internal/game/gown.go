package game

// In the hospital, whoever the killer catches is admitted: out of the wardrobe comes somebody in one of those gowns that do
// not close at the back. It is only a costume, and it goes away when the next blackout begins.

// admit dresses who has just left a wardrobe.
func (g *Game) admit(p *player) {
	p.gown = g.scenario.catches
}

// undress gives everybody their own clothes back.
func (g *Game) undress() {
	for _, p := range g.players {
		p.gown = false
	}
}
