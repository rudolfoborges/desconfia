package game

import (
	"slices"
	"strings"
	"testing"
)

// vote makes everybody accuse the same person, who accuses somebody else, and ends the meeting.
func voteOut(g *Game, id int) Tally {
	for _, p := range g.players {
		to := id
		if p.id == id {
			to = id%len(g.players) + 1
		}
		g.Handle(p.id, Action{Kind: "accuse", Turn: to})
	}
	g.Drain()
	for g.meeting.active() {
		g.Tick(dt)
	}
	for _, o := range g.out {
		if t, ok := o.Msg.(Tally); ok {
			return t
		}
	}
	return Tally{}
}

func TestRightAccusationEndsTheImpostor(t *testing.T) {
	for _, people := range []int{3, 4, 6} {
		g := newTestGame(t, people)
		guilty := g.player(g.saboteur)
		clue := solveFor(g, puzzleSafe)[0]
		g.errand.Rights = 1
		use(g, guilty.id, clue.ID)
		put(g, 1, kindBell)
		g.Handle(1, Action{Kind: "gather"})
		tally := voteOut(g, guilty.id)
		if !tally.Caught || tally.Who != guilty.id || !slices.Equal(tally.Clues, []string{clue.ID}) || !strings.HasPrefix(tally.Line, "impostor-right-") {
			t.Fatalf("%d people: %+v", people, tally)
		}
		for _, p := range g.players {
			n := g.notebook(p)
			i := slices.IndexFunc(n.Clues, func(c ClueState) bool { return c.ID == clue.ID })
			if n.Clues[i].Text != g.file.pages[clue.ID].Text || n.Clues[i].Lie != "" {
				t.Fatal("the clue should be open to everybody, with the truth")
			}
		}
		if g.saboteur != 0 || !guilty.bell {
			t.Fatal("no more impostor, but the bell stays")
		}
		// No more errands, and the same end as everybody else.
		if g.endPass(); g.errand.Prank != "" {
			t.Fatal("there is still an errand")
		}
		if g.score(guilty, false) != g.score(guilty, true) || slices.ContainsFunc(g.kept(guilty, false), func(k Kept) bool { return k.ID != "informed" }) {
			t.Fatalf("points of the impostor: %+v", g.kept(guilty, false))
		}
		for _, p := range g.players {
			if p != guilty && !p.sharp {
				t.Fatal("whoever got it right scores")
			}
		}
		g.finish(true)
		if g.result.Saboteur != 0 {
			t.Fatal("the end has nothing to reveal")
		}
	}
}

func TestWrongAccusationSaysSo(t *testing.T) {
	g := meet(t, 4)
	p, guilty := innocent(g), g.saboteur
	tally := voteOut(g, p.id)
	if tally.Caught || tally.Who != p.id || len(tally.Clues) != 0 || !strings.HasPrefix(tally.Line, "impostor-wrong-") || g.saboteur != guilty || !p.bell {
		t.Fatalf("the match goes on: %+v", tally)
	}
}

func TestTieSaysNothing(t *testing.T) {
	g := meet(t, 4)
	accuse(g, map[int]int{1: 2, 2: 1, 3: 2, 4: 1})
	g.Drain()
	for g.meeting.active() {
		g.Tick(dt)
	}
	if !has(g, func(_ int, m Tally) bool { return m.Who == 0 && m.Line == "" && !m.Caught }) {
		t.Fatal("a tie has no verdict")
	}
}

func leaveFor(g *Game, id int, seconds float64) {
	g.Leave(id)
	for range int(seconds / dt) {
		g.Tick(dt)
	}
}

func TestImpostorWhoGoesAway(t *testing.T) {
	g := newTestGame(t, 5)
	guilty := g.player(g.saboteur)
	clue := solveFor(g, puzzleSafe)[0]
	g.errand.Rights = 1
	use(g, guilty.id, clue.ID)
	g.Drain()

	leaveFor(g, guilty.id, dropWait-1)
	if has(g, event("news")) || g.saboteur == 0 {
		t.Fatal("too early: it may be only the phone")
	}
	g.Join(guilty.name, guilty.token)
	if !has(g, func(to int, r Role) bool { return to == guilty.id && r.Saboteur }) {
		t.Fatal("whoever comes back in time keeps the role")
	}

	leaveFor(g, guilty.id, dropWait+1)
	if !has(g, func(to int, e Event) bool { return to == 0 && strings.HasPrefix(e.ID, "impostor-left-") }) || g.saboteur != 0 || !g.file.open[clue.ID] {
		t.Fatal("everybody should know, and read what the impostor read")
	}
	if _, bell := g.objects[kindBell]; bell {
		t.Fatal("there is nobody left to accuse")
	}
	g.Join(guilty.name, guilty.token)
	if g.saboteur != 0 || has(g, func(_ int, r Role) bool { return r.Saboteur && !r.Over }) {
		t.Fatal("whoever comes back late is one of the group")
	}
	leaveFor(g, innocent(g).id, dropWait+1)
	if has(g, event("news")) {
		t.Fatal("the news come only once")
	}
}

func TestAnybodyElseMayGoAway(t *testing.T) {
	g := newTestGame(t, 4)
	leaveFor(g, innocent(g).id, dropWait+5)
	if has(g, event("news")) || g.saboteur == 0 {
		t.Fatal("with three people left, the match goes on as it was")
	}
}

func TestTwoPeopleHaveNobodyToSuspect(t *testing.T) {
	g := newTestGame(t, 3)
	guilty := g.saboteur
	leaveFor(g, innocent(g).id, seatTimeout-5)
	if g.saboteur == 0 {
		t.Fatal("the third person may still come back")
	}
	for range int(10 / dt) {
		g.Tick(dt)
	}
	if g.saboteur != 0 || g.fallen != guilty || !has(g, func(_ int, e Event) bool { return strings.HasPrefix(e.ID, "impostor-few-") }) {
		t.Fatal("with two people, there is no impostor")
	}
}

func TestImpostorWhoLeavesTheMeeting(t *testing.T) {
	g := meet(t, 5)
	g.Leave(g.saboteur)
	g.player(g.saboteur).gone = dropWait
	g.Tick(dt)
	if g.meeting.active() || g.saboteur != 0 || slices.ContainsFunc(g.players, func(p *player) bool { return p.bell }) {
		t.Fatal("there is nobody left to accuse")
	}
}

func TestTheBellShowsUpBeforeTheVote(t *testing.T) {
	g := newTestGame(t, 4)
	at := g.objects[kindBell].pos()
	for _, z := range g.plot.Puzzles {
		g.solve(z.ID, g.players[0])
		if told := has(g, func(_ int, e Event) bool { return e.Kind == "bell-place" && (Vec{e.X, e.Z, e.F}) == at }); told != (z.ID == g.plot.final()) {
			t.Fatalf("after %s, told %v", z.ID, told)
		}
	}
	g = meet(t, 4)
	g.meeting = meeting{}
	g.solve(g.plot.final(), g.players[0])
	if has(g, event("bell-place")) {
		t.Fatal("the bell has already rung")
	}
}
