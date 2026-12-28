package game

import (
	"encoding/json"
	"math"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func init() {
	solvers[puzzleCotton], solvers[puzzleTube], solvers[puzzleSleeper], solvers[puzzleMummy] = actItOut, sortTheMail, putToBed, unwrap
}

// guess is what the patient understands from the gestures that were made.
func guess(cards []int, seen []int) int {
	return slices.IndexFunc(cards, func(c int) bool {
		return slices.Contains(seen, complaints[c][0]) && slices.Contains(seen, complaints[c][1])
	})
}

func actItOut(t *testing.T, g *Game) {
	c := &g.toys.Consult
	for range 6 {
		if g.done.done[puzzleCotton] {
			return
		}
		use(g, 2, kindFile)
		on := show(t, g, kindFile).Nums[0]
		if g.player(1).panel != kindConsult {
			use(g, 1, kindConsult)
		}
		cards := c.Cards
		g.player(2).pos = Vec{13, 4, 0}
		ticks(g, 0.2) // away from the file, the panel closes
		var seen []int
		for _, n := range complaints[on] {
			g.Handle(2, Action{Kind: "mime", Turn: n})
			ticks(g, mimeEvery+0.1)
		}
		for _, e := range happened(g, "mime") {
			seen = append(seen, e.Turn)
		}
		if len(seen) != 2 {
			t.Fatalf("the gestures did not arrive: %v", seen)
		}
		was := c.Got
		g.Handle(1, Action{Kind: "diagnose", Turn: guess(cards, seen)})
		if c.Got != was+1 {
			t.Fatalf("the doctor did not understand %v in %v", seen, cards)
		}
		use(g, 2, kindFile)
		ticks(g, consultRest+0.1)
	}
}

// The desk always has the right card, once, and others that look like it.
func TestComplaintsLookAlike(t *testing.T) {
	r := rand.New(rand.NewPCG(1, 1))
	if len(complaints) != 15 {
		t.Fatalf("there are %d complaints", len(complaints))
	}
	for range 300 {
		cards := dealCase(r.Perm, 3)
		slices.Sort(cards)
		if len(slices.Compact(slices.Clone(cards))) != deskCards || slices.Contains(cards, 3) {
			t.Fatalf("bad table: %v", cards)
		}
	}
	alone := 0
	for seed := range uint64(200) {
		c := newPlay(t, hospital, "doctor", 3, seed).toys.Consult
		for _, g := range complaints[c.complaint()] {
			like := 0
			for _, card := range c.Cards {
				if slices.Contains(complaints[card][:], g) {
					like++
				}
			}
			if like == 1 {
				alone++
			}
		}
	}
	if alone > 40 { // of 400
		t.Errorf("in %d cases, a single gesture was enough", alone)
	}
}

func TestWrongDiagnosisIsADiet(t *testing.T) {
	g := newPlay(t, hospital, "doctor", 3, 2)
	g.killer.timer, g.outbreak.Left = 500, 500
	c := &g.toys.Consult
	use(g, 2, kindFile)
	was := c.complaint()
	// Whoever read the file does not get to be the patient of that case.
	use(g, 2, kindConsult)
	if c.complaint() == was || !has(g, func(to int, n Note) bool { return to == 2 && n.ID == "consult-swap" }) {
		t.Fatal("whoever read the file kept the same case")
	}
	if g.player(2).pos != patientSeat {
		t.Fatal("the patient did not sit down")
	}
	if use(g, 1, kindConsult); g.player(1).panel != "" || g.player(1).watch != "" {
		t.Fatal("two people on the same chair")
	}
	was = c.complaint()
	g.Drain()
	g.Handle(2, Action{Kind: "diagnose", Turn: (c.Right + 1) % deskCards})
	p := g.player(2)
	if p.taste != soupThin || c.Got != 0 || p.panel != "" || c.complaint() == was || len(happened(g, "consult-wrong")) != 1 {
		t.Fatalf("the diet did not come: %+v", c)
	}
	if use(g, 2, kindConsult); p.panel != "" {
		t.Fatal("sat down again right after a mistake")
	}
	use(g, 1, kindConsult)
	g.Handle(1, Action{Kind: "diagnose", Turn: c.Right})
	if c.Got != 0 {
		t.Fatal("the doctor answered before he finished writing")
	}
	ticks(g, consultRest+0.1)
	g.Handle(1, Action{Kind: "diagnose", Turn: c.Right})
	if c.Got != 1 || g.player(1).panel != kindConsult {
		t.Fatal("the right answer did not count, or took the patient off the chair")
	}
	// With two people, the same one may try again: there is nobody else to act.
	g.Leave(3)
	ticks(g, consultRest+0.1)
	g.Handle(1, Action{Kind: "diagnose", Turn: (c.Right + 1) % deskCards})
	if use(g, 1, kindConsult); g.player(1).panel != kindConsult {
		t.Fatal("the pair ran out of patients")
	}
}

func TestGesturesNeedAnAudience(t *testing.T) {
	g := newPlay(t, hospital, "doctor", 3, 3)
	g.killer.timer = 500
	p := g.player(2)
	mimes := func(at Vec, n int) int {
		p.pos = at
		ticks(g, mimeEvery+0.1)
		g.Drain()
		g.Handle(2, Action{Kind: "mime", Turn: n})
		g.Handle(2, Action{Kind: "mime", Turn: n})
		return len(happened(g, "mime"))
	}
	if mimes(Vec{13, 4, 0}, 1) != 0 {
		t.Fatal("gesture for the empty chair")
	}
	use(g, 1, kindConsult)
	for _, c := range []struct {
		at   Vec
		n    int
		want int
	}{{Vec{13, 4, 0}, 1, 1}, {Vec{13, 6.5, 0}, 5, 1}, {Vec{3, 5, 0}, 1, 0}, {Vec{13, 4, 1}, 1, 0}, {Vec{13, 4, 0}, 6, 0}, {Vec{13, 4, 0}, -1, 0}} {
		if n := mimes(c.at, c.n); n != c.want {
			t.Errorf("%d gestures in %v, and not %d", n, c.at, c.want)
		}
	}
}

// sortTheMail turns each switch only when the capsule is about to get there, with one person on each floor.
func sortTheMail(t *testing.T, g *Game) {
	m := &g.toys.Tube
	for sent := 0; !g.done.done[puzzleTube]; {
		if sent++; sent > 400*15 {
			t.Fatalf("the mail did not arrive: %+v", m)
		}
		if len(m.Out) == 0 && m.Wait == 0 && g.killer.state == resting {
			use(g, 1, kindTubeStation)
		}
		for _, c := range m.Out {
			for j := range junctions {
				if left := (junctionAt(j) - c.At) / tubeSpeed; left > 0 && left < 1 && m.Turns[j]&(1<<c.Color) != 0 && m.Flip[j] == 0 {
					use(g, 1+j/2, switchID(j))
				}
			}
		}
		g.Tick(dt)
	}
	if len(happened(g, "tube-pop")) > 0 {
		t.Fatal("a capsule fell on the way")
	}
}

func TestEveryColorTurnsTwice(t *testing.T) {
	for seed := range uint64(60) {
		m := newPlay(t, hospital, "doctor", 2+int(seed%5), seed).toys.Tube
		for c := range tubeColors {
			n := 0
			for _, turns := range m.Turns {
				if turns&(1<<c) != 0 {
					n++
				}
			}
			if n != 2 {
				t.Fatalf("colour %d turns at %d junctions", c, n)
			}
		}
	}
	// One person cannot be at two junctions at once, but a pair, with one on each floor, has time to spare.
	for _, pair := range [][2]int{{0, 1}, {2, 3}} {
		a, b := pair[0], pair[1]
		time := (junctionAt(b) - junctionAt(a)) / tubeSpeed
		g := newPlay(t, hospital, "doctor", 2, 1)
		walk := to(g.walks.from(g.objects[switchID(a)].pos()), g.objects[switchID(b)].pos())
		t.Logf("from junction %d to %d: %.1f s of tube and %.1f m on foot", a, b, time, walk)
		if walk/2.5 > time-1 {
			t.Errorf("there is no time to walk from junction %d to %d", a, b)
		}
	}
	if walk := to(newPlay(t, hospital, "doctor", 2, 1).walks.from(Vec{7.3, 1, 0}), Vec{14.6, 6, 0}); walk/2.5 > junctionAt(0)/tubeSpeed+tubeDelay-1 {
		t.Errorf("whoever sends the capsule does not reach the first junction: %.1f m", walk)
	}
}

func TestCapsulesFallAtTheWrongJunction(t *testing.T) {
	g := newPlay(t, hospital, "doctor", 3, 4)
	g.killer.timer = 500
	m := &g.toys.Tube
	m.Turns = []int{0b0011, 0b1100, 0b0110, 0b1001}
	send := func(color int) {
		m.Out, m.Wait, m.Next = nil, 0, color
		use(g, 1, kindTubeStation)
		g.Drain()
	}
	until := func(j int) { // half a second before it
		for m.Out[0].At < junctionAt(j)-tubeSpeed/2 {
			g.Tick(dt)
		}
	}
	// Nobody at the first junction, and this colour had to turn there. Whoever was under it gets it on the head.
	send(0)
	g.player(3).pos = Vec{14.6, 6.4, 0}
	until(0)
	ticks(g, 1)
	if e := happened(g, "tube-pop"); len(e) != 1 || e[0].ID != switchID(0) || e[0].Who != 3 || len(m.Out) != 0 {
		t.Fatalf("the capsule did not fall at the junction: %v", e)
	}
	// Turned for a colour that goes straight on, and that is somebody's fault.
	for n := range tubeJammed {
		send(2)
		until(0)
		use(g, 2, switchID(0))
		ticks(g, 1)
		if len(m.Out) != 0 || m.Blame[2] != n+1 {
			t.Fatalf("the switch turned at the wrong time did not drop it: %+v", m)
		}
	}
	send(0)
	until(0)
	if use(g, 2, switchID(0)); m.Flip[0] > 0 || !has(g, func(to int, n Note) bool { return to == 2 && n.ID == "tube-jammed" }) {
		t.Fatal("whoever failed on purpose still works the junction")
	}
	use(g, 3, switchID(0))
	if ticks(g, 1); len(m.Out) != 1 {
		t.Fatal("the right switch did not hold the capsule")
	}
	// It stops while he is around.
	g.killer.timer = 0
	ticks(g, 0.3)
	at := m.Out[0].At
	if ticks(g, 2); m.Out[0].At != at {
		t.Fatal("the capsule moved with the killer in the house")
	}
}

// standStill is a person standing still in the way.
func standStill(g *Game, id int, at Vec) {
	if p := g.player(id); p.pos != at {
		p.pos, g.toys.Sleeper.Last[id], g.toys.Sleeper.Still[id] = at, at, standing+1
	}
}

// pushDoor opens a door from the side of the archive or of the stairs, away from him.
func pushDoor(g *Game, id, n int) {
	at := nightDoors[n].at()
	if nightDoors[n].along {
		at.Z -= 0.9
	} else {
		at.X -= 0.9
	}
	g.player(id).pos = at
	g.Handle(id, Action{Kind: "use", ID: nightDoorID(n)})
}

// putToBed is a way that a pair can do: one opens the doors, and the other is the wall.
func putToBed(t *testing.T, g *Game) {
	s := &g.toys.Sleeper
	g.killer.timer, g.outbreak.Left = max(g.killer.timer, 200), 500
	for _, id := range []string{"door-basement"} {
		g.done.open[id] = true
	}
	g.rebuild()
	away := Vec{12, 13, -1}
	g.player(1).pos, g.player(2).pos = away, away
	for range int(180 / dt) {
		if g.done.done[puzzleSleeper] {
			return
		}
		at := s.At
		switch {
		case at.Z > 9.5 && at.X < 8.4: // along the south wall, until he turns to the first door
			standStill(g, 2, Vec{5.6, 13.7, -1})
		case at.Z > 7.2 && at.X < 8.4 && s.Way == 0 || at.X < 8.4 && at.Z < 8 && s.Way == 0:
			standStill(g, 2, Vec{at.X, 6.35, -1})
		case at.Z < 8 && at.X > 8:
			standStill(g, 2, Vec{29.4, 6.95, -1})
		}
		if s.Way == 0 && at.X < 8.4 && at.Z < 10.2 && at.Z > 8 && s.Doors[0] == 0 {
			pushDoor(g, 1, 0)
		}
		if s.Way == 1 && at.X > 15.5 && at.X < 18 && at.Z < 8 && s.Doors[4] == 0 {
			pushDoor(g, 1, 4)
		}
		if s.Way == 2 && at.X > 27 && s.Doors[3] == 0 {
			pushDoor(g, 1, 3)
		}
		g.player(1).pos = away
		g.Tick(dt)
	}
	t.Fatalf("the sleepwalker did not reach the bed: %+v", s)
}

func asleep(t *testing.T, people int, seed uint64) (*Game, *Sleeper) {
	t.Helper()
	g := newPlay(t, hospital, "doctor", people, seed)
	g.killer.timer, g.outbreak.Left = 500, 500
	g.done.done[puzzleCotton], g.done.open["door-basement"] = true, true
	g.rebuild()
	return g, &g.toys.Sleeper
}

func TestSleepwalkerTurnsRight(t *testing.T) {
	g, s := asleep(t, 3, 5)
	ticks(g, 3)
	if s.At != sleeperStart {
		t.Fatal("got up without an audience")
	}
	g.player(1).pos = Vec{12, 13, -1}
	ticks(g, 3)
	if s.Way != 2 || s.At.X < 8 {
		t.Fatalf("should have hit the wall and turned: %+v", s)
	}
	// Somebody standing still is a wall.
	at := Vec{s.At.X, s.At.Z + 1.5, -1}
	standStill(g, 2, at)
	ticks(g, 2.4)
	if s.Way != 3 || s.Awake > 0 || !s.Crew[2] {
		t.Fatalf("the person standing there did not become a wall: %+v", s)
	}
	// And somebody moving wakes him up.
	p := g.player(2)
	for range 30 {
		p.pos = Vec{s.At.X - 0.5, s.At.Z + 0.05*g.rng.Float64(), -1}
		g.Tick(dt)
	}
	if s.Awake == 0 || s.Wakes != 1 || p.mess != 1 || len(happened(g, "sleeper-awake")) != 1 {
		t.Fatalf("did not wake up when bumped: %+v", s)
	}
	p.pos = Vec{12, 13, -1}
	for s.Awake > 0 {
		g.Tick(dt)
	}
	if s.Bump > 0 || dist(s.At, sleeperStart) > 0.2 {
		t.Fatalf("after the coffee, did not go back to the chair: %+v", s)
	}
	// Up the stairs, he leaves the building.
	s.At, s.Way = Vec{8.95, 11, -1}, 1
	ticks(g, 2)
	if s.Awake == 0 || len(happened(g, "sleeper-out")) != 1 {
		t.Fatalf("did not leave the building: %+v", s)
	}
	// After waking up a few times, only somebody running wakes him.
	s.Awake, s.Wakes, s.At, s.Way, s.Bump = 0, sleeperLight, Vec{12, 13, -1}, 1, 0
	g.player(1).pos = Vec{5, 9, -1}
	for range 10 {
		p.pos, p.run = Vec{s.At.X + 0.5, s.At.Z + 0.05*g.rng.Float64(), -1}, false
		g.Tick(dt)
	}
	if s.Awake > 0 {
		t.Fatal("whoever wakes him on purpose keeps getting in the way")
	}
}

func TestSpringDoors(t *testing.T) {
	g, s := asleep(t, 3, 6)
	id := nightDoorID(5)
	inside, outside := Vec{8, 12.95, -1}, Vec{9, 12.95, -1}
	if !g.house.crosses(inside, outside, Box.wall) {
		t.Fatal("the door does not close the way")
	}
	for _, at := range []Vec{inside, outside} {
		p := g.player(1)
		p.pos = at
		if g.Handle(1, Action{Kind: "use", ID: id}); s.Doors[5] == 0 || g.house.crosses(inside, outside, Box.wall) {
			t.Fatalf("did not open from %v", at)
		}
		// It waits for whoever is in the way.
		p.pos = Vec{8.5, 12.95, -1}
		if ticks(g, doorHeld+2); g.house.blocked(p.pos, bodyRadius) {
			t.Fatal("the door closed on somebody")
		}
		p.pos = Vec{12, 13, -1}
		if ticks(g, 1); !g.house.crosses(inside, outside, Box.wall) {
			t.Fatal("the door did not close by itself")
		}
	}
	// With the killer around, all of them are open, and he does not move.
	g.killer.timer = 0
	ticks(g, 0.3)
	at := s.At
	if ticks(g, 1); slices.ContainsFunc(g.house.Boxes, func(b Box) bool { return b.Kind == kindNightDoor }) || s.At != at {
		t.Fatal("the doors stayed closed in the blackout")
	}
	// The other plots do not have them.
	for _, plot := range []string{"discharge", "patient-zero"} {
		if g := newPlay(t, hospital, plot, 2, 1); slices.ContainsFunc(g.house.Boxes, func(b Box) bool { return b.Kind == kindNightDoor || b.Kind == kindPillar }) {
			t.Fatalf("%s got a door or a column from another plot", plot)
		}
	}
}

// Wherever he is, walls and doors alone never leave him inside of something.
func TestSleepwalkerNeverGetsStuck(t *testing.T) {
	for seed := range uint64(10) {
		g, s := asleep(t, 2, seed)
		g.killer.timer = 1e9
		r := rand.New(rand.NewPCG(seed, 9))
		g.player(1).pos, g.player(2).pos = Vec{12, 13, -1}, Vec{12, 13, -1}
		last, since := s.At, 0.0
		for range 15 * 240 {
			if r.IntN(12) == 0 {
				s.Doors[r.IntN(len(s.Doors))] = doorHeld
			}
			g.done.idle = 0
			g.Tick(dt)
			if g.done.done[puzzleSleeper] || g.phase != Playing {
				break
			}
			if g.house.blocked(s.At, sleeperWide-0.02) {
				t.Fatalf("seed %d: stuck at %v", seed, s.At)
			}
			if since += dt; dist(s.At, last) > 1 || s.Awake > 0 {
				last, since = s.At, 0
			}
			if since > 12 {
				t.Fatalf("seed %d: stopped at %v, facing %d", seed, s.At, s.Way)
			}
		}
	}
}

// circleAround walks around a column until something happens.
func circleAround(g *Game, id, pillar, way int) {
	p, at := g.player(id), pillars[pillar]
	turn := heading(at, p.pos)
	for range 33 { // one full circle and a little more
		turn += float64(way) * 0.2
		p.pos = Vec{at.X - math.Sin(turn)*0.8, at.Z - math.Cos(turn)*0.8, 2}
		g.Tick(dt)
	}
}

func unwrap(t *testing.T, g *Game) {
	m := &g.toys.Mummy
	g.killer.timer, g.outbreak.Left = max(g.killer.timer, 200), 500
	for e := range m.Ends {
		if g.player(e+1) != nil {
			use(g, e+1, bandageID(e))
		}
	}
	for n := 0; !g.done.done[puzzleMummy]; n++ {
		if n > 60 {
			t.Fatalf("bandage left over: %+v", m)
		}
		w := m.Wraps[len(m.Wraps)-1]
		for i, b := range m.Ends {
			m.Ends[i].Held = 0
			if i != w.End && b.By == 0 {
				m.Ends[i].Loose = bandageLoose
			}
		}
		who := m.Ends[w.End].By
		if who == 0 {
			who = 1 + n%2
			for i, b := range m.Ends {
				if b.By == who {
					m.drop(i)
				}
			}
			if use(g, who, bandageID(w.End)); m.Ends[w.End].By != who {
				t.Fatalf("did not take end %d: %+v", w.End, m)
			}
		}
		was := len(m.Wraps)
		at := pillars[w.Pillar]
		g.player(who).pos = Vec{17.9, 3.9, 2} // far from every column
		g.Tick(dt)
		g.player(who).pos = Vec{at.X + 0.8, at.Z, 2}
		circleAround(g, who, w.Pillar, -w.Way)
		if len(m.Wraps) >= was {
			t.Fatalf("turn %+v did not come out: %+v, killer %v", w, m, g.killer.state)
		}
	}
}

func wrapped(t *testing.T, people int, seed uint64) (*Game, *Mummy) {
	t.Helper()
	g := newPlay(t, hospital, "doctor", people, seed)
	g.killer.timer, g.outbreak.Left = 500, 500
	for _, z := range []string{puzzleCotton, puzzleTube, puzzleSleeper} {
		g.done.done[z] = true
	}
	g.done.open["door-upper"] = true
	g.rebuild()
	for _, p := range g.players {
		p.pos = Vec{16, 3, 2}
	}
	return g, &g.toys.Mummy
}

func TestBandagesCrossEachOther(t *testing.T) {
	for seed := range uint64(80) {
		people := 2 + int(seed%5)
		m := newPlay(t, hospital, "doctor", people, seed).toys.Mummy
		ends := 2
		if people >= bandageCrowd {
			ends = 3
		}
		if len(m.Ends) != ends || len(m.Wraps) != ends*bandageTurns || m.crossed() < ends {
			t.Fatalf("%d people: %+v", people, m)
		}
	}
}

func TestWrongWayTiesTheHolder(t *testing.T) {
	g, m := wrapped(t, 4, 3)
	m.Wraps = []Wrap{{0, 1, 1}, {1, 1, -1}, {2, 3, 1}, {0, 2, 1}}
	use(g, 1, bandageID(0))
	p := g.player(1)
	around := func(pillar, way int) {
		at := pillars[pillar]
		p.pos = Vec{at.X + 0.8, at.Z, 2}
		circleAround(g, 1, pillar, way)
	}
	around(2, 1) // the way it was wound
	if len(m.Wraps) != 5 || m.Tied[1] == 0 || m.Blame[1] != 1 || p.mess != 1 || len(happened(g, "bandage-tight")) != 1 {
		t.Fatalf("did not tighten: %+v", m)
	}
	ticks(g, bandageTied)
	around(2, -1)
	if m.count(0) != 2 {
		t.Fatalf("did not undo: %+v", m)
	}
	around(2, -1)
	if m.count(0) != 1 {
		t.Fatalf("the second turn did not come out: %+v", m)
	}
	// The one underneath waits for the other colour.
	g.Drain()
	around(1, -1)
	if m.count(0) != 1 || len(m.Wraps) != 3 {
		t.Fatalf("came out from under the other one: %+v", m)
	}
	if e := happened(g, "bandage-under"); len(e) == 0 || e[0].Turn != 1 {
		t.Fatalf("did not say which colour is on top: %v", e)
	}
	// Left on the floor, it winds back.
	use(g, 1, bandageID(0))
	if m.Ends[0].By != 0 {
		t.Fatal("did not let go of the end")
	}
	ticks(g, bandageLoose+0.2)
	if m.count(0) != 2 || m.last(0) != (Wrap{0, 2, 1}) {
		t.Fatalf("did not wrap it back: %+v", m)
	}
	// Whoever tightens it too often leaves it to the others.
	m.Blame[1] = bandageBan
	if use(g, 1, bandageID(0)); m.Ends[0].By != 0 || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "mummy-banned" }) {
		t.Fatal("whoever tightened it on purpose took the end again")
	}
	g.Leave(4)
	if use(g, 1, bandageID(0)); m.Ends[0].By != 1 {
		t.Fatal("without enough people, nobody had the end")
	}
	// Nobody keeps one without doing anything with it.
	p.pos = Vec{21.8, 5.5, 2}
	if ticks(g, bandageIdle+0.5); m.Ends[0].By != 0 {
		t.Fatal("the end can be held forever")
	}
}

