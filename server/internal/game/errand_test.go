package game

import (
	"encoding/json"
	"math"
	"slices"
	"strings"
	"testing"
)

// onErrand is a match with an errand on its way.
func onErrand(t *testing.T, people int) (*Game, *player) {
	t.Helper()
	g := newTestGame(t, people)
	g.killer.pass = 1
	g.endPass()
	if g.errand.Prank == "" {
		t.Fatal("the lights are back, and the impostor has nothing to do")
	}
	return g, g.player(g.saboteur)
}

func innocent(g *Game) *player {
	return g.players[slices.IndexFunc(g.players, func(p *player) bool { return p.id != g.saboteur })]
}

// mischief takes the impostor to the prank and keeps the button down for some seconds.
func mischief(g *Game, seconds float64) {
	p := g.player(g.saboteur)
	o, _ := g.prank(g.errand.Prank)
	p.pos = o.pos()
	g.Handle(p.id, Action{Kind: "prank"})
	for range int(math.Round(seconds / dt)) {
		g.Tick(dt)
	}
}

func TestPranksAreWithinReach(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		if len(s.pranks) <= errandEarly+errandLate {
			t.Fatalf("only %d pranks: whoever knows them all would only have to wait at the last one", len(s.pranks))
		}
		far := newWalks(s.house).from(s.spawns[0])
		for _, o := range s.pranks {
			d := to(far, o.pos())
			if math.IsInf(d, 1) || d > errandTime*1.5 {
				t.Errorf("%s is %.0f metres away, with the doors still closed", o.ID, d)
			}
			p := &player{connected: true, pos: o.pos()}
			g := New(Default, s, nil)
			if g.errand.Prank = o.ID; !g.atPrank(p) {
				t.Errorf("nobody can make %s from where it is", o.ID)
			}
			for _, bell := range s.bells {
				if dist(bell.pos(), o.pos()) < 0.4 {
					t.Errorf("%s is on top of a place of the bell", o.ID)
				}
			}
			for _, plot := range s.Plots {
				for seed := range uint64(12) {
					drawn := newPlay(t, s, plot.ID, 4, seed)
					for _, other := range slices.Concat(plot.Objects, plot.slots, drawn.finds) {
						if dist(other.pos(), o.pos()) < 0.6 && math.Abs(other.Y-o.Y) < 0.6 {
							t.Fatalf("%s is on top of %q, of %s", o.ID, other.ID+other.Label, plot.ID)
						}
					}
				}
			}
		}
	})
}

func TestErrandGivesTheRightToAClue(t *testing.T) {
	g, p := onErrand(t, 4)
	clue := solveFor(g, puzzleSafe)[0]
	use(g, p.id, clue.ID)
	if g.file.owner[clue.ID] != 0 {
		t.Fatal("took a clue without an errand")
	}
	g.Drain()
	mischief(g, errandHold+0.2)
	if g.errand.Prank != "" || g.errand.Rights != 1 || !slices.Equal(g.State().Pranks, g.errand.Past) {
		t.Fatalf("the prank is done: %+v", g.errand)
	}
	if has(g, event("news")) {
		t.Fatal("a prank that works out is silent")
	}
	use(g, p.id, clue.ID)
	if g.file.owner[clue.ID] != p.id || g.errand.Rights != 0 {
		t.Fatal("an errand is worth one clue")
	}
}

func TestErrandFailsOutLoud(t *testing.T) {
	g, p := onErrand(t, 3)
	mischief(g, errandHold-1)
	p.pos = g.scenario.spawns[0]
	for range int((errandTime + 1) / dt) {
		g.Tick(dt)
	}
	told := 0
	for _, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok && e.Kind == "news" {
			if told++; o.To != 0 || !strings.HasPrefix(e.ID, "errand-failed-") || e.Who != 0 {
				t.Fatalf("wrong news: %+v", o)
			}
		}
	}
	if told != 1 || g.errand.Prank != "" || g.errand.Rights != 0 || len(g.State().Pranks) != 0 {
		t.Fatalf("told %d times: %+v", told, g.errand)
	}
}

// Letting go keeps what is done, and walking away lets go.
func TestErrandGoesOnAfterAPause(t *testing.T) {
	g, p := onErrand(t, 4)
	mischief(g, 3)
	g.Handle(p.id, Action{Kind: "release"})
	held := g.errand.Held
	g.Tick(1)
	if g.errand.Busy || g.errand.Held != held || held < 2.8 {
		t.Fatalf("let go, and it went on: %+v", g.errand)
	}
	g.Handle(p.id, Action{Kind: "prank"})
	p.pos = innocent(g).pos
	if g.Tick(dt); g.errand.Busy {
		t.Fatal("cannot draw from the other side of the house")
	}
	mischief(g, errandHold-held+0.2)
	if g.errand.Rights != 1 {
		t.Fatalf("two halves are a whole: %+v", g.errand)
	}
}

func TestErrandWaitsForWhoIsLockedUp(t *testing.T) {
	g, p := onErrand(t, 4)
	left := g.errand.Left
	for _, stop := range []func(on bool){
		func(on bool) { p.closet = map[bool]string{true: "wardrobe-1"}[on] },
		func(on bool) {
			g.killer.state = map[bool]killerState{true: walking}[on]
			g.killer.route = g.scenario.routes[0]
		},
		func(on bool) { p.connected = !on },
	} {
		stop(true)
		g.tickErrand(5)
		if g.errand.Left != left || !g.errand.Still {
			t.Fatalf("the deadline went on: %+v", g.errand)
		}
		stop(false)
	}
	g.tickErrand(5)
	if g.errand.Left != left-5 || g.errand.Still {
		t.Fatalf("the deadline did not come back: %+v", g.errand)
	}
}

