package game

import "fmt"

// The end of the impostor in the middle of a match: the group got them right at the bell, they went away, or there are too few
// people left to suspect anybody. From then on, everybody plays for the group, whoever they were.

const dropWait = 30.0 // seconds away before the group knows: a phone that stumbles on the network must not give them away

// Lines hint-impostor-<how>-<n>, in web/src/lines.json.
const (
	rightLines = 3
	wrongLines = 3
	leftLines  = 3
	fewLines   = 1
)

// unmask opens to everybody the clues that the impostor took, because any of them may have been told wrong. It returns them.
func (g *Game) unmask() []string {
	opened := []string{}
	for _, c := range g.plot.Clues {
		if g.file.owner[c.ID] == g.saboteur {
			g.file.open[c.ID] = true
			opened = append(opened, c.ID)
		}
	}
	g.fallen, g.saboteur = g.saboteur, 0
	g.errand = Errand{Done: g.errand.Done}
	g.takeBell()
	for _, p := range g.players {
		g.tellRole(p)
	}
	g.tellCase()
	return opened
}

// missImpostor notices that the impostor went away, or that only two people are left.
func (g *Game) missImpostor() {
	if g.saboteur == 0 {
		return
	}
	kind, lines := "", 0
	if p := g.player(g.saboteur); p == nil || !p.connected && p.gone >= dropWait {
		kind, lines = "impostor-left", leftLines
	} else if g.staying() < saboteurFrom {
		kind, lines = "impostor-few", fewLines
	} else {
		return
	}
	if g.meeting.active() {
		g.meeting = meeting{} // there is nobody left to accuse
		g.killer.timer = max(g.killer.timer, afterTalk)
	}
	g.unmask()
	g.announce(kind, lines)
}

// staying counts who is here or may still come back to their seat.
func (g *Game) staying() int {
	n := 0
	for _, p := range g.players {
		if p.connected || p.gone < seatTimeout {
			n++
		}
	}
	return n
}

// verdictLine is what the butler says when the bell finds an owner.
func (g *Game) verdictLine(caught bool) string {
	if caught {
		return fmt.Sprintf("impostor-right-%d", g.rng.IntN(rightLines))
	}
	return fmt.Sprintf("impostor-wrong-%d", g.rng.IntN(wrongLines))
}
