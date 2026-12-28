package game

import (
	"slices"
	"testing"
)

func leave(g *Game, id int) { g.Handle(id, Action{Kind: "leave"}) }

// Whoever arrives first operates it. All the others watch, without a limit.
func TestEveryoneCanWatch(t *testing.T) {
	g := newPlay(t, mansion, "seance", 6, 1)
	use(g, 1, kindBall)
	for id := 2; id <= 5; id++ {
		use(g, id, kindBall)
		if !has(g, func(to int, o Open) bool { return to == id && o.By == 1 && len(o.Names) == ghostCount }) {
			t.Fatalf("%d did not open the ball to watch", id)
		}
	}
	use(g, 6, kindAlbum)
	g.Drain()
	g.Handle(3, Action{Kind: "ask", Turn: 1})
	if len(g.Drain()) != 0 {
		t.Fatal("a watcher asked a question")
	}
	g.Handle(1, Action{Kind: "ask", Turn: 1})
	var answers, moods []int
	for _, o := range g.Drain() {
		if s, ok := o.Msg.(Show); ok && s.Kind == "answer" {
			answers = append(answers, o.To)
		} else if ok {
			moods = append(moods, o.To)
		}
	}
	if !slices.Equal(answers, []int{1, 2, 3, 4, 5}) || !slices.Equal(moods, []int{6}) {
		t.Fatalf("the answer went to %v, and the album spoke to %v", answers, moods)
	}
	g.Handle(1, Action{Kind: "accuse-ghost", Turn: g.toys.Ghost.Who})
	for _, p := range g.players {
		if p.panel != "" || p.watch != "" {
			t.Fatalf("%d was left stuck at the panel", p.id)
		}
	}
}

func TestAudienceSeesTheDraft(t *testing.T) {
	g := newTestGame(t, 4)
	use(g, 1, kindSafe)
	use(g, 2, kindSafe)
	g.Drain()
	g.Handle(1, Action{Kind: "draft", Code: "12"})
	for _, o := range g.Drain() {
		if d, ok := o.Msg.(Draft); !ok || o.To != 2 || d.Code != "12" {
			t.Fatalf("the draft came out wrong: %+v", o)
		}
	}
	use(g, 3, kindSafe)
	if !has(g, func(to int, d Draft) bool { return to == 3 && d.Code == "12" }) {
		t.Fatal("whoever came later did not see what was already typed")
	}
	for _, bad := range []string{"<b>oi</b>", "123456789012345678901234567890123456789012"} {
		g.Handle(1, Action{Kind: "draft", Code: bad})
	}
	g.Handle(2, Action{Kind: "draft", Code: "9"})
	g.Handle(4, Action{Kind: "draft", Code: "9"})
	if g.player(1).draft != "12" || len(g.Drain()) != 0 {
		t.Fatal("a draft got through that should not")
	}
}

func TestTurnGoesToTheAudience(t *testing.T) {
	g := newTestGame(t, 4)
	for id := 1; id <= 3; id++ {
		use(g, id, kindSafe)
	}
	g.Handle(1, Action{Kind: "draft", Code: "12"})
	g.Drain()
	leave(g, 1)
	next, told := false, false
	for _, o := range g.Drain() {
		switch m := o.Msg.(type) {
		case Open:
			next = o.To == 2 && m.Next && m.By == 0
		case Audience:
			told = told || o.To == 3 && m.By == 2 && slices.Equal(m.Who, []int{3})
		}
	}
	if !next || !told || g.player(2).panel != kindSafe || g.player(2).draft != "12" || g.player(3).watch != kindSafe {
		t.Fatal("the turn should go to the audience, with what was already typed")
	}
	g.player(3).pos = g.scenario.spawns[0]
	if g.Tick(dt); g.player(3).watch != "" || !has(g, func(to int, a Audience) bool { return to == 3 && a.By == 0 }) {
		t.Fatal("whoever walks away should stop watching")
	}
	use(g, 3, kindSafe)
	g.Leave(2)
	if g.player(3).panel != kindSafe {
		t.Fatal("the turn should pass on when the person drops out")
	}
	use(g, 1, kindSafe)
	put(g, 4, kindBell)
	g.Handle(4, Action{Kind: "gather"})
	for _, p := range g.players {
		if p.panel != "" || p.watch != "" {
			t.Fatal("the meeting should take everybody away from the panels")
		}
	}
}