func TestErrandChances(t *testing.T) {
	g := newTestGame(t, 4)
	night := func() bool {
		given := g.errand.Given
		g.endPass()
		if g.errand.Prank != "" {
			g.dropErrand()
		}
		return g.errand.Given > given
	}
	if !night() || !night() || night() {
		t.Fatal("before the first clue, there is one errand in each of the first two blackouts")
	}
	for i, puzzle := range []string{puzzleSafe, puzzleClock, puzzleChest} {
		g.solve(puzzle, g.players[0])
		if got := night(); got != (i < errandLate) {
			t.Fatalf("errand after %d puzzles with a clue: %v", i+1, got)
		}
	}
	past := slices.Clone(g.errand.Past)
	slices.Sort(past)
	if len(slices.Compact(past)) != errandEarly+errandLate {
		t.Fatalf("the same prank twice: %v", g.errand.Past)
	}
}

// Everything about the errand goes only to the impostor: the others only get the noise, when they are near, and without a name.
func TestErrandIsASecret(t *testing.T) {
	g := newTestGame(t, 5)
	guilty := g.player(g.saboteur)
	near, away := innocent(g), g.players[slices.IndexFunc(g.players, func(p *player) bool { return p.id != g.saboteur && p != innocent(g) })]
	heard := map[int]bool{}
	listen := func() {
		for _, o := range g.Drain() {
			b, _ := json.Marshal(o.Msg)
			switch m := o.Msg.(type) {
			case Task:
				if o.To != guilty.id {
					t.Fatalf("the errand went to %d", o.To)
				}
			case Event:
				if m.Kind == kindPrank {
					if heard[o.To] = true; o.To == 0 || m.Who != 0 {
						t.Fatalf("the noise tells too much: %+v", o)
					}
				}
			default:
				if o.To != guilty.id && g.errand.Prank != "" && strings.Contains(string(b), `"`+g.errand.Prank+`"`) {
					t.Fatalf("the errand leaked: %s", b)
				}
			}
		}
		if len(g.State().Pranks) != len(g.errand.Done) {
			t.Fatal("the house shows a prank that is not there yet")
		}
	}
	g.killer.pass = 1
	g.endPass()
	listen()
	o, _ := g.prank(g.errand.Prank)
	near.pos, away.pos = o.pos(), Vec{o.X, o.Z, o.F + 1}
	mischief(g, 3)
	g.Join(near.name, near.token) // coming back does not tell either
	listen()
	if !heard[near.id] || heard[away.id] {
		t.Fatalf("who is near hears it, and nobody else: %v", heard)
	}
}

func TestOnlyTheImpostorMakesPranks(t *testing.T) {
	g, _ := onErrand(t, 4)
	o, _ := g.prank(g.errand.Prank)
	p := innocent(g)
	p.pos = o.pos()
	g.Drain()
	g.Handle(p.id, Action{Kind: "prank"})
	if g.errand.Busy || len(g.out) != 0 {
		t.Fatal("somebody else found out")
	}
}

// With three people, the limits can leave a clue that only one of them may take. It cannot stay there.
func TestNoClueIsLeftOver(t *testing.T) {
	g := newTestGame(t, 3)
	guilty := g.player(g.saboteur)
	var good []*player
	for _, p := range g.players {
		if p != guilty {
			good = append(good, p)
		}
	}
	pair := solveFor(g, puzzleSafe)
	take := func(p *player, c Clue) bool {
		use(g, p.id, c.ID)
		return g.file.owner[c.ID] == p.id
	}
	if !take(good[0], pair[0]) || take(good[0], pair[1]) {
		t.Fatal("one from each puzzle, while there is somebody else for the other")
	}
	// The other innocent already has the second clue of the same question.
	for _, c := range g.plot.Clues {
		if c.Question == pair[1].Question && c.ID != pair[1].ID {
			g.file.owner[c.ID] = good[1].id
		}
	}
	if take(good[0], pair[1]) || take(good[1], pair[1]) {
		t.Fatal("letting them take it at once would tell who the impostor is")
	}
	g.waitForClues(cluePatience)
	if !take(good[1], pair[1]) {
		t.Fatal("the clue would stay there forever")
	}
}

func TestHostTurnsTheImpostorOff(t *testing.T) {
	g := newTestGame(t, 5)
	g.Handle(1, Action{Kind: "impostor", Turn: 0})
	if g.harmony {
		t.Fatal("not in the middle of a match")
	}
	g.finish(false)
	g.telling = 0
	for _, p := range g.players {
		g.Handle(p.id, Action{Kind: "back"})
	}
	g.Tick(dt)
	g.Drain()
	g.Handle(2, Action{Kind: "impostor", Turn: 0})
	if g.harmony {
		t.Fatal("only the host decides")
	}
	g.Handle(1, Action{Kind: "impostor", Turn: 0})
	if !has(g, func(to int, v Venues) bool { return to == 0 && !v.Impostor }) {
		t.Fatal("everybody should see it in the lobby")
	}
	g.Handle(1, Action{Kind: "start"})
	if _, bell := g.objects[kindBell]; g.phase != Playing || g.saboteur != 0 || bell {
		t.Fatalf("there is an impostor: %d", g.saboteur)
	}
}
