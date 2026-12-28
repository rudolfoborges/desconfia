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
		t.Fatal("crossing the whole cellar should fit in one person's breath")
	}
	g.Drain()
	if ticks(g, leverTires-9); c.Hold["crane-n"] != 0 || !has(g, note("crane-tired")) {
		t.Fatalf("the lever is still held: %v", c.Hold)
	}
	if use(g, 1, "crane-n"); c.Hold["crane-n"] != 0 {
		t.Fatal("whoever got tired should wait")
	}
	if use(g, 2, "crane-n"); c.Hold["crane-n"] != 2 {
		t.Fatal("somebody else should be able to hold it")
	}
	g.Handle(2, Action{Kind: "release"})
	ticks(g, leverRest)
	if use(g, 1, "crane-n"); c.Hold["crane-n"] != 1 {
		t.Fatal("after the rest, the person comes back")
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
	t.Fatal("letting go and holding again should not count as rest")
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
		t.Fatalf("did not take part %q", id)
	}
	p.pos = g.objects["map-table"].pos() // as far as possible from the engine
	if ticks(g, partHold-1); p.item != id {
		t.Fatal("the part went away too early")
	}
	g.Drain()
	ticks(g, 2)
	h := has(g, note("magnet-pull"))
	if _, there := g.objects[id]; p.item != "" || !there || !h || g.objects[id].F != -1 {
		t.Fatalf("the part did not come back: %q in hand, on the floor: %v", p.item, there)
	}
	use(g, 2, id)
	if g.player(2).item != id {
		t.Fatal("somebody else should be able to take the part")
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
			t.Fatalf("tray %v: the light got through too early: %+v", tray, m.Rays)
		}
		g.Drain()
		ticks(g, 1)
		if h := events(g); h["scorch"] != 1 || p.item != "" || m.Rays[0].Far < 11 {
			t.Fatalf("tray %v: the person is still in front of the light: %v, %+v", tray, h, m.Rays)
		}
		if ticks(g, hotRest); m.Rays[0].Far > 11 {
			t.Fatal("after the rest, they block the light again")
		}
	}
}
