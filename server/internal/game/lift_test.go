package game

import "testing"

// enter põe a pessoa dentro da cabine, no andar em que ela está.
func enter(g *Game, id int) {
	s := g.scenario.lift
	g.player(id).pos = Vec{(s.X1 + s.X2) / 2, s.Z1 + 0.8, g.toys.Lift.At}
}

func newHotel(t *testing.T, people int) *Game {
	g := newPlay(t, hotel, "checkout", people, 1)
	g.killer.timer = 900
	return g
}

func TestLiftCarriesPeople(t *testing.T) {
	g := newHotel(t, 3)
	gate := func(f int) bool {
		for _, b := range g.house.Boxes {
			if b.Kind == kindGate && b.F == f {
				return true
			}
		}
		return false
	}
	if gate(0) || !gate(1) || !gate(2) || !gate(-1) {
		t.Fatal("o elevador deveria começar aberto no térreo, e só ali")
	}
	enter(g, 1)
	enter(g, 2)
	g.Handle(1, Action{Kind: "use", ID: "cabine-0"})
	if !has(g, func(to int, o Open) bool { return to == 1 && o.Kind == kindLift && len(o.Names) == 4 && o.Size == -1 }) {
		t.Fatal("o painel deveria listar os andares")
	}
	g.Handle(1, Action{Kind: "ride", Turn: -1})
	if g.toys.Lift.Moving || !has(g, func(to int, n Note) bool { return n.ID == "elevador-trancado" }) {
		t.Fatal("desceu ao serviço com a porta trancada")
	}
	g.Handle(1, Action{Kind: "ride", Turn: 2})
	if !g.toys.Lift.Moving || !gate(0) {
		t.Fatal("deveria fechar a porta e subir")
	}
	ticks(g, liftDoor+liftFloor+0.2)
	if g.player(1).pos.F != 1 || g.player(2).pos.F != 1 || !gate(1) {
		t.Fatal("no meio do caminho, os dois deveriam estar passando pelo primeiro andar, com a porta fechada")
	}
	ticks(g, liftFloor)
	if g.player(1).pos.F != 2 || g.player(3).pos.F != 0 || gate(2) || !has(g, event("ding")) {
		t.Fatal("deveria chegar ao segundo andar e abrir")
	}

	// Quem ficou embaixo chama, e ele vem buscar.
	use(g, 3, "elevador-0")
	enter(g, 1)
	g.player(1).pos.Z = 3.4 // saiu
	g.player(2).pos = Vec{11.2, 2.5, 2}
	ticks(g, liftWait+1)
	if g.toys.Lift.Moving {
		t.Fatal("fechou a porta em cima de alguém")
	}
	g.player(2).pos.Z = 3.4
	ticks(g, liftWait+liftDoor+2*liftFloor+0.5)
	if g.toys.Lift.At != 0 || g.toys.Lift.Moving || g.player(1).pos.F != 2 {
		t.Fatal("deveria atender a chamada, vazio")
	}
}

func TestLiftHatesACrowd(t *testing.T) {
	g := newHotel(t, 6)
	for i := range 5 {
		enter(g, i+1)
	}
	g.Handle(1, Action{Kind: "ride", Turn: 1})
	if g.toys.Lift.Moving || !has(g, event("overweight")) {
		t.Fatal("subiu com cinco pessoas")
	}
}

// No apagão, ele abre no próximo andar e só volta com a luz.
func TestLiftStopsInTheDark(t *testing.T) {
	g := newHotel(t, 3)
	enter(g, 1)
	g.Handle(1, Action{Kind: "ride", Turn: 2})
	ticks(g, 1)
	g.killer.timer = dt / 2
	ticks(g, 1.5)
	if g.killer.state == resting || g.toys.Lift.Moving || g.toys.Lift.At != 1 || g.player(1).pos.F != 1 {
		t.Fatalf("deveria parar aberto no primeiro andar: %+v", g.toys.Lift)
	}
	g.Handle(1, Action{Kind: "ride", Turn: 2})
	if g.toys.Lift.Moving {
		t.Fatal("andou sem luz")
	}
}
