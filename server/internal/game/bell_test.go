package game

import (
	"math"
	"slices"
	"testing"
)

// meet gathers four or more people at the bell meeting.
func meet(t *testing.T, people int) *Game {
	t.Helper()
	g := newTestGame(t, people)
	put(g, 1, kindBell)
	g.Handle(1, Action{Kind: "use", ID: kindBell})
	if !has(g, func(to int, o Open) bool { return to == 1 && o.Kind == kindBell }) || g.meeting.active() {
		t.Fatal("finding the bell should only ask")
	}
	g.Handle(1, Action{Kind: "gather"})
	if !g.meeting.active() {
		t.Fatal("the meeting did not start")
	}
	return g
}

func accuse(g *Game, votes map[int]int) {
	for from, to := range votes {
		g.Handle(from, Action{Kind: "accuse", Turn: to})
	}
}

func TestBellPlaces(t *testing.T) {
	g, seen := newTestGame(t, 4), map[Vec]bool{}
	for range 80 {
		bell := g.objects[kindBell]
		seen[bell.pos()] = true
		for _, o := range g.finds {
			if o.ID != kindBell && o.pos() == bell.pos() {
				t.Fatalf("the bell landed on top of %s", o.ID)
			}
		}
		g.finish(false)
		g.telling = 0
		replay(g)
	}
	if len(seen) < 6 {
		t.Fatalf("the bell only showed up in %d places", len(seen))
	}
}

// In the circle, everybody fits, sees the middle and touches nobody.
func TestCircleFitsEveryone(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		for people := MinPlayers; people <= MaxPlayers; people++ {
			for i := range people {
				at, next := s.circle.seat(i, people), s.circle.seat(i+1, people)
				if s.house.blocked(at, bodyWidth) || !s.house.sees(at, s.circle.At) || flat(at, next) < 1.2 {
					t.Errorf("%d people: place %d is no good: %v", people, i, at)
				}
			}
		}
	})
}

func TestMeetingBringsEveryone(t *testing.T) {
	g := newTestGame(t, 5)
	g.player(2).closet = "wardrobe-5"
	g.player(3).pos = Vec{12, 12, 2}
	put(g, 1, kindBell)
	left := g.left
	g.Handle(1, Action{Kind: "gather"})
	for _, p := range g.players {
		if flat(p.pos, g.scenario.circle.At) > 2 || p.pos.F != 0 || !p.free() {
			t.Errorf("%d did not go to the hall: %v", p.id, p.pos)
		}
	}
	if _, ok := g.objects[kindBell]; ok || slices.ContainsFunc(g.finds, func(o Object) bool { return o.ID == kindBell }) {
		t.Fatal("the bell rings only once")
	}
	at, timer := g.player(2).pos, g.killer.timer
	for range 30 {
		g.Tick(dt)
		g.Handle(2, Action{Kind: "move", X: at.X + 0.1, Z: at.Z, Yaw: 1})
	}
	if g.player(2).pos != at || g.player(2).yaw != 1 {
		t.Fatal("at the meeting people can only turn their heads")
	}
	if g.left != left || g.killer.timer != timer {
		t.Fatal("the clock and the killer should wait")
	}
}

func TestMostVotedGetsTheBell(t *testing.T) {
	g := meet(t, 5)
	accuse(g, map[int]int{1: 3, 2: 3, 4: 1, 5: 4})
	g.Handle(5, Action{Kind: "accuse", Turn: 5}) // for themselves it does not count
	if s := g.State().Meeting; s == nil || len(s.Voted) != 4 {
		t.Fatalf("the screen should show who has voted: %+v", s)
	}
	g.Drain()
	runUntil(t, g, talkTime+1, func() bool { return !g.meeting.active() })
	var tally Tally
	for _, o := range g.Drain() {
		if m, ok := o.Msg.(Tally); ok {
			tally = m
		}
	}
	if tally.Who != 3 || len(tally.Votes) != 4 {
		t.Fatalf("wrong count: %+v", tally)
	}
	for _, p := range g.players {
		if p.bell != (p.id == 3) {
			t.Errorf("%d with a bell: %v", p.id, p.bell)
		}
	}
	if g.killer.timer < afterTalk || g.State().Meeting != nil {
		t.Fatal("the match did not come back right")
	}
}

func TestMeetingEndsWhenAllVoted(t *testing.T) {
	g := meet(t, 4)
	accuse(g, map[int]int{1: 2, 2: 1, 3: 1, 4: 2})
	runUntil(t, g, lastWords+0.2, func() bool { return !g.meeting.active() })
	for _, p := range g.players {
		if p.bell {
			t.Fatal("on a tie, nobody gets the bell")
		}
	}
}

