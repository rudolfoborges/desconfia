package game

// O sabotador ajuda o assassino: joga como todo mundo e vence se a vítima não for salva.
// Só ele recebe o papel dele e uma mentira pronta para cada pista que pegar. Os outros só sabem que há um.

const saboteurFrom = 4 // com menos gente, bastaria um desconfiar do outro

func (g *Game) drawSaboteur() int {
	if len(g.players) < saboteurFrom {
		return 0
	}
	return g.players[g.rng.IntN(len(g.players))].id
}

// tellRole conta a uma pessoa o papel dela, quando há sabotador na partida.
func (g *Game) tellRole(p *player) {
	if g.saboteur != 0 {
		g.to(p.id, Role{Saboteur: p.id == g.saboteur})
	}
}

// lieFor é a mentira que o jogo sugere para uma pista, vazia para quem é inocente.
func (g *Game) lieFor(p *player, clue string) string {
	if g.saboteur != p.id {
		return ""
	}
	return g.file.lies[clue]
}

// sameQuestion diz se a pessoa já tem a outra pista da mesma pergunta. Com sabotador,
// uma pessoa só não fica com as duas, senão ninguém teria como desmentir.
func (g *Game) sameQuestion(p *player, clue Clue) bool {
	for _, other := range g.scenario.Clues {
		if g.saboteur != 0 && other.Question == clue.Question && g.file.owner[other.ID] == p.id {
			return true
		}
	}
	return false
}