// Whoever stops does not block the puzzle, whether distracted or a saboteur.
func TestIdleSeatCanBeTaken(t *testing.T) {
	g := newTestGame(t, 3)
	use(g, 1, kindSafe)
	use(g, 2, kindSafe)
	if g.Handle(2, Action{Kind: "take"}); g.player(1).panel != kindSafe {
		t.Fatal("took the turn from somebody who was operating")
	}
	ticks(g, idleSeat+1)
	if !has(g, func(to int, a Audience) bool { return to == 2 && a.Idle }) {
		t.Fatal("the audience was not told that the turn could be taken")
	}
	if g.Handle(2, Action{Kind: "take"}); g.player(2).panel != kindSafe || g.player(1).watch != kindSafe {
		t.Fatal("the turn did not change")
	}
	if !has(g, func(to int, o Open) bool { return to == 1 && o.By == 2 }) {
		t.Fatal("whoever lost the turn should keep watching")
	}

	// Where the answer shows up, reading without touching is normal: nobody loses their turn.
	g = newPlay(t, mansion, "will", 3, 1)
	use(g, 1, kindLocket)
	use(g, 2, kindLocket)
	ticks(g, idleSeat+1)
	if g.Handle(2, Action{Kind: "take"}); g.player(1).panel != kindLocket {
		t.Fatal("took the locket from whoever was describing it")
	}
}

// Whoever saw the answer cannot carry it out until it changes.
func TestPeekingDoesNotSolve(t *testing.T) {
	g := newPlay(t, mansion, "will", 3, 1)
	use(g, 1, kindLocket)
	use(g, 2, kindLocket)
	face := show(t, g, kindLocket).Nums
	leave(g, 2)
	use(g, 2, kindEasel)
	if g.player(2).panel != "" || !has(g, note("peeked")) {
		t.Fatal("whoever peeked at the locket opened the easel")
	}
	if g.Handle(2, Action{Kind: "face", Code: digits(face)}); g.done.done[puzzleFace] {
		t.Fatal("whoever peeked built the portrait")
	}
	use(g, 3, kindEasel)
	if use(g, 2, kindEasel); g.player(2).watch != kindEasel {
		t.Fatal("whoever peeked can still watch somebody else's easel")
	}
	leave(g, 3)
	if g.player(2).panel != "" || g.player(2).watch != "" {
		t.Fatal("the turn at the easel cannot go to whoever peeked")
	}
	leave(g, 1)
	use(g, 1, kindLocket)
	if use(g, 2, kindEasel); g.player(2).panel != kindEasel {
		t.Fatal("with another face, whoever peeked should be able to build it")
	}
	g.Drain()
	g.Handle(2, Action{Kind: "face", Code: digits(g.toys.Portrait.Face)})
	if !g.done.done[puzzleFace] {
		t.Fatal("the right portrait did not count")
	}
}

func TestPeekingDoesNotDance(t *testing.T) {
	g := newPlay(t, mansion, "seance", 2, 1)
	use(g, 1, kindSteps)
	use(g, 2, kindSteps)
	leave(g, 2)
	g.Drain()
	dance := func() {
		put(g, 2, kindTile+"-"+digits(g.toys.Dance.Steps[g.toys.Dance.Step:][:1]))
		ticks(g, danceStay+0.3)
	}
	if dance(); g.toys.Dance.Step != 0 || !has(g, note("peeked")) {
		t.Fatal("whoever peeked at the book danced")
	}
	leave(g, 1)
	use(g, 1, kindSteps)
	if dance(); g.toys.Dance.Step != 1 {
		t.Fatal("with other steps, the dance should count")
	}
}

// What shows up on a panel only goes to its operator and its audience.
func TestPanelsStayWithTheirAudience(t *testing.T) {
	for _, c := range []struct {
		scenario Scenario
		plot     string
		kinds    []string
	}{
		{mansion, "crime", []string{kindSafe, kindClock}},
		{mansion, "will", []string{kindLocket, kindEasel}},
		{mansion, "seance", []string{kindBall, kindAlbum, kindSteps}},
	} {
		for _, kind := range c.kinds {
			g := newPlay(t, c.scenario, c.plot, 4, 1)
			use(g, 1, kind)
			use(g, 2, kind)
			g.Drain()
			use(g, 1, kind)
			g.Handle(1, Action{Kind: "draft", Code: "12"})
			g.Handle(1, Action{Kind: "leave"})
			for _, o := range g.Drain() {
				switch o.Msg.(type) {
				case Open, Show, Draft, Audience:
					if o.To != 1 && o.To != 2 {
						t.Fatalf("%s: somebody who is not at the panel got %T (for %d)", kind, o.Msg, o.To)
					}
				}
			}
		}
	}
}

// The right answer only counts in the hands of whoever has the turn.
func TestOnlyTheOperatorAnswers(t *testing.T) {
	g := newTestGame(t, 3)
	use(g, 1, kindSafe)
	use(g, 2, kindSafe)
	put(g, 3, kindSafe)
	for _, id := range []int{2, 3} {
		if g.Handle(id, Action{Kind: "code", Code: g.mystery.code}); g.done.done[puzzleSafe] {
			t.Fatalf("%d opened the safe without having the turn", id)
		}
	}
	if g.Handle(1, Action{Kind: "code", Code: g.mystery.code}); !g.done.done[puzzleSafe] {
		t.Fatal("whoever had the turn did not open the safe")
	}
}