func TestSilentMeeting(t *testing.T) {
	g := meet(t, 4)
	g.Drain()
	runUntil(t, g, talkTime+1, func() bool { return !g.meeting.active() })
	if !has(g, func(_ int, v Tally) bool { return v.Who == 0 && len(v.Votes) == 0 }) {
		t.Fatal("with no votes, nobody gets the bell")
	}
}

func TestNoMeetingInTheDark(t *testing.T) {
	g := newTestGame(t, 4)
	put(g, 1, kindBell)
	g.killer.state = warning
	for _, a := range []Action{{Kind: "use", ID: kindBell}, {Kind: "gather"}} {
		if g.Handle(1, a); !has(g, func(_ int, n Note) bool { return n.ID == "bell-blackout" }) || g.meeting.active() {
			t.Fatalf("%s in a blackout should only give a warning", a.Kind)
		}
	}
}

func TestChimeNeedsTheBell(t *testing.T) {
	for _, bell := range []bool{false, true} {
		g, p := chase(t)
		p.bell = bell
		if step(g, p, 1); (g.killer.listen > 0) != bell {
			t.Fatalf("with bell %v, he stopped to listen: %v", bell, !bell)
		}
	}
	g, p := chase(t)
	g.killer.visits = sniffsPerPass
	if step(g, p, 1); g.killer.listen > 0 {
		t.Fatal("he gets tired of the bell too")
	}
}

// chase makes the person with the bell walk along a corridor without stopping, with the killer nearby, and returns them.
func chase(t *testing.T) (*Game, *player) {
	t.Helper()
	g := hunted(t, "sofa")
	p, k := g.player(1), &g.killer
	p.hide, p.pos, p.bell, p.walked = "", Vec{10, 11.5, 0}, true, 0.5
	k.pos, k.yaw, k.trip = Vec{2, 11.5, 0}, math.Pi/2, 0 // with his back to them
	return g, p
}

func step(g *Game, p *player, x float64) {
	p.budget = 3
	g.Handle(p.id, Action{Kind: "move", X: p.pos.X + x, Z: p.pos.Z})
}

func TestKillerFollowsTheBell(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	home := k.pos
	step(g, p, 1)
	if k.listen == 0 || k.detour.active() || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "bell-heard-it" }) {
		t.Fatal("at the first ring, he stops to listen, and the person is told")
	}
	if step(g, p, 0.5); k.detour.active() {
		t.Fatal("they need a moment to freeze")
	}
	p.pos.X = 11
	k.listen = 1
	step(g, p, 1)
	first := k.path[k.nose]
	for range 2 {
		step(g, p, 1)
	}
	if flat(k.path[k.nose], p.pos) > 0.7 || flat(first, p.pos) < 1.5 {
		t.Fatalf("he should change direction at every step: he goes to %v, and they are at %v", k.path[k.nose], p.pos)
	}
	if k.visits != 1 || k.path[len(k.path)-1] != home {
		t.Fatalf("it is a single chase (%d), and he goes back to %v, not to %v", k.visits, home, k.path[len(k.path)-1])
	}
	runUntil(t, g, 10, func() bool { return p.closet != "" }) // standing in the corridor, they are seen
	if !has(g, event("caught")) {
		t.Fatal("whoever wears the bell is caught too")
	}
}

func TestHidingSilencesTheBell(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	home, pass := k.pos, k.pass
	step(g, p, 1)
	k.listen = 1
	step(g, p, 1)
	p.back, p.hide, p.pos = p.pos, "trunk", g.objects["trunk"].pos()
	runUntil(t, g, 30, func() bool { return !k.detour.active() })
	if p.closet != "" || flat(k.pos, home) > 1 || k.pass != pass {
		t.Fatalf("hidden, they get away (closet %q), and he goes back to his route (%v)", p.closet, k.pos)
	}
}

func TestFreezingFoolsTheKiller(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	step(g, p, 1)
	runUntil(t, g, listening+1, func() bool { return k.listen <= 0 })
	if k.detour.active() || p.closet != "" {
		t.Fatal("whoever freezes when he listens is not followed")
	}
}

func TestKillerGetsTiredOfTheBell(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	for i := range int(chaseTime+30) * 10 { // they walk back and forth without stopping, and he never sees them
		p.grace = 1
		step(g, p, []float64{0.5, -0.5}[i/4%2])
		g.Tick(0.1)
		if !k.detour.active() && k.chased > 0 {
			break
		}
	}
	if k.detour.active() || k.chased < chaseTime-1 {
		t.Fatalf("after %v seconds he should go back to his route", k.chased)
	}
}

func TestInnocentWithTheBellIsConsoled(t *testing.T) {
	g := newTestGame(t, 4)
	for _, p := range g.players {
		p.bell = true
		if want := map[bool]int{true: 0, false: 20}[p.id == g.saboteur]; g.score(p, true) != want {
			t.Errorf("%d scored %d points, want %d", p.id, g.score(p, true), want)
		}
	}
}
