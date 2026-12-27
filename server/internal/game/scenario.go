package game

import "math"

// Scenario é um lugar para jogar: a casa e o que não muda entre um enredo e outro.
// As regras da partida são as mesmas em todos.
type Scenario struct {
	ID    string
	Name  string
	Plots []Plot // o primeiro é o de quem nunca jogou

	house        House
	spawns       []Vec          // onde cada pessoa começa
	routes       []Route        // os caminhos do assassino
	closetFronts map[string]Vec // o ponto livre na frente da porta de cada armário
	bells        []Object       // os móveis em que o sino pode aparecer
	circle       Circle         // onde todos ficam na reunião do sino
	lift         *Shaft         // nil onde não há elevador
	sails        bool           // the floor tilts with the waves, as in wave.go
	catches      bool           // a silly disease goes from one to another, as in outbreak.go
	retired      []Plot         // out of the draw, but a room saved with one of them still gets to the end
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
var Scenarios = []Scenario{mansion, hotel, cruise, hospital}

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
