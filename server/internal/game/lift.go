package game

import (
	"math"
	"slices"
)

// O elevador: leva várias pessoas de uma vez, mas é lento, faz barulho e reclama do peso.
// No apagão, para no andar mais perto, abre a porta e só volta com a luz.

const (
	liftDoor  = 0.9 // segundos para fechar a porta
	liftFloor = 3.0 // segundos por andar
	liftMax   = 4   // pessoas
	liftWait  = 4.0 // quanto ele espera parado antes de atender outra chamada
	doorway   = 0.4 // meia largura do vão em que ninguém pode estar quando a porta fecha
	kindGate  = "porta-elevador"
)

// Shaft é o poço: a cabine ocupa o mesmo retângulo em todos os andares.
type Shaft struct {
	X1, Z1, X2, Z2 float64
	Needs          map[int]string // a porta da escada que precisa estar aberta para ele ir a um andar
}

func (s Shaft) holds(p Vec) bool { return p.X > s.X1 && p.X < s.X2 && p.Z > s.Z1 && p.Z < s.Z2 }

type Lift struct {
	At     int
	To     int
	Moving bool
	Left   float64 // até o próximo andar
	Rest   float64 // há quanto tempo está parado
	Calls  []int
}

func (g *Game) aboard(p Vec) bool {
	return g.scenario.lift != nil && p.F == g.toys.Lift.At && g.scenario.lift.holds(p)
}

func (g *Game) useLift(p *player, floor int) {
	t := &g.toys.Lift
	switch {
	case g.killer.state != resting:
		g.note(p, "elevador-apagao", "")
	case g.aboard(p.pos) && !t.Moving:
		names := make([]string, 0, len(g.house.Floors))
		for _, f := range g.floors() {
			names = append(names, f.Name)
		}
		g.to(p.id, Open{Kind: kindLift, Names: names, Size: g.floors()[0].F})
	case !t.Moving && t.At == floor:
		g.note(p, "elevador-aqui", "")
	case slices.Contains(t.Calls, floor) || t.Moving && t.To == floor:
		g.note(p, "elevador-vem", "")
	default:
		t.Calls = append(t.Calls, floor)
		g.all(Event{Kind: "call", Who: p.id, F: floor})
	}
}

// floors são os andares, de baixo para cima.
func (g *Game) floors() []Floor {
	list := slices.Clone(g.house.Floors)
	slices.SortFunc(list, func(a, b Floor) int { return a.F - b.F })
	return list
}

func (g *Game) ride(p *player, floor int) {
	t := &g.toys.Lift
	if !g.aboard(p.pos) || !p.free() || t.Moving || floor == t.At || !slices.ContainsFunc(g.house.Floors, func(f Floor) bool { return f.F == floor }) {
		return
	}
	if g.killer.state != resting {
		g.note(p, "elevador-apagao", "")
		return
	}
	if need := g.scenario.lift.Needs[floor]; need != "" && !g.done.open[need] {
		g.note(p, "elevador-trancado", "")
		return
	}
	if len(g.riders()) > liftMax {
		g.all(Event{Kind: "overweight", F: t.At})
		return
	}
	if who := g.doorstop(); who != nil {
		g.all(Event{Kind: "doorstop", Who: who.id, F: t.At})
		return
	}
	g.sendLift(floor)
}

// doorstop é quem está bem no meio da porta, que não fecha em cima de ninguém.
func (g *Game) doorstop() *player {
	s := g.scenario.lift
	for _, p := range g.players {
		if p.pos.F == g.toys.Lift.At && p.hide == "" && p.closet == "" && p.pos.X > s.X1 && p.pos.X < s.X2 && math.Abs(p.pos.Z-s.Z2-halfWall/2) < doorway {
			return p
		}
	}
	return nil
}

func (g *Game) riders() []*player {
	var list []*player
	for _, p := range g.players {
		if p.hide == "" && p.closet == "" && g.aboard(p.pos) {
			list = append(list, p)
		}
	}
	return list
}

func (g *Game) sendLift(floor int) {
	t := &g.toys.Lift
	t.To, t.Moving, t.Left, t.Rest = floor, true, liftDoor+liftFloor, 0
	t.Calls = slices.DeleteFunc(t.Calls, func(f int) bool { return f == floor })
	g.refit()
	g.all(Event{Kind: "lift", F: t.At, Turn: floor})
}

func (g *Game) runLift(dt float64) {
	t := &g.toys.Lift
	if g.scenario.lift == nil {
		return
	}
	if !t.Moving {
		if t.Rest += dt; t.Rest > liftWait && len(t.Calls) > 0 && g.killer.state == resting {
			if g.doorstop() != nil {
				t.Rest = 0
				return
			}
			next := t.Calls[0]
			t.Calls = t.Calls[1:]
			if next != t.At {
				g.sendLift(next)
			}
		}
		return
	}
	if t.Left -= dt; t.Left > 0 {
		return
	}
	riders, step := g.riders(), 1
	if t.To < t.At {
		step = -1
	}
	load := g.toys.Load.On && g.aboard(g.toys.Load.At)
	t.At += step
	for _, p := range riders {
		p.pos.F = t.At
		g.fix(p)
	}
	if load {
		g.toys.Load.At.F = t.At
		g.layLoad()
	}
	if t.At != t.To {
		t.Left = liftFloor
		return
	}
	t.Moving, t.Rest = false, 0
	g.refit()
	g.all(Event{Kind: "ding", F: t.At})
}

// cutLift faz o elevador parar no próximo andar quando a luz cai.
func (g *Game) cutLift() {
	t := &g.toys.Lift
	if g.scenario.lift == nil {
		return
	}
	t.Calls = nil
	if t.Moving {
		if t.To > t.At {
			t.To = t.At + 1
		} else {
			t.To = t.At - 1
		}
		t.Left = min(t.Left, 0.8)
	}
}

// refit abre a porta do elevador só no andar em que ele está parado.
func (g *Game) refit() {
	g.house = g.base
	if g.scenario.lift == nil {
		return
	}
	t := g.toys.Lift
	boxes := make([]Box, 0, len(g.base.Boxes))
	for _, b := range g.base.Boxes {
		if b.Kind != kindGate || t.Moving || b.F != t.At {
			boxes = append(boxes, b)
		}
	}
	g.house.Boxes = boxes
}
