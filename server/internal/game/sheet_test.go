package game

import (
	"math"
	"strings"
	"testing"
)

// open floor of the hall, with him looking at the person from some meters away
func walkUpTo(g *Game, id int, meters float64) {
	p, k := g.player(id), &g.killer
	for _, other := range g.players { // everybody starts in the hall, and he takes the closest
		other.pos = Vec{12, 12, 1}
	}
	p.pos, p.hide, p.closet, p.grace, p.run, p.fall = Vec{6, 7.6, 0}, "", "", 0, false, false
	k.state, k.pos, k.fall, k.gloat, k.detour, k.sea = walking, Vec{6, 7.6 - meters, 0}, 0, 0, detour{}, Queasy{}
	k.yaw = heading(k.pos, p.pos)
	if len(k.route.Path) == 0 {
		k.route = g.scenario.routes[0]
	}
}

func said(g *Game, prefix string) bool {
	for _, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok && e.Kind == "say" && strings.HasPrefix(e.ID, prefix) {
			return true
		}
	}
	return false
}

func noted(g *Game, id int, note string) bool {
	for _, o := range g.Drain() {
		if n, ok := o.Msg.(Note); ok && o.To == id && n.ID == note {
			return true
		}
	}
	return false
}

func cover(g *Game, id int) { g.sheet = Sheet{Owner: id, Left: 2, On: true} }

func TestWhoWinsTheSheet(t *testing.T) {
	for _, c := range []struct {
		name string
		do   func(g *Game)
		want int
	}{
		{"closest of the two", func(g *Game) { g.sheet.Near = map[int]float64{1: 6, 2: 3} }, 2},
		{"too far", func(g *Game) { g.sheet.Near = map[int]float64{1: 10.5} }, 0},
		{"he never came by", func(g *Game) {}, 0},
		{"hid at some point", func(g *Game) { g.sheet.Near = map[int]float64{1: 3, 2: 6}; g.player(1).hidNow = true }, 2},
		{"was caught", func(g *Game) { g.sheet.Near = map[int]float64{1: 3}; g.lock(g.player(1)) }, 0},
		{"has already had one", func(g *Game) { g.sheet = Sheet{Had: []int{1}, Near: map[int]float64{1: 3}} }, 0},
		{"dropped", func(g *Game) { g.sheet.Near = map[int]float64{1: 3}; g.Leave(1) }, 0},
		{"somebody is keeping it", func(g *Game) { g.sheet = Sheet{Owner: 3, Left: 2, Had: []int{3}, Near: map[int]float64{1: 3}} }, 3},
	} {
		g := newTestGame(t, 3)
		for _, p := range g.players {
			p.loose = true
		}
		g.killer.state = walking
		c.do(g)
		g.endPass()
		if g.sheet.Owner != c.want {
			t.Errorf("%s: the sheet went to %d, want %d", c.name, g.sheet.Owner, c.want)
		}
	}
}

func TestSheetIsSecretUntilWorn(t *testing.T) {
	g := newTestGame(t, 3)
	g.player(2).loose = true
	g.sheet.Near = map[int]float64{2: 3}
	g.killer.state = walking
	g.endPass()
	told := 0
	for _, o := range g.Drain() {
		if l, ok := o.Msg.(Linen); ok {
			if told++; o.To != 2 || l.Left != sheetKeep {
				t.Errorf("told %d: %+v", o.To, l)
			}
		}
		if n, ok := o.Msg.(Note); ok && n.ID == "sheet-won" && o.To != 2 {
			t.Errorf("told %d who has the sheet", o.To)
		}
	}
	if told != 1 {
		t.Errorf("told %d times", told)
	}
	for _, p := range g.State().Players {
		if p.Sheet {
			t.Error("everybody sees a sheet that is still folded")
		}
	}
	g.Join("Bia", g.player(2).token) // the page starts over and has to know
	again := false
	for _, o := range g.Drain() {
		l, ok := o.Msg.(Linen)
		again = again || ok && o.To == 2 && l.Left == sheetKeep
	}
	if !again {
		t.Error("whoever reloads the page loses the button")
	}
}

