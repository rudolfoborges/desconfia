package game

import "testing"

func crownsOf(g *Game) (on []int, killer bool) {
	for _, p := range g.State().Players {
		if p.Crown {
			on = append(on, p.ID)
		}
	}
	return on, g.crowns.Killer
}

func TestWhoGetsTheCrown(t *testing.T) {
	for _, c := range []struct {
		name    string
		players int
		solved  []int
		gone    int // who dropped before the end
		won     bool
		guilty  bool // the crown is for the saboteur
		want    []int
		killer  bool
	}{
		{name: "most points", players: 3, solved: []int{1, 3, 0}, won: true, want: []int{2}},
		{name: "tie", players: 3, solved: []int{2, 0, 2}, won: true, want: []int{1, 3}},
		{name: "the first one is gone", players: 3, solved: []int{4, 1, 2}, gone: 1, won: true, want: []int{3}},
		{name: "victim lost, nobody to celebrate", players: 3, solved: []int{4, 1, 2}, killer: true},
		{name: "victim lost to the saboteur", players: 4, solved: []int{4, 4, 4, 4}, guilty: true},
		{name: "saved, saboteur or not", players: 4, solved: []int{0, 5, 0, 0}, won: true, want: []int{2}},
	} {
		g := newTestGame(t, c.players)
		for i, n := range c.solved {
			g.players[i].solved = n
		}
		if c.gone != 0 {
			g.Leave(c.gone)
			g.player(c.gone).gone = idleTimeout
		}
		if c.guilty {
			c.want = []int{g.saboteur}
		}
		g.finish(c.won)
		on, killer := crownsOf(g)
		if len(on) != len(c.want) || killer != c.killer {
			t.Errorf("%s: crown on %v, killer %v", c.name, on, killer)
			continue
		}
		for i := range on {
			if on[i] != c.want[i] {
				t.Errorf("%s: crown on %v, want %v", c.name, on, c.want)
			}
		}
		for _, r := range g.result.Ranking {
			if r.Crown != (r.Crowns == 1) {
				t.Errorf("%s: %+v", c.name, r)
			}
		}
	}
}

func TestTheSaboteurWhoFledLeavesTheCrownToTheKiller(t *testing.T) {
	g := newTestGame(t, 4)
	g.Leave(g.saboteur)
	g.player(g.saboteur).gone = idleTimeout
	g.finish(false)
	if on, killer := crownsOf(g); len(on) != 0 || !killer {
		t.Fatalf("crown on %v, killer %v", on, killer)
	}
}

// A phone that loses the signal in the last second is coming back for the crown.
func TestAShortDropKeepsTheCrown(t *testing.T) {
	g := newTestGame(t, 4)
	g.Leave(g.saboteur)
	g.Tick(dt)
	g.finish(false)
	if on, killer := crownsOf(g); len(on) != 1 || on[0] != g.saboteur || killer || g.result.King {
		t.Fatalf("crown on %v, killer %v", on, killer)
	}
}

func TestTheCrownGoesToTheNextMatch(t *testing.T) {
	g := newTestGame(t, 3)
	g.players[1].solved = 1
	g.finish(true)
	g.Leave(2)
	pass(g, idleTimeout+5) // the seat is gone, the crown is not
	if g.player(2) != nil {
		t.Fatal("still there")
	}
	id, _ := g.Join("Bia", tokenOf("bb"))
	if on, _ := crownsOf(g); len(on) != 1 || on[0] != id {
		t.Fatalf("crown on %v, want %d", on, id)
	}
	g.Handle(1, Action{Kind: "again"})
	if on, _ := crownsOf(g); g.Phase() != Playing || len(on) != 1 || on[0] != id {
		t.Fatalf("crown on %v in the next match", on)
	}
	g.player(id).solved = 1
	g.finish(true)
	if r := lineOf(g.result.Ranking, id); !r.Crown || r.Crowns != 2 {
		t.Fatalf("%+v", r)
	}
	g.Handle(1, Action{Kind: "again"})
	g.finish(false)
	if on, killer := crownsOf(g); len(on) != 0 || !killer {
		t.Fatalf("crown on %v, killer %v", on, killer)
	}
	g.Handle(1, Action{Kind: "again"})
	g.killer.state = walking
	if k := g.State().Killer; k == nil || !k.Crown {
		t.Fatal("he deserved it and is not wearing it")
	}
}

func TestTheKillerBowsToTheCrown(t *testing.T) {
	g := newTestGame(t, 2)
	g.crowns.On = []string{g.player(1).token}
	for id, want := range map[int]string{1: "majesty-", 2: "achei-"} {
		walkUpTo(g, id, 3)
		g.Drain()
		g.look(dt)
		if g.player(id).closet == "" || !said(g, want) {
			t.Errorf("%d: closet %q, expected a line %s", id, g.player(id).closet, want)
		}
		g.unlock(g.player(id))
	}
}
