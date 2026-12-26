package game

import "testing"

// near põe o assassino no ponto da rota mais perto de um esconderijo e a pessoa 1 dentro dele.
func hunted(t *testing.T, hide string) *Game {
	t.Helper()
	g := newTestGame(t, 3)
	runUntil(t, g, 200, func() bool { return g.killer.state == warning })
	g.killer.route = g.scenario.routes[0]
	runUntil(t, g, 20, func() bool { return g.killer.state == walking })
	k, ana := &g.killer, g.player(1)
	ana.back, ana.hide, ana.pos = g.scenario.spawns[0], hide, g.objects[hide].pos()
	for _, id := range []int{2, 3} {
		g.player(id).pos = Vec{12, 12, 1}
	}
	k.trip = 0 // sem tropeço, para o teste não depender dele
	runUntil(t, g, 60, func() bool { return g.walkTo(hide, k.pos) < 6 })
	g.Drain()
	return g
}

func TestLaughterBringsTheKiller(t *testing.T) {
	g := hunted(t, "sofa")
	k, ana := &g.killer, g.player(1)
	from, next := k.pos, k.next
	g.Handle(1, Action{Kind: "noise"})
	if !has(g, event("heard")) || ana.giggles != 1 {
		t.Fatal("ele deveria ouvir")
	}
	runUntil(t, g, 15, func() bool { return k.sniff > 0 })
	if d := g.walkTo("sofa", k.pos); d > 1 || !g.State().Killer.Sniff {
		t.Fatalf("parou para cheirar a %.1f m do sofá", d)
	}
	runUntil(t, g, sniffing+1, func() bool { return k.sniff == 0 })
	if ana.closet != "" {
		t.Fatal("quem segurou o riso não deveria ser pego")
	}
	runUntil(t, g, 15, func() bool { return !k.detour.active() })
	if flat(k.pos, from) > 0.3 || k.next != next {
		t.Fatalf("não voltou para onde estava: %v e %v", from, k.pos)
	}
	runUntil(t, g, 60, func() bool { return k.state == resting })
	if ana.hid != 1 || ana.score() != 20 {
		t.Fatalf("escapou escondida: %+v", ana.stats)
	}
}

func TestLaughingAgainIsCaught(t *testing.T) {
	g := hunted(t, "sofa")
	k, ana := &g.killer, g.player(1)
	g.Handle(1, Action{Kind: "noise"})
	runUntil(t, g, 15, func() bool { return k.sniff > 0 })
	if g.Handle(1, Action{Kind: "noise"}); ana.closet != "" {
		t.Fatal("o fim da primeira risada ainda não deveria valer")
	}
	runUntil(t, g, sniffing, func() bool { return k.sniff < sniffing-mercy })
	g.Handle(1, Action{Kind: "noise"})
	if ana.closet == "" || ana.hide != "" || ana.caught != 1 {
		t.Fatal("rir de novo na frente dele deveria dar armário")
	}
	runUntil(t, g, 90, func() bool { return k.state == resting })
	if ana.hid != 0 || ana.closet == "" {
		t.Fatalf("não é hora de sair nem de pontuar: %+v", ana.stats)
	}
}

func TestNoiseThatDoesNotCount(t *testing.T) {
	g := newTestGame(t, 2)
	if g.Handle(1, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("ouviu com a luz acesa")
	}
	g = hunted(t, "sofa")
	if g.Handle(2, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("ouviu quem não está em um esconderijo")
	}
	g.player(1).hide = "cama" // no andar de cima
	if g.Handle(1, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("ouviu em outro andar")
	}
	g.player(1).hide = "sofa"
	g.killer.visits = sniffsPerPass
	if g.Handle(1, Action{Kind: "noise"}); has(g, event("heard")) {
		t.Fatal("nunca se cansa de cheirar")
	}
}

// De qualquer ponto de qualquer rota, o desvio até um esconderijo não atravessa nada e volta ao mesmo lugar.
func TestDetoursAreClear(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		g := newTestGame(t, 2)
		for door := range s.Plots[0].doors {
			g.done.open[door] = true
		}
		g.rebuild()
		tried := map[string]bool{}
		for _, r := range s.routes {
			for _, from := range r.Path {
				for _, o := range s.house.Objects {
					if o.Kind != kindHide || g.walkTo(o.ID, from) > earshot {
						continue
					}
					way := g.walks.path(g.toHide[o.ID], from)
					if len(way) == 0 {
						continue // o caminho passa por uma escada
					}
					tried[o.ID] = true
					if end := way[len(way)-1]; g.walkTo(o.ID, end) > 0.8 {
						t.Errorf("de %v, parou longe de %s: %v", from, o.ID, end)
					}
					at := from
					for _, v := range way {
						if !g.house.straight(at, v) && at != from {
							t.Errorf("de %v até %s, raspa entre %v e %v", from, o.ID, at, v)
						}
						at = v
					}
				}
			}
		}
		if len(tried) < 8 {
			t.Errorf("só %d esconderijos ficam ao alcance do ouvido dele", len(tried))
		}
	})
}