func TestSheetWaitsTwoBlackouts(t *testing.T) {
	g := newTestGame(t, 3)
	g.sheet = Sheet{Owner: 1, Left: sheetKeep, Had: []int{1}}
	g.endPass()
	if g.sheet.Owner != 1 {
		t.Fatal("it left after one blackout")
	}
	g.Drain()
	if g.endPass(); g.sheet.Owner != 0 || !noted(g, 1, "sheet-gone") {
		t.Fatalf("still with %d", g.sheet.Owner)
	}
}

func TestSheetIsForTheDark(t *testing.T) {
	g := newTestGame(t, 3)
	g.sheet = Sheet{Owner: 1, Left: 2}
	g.Drain()
	if g.Handle(1, Action{Kind: "sheet"}); g.sheet.On || !noted(g, 1, "sheet-early") {
		t.Fatal("put on with the lights on")
	}
	g.killer.state = warning
	if g.Handle(2, Action{Kind: "sheet"}); g.sheet.On {
		t.Fatal("somebody else put it on")
	}
	hide(g, 1, "sofa")
	if g.Handle(1, Action{Kind: "sheet"}); g.sheet.On {
		t.Fatal("put on inside the hiding place")
	}
	g.leaveHide(g.player(1))
	if g.Handle(1, Action{Kind: "sheet"}); !g.sheet.On || !g.State().Players[0].Sheet {
		t.Fatal("did not go on")
	}
	g.Drain()
	put(g, 1, "sofa")
	if g.Handle(1, Action{Kind: "use", ID: "sofa"}); g.player(1).hide != "" || !noted(g, 1, "sheet-hide") {
		t.Fatal("took a hiding place under the sheet")
	}
	points := g.player(1).open()
	g.player(1).loose = true
	if g.endPass(); g.sheet.On || g.sheet.Owner != 0 || g.player(1).open() != points {
		t.Fatalf("after the lights: %+v, %d points", g.sheet, g.player(1).open()-points)
	}
}

func TestKillerTakesTheSheetForFurniture(t *testing.T) {
	g := newTestGame(t, 2)
	p := g.player(1)
	walkUpTo(g, 1, 3)
	cover(g, 1)
	g.Drain()
	if g.look(dt); p.closet != "" || !said(g, "sheet-") || !g.killer.blind() || !g.State().Killer.Sniff {
		t.Fatal("he should stop and wonder")
	}
	g.killer.gloat = 0
	if g.look(dt); said(g, "sheet-") {
		t.Fatal("one remark a pass is enough")
	}
	g.wearing(1, 6)
	p.run = true
	if g.look(dt); p.closet == "" || g.sheet.Owner != 0 {
		t.Fatalf("ran before his eyes and got away: %+v", g.sheet)
	}
	g.unlock(p)
	g.wearing(1, 1)
	if g.look(dt); p.closet == "" {
		t.Fatal("bumped into him and got away")
	}
	g.unlock(p)
	g.wearing(1, 6) // running behind his back is fine
	g.killer.yaw, p.run = g.killer.yaw+math.Pi, true
	if g.look(dt); p.closet != "" {
		t.Fatal("he saw it with the back of his head")
	}
}

// wearing is walkUpTo for who has the sheet on, with his remark already made.
func (g *Game) wearing(id int, meters float64) {
	walkUpTo(g, id, meters)
	cover(g, id)
	g.sheet.Eyed = true
}

