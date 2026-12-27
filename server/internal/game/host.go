package game

// The host is the only one who starts the first match: whoever created the room, because this person knows who is still
// to come. After that, anybody can play again.

// findHost settles who can leave the waiting room for the house. Whoever created the room keeps the place for a while after dropping:
// a phone cuts the connection when its owner goes to another app to send the link.
func (g *Game) findHost() {
	if g.phase != Lobby {
		g.host = 0
		return
	}
	for _, p := range g.players {
		if g.creator != "" && p.token == g.creator && (p.connected || p.gone < seatTimeout) {
			g.host = p.id
			return
		}
	}
	if p := g.player(g.host); p != nil && p.connected {
		return
	}
	g.host = 0
	var here []*player
	for _, p := range g.players {
		if p.connected {
			here = append(here, p)
		}
	}
	if len(here) > 0 {
		g.host = here[g.rng.IntN(len(here))].id
	}
}
