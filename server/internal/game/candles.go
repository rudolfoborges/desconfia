package game

// As velas: cada uma dura pouco, e todas precisam estar acesas ao mesmo tempo. O grupo tem que se dividir.

const puzzleCandles = "velas"

type Candles struct {
	Burn float64            // segundos que cada uma dura
	Left map[string]float64 // as acesas, e quanto falta
	By   map[string]int     // quem acendeu cada uma por último
	Want int
}

func (g *Game) light(p *player, id string) {
	if g.solvedNote(p, puzzleCandles) {
		return
	}
	if g.killer.state != resting {
		g.note(p, "vela-vento", "")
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

// blowOut apaga tudo quando as luzes caem.
func (g *Game) blowOut() {
	if t := &g.toys.Candles; len(t.Left) > 0 && !g.done.done[puzzleCandles] {
		t.Left = map[string]float64{}
		g.all(g.progress())
	}
}
