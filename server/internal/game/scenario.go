package game

import (
	"math"
	"math/rand/v2"
)

// Scenario é tudo que muda de um lugar para outro. As regras da partida são as mesmas em todos.
type Scenario struct {
	ID        string
	Name      string
	Puzzles   []Puzzle // na ordem em que aparecem na tela; resolver o último libera a resposta final
	Questions []Question
	Clues     []Clue

	house        House
	doors        map[string][]string // os enigmas que destrancam cada porta
	spawns       []Vec               // onde cada pessoa começa
	routes       []Route             // os caminhos do assassino
	closetFronts map[string]Vec      // o ponto livre na frente da porta de cada armário
	slots        []Object            // lugares onde um achado sorteado pode aparecer
	bells        []Object            // os móveis em que o sino pode aparecer
	circle       Circle              // onde todos ficam na reunião do sino
	mystery      func(r *rand.Rand, people int) (Mystery, []Object)
}

// Puzzle é um enigma do cenário.
type Puzzle struct {
	ID    string
	Label string
	Goal  string   // o que fazer, em uma linha
	Clues string   // o nome das pistas, no plural; vazio quando não há o que contar
	Needs []string // os enigmas que vêm antes
}

// Route é um caminho do assassino. O ID dá nome ao barulho e à fala do mordomo que avisam a chegada.
type Route struct {
	ID    string
	Needs string // a porta que precisa estar aberta
	Path  []Vec
}

// Circle é a roda da reunião: todos em volta de At, olhando para o meio.
type Circle struct {
	At     Vec
	Radius float64
}

func (c Circle) seat(i, of int) Vec {
	turn := 2 * math.Pi * float64(i) / float64(of)
	return Vec{c.At.X + c.Radius*math.Sin(turn), c.At.Z + c.Radius*math.Cos(turn), c.At.F}
}

// Scenarios são os cenários que dá para jogar. O primeiro é o padrão.
var Scenarios = []Scenario{mansion}

// FindScenario devolve o cenário pedido, ou o padrão quando ninguém escolheu.
func FindScenario(id string) (Scenario, bool) {
	if id == "" {
		return Scenarios[0], true
	}
	for _, s := range Scenarios {
		if s.ID == id {
			return s, true
		}
	}
	return Scenario{}, false
}

func (s Scenario) final() string { return s.Puzzles[len(s.Puzzles)-1].ID }