// The columns are not in the way of the killer, and there is room to walk around each one.
func TestKillerFitsBetweenTheColumns(t *testing.T) {
	g, _ := wrapped(t, 2, 1)
	for _, r := range hospital.routes {
		for i, b := range r.Path[1:] {
			a := r.Path[i]
			for n := range 40 {
				at := Vec{a.X + (b.X-a.X)*float64(n)/40, a.Z + (b.Z-a.Z)*float64(n)/40, a.F}
				if a.F == 2 && b.F == 2 && g.house.blocked(at, 0.25) {
					t.Fatalf("route %s scrapes at %v", r.ID, at)
				}
			}
		}
	}
	for i, at := range pillars {
		for n := range 24 {
			turn := float64(n) * math.Pi / 12
			if v := (Vec{at.X + math.Cos(turn)*0.7, at.Z + math.Sin(turn)*0.7, 2}); g.house.blocked(v, 0.32) {
				t.Errorf("there is no way around column %d: %v", i, v)
			}
		}
		for j, other := range pillars {
			if i != j && dist(at, other) < 2 {
				t.Errorf("columns %d and %d touch each other", i, j)
			}
		}
	}
}

func TestDoctorKeepsItsSecrets(t *testing.T) {
	g := newPlay(t, hospital, "doctor", 4, 8)
	g.killer.timer = 500
	use(g, 2, kindFile)
	use(g, 1, kindConsult)
	for _, o := range g.Drain() {
		if s, ok := o.Msg.(Show); ok && s.Kind == kindFile && o.To == 1 {
			t.Fatal("the patient read the file")
		}
	}
	ticks(g, 0.5)
	public, _ := json.Marshal(g.State())
	for _, w := range []string{"Cards", "Right", "complaint"} {
		if strings.Contains(string(public), w) {
			t.Errorf("the state tells %q", w)
		}
	}
	for _, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok && strings.HasPrefix(e.Kind, "consult") && e.ID != "" {
			t.Errorf("the complaint leaked in %+v", e)
		}
	}
}
