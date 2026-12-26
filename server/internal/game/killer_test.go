package game

import (
	"math"
	"math/rand/v2"
	"strings"
	"testing"
)

func TestOneHidingPlaceShort(t *testing.T) {
	for people := 2; people <= MaxPlayers; people++ {
		g := newTestGame(t, people)
		seen := map[string]int{}
		last := map[string]bool{}
		for range 12 {
			g.drawHides()
			if len(g.hides) != people-1 {
				t.Fatalf("%d esconderijos para %d pessoas", len(g.hides), people)
			}
			now := map[string]bool{}
			for _, id := range g.hides {
				if now[id] || g.objects[id].Kind != kindHide {
					t.Fatalf("esconderijo repetido ou estranho: %q", id)
				}
				if last[id] {
					t.Fatalf("%q valeu duas vezes seguidas", id)
				}
				now[id] = true
				seen[id]++
			}
			last = now
		}
		if len(seen) < people {
			t.Fatalf("com %d pessoas, só revezou %d esconderijos", people, len(seen))
		}
	}
}

func TestHidesAreMostlyFarFromTheKiller(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		surprises := 0
		for _, r := range s.routes {
			g := newTestGame(t, 3)
			for door := range s.Plots[0].doors {
				g.done.open[door] = true
			}
			g.rebuild()
			g.killer.route = r
			away, near := 0, 0
			for range 300 {
				g.drawHides()
				for _, id := range g.hides {
					if g.nearEntry(id) {
						near++
					} else {
						away++
					}
				}
			}
			if share := float64(away) / float64(away+near); share < 0.65 {
				t.Errorf("rota %s: só %.0f%% dos esconderijos ficam longe do assassino", r.ID, share*100)
			}
			surprises += near
		}
		if surprises == 0 {
			t.Error("os esconderijos ficam sempre longe do assassino, e o grupo decoraria")
		}
	})
}

func TestHidingRules(t *testing.T) {
	g := newTestGame(t, 3)
	ana, bia := g.player(1), g.player(2)
	try := func(id int, object string) {
		put(g, id, object)
		g.Handle(id, Action{Kind: "use", ID: object})
	}
	said := func(id string) bool { return has(g, func(_ int, n Note) bool { return n.ID == id }) }

	if try(1, "sofa"); ana.hide != "" || !said("esconder-cedo") {
		t.Fatal("escondeu com a luz acesa")
	}
	g.killer.state, g.hides = warning, []string{"sofa"}
	if try(1, "cortina"); ana.hide != "" || !said("esconderijo-fechado") {
		t.Fatal("usou um esconderijo que não vale neste apagão")
	}
	if try(1, "sofa"); ana.hide != "sofa" {
		t.Fatal("deveria caber no sofá")
	}
	if try(2, "sofa"); bia.hide != "" || !said("ocupado") {
		t.Fatal("coube mais de uma pessoa no esconderijo")
	}
}

func TestLockedPeopleKeepTheHideCount(t *testing.T) {
	g := newTestGame(t, 3)
	g.lock(g.player(1))
	g.drawHides()
	if len(g.hides) != 2 {
		t.Fatalf("%d esconderijos com 3 pessoas na sala", len(g.hides))
	}
}

func TestKillerSight(t *testing.T) {
	h := mansion.house
	k := killer{pos: Vec{3, 11.4, 0}, yaw: -math.Pi / 2} // no corredor, olhando para o leste
	for name, c := range map[string]struct {
		at   Vec
		want bool
	}{
		"na frente":              {Vec{8, 11.4, 0}, true},
		"longe demais":           {Vec{10.6, 11.4, 0}, false},
		"nas costas":             {Vec{1, 11.4, 0}, false},
		"encostado nas costas":   {Vec{2.2, 11.4, 0}, true},
		"atrás da parede":        {Vec{7.5, 14.5, 0}, false},
		"no andar de cima":       {Vec{6, 11.4, 1}, false},
		"no canto do olho":       {Vec{5, 12.6, 0}, true},
		"fora do canto do olho":  {Vec{3.4, 12.8, 0}, false},
		"encostado, mas na sala": {Vec{2.5, 13.4, 0}, false},
	} {
		if got := k.notices(h, c.at); got != c.want {
			t.Errorf("%s: viu = %v", name, got)
		}
	}
	// Na escada, quem está embaixo e quem está em cima se enxergam.
	k = killer{pos: Vec{12.6, 1, 1}, yaw: math.Pi / 2}
	if !k.notices(h, Vec{8.5, 1, 0}) {
		t.Error("não viu quem sobe a escada")
	}
	if k.notices(h, Vec{6.6, 1, 0}) {
		t.Error("viu o andar de baixo sem ninguém na escada")
	}
}

