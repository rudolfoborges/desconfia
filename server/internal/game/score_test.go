package game

import "testing"

func lineOf(ranks []Rank, id int) Rank {
	for _, r := range ranks {
		if r.ID == id {
			return r
		}
	}
	return Rank{}
}

// During the match, the number beside a name only counts what everybody can see.
func TestScoreDuringTheMatchGivesNobodyAway(t *testing.T) {
	g := newTestGame(t, 4)
	reader, actor := g.player(2), g.player(3)
	reader.knows[puzzleSafe] = true
	g.solve(puzzleSafe, actor)
	live := g.State().Players
	if live[2].Score != 100 || live[1].Score != 0 {
		t.Fatalf("who opened it shows %d and who only read the clue shows %d", live[2].Score, live[1].Score)
	}
	guilty, innocent := g.player(g.saboteur), g.player(g.saboteur%4+1)
	for _, p := range []*player{guilty, innocent} { // the same deeds, and everything that has to wait
		p.stats = stats{solved: 1, freed: 2, hid: 1, caught: 1, right: true, sharp: true, informed: 1}
		p.bell = true
	}
	a, b := 0, 0
	for _, p := range g.State().Players {
		switch p.ID {
		case guilty.id:
			a = p.Score
		case innocent.id:
			b = p.Score
		}
	}
	if a != b || a != 100+2*50+20-30 {
		t.Fatalf("the saboteur shows %d and the innocent %d", a, b)
	}
	ranks := g.ranking(false)
	for id, want := range map[int]int{guilty.id: 190 + 100 + 50 + 150, innocent.id: 190 + 100 + 50 + 50 + 20} {
		r := lineOf(ranks, id)
		sum := 190
		for _, k := range r.Kept {
			sum += k.Points
		}
		if r.Score != want || sum != want {
			t.Errorf("%d ends with %d, and what fell at the end adds up to %d; want %d", id, r.Score, sum, want)
		}
	}
	if last := lineOf(ranks, guilty.id).Kept; last[len(last)-1].ID != "saboteur" {
		t.Errorf("the saboteur has to be the last thing to fall: %v", last)
	}
}

// The secret points fall one kind at a time. One hurried finger, the saboteur's above all, does not erase them for the others.
func TestNobodyCutsTheEnd(t *testing.T) {
	g := newTestGame(t, 4)
	g.player(1).informed, g.player(2).right = 1, true
	g.finish(false)
	again := func() Phase {
		for _, p := range g.players {
			g.Handle(p.id, Action{Kind: "again"})
		}
		return g.Phase()
	}
	wait := g.telling
	if again() != Over || wait < 5 || wait > 10 {
		t.Fatalf("phase %v, %v s to tell everything", g.Phase(), wait)
	}
	pass(g, 3)
	r, err := load(g.cfg, g.Save(), g.rng) // the server changes in the middle of it
	if err != nil {
		t.Fatal(err)
	}
	if r.telling == 0 || r.telling != g.telling {
		t.Fatalf("%v s left after the change, want %v", r.telling, g.telling)
	}
	if again() != Over {
		t.Fatal("cut in the middle")
	}
	pass(g, int(wait)-2)
	if again() != Playing {
		t.Fatal("another match should start")
	}
	small := newTestGame(t, 2) // nothing to tell, nothing to wait for
	small.finish(false)
	if small.Handle(2, Action{Kind: "again"}); small.Phase() != Playing {
		t.Fatal("waited for nothing")
	}
}
