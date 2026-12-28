package game

// The candles: each one lasts a short while, and all have to be lit at the same time. The group has to split up.

const puzzleCandles = "candles"

type Candles struct {
	Burn float64            // seconds each one lasts
	Left map[string]float64 // the lit ones, and how long they have left
	By   map[string]int     // who last lit each one
	Want int
}

func (g *Game) light(p *player, id string) {
	if g.solvedNote(p, puzzleCandles) {
		return
	}
	if g.killer.state != resting {
		g.note(p, "candle-wind", "")
		return
	}
	t := &g.toys.Candles
	t.Left[id], t.By[id] = t.Burn, p.id
	g.all(Event{Kind: "lit", Who: p.id, ID: id})
	if len(t.Left) < t.Want {
		g.news()
		return
	}
	var actors []*player
	for _, who := range g.players {
		for _, by := range t.By {
			if by == who.id {
				actors = append(actors, who)
				break
			}
		}
	}
	g.solve(puzzleCandles, actors...)
}

func (g *Game) burn(dt float64) {
	t := &g.toys.Candles
	if g.done.done[puzzleCandles] {
		return
	}
	for id := range t.Left {
		if t.Left[id] -= dt; t.Left[id] <= 0 {
			delete(t.Left, id)
			o := g.objects[id]
			g.all(Event{Kind: "puff", ID: id, F: o.F, X: o.X, Z: o.Z})
			g.all(g.progress())
		}
	}
}

// blowOut puts everything out when the lights fail.
func (g *Game) blowOut() {
	if t := &g.toys.Candles; len(t.Left) > 0 && !g.done.done[puzzleCandles] {
		t.Left = map[string]float64{}
		g.all(g.progress())
	}
}
