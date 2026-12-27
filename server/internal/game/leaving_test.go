package game

import "testing"

// Many people start, and only two are left. Every puzzle needs a way out for the two of them.
func TestTwoPeopleCanFinishWhatManyStarted(t *testing.T) {
	eachPlot(t, func(t *testing.T, s Scenario, p Plot) {
		for i, z := range p.Puzzles {
			g := newPlay(t, s, p.ID, 4+i%3, uint64(i))
			g.cfg.Duration, g.left, g.killer.timer, g.wave.Left = 1e6, 1e6, 1e6, 1e6
			readAll(g)
			for _, before := range p.Puzzles[:i] {
				g.solve(before.ID, g.players[0])
			}
			for door := range p.doors {
				use(g, 1, door)
			}
			for _, q := range g.players[2:] {
				g.Leave(q.id)
			}
			ticks(g, 1)
			g.players = g.players[:2] // the robots count on everybody who is on the list
			g.Drain()
			if solvers[z.ID](t, g); !g.done.done[z.ID] {
				t.Errorf("%s ficou sem saída para duas pessoas", z.ID)
			}
		}
	})
}