func TestSeenIsCaught(t *testing.T) {
	g := newTestGame(t, 3)
	runUntil(t, g, 200, func() bool { return g.killer.state == walking })
	hidden, unseen, seen := g.player(1), g.player(2), g.player(3)
	hidden.hide = "sofa"
	unseen.pos = Vec{23, 18.8, 0}
	if g.killer.pos.F == 0 {
		unseen.pos = Vec{12, 12, 1}
	}
	k := g.killer
	seen.pos = Vec{k.pos.X - math.Sin(k.yaw)*1.1, k.pos.Z - math.Cos(k.yaw)*1.1, k.pos.F}
	g.Tick(dt)
	if seen.closet == "" || seen.caught != 1 {
		t.Fatal("quem foi visto deveria ser pego na hora")
	}
	if !g.State().Killer.Blind {
		t.Fatal("ele deveria parar para comemorar")
	}
	runUntil(t, g, 90, func() bool { return g.killer.state == resting })
	if hidden.hid != 1 || hidden.escaped != 0 || hidden.score() != 20 || hidden.hide != "" {
		t.Fatalf("quem se escondeu ganha 20 e sai do esconderijo: %+v", hidden.stats)
	}
	if unseen.escaped != 1 || unseen.score() != 10 {
		t.Fatalf("quem escapou ganha 10: %+v", unseen.stats)
	}
	if seen.closet == "" || seen.score() != -30 {
		t.Fatal("o armário não deveria abrir na mesma passagem")
	}
	// Ninguém solta: abre depois que ele passa de novo.
	for _, p := range []*player{hidden, unseen} {
		p.pos = Vec{23, 18.8, 0}
	}
	runUntil(t, g, 300, func() bool { return seen.closet == "" })
	if g.killer.pass != 2 {
		t.Fatalf("abriu na passagem %d", g.killer.pass)
	}
}

func TestKillerChangesHisWayAndWarns(t *testing.T) {
	g := newTestGame(t, 2)
	g.done.open = map[string]bool{"porta-porao": true, "porta-sotao": true}
	g.rebuild()
	last, seen := "", map[string]bool{}
	for range 60 {
		for i, p := range g.players {
			p.pos = Vec{12, 12, 1 - i%2}
		}
		r := g.drawRoute()
		if r.ID == last {
			t.Fatalf("repetiu a rota %q", last)
		}
		g.killer.route = r
		last, seen[r.ID] = r.ID, true
	}
	if len(seen) != len(mansion.routes) {
		t.Fatalf("só usou %d das %d rotas", len(seen), len(mansion.routes))
	}

	g = newTestGame(t, 2)
	for range 60 {
		if r := g.drawRoute(); r.Needs != "" {
			t.Fatalf("a rota %q usa uma porta trancada", r.ID)
		}
	}
	runUntil(t, g, 200, func() bool { return g.killer.state == warning })
	g.Drain()
	cue := func(_ int, e Event) bool { return e.Kind == "cue" && e.ID == g.killer.route.ID }
	runUntil(t, g, 5, func() bool { return has(g, cue) })
	if g.killer.timer < 4 {
		t.Fatalf("o barulho só veio %.1f s antes", g.killer.timer)
	}
}

func TestButlerHelpsWhoIsStuck(t *testing.T) {
	g := New(Config{Duration: 2000, FirstPass: 1500, PassEvery: 100, Warning: 10}, mansion, rand.New(rand.NewPCG(1, 2)))
	g.Join("Ana", strings.Repeat("a", 16))
	g.Join("Bia", strings.Repeat("b", 16))
	g.Handle(1, Action{Kind: "start"})
	help := func(id string) func(int, Event) bool {
		return func(_ int, e Event) bool { return e.Kind == "help" && e.ID == id }
	}
	runUntil(t, g, firstHelp+1, func() bool { return has(g, help("ajuda-relogio-achar")) })
	runUntil(t, g, nextHelp+1, func() bool { return has(g, help("ajuda-cofre-achar")) })
	for id, p := range g.mystery.pages {
		if p.helps == puzzleClock {
			put(g, 1, id)
			g.Handle(1, Action{Kind: "use", ID: id})
		}
	}
	if g.done.idle != 0 {
		t.Fatal("achar pista deveria zerar a espera")
	}
	runUntil(t, g, firstHelp+1, func() bool { return has(g, help("ajuda-relogio-usar")) })
}
