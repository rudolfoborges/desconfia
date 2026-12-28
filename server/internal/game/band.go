package game

import "slices"

// The orchestra: the record plays animals, and only whoever turns the crank can hear it. They imitate it, and somebody else
// looks for the same sound on the piano, across the house. Letting go of the crank changes the tune, so nobody can do both.

const puzzleBand = "orchestra"

// beasts are the sounds of the keys. Which key plays each one is drawn, and only pressing them tells.
var beasts = []string{"cow", "rooster", "pig", "duck", "cat", "donkey"}

type band struct {
	crank  int   // who is turning the crank, or 0
	tune   []int // the current tune, as indexes into beasts
	played []int // the last keys pressed
}

// tuneSize grows with the group: more people means more help to remember it.
func tuneSize(people int) int { return min(6, max(4, people)) }

func (g *Game) useDisc(p *player) {
	if g.done.done[puzzleBand] {
		g.note(p, "record-stopped", "")
		return
	}
	g.open(p, kindDisc, Open{})
	b := &g.band
	fresh := b.crank == 0
	if fresh {
		b.crank = p.id
		g.drawTune()
	}
	notes := make([]string, len(b.tune))
	for i, n := range b.tune {
		notes[i] = beasts[n]
	}
	if fresh { // the audience that stayed needs the new tune too
		g.show(kindDisc, Tune{notes})
		return
	}
	g.to(p.id, Tune{notes})
}

// drawTune draws another tune, without the same animal twice in a row.
func (g *Game) drawTune() {
	b := &g.band
	b.played, b.tune = nil, nil
	for len(b.tune) < tuneSize(len(g.players)) {
		n := g.rng.IntN(len(beasts))
		if last := len(b.tune) - 1; last < 0 || b.tune[last] != n {
			b.tune = append(b.tune, n)
		}
	}
}

// stopDisc lets go of the crank, and the tune is lost.
func (g *Game) stopDisc() {
	g.band = band{}
	g.redrawn(kindDisc)
}

func (g *Game) usePiano(p *player) {
	if g.done.done[puzzleBand] {
		g.note(p, "piano-tired", "")
		return
	}
	if g.vacant(p, kindPiano) && g.spoiled(p, kindDisc) {
		return
	}
	g.open(p, kindPiano, Open{Size: len(g.mystery.keys)})
}

// play presses a key. The house hears it, and it counts as soon as the last keys repeat the tune.
func (g *Game) play(p *player, key int) {
	if g.done.done[puzzleBand] || !g.handling(p, kindPiano) || key < 0 || key >= len(g.mystery.keys) {
		return
	}
	g.touch(p)
	n := g.mystery.keys[key]
	g.all(Event{Kind: "key", Who: p.id, ID: beasts[n]})
	b := &g.band
	if b.crank == 0 || b.crank == p.id || slices.Contains(p.peeked, kindDisc) {
		return
	}
	if b.played = append(b.played, n); len(b.played) > len(b.tune) {
		b.played = b.played[1:]
	}
	if !slices.Equal(b.played, b.tune) {
		return
	}
	other := g.player(b.crank)
	g.stopDisc()
	g.solve(puzzleBand, p, other)
}
