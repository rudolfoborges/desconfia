package game

import (
	"math"
	"slices"
	"testing"
)

func init() {
	solvers[puzzleTicket], solvers[puzzleJelly], solvers[puzzleHeart], solvers[puzzleLaughter] = waitInLine, trampoline, passHeart, laughTogether
}

// lineUp gives a ticket to everybody and waits for the counter to open.
func lineUp(t *testing.T, g *Game) {
	q := &g.toys.Queue
	for _, p := range helpers(g) {
		if p.connected && q.Held[p.id] == 0 && q.Stage != queueRunning {
			use(g, p.id, kindTicketMachine)
		}
	}
	for range 400 {
		if q.Stage == queueRunning {
			return
		}
		g.Tick(dt)
	}
	t.Fatalf("the counter did not open: %+v", *q)
}

func waitInLine(t *testing.T, g *Game) {
	q := &g.toys.Queue
	lineUp(t, g)
	for range 6000 {
		if g.done.done[puzzleTicket] {
			return
		}
		if q.Stage == queueIdle {
			lineUp(t, g)
		}
		if id := q.lowest(); id != 0 && q.Stage == queueRunning && q.Clock >= float64(q.Held[id])*q.Pace {
			use(g, id, kindTicketWindow)
		}
		g.Tick(dt)
	}
	t.Fatalf("the queue did not move: %+v", *q)
}

func trampoline(t *testing.T, g *Game) {
	j := &g.toys.Jelly
	for side := range 2 {
		use(g, side+1, jellyID(side))
		g.player(side + 1).pos = jellyHalf(side)
	}
	ticks(g, 0.2)
	for range 3000 {
		if g.done.done[puzzleJelly] {
			return
		}
		a, b := j.Up[1], j.Up[2]
		switch {
		case a.Left == 0 && b.Left == 0 && a.Squash == 0 && b.Squash == 0:
			g.Handle(1, Action{Kind: "use", ID: jellyID(0)})
		case b.Left > 0 && b.Left < 0.3 && !a.Ready:
			g.Handle(1, Action{Kind: "use", ID: jellyID(0)})
		case a.Left > 0 && a.Left < 0.3 && !b.Ready:
			g.Handle(2, Action{Kind: "use", ID: jellyID(1)})
		}
		g.Tick(dt)
	}
	t.Fatalf("nobody reached the ceiling: %+v", *j)
}

// face puts somebody at a place, looking at another.
func face(g *Game, id int, at, to Vec) {
	p := g.player(id)
	p.hide, p.pos, p.yaw = "", at, heading(at, to)
}

func passHeart(t *testing.T, g *Game) {
	h := &g.toys.Heart
	stops := []Vec{{28.7, 7, -1}, {21, 7, -1}, {14, 6, -1}, {6.6, 4, -1}}
	use(g, 1, kindHeart)
	if h.By != 1 {
		t.Fatalf("nobody took the heart: %+v", *h)
	}
	g.player(1).pos = Vec{28.7, 11, -1}
	have, wait := 1, 2
	for _, at := range stops[:3] {
		face(g, wait, at, g.player(have).pos)
		face(g, have, g.player(have).pos, at)
		ticks(g, 0.5)
		g.Handle(have, Action{Kind: "use", ID: kindHeart})
		ticks(g, 1.2)
		if h.By != wait {
			t.Fatalf("the heart did not arrive at %v: %+v %v", at, *h, happened(g, "heart-bonk"))
		}
		have, wait = wait, have
		ticks(g, 1)
	}
	put(g, have, kindHeartDummy)
	g.Handle(have, Action{Kind: "use", ID: kindHeartDummy})
}

func laughTogether(t *testing.T, g *Game) {
	n := len(helpers(g))
	for i, p := range helpers(g) {
		a := float64(i) / float64(n) * 2 * math.Pi
		at := Vec{24.2 + math.Sin(a)*1.2, 6.3 + math.Cos(a)*0.9, -1}
		face(g, p.id, at, Vec{24.2, 6.3, -1})
	}
	for range 900 {
		if g.done.done[puzzleLaughter] {
			return
		}
		for _, p := range helpers(g) {
			g.laugh(p, laughButton)
		}
		g.Tick(dt)
	}
	t.Fatalf("the machine did not fill up: %+v", g.toys.Laughter)
}

