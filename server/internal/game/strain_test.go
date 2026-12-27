package game

import "testing"

// One person must not lock a puzzle for good by holding on to something that the others also need.

func TestNobodyHoldsALeverForever(t *testing.T) {
	g := aboard(t, "cheese", 4, 1)
	after(g, puzzleCrane)
	g.done.open["door-engine"] = true
	g.rebuild()
	c := &g.toys.Crane
	use(g, 1, "crane-n")
	if ticks(g, 9.5); c.Hold["crane-n"] != 1 {
		t.Fatal("atravessar o porão inteiro deveria caber no fôlego de uma pessoa")
	}
	g.Drain()
	if ticks(g, leverTires-9); c.Hold["crane-n"] != 0 || !has(g, note("crane-tired")) {
		t.Fatalf("a alavanca continua presa: %v", c.Hold)
	}
	if use(g, 1, "crane-n"); c.Hold["crane-n"] != 0 {
		t.Fatal("quem cansou deveria esperar")
	}
	if use(g, 2, "crane-n"); c.Hold["crane-n"] != 2 {
		t.Fatal("outra pessoa deveria poder segurar")
	}
	g.Handle(2, Action{Kind: "release"})
	ticks(g, leverRest)
	if use(g, 1, "crane-n"); c.Hold["crane-n"] != 1 {
		t.Fatal("depois do descanso, a pessoa volta")
	}
}

func TestReleasingForAnInstantIsNotRest(t *testing.T) {
	g := aboard(t, "cheese", 4, 1)
	after(g, puzzleCrane)
	g.done.open["door-engine"] = true
	g.rebuild()
	for range 6 {
		use(g, 1, "crane-n")
		ticks(g, 3)
		g.Handle(1, Action{Kind: "release"})
		if g.Tick(dt); g.toys.Crane.Tired[grip("crane-n", 1)] < 0 {
			return
		}
	}
	t.Fatal("soltar e segurar de novo não deveria contar como descanso")
}

func TestTheIslandTakesPartsBack(t *testing.T) {
	g := aboard(t, "island", 4, 1)
	after(g, puzzleMagnet)
	id := ""
	for _, o := range g.finds {
		if isPart(o.ID) {
			id = o.ID
		}
	}
	p := g.player(1)
	use(g, 1, id)
	if p.item != id {
		t.Fatalf("não pegou a peça %q", id)
	}
	p.pos = g.objects["map-table"].pos() // as far as possible from the engine
	if ticks(g, partHold-1); p.item != id {
		t.Fatal("a peça foi embora cedo demais")
	}
	g.Drain()
	ticks(g, 2)
	h := has(g, note("magnet-pull"))
	if _, there := g.objects[id]; p.item != "" || !there || !h || g.objects[id].F != -1 {
		t.Fatalf("a peça não voltou: %q na mão, no chão: %v", p.item, there)
	}
	use(g, 2, id)
	if g.player(2).item != id {
		t.Fatal("outra pessoa deveria poder pegar a peça")
	}
}

func TestNobodyBlocksTheLightForever(t *testing.T) {
	for _, tray := range []bool{false, true} {
		g := aboard(t, "karaoke", 4, 1)
		after(g, puzzleMirrors)
		g.done.open["door-engine"] = true
		g.rebuild()
		for i := range 3 {
			g.player(i + 1).pos = Vec{27, 8, 0}
		}
		m, p, long := &g.toys.Mirrors, g.player(4), hotLimit/hotBare
		if tray {
			use(g, 4, "silver-1")
			long = hotLimit
		}
		p.pos = Vec{6.2, 12.2, -1}
		p.yaw = 0
		if ticks(g, long-0.5); len(m.Rays) == 0 || m.Rays[0].Far > 11 {
			t.Fatalf("bandeja %v: a luz passou cedo demais: %+v", tray, m.Rays)
		}
		g.Drain()
		ticks(g, 1)
		if h := events(g); h["scorch"] != 1 || p.item != "" || m.Rays[0].Far < 11 {
			t.Fatalf("bandeja %v: a pessoa continua na frente da luz: %v, %+v", tray, h, m.Rays)
		}
		if ticks(g, hotRest); m.Rays[0].Far > 11 {
			t.Fatal("depois do descanso, ela volta a tampar a luz")
		}
	}
}
