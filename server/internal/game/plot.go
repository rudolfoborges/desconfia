package game

import "slices"

// Plot é um enredo: a história de uma partida, com os seus enigmas, as suas pistas e o seu crime.
// A casa é do cenário, e o mesmo cenário tem vários enredos.
type Plot struct {
	ID        string
	Name      string
	Puzzles   []Puzzle // na ordem em que aparecem na tela; resolver o último libera a resposta final
	Questions []Question
	Clues     []Clue
	Light     string   // o enigma que acende o porão e o sótão; vazio quando a luz nunca faltou
	Letter    string   // o objeto em que fica a carta, liberada com o último enigma
	Objects   []Object // o que só existe neste enredo: os enigmas e as pistas do crime

	doors   map[string][]string // os enigmas que destrancam cada porta da casa
	cleared []string            // boxes of the house that this plot takes away
	slots   []Object            // lugares onde um achado sorteado pode aparecer
	mystery func(*draw)
}

// Puzzle é um enigma do enredo.
type Puzzle struct {
	ID    string
	Label string
	Goal  string   // o que fazer, em uma linha
	Clues string   // o nome das pistas, no plural; vazio quando não há o que contar
	Needs []string // os enigmas que vêm antes
}

func (p Plot) final() string { return p.Puzzles[len(p.Puzzles)-1].ID }

// has diz se o enredo tem este enigma.
func (p Plot) has(puzzle string) bool {
	return slices.ContainsFunc(p.Puzzles, func(z Puzzle) bool { return z.ID == puzzle })
}

// plot acha um enredo pelo ID. Vazio é o primeiro: o único que havia nas salas guardadas antes dos enredos.
func (s Scenario) plot(id string) (Plot, bool) {
	if id == "" {
		return s.Plots[0], true
	}
	for _, p := range slices.Concat(s.Plots, s.retired) {
		if p.ID == id {
			return p, true
		}
	}
	return Plot{}, false
}

const manyPlays = 99 // o navegador manda a conta dele, e um número absurdo desequilibraria a escolha

// Remember guarda quantas vezes o aparelho de alguém já jogou cada enredo.
// nil é uma página aberta desde antes dos enredos, que só sabe desenhar o primeiro.
func (g *Game) Remember(id int, plays map[string]int) {
	p := g.player(id)
	if p == nil {
		return
	}
	defer g.tellVenues()
	p.plays = nil
	if plays == nil {
		return
	}
	p.plays = map[string]int{}
	for _, s := range Scenarios { // of every place, because the next match may be in another one
		for _, plot := range s.Plots {
			if n := plays[plot.ID]; n > 0 {
				p.plays[plot.ID] = min(n, manyPlays)
			}
		}
	}
}

// pickPlot escolhe o enredo que menos gente da sala já jogou e, no empate, o menos repetido.
// Quem nunca jogou nada começa pelo primeiro, que ensina o jogo.
func (g *Game) pickPlot() Plot {
	var best Plot
	fewest := -1
	for _, plot := range g.scenario.Plots {
		cost := 0
		for _, p := range g.players {
			if !p.connected {
				continue
			}
			if p.plays == nil {
				return g.scenario.Plots[0]
			}
			if n := p.plays[plot.ID]; n > 0 {
				cost += manyPlays*MaxPlayers + n
			}
		}
		if fewest < 0 || cost < fewest {
			best, fewest = plot, cost
		}
	}
	return best
}
