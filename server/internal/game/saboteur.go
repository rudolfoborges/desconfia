package game

// The saboteur helps the killer: plays like everybody else and wins if the victim is not saved.
// Only they get their role, and a ready lie for each clue they take. The others only know that there is one.

const saboteurFrom = 3 // with two people, there would be nobody to suspect

func (g *Game) drawSaboteur() int {
	if g.harmony || len(g.players) < saboteurFrom {
		return 0
	}
	return g.players[g.rng.IntN(len(g.players))].id
}

// tellRole tells a person their role, when the match has a saboteur, or that there is none any more.
func (g *Game) tellRole(p *player) {
	switch {
	case g.saboteur != 0:
		g.to(p.id, Role{Saboteur: p.id == g.saboteur})
	case g.fallen != 0:
		g.to(p.id, Role{Saboteur: p.id == g.fallen, Over: true})
	}
	if p.id == g.saboteur {
		g.tellErrand()
	}
}

// lieFor is the lie that the game suggests for a clue, empty for the innocent.
func (g *Game) lieFor(p *player, clue string) string {
	if g.saboteur != p.id {
		return ""
	}
	return g.file.lies[clue]
}

// sameQuestion says whether the person already has the other clue to the same question. With a saboteur,
// nobody gets both, or there would be no way to prove them wrong.
func (g *Game) sameQuestion(p *player, clue Clue) bool {
	for _, other := range g.plot.Clues {
		if g.saboteur != 0 && other.Question == clue.Question && g.file.owner[other.ID] == p.id {
			return true
		}
	}
	return false
}
