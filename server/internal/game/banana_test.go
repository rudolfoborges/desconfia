package game

import (
	"math"
	"testing"
)

// drop faz a pessoa pegar uma casca e largar em um lugar, já longe dela.
func drop(g *Game, id int, fruit string, at Vec) {
	put(g, id, fruit)
	g.Handle(id, Action{Kind: "use", ID: fruit})
	g.Handle(id, Action{Kind: "drop"})
	c := &g.peels[len(g.peels)-1]
	c.At, c.Fresh = at, false
}

// walk anda até um ponto em passos que o servidor aceita.
func walk(g *Game, p *player, to Vec) {
	for flat(p.pos, to) > 0.01 {
		d := flat(p.pos, to)
		step := math.Min(d, 0.2)
		p.budget = 1
		g.Handle(p.id, Action{Kind: "move", X: p.pos.X + (to.X-p.pos.X)/d*step, Z: p.pos.Z + (to.Z-p.pos.Z)/d*step, Yaw: heading(p.pos, to)})
	}
}

func TestPeelDropsWhoStepsOnIt(t *testing.T) {
	g := newTestGame(t, 2)
	ana, bia := g.player(1), g.player(2)
	slipped := func(who int) bool {
		return has(g, func(_ int, e Event) bool { return e.Kind == "slip" && e.Who == who })
	}

	if g.Handle(1, Action{Kind: "drop"}); len(g.peels) != 0 {
		t.Fatal("largou uma casca que não tinha")
	}
	put(g, 1, "fruteira-jantar")
	g.Handle(1, Action{Kind: "use", ID: "fruteira-jantar"})
	if !g.State().Players[0].Peel {
		t.Fatal("a casca deveria aparecer na mão")
	}
	ana.pos, ana.yaw = Vec{6, 11.4, 0}, -math.Pi/2 // no corredor, olhando para o leste
	g.Handle(1, Action{Kind: "drop"})
	if len(g.State().Peels) != 1 || g.State().Players[0].Peel {
		t.Fatal("a casca deveria ir da mão para o chão")
	}
	if walk(g, ana, Vec{6.8, 11.4, 0}); slipped(1) {
		t.Fatal("escorregou na casca que acabou de largar")
	}
	bia.pos = Vec{9, 11.4, 0}
	if walk(g, bia, Vec{5, 11.4, 0}); !slipped(2) || len(g.peels) != 0 {
		t.Fatal("deveria escorregar, e a casca deveria sumir")
	}
	if ana.tricks != 1 || ana.toppled != 0 || ana.score() != 0 {
		t.Fatalf("derrubar amigo rende título, não ponto: %+v", ana.stats)
	}
}

func TestOwnPeelWorksLater(t *testing.T) {
	g := newTestGame(t, 2)
	ana := g.player(1)
	put(g, 1, "fruteira-cozinha")
	g.Handle(1, Action{Kind: "use", ID: "fruteira-cozinha"})
	ana.pos, ana.yaw = Vec{6, 11.4, 0}, -math.Pi/2
	g.Handle(1, Action{Kind: "drop"})
	walk(g, ana, Vec{4, 11.4, 0})
	g.Drain()
	walk(g, ana, Vec{8, 11.4, 0})
	if !has(g, func(_ int, e Event) bool { return e.Kind == "slip" && e.Who == 1 }) || ana.tricks != 0 {
		t.Fatal("quem volta deveria cair na própria casca, sem ganhar título por isso")
	}
}

func TestOnePeelEach(t *testing.T) {
	g := newTestGame(t, 2)
	drop(g, 1, "fruteira-jantar", Vec{6, 11.4, 0})
	drop(g, 2, "fruteira-jantar", Vec{8, 11.4, 0})
	put(g, 1, "fruteira-general")
	g.Handle(1, Action{Kind: "use", ID: "fruteira-general"})
	if len(g.peels) != 1 || g.peels[0].Owner != 2 {
		t.Fatalf("pegar outra deveria recolher só a primeira: %+v", g.peels)
	}
	g.Drain()
	g.Handle(1, Action{Kind: "use", ID: "fruteira-general"})
	if !has(g, func(_ int, n Note) bool { return n.ID == "casca-na-mao" }) {
		t.Fatal("pegou duas cascas")
	}
}

func TestPeelDropsTheKiller(t *testing.T) {
	g := newTestGame(t, 2)
	runUntil(t, g, 200, func() bool { return g.killer.state == walking })
	k := &g.killer
	for _, p := range g.players {
		p.pos = Vec{23, 18.8, 0}
	}
	a, b := k.pos, k.route.Path[1]
	drop(g, 1, "fruteira-jantar", Vec{a.X + (b.X-a.X)*0.6, a.Z + (b.Z-a.Z)*0.6, a.F})
	runUntil(t, g, 10, func() bool { return k.fall > 0 })
	if !k.blind() || len(g.peels) != 0 || g.player(1).toppled != 1 || (stats{toppled: 1}).score() != 20 {
		t.Fatalf("derrubar o assassino vale 20 pontos: %+v", g.player(1).stats)
	}
	runUntil(t, g, 120, func() bool { return k.state == resting })
}