// The same rule as the hiding place: he comes to sniff, whoever holds the laugh is safe, and a second one gives it away.
func TestLaughingUnderTheSheet(t *testing.T) {
	sniffed := func() *Game {
		g := newTestGame(t, 2)
		g.wearing(1, 6)
		g.Handle(1, Action{Kind: "noise"})
		if g.killer.prey != 1 {
			t.Fatal("he did not hear it")
		}
		for range 400 {
			if g.stepDetour(dt); g.killer.sniff > 0 {
				break
			}
			g.look(dt)
		}
		if d := flat(g.killer.pos, g.player(1).pos); g.killer.sniff == 0 || d <= killerTouch || d > sheetReach {
			t.Fatalf("sniffing %v from %.2f meters", g.killer.sniff, d)
		}
		return g
	}
	g := sniffed()
	for g.killer.detour.active() {
		g.stepDetour(dt)
		g.look(dt)
	}
	if g.player(1).closet != "" || !g.sheet.On {
		t.Fatal("held the laugh and was caught")
	}
	g = sniffed()
	for g.killer.sniff > sniffing-mercy-0.1 {
		g.stepDetour(dt)
	}
	if g.Handle(1, Action{Kind: "noise"}); g.player(1).closet == "" || g.sheet.Owner != 0 {
		t.Fatal("laughed in his face and got away")
	}
	g = sniffed() // a second laugh from far away does not count
	for g.killer.sniff > sniffing-mercy-0.1 {
		g.stepDetour(dt)
	}
	g.player(1).pos = Vec{6, g.killer.pos.Z + sheetReach + 1, 0}
	if g.Handle(1, Action{Kind: "noise"}); g.player(1).closet != "" {
		t.Fatal("pulled out from the other side of the room")
	}
}

func TestStopShort(t *testing.T) {
	from := Vec{0, 0, 0}
	for _, c := range []struct {
		path []Vec
		want Vec
	}{
		{[]Vec{{5, 0, 0}}, Vec{3, 0, 0}},
		{[]Vec{{5, 0, 0}, {5, 1, 0}}, Vec{4, 0, 0}},
		{[]Vec{{1, 0, 0}}, from},
		{nil, from},
	} {
		got := stopShort(from, c.path, 2)
		if last := got[len(got)-1]; math.Abs(last.X-c.want.X)+math.Abs(last.Z-c.want.Z) > 1e-9 {
			t.Errorf("%v ends at %v, want %v", c.path, last, c.want)
		}
	}
}

// The bell gives the sheet away: he goes to where it rang and bumps into whoever is there.
func TestBellUnderTheSheet(t *testing.T) {
	g := newTestGame(t, 2)
	g.wearing(1, 6)
	p := g.player(1)
	p.bell = true
	for range 400 {
		g.chime(p)
		if g.Tick(dt); p.closet != "" {
			return
		}
	}
	t.Fatal("walked around with the bell and nothing happened")
}

// A whole pass, tick by tick: the person stands still in his way and he goes on looking for somebody else.
func TestStandingStillForAWholePass(t *testing.T) {
	caught := 0
	for seed := range 6 {
		g := newTestGame(t, 2)
		p := g.player(1)
		g.player(2).pos = Vec{12, 12, 1}
		runUntil(t, g, 200, func() bool { return g.killer.state == warning })
		g.sheet = Sheet{Owner: 1, Left: 2}
		p.pos = []Vec{{6, 7.6, 0}, {4, 6, 0}, {8, 6, 0}, {6, 5, 0}, {3, 11.4, 0}, {23, 18.8, 0}}[seed]
		if g.Handle(1, Action{Kind: "sheet"}); !g.covered(p) {
			t.Fatal("did not go on")
		}
		runUntil(t, g, 120, func() bool { return g.killer.state == resting })
		caught += p.caught
	}
	if caught > 2 { // only where he steps on the person
		t.Fatalf("caught %d times out of 6 standing still", caught)
	}
	t.Logf("caught %d of 6", caught)
}

// The butler explains the sheet after saying that he tidied up, or his own voice would cut the explanation.
func TestTheSheetIsExplainedLast(t *testing.T) {
	g := newTestGame(t, 2)
	g.killer.state = walking
	g.player(1).loose, g.sheet.Near = true, map[int]float64{1: 3}
	for id := range g.objects {
		g.stew.strewn = map[string]Vec{id: {6, 8, 0}}
		break
	}
	g.Drain()
	g.endPass()
	tidied, told := -1, -1
	for i, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok && e.Kind == "tidy" {
			tidied = i
		}
		if n, ok := o.Msg.(Note); ok && n.ID == "sheet-won" {
			told = i
		}
	}
	if tidied < 0 || told < tidied {
		t.Fatalf("tidied at %d, told at %d", tidied, told)
	}
}