func TestTicketsAreSecret(t *testing.T) {
	g := newPlay(t, hospital, "queue", 4, 5)
	g.killer.timer, g.outbreak.Left = 500, 500
	lineUp(t, g)
	q := &g.toys.Queue
	told := map[int]int{}
	for _, o := range g.Drain() {
		if n, ok := o.Msg.(Ticket); ok {
			if o.To == 0 {
				t.Fatal("the ticket went to everybody")
			}
			told[o.To] = n.Number
		}
	}
	all := slices.Clone(q.Bones)
	for _, p := range g.players {
		if told[p.id] != q.Held[p.id] || told[p.id] == 0 {
			t.Fatalf("%d has ticket %d, and was told %d", p.id, q.Held[p.id], told[p.id])
		}
		all = append(all, q.Held[p.id])
	}
	slices.Sort(all)
	for i := 1; i < len(all); i++ {
		if all[i]-all[i-1] < ticketGap {
			t.Fatalf("tickets too close together: %v", all)
		}
	}
	if len(all) != ticketCards {
		t.Fatalf("the queue has %d tickets", len(all))
	}
}

func TestWhoJumpsTheQueueIsToBlame(t *testing.T) {
	g := newPlay(t, hospital, "queue", 3, 5)
	g.killer.timer, g.outbreak.Left = 500, 500
	lineUp(t, g)
	q := &g.toys.Queue
	q.Bones, q.Pace = []int{45}, 0.6
	q.Held = map[int]int{1: 10, 2: 20, 3: 30}
	use(g, 3, kindTicketWindow) // much too early
	if q.Blame[3] != 1 || q.Got != 0 || q.Stage != queueTaking || q.Held[1] == 0 || q.Held[3] == 0 {
		t.Fatalf("whoever jumped the queue did not get the blame: %+v", *q)
	}
	lineUp(t, g)
	q.Bones, q.Pace, q.Clock = []int{45}, 0.6, 29*0.6
	q.Held = map[int]int{1: 10, 2: 33, 3: 30}
	use(g, 3, kindTicketWindow) // on time, but somebody is asleep
	if q.Blame[1] != 1 || q.Blame[3] != 1 {
		t.Fatalf("whoever fell asleep did not get the blame: %+v", *q)
	}
	// A skeleton never waits.
	lineUp(t, g)
	q.Bones, q.Pace, q.Clock = []int{12}, 0.6, 11.9*0.6
	q.Held = map[int]int{1: 10, 2: 33, 3: 30}
	ticks(g, 0.5)
	if q.Blame[1] != 2 {
		t.Fatalf("the skeleton waited: %+v", *q)
	}
	if use(g, 1, kindTicketMachine); q.Held[1] != 0 {
		t.Fatal("whoever failed twice got another ticket")
	}
	// Two people are enough for the row, and the one who was sent to sit does not stop it.
	waitForTwo := 0
	for id := range q.Held {
		waitForTwo += id
	}
	if waitForTwo != 5 {
		t.Fatalf("left in the queue: %v", q.Held)
	}
	waitInLine(t, g)
}

func TestTheClerkWantsSilence(t *testing.T) {
	g := newPlay(t, hospital, "queue", 3, 6)
	g.killer.timer, g.outbreak.Left = 500, 500
	lineUp(t, g)
	q := &g.toys.Queue
	q.Bones, q.Held = []int{49, 45}, map[int]int{1: 40, 2: 36, 3: 32}
	for range ticketShush {
		g.Handle(2, Action{Kind: "noise"})
		g.Handle(2, Action{Kind: "noise"}) // the same laugh
		ticks(g, ticketQuiet+0.2)
	}
	if len(happened(g, "ticket-shush")) != ticketShush || q.Blame[2] != 1 || q.Stage != queueTaking {
		t.Fatalf("the clerk did not hear the noise: %+v", *q)
	}
	// The blackout sends everybody home, without blame.
	lineUp(t, g)
	g.killer.timer = 0
	ticks(g, 1)
	if q.Stage != queueIdle || len(q.Held) != 0 || q.Blame[1]+q.Blame[3] != 0 {
		t.Fatalf("the queue went on in the dark: %+v", *q)
	}
}

