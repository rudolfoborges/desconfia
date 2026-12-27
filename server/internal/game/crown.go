package game

import "slices"

// The crown: whoever wins plays the next match of the room wearing one. Saving the victim is worth more than the points:
// when the victim is lost, only the saboteur has something to celebrate, and without one the killer himself wears it.

// Lines majesty-<n>, when he locks up who wears it, and king-<n>, when he is the one, in web/src/lines.json.
const (
	majestyLines = 2
	kingLines    = 2
)

// Crowns goes by token, so whoever drops between two matches and takes a new seat keeps what is theirs.
type Crowns struct {
	On     []string // who wears one now
	Killer bool
	Count  map[string]int // how many each person has won in this room
}

func (g *Game) crowned(p *player) bool {
	return p.token != "" && slices.Contains(g.crowns.On, p.token)
}

// handCrown gives the crown of a match that has just ended. The ranking comes in order. Whoever dropped a moment ago still
// counts: a phone that lost the signal in the last second is coming back.
func (g *Game) handCrown(ranks []Rank, won bool) {
	c := &g.crowns
	c.On, c.Killer = nil, false
	best := 0
	for _, r := range ranks {
		p := g.player(r.ID)
		if !p.connected && p.gone >= idleTimeout || p.token == "" || !won && p.id != g.saboteur || len(c.On) > 0 && r.Score < best {
			continue
		}
		best = r.Score
		c.On = append(c.On, p.token)
		if c.Count == nil {
			c.Count = map[string]int{}
		}
		c.Count[p.token]++
	}
	c.Killer = len(c.On) == 0
	for i := range ranks {
		p := g.player(ranks[i].ID)
		ranks[i].Crown, ranks[i].Crowns = g.crowned(p), c.Count[p.token]
	}
}

// mutter is what he says to himself on the way. With the crown on, he cannot talk about anything else for long.
func (g *Game) mutter() {
	if g.crowns.Killer && g.rng.IntN(2) == 0 {
		g.say("king", kingLines)
		return
	}
	g.say("resmungo", mutterLines)
}
