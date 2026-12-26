package game

import "slices"

// A orquestra: o disco toca bichos, e só quem gira a manivela escuta. Essa pessoa imita, e a outra procura
// o mesmo som no piano, do outro lado da casa. Quem solta a manivela troca a música, então ninguém faz os dois papéis.

const puzzleBand = "orquestra"

// beasts são os sons das teclas. Em qual tecla cada um fica é sorteado, e só apertando se descobre.
var beasts = []string{"vaca", "galo", "porco", "pato", "gato", "burro"}

type band struct {
	crank  int   // quem está girando a manivela, ou 0
	tune   []int // a música da vez, em números de beasts
	played []int // as últimas teclas apertadas
}

// tuneSize cresce com o grupo: com mais gente, sobra quem ajude a lembrar.
func tuneSize(people int) int { return min(6, max(4, people)) }

func (g *Game) useDisc(p *player) {
	switch b := &g.band; {
	case g.done.done[puzzleBand]:
		g.note(p, "disco-parado", "")
	case b.crank != 0 && b.crank != p.id:
		g.note(p, "disco-ocupado", g.player(b.crank).name)
	default:
		if b.crank == 0 {
			b.crank, p.panel = p.id, kindDisc
			g.drawTune()
		}
		notes := make([]string, len(b.tune))
		for i, n := range b.tune {
			notes[i] = beasts[n]
		}
		g.to(p.id, Open{Kind: kindDisc})
		g.to(p.id, Tune{notes})
	}
}

// drawTune sorteia outra música, sem o mesmo bicho duas vezes seguidas.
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

// stopDisc solta a manivela, e a música se perde.
func (g *Game) stopDisc() { g.band = band{} }

func (g *Game) usePiano(p *player) {
	if g.done.done[puzzleBand] {
		g.note(p, "piano-cansado", "")
		return
	}
	g.to(p.id, Open{Kind: kindPiano, Size: len(g.mystery.keys)})
}

// play aperta uma tecla. A casa ouve, e vale assim que as últimas teclas repetem a música.
func (g *Game) play(p *player, key int) {
	if g.done.done[puzzleBand] || !p.free() || !g.near(p, kindPiano) || key < 0 || key >= len(g.mystery.keys) {
		return
	}
	n := g.mystery.keys[key]
	g.all(Event{Kind: "key", Who: p.id, ID: beasts[n]})
	b := &g.band
	if b.crank == 0 || b.crank == p.id {
		return
	}
	if b.played = append(b.played, n); len(b.played) > len(b.tune) {
		b.played = b.played[1:]
	}
	if !slices.Equal(b.played, b.tune) {
		return
	}
	other := g.player(b.crank)
	other.panel = ""
	g.stopDisc()
	g.solve(puzzleBand, p, other)
}