func TestLeavingTheRowIsNotAWin(t *testing.T) {
	g := newPlay(t, hospital, "queue", 2, 7)
	g.killer.timer, g.outbreak.Left = 500, 500
	lineUp(t, g)
	q := &g.toys.Queue
	g.player(2).pos = Vec{12, 6.6, 0}
	ticks(g, 0.2)
	if q.Held[2] != 0 || !has(g, func(to int, n Note) bool { return to == 2 && n.ID == "ticket-left" }) {
		t.Fatal("the ticket went for a walk")
	}
	for range 1200 {
		if q.Stage == queueRunning && q.Held[1] > 0 && q.Clock >= float64(q.Held[1])*q.Pace {
			use(g, 1, kindTicketWindow)
		}
		g.Tick(dt)
	}
	if q.Got != 0 {
		t.Fatal("a single person moved the queue")
	}
}

// Each key costs the swing: the next one asks for everything again.
func TestAKeyCostsTheSwing(t *testing.T) {
	g := newPlay(t, hospital, "queue", 2, 3)
	g.killer.timer, g.outbreak.Left = 500, 500
	trampoline(t, g)
	jumps, keys := 0, 0
	for _, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok {
			switch e.Kind {
			case "jelly-jump":
				jumps++
			case "jelly-key":
				keys++
			}
		}
	}
	if keys != jellyKeys || jumps < 10 {
		t.Fatalf("%d jumps and %d keys", jumps, keys)
	}
}

func TestJellySticksToWhoRushes(t *testing.T) {
	g := newPlay(t, hospital, "queue", 3, 2)
	g.killer.timer, g.outbreak.Left = 500, 500
	j := &g.toys.Jelly
	for side := range 2 {
		g.player(side + 1).pos = jellyHalf(side)
	}
	g.player(3).pos = Vec{19, 11.5, 0}
	ticks(g, 0.2)
	jump := func(id, side int) { g.Handle(id, Action{Kind: "use", ID: jellyID(side)}) }
	jump(1, 0)
	if j.Up[1].Left == 0 {
		t.Fatal("nobody jumped")
	}
	jump(2, 1) // the other one is still going up
	if j.Up[2].Stuck == 0 || len(happened(g, "jelly-stuck")) != 1 {
		t.Fatal("rushing did not get them stuck")
	}
	ticks(g, 1.2)
	if j.Up[2].Left > 0 {
		t.Fatal("somebody stuck flew")
	}
	ticks(g, jellyStuck)
	// At the right time, it goes higher. Without a push, lower.
	jump(1, 0)
	for j.Up[1].Left > 0.2 {
		g.Tick(dt)
	}
	jump(2, 1)
	ticks(g, 0.6)
	if f := j.Up[2]; f.Level != 1 || f.Left == 0 {
		t.Fatalf("the push did not count: %+v", f)
	}
	ticks(g, 1.2)
	if f := j.Up[1]; f.Left > 0 && f.Level > 0 {
		t.Fatalf("went up without a push: %+v", f)
	}
	// Whoever is next to it climbs up with the button.
	if jump(3, 0); jellyUnder(g.player(3).pos) != 0 {
		t.Fatal("did not climb on the jelly")
	}
}

