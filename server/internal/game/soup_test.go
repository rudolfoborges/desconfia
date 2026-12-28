package game

import "testing"

func TestSoup(t *testing.T) {
	g := newTestGame(t, 2)
	ana := g.player(1)
	put(g, 1, "cauldron")
	sip := func() { g.Handle(1, Action{Kind: "use", ID: "cauldron"}) }
	last := ""
	for range 12 {
		sip()
		taste := ana.taste
		if taste == "" || taste == last || g.State().Players[0].Soup != taste {
			t.Fatalf("after %q came %q", last, taste)
		}
		if !has(g, func(_ int, n Note) bool { return n.ID == "soup-"+taste }) {
			t.Fatal("the butler should comment")
		}
		if sip(); ana.taste != taste || !has(g, func(_ int, n Note) bool { return n.ID == "soup-calm" }) {
			t.Fatal("drank another before the first one wore off")
		}
		for range int(soupLasts/dt) + 2 {
			g.digest(dt)
		}
		if ana.taste != "" {
			t.Fatal("the effect did not wear off")
		}
		last = taste
	}
	if ana.sips != 12 {
		t.Fatalf("%d goles", ana.sips)
	}
}

func TestHiccupGivesTheHideAway(t *testing.T) {
	g := hunted(t, "sofa")
	g.player(1).soup = soup{taste: soupHic, last: soupHic, left: soupLasts, hic: 0.01}
	g.Tick(dt)
	out := g.Drain()
	seen := map[string]bool{}
	for _, o := range out {
		if e, ok := o.Msg.(Event); ok {
			seen[e.Kind] = true
		}
	}
	if !seen["hic"] || !seen["heard"] {
		t.Fatalf("the hiccup should give the hiding place away: %v", seen)
	}
}
