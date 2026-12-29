package game

import "math"

// Scenario is a place to play: the house and what does not change from one plot to another.
// The rules of the match are the same in all of them.
type Scenario struct {
	ID    string
	Name  string
	Plots []Plot // the first one is for whoever has never played

	house        House
	spawns       []Vec          // where each person starts
	routes       []Route        // the killer's routes
	closetFronts map[string]Vec // the free point in front of each closet door
	bells        []Object       // the furniture where the bell may show up
	pranks       []Object       // where the saboteur may have an errand
	circle       Circle         // where everybody stands at the bell meeting
	lift         *Shaft         // nil where there is no lift
	sails        bool           // the floor tilts with the waves, as in wave.go
	catches      bool           // a silly disease goes from one to another, as in outbreak.go
	retired      []Plot         // out of the draw, but a room saved with one of them still gets to the end
}

// Route is a path of the killer. Its ID names the noise and the butler's line that announce him.
type Route struct {
	ID    string
	Needs string // the door that has to be open
	Path  []Vec
}

// Circle is the ring of the meeting: everybody around At, facing the middle.
type Circle struct {
	At     Vec
	Radius float64
}

func (c Circle) seat(i, of int) Vec {
	turn := 2 * math.Pi * float64(i) / float64(of)
	return Vec{c.At.X + c.Radius*math.Sin(turn), c.At.Z + c.Radius*math.Cos(turn), c.At.F}
}

// Scenarios are the ones people can play, in the order the lobby shows them.
var Scenarios = []Scenario{mansion, hotel, cruise, hospital}

func FindScenario(id string) (Scenario, bool) {
	for _, s := range Scenarios {
		if s.ID == id {
			return s, true
		}
	}
	return Scenario{}, false
}