func TestHeartPanics(t *testing.T) {
	g := newPlay(t, hospital, "queue", 3, 2)
	g.killer.timer, g.outbreak.Left = 500, 500
	h := &g.toys.Heart
	if use(g, 1, kindHeart); h.By != 0 {
		t.Fatal("the heart left too early")
	}
	g.done.done[puzzleTicket] = true
	use(g, 1, kindHeart)
	g.player(1).pos = Vec{21, 7, -1}
	ticks(g, heartCalm+0.2)
	if h.By != 0 || len(h.Way) == 0 || h.Blame[1] != 1 {
		t.Fatalf("the heart did not run away: %+v", *h)
	}
	was := h.At
	ticks(g, 4)
	if len(h.Way) > 0 || dist(h.At, was) < 4 || g.objects[kindHeart].pos() != h.At || g.house.blocked(h.At, 0.1) {
		t.Fatalf("stopped at %v, coming from %v: %+v", h.At, was, *h)
	}
	// Looking away is a heart on the head.
	at := h.At
	face(g, 1, Vec{at.X, at.Z, -1}, Vec{at.X, at.Z - 1, -1})
	g.Handle(1, Action{Kind: "use", ID: kindHeart})
	if h.By != 1 {
		t.Fatalf("did not take it back: %+v", *h)
	}
	g.player(1).pos = Vec{21, 7, -1}
	ticks(g, 0.5)
	face(g, 1, Vec{21, 7, -1}, Vec{25, 7, -1})
	g.Handle(1, Action{Kind: "use", ID: kindHeart})
	if h.By != 1 || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "heart-nobody" }) {
		t.Fatal("threw it to nobody")
	}
	g.player(2).pos, g.player(2).yaw = Vec{25, 7, -1}, heading(Vec{21, 7, -1}, Vec{25, 7, -1}) // with the back to it
	g.Handle(1, Action{Kind: "use", ID: kindHeart})
	ticks(g, 1)
	if h.By != 0 || len(happened(g, "heart-bonk")) != 1 {
		t.Fatalf("caught it facing away: %+v", *h)
	}
	// In the dark it is as afraid as anybody.
	use(g, 3, kindHeart)
	if h.By != 3 {
		t.Fatal("the third person did not catch it")
	}
	g.killer.timer = 0
	ticks(g, 7)
	if len(h.Way) > 0 || h.Blame[3] != 0 {
		t.Fatalf("ran away in the dark: %+v", *h)
	}
}

func TestOneSeriousFace(t *testing.T) {
	for people := 2; people <= 6; people++ {
		g := newPlay(t, hospital, "queue", people, 2)
		g.killer.timer, g.outbreak.Left = 500, 500
		for _, z := range g.plot.Puzzles[:3] {
			g.done.done[z.ID] = true
		}
		for i, p := range g.players {
			a := float64(i) / float64(people) * 2 * math.Pi
			face(g, p.id, Vec{24.2 + math.Sin(a)*1.2, 6.3 + math.Cos(a)*0.9, -1}, Vec{24.2, 6.3, -1})
		}
		for range 1500 {
			for _, p := range g.players[1:] { // the first one never laughs
				g.laugh(p, laughButton)
			}
			g.Tick(dt)
		}
		if got := g.done.done[puzzleLaughter]; got != (people > 2) {
			t.Errorf("with %d people and a serious one: %v, %+v", people, got, g.toys.Laughter)
		}
		if people == 2 && len(happened(g, "laugh-grave")) == 0 {
			t.Error("the machine did not point at whoever was serious")
		}
	}
	// Laughing at the wall does not count.
	g := newPlay(t, hospital, "queue", 2, 2)
	g.killer.timer, g.outbreak.Left = 500, 500
	for _, z := range g.plot.Puzzles[:3] {
		g.done.done[z.ID] = true
	}
	face(g, 1, Vec{24, 6.5, -1}, Vec{20, 6.5, -1})
	face(g, 2, Vec{25, 6.5, -1}, Vec{29, 6.5, -1})
	for range 300 {
		g.laugh(g.player(1), laughButton)
		g.laugh(g.player(2), laughButton)
		g.Tick(dt)
	}
	if g.toys.Laughter.Needle != 0 {
		t.Fatal("laughed without looking at anybody, and it counted")
	}
}
