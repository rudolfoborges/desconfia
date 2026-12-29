package game

import (
	"fmt"
	"math"
	"slices"
	"strings"
	"testing"
)

// aboard starts a plot of the ship with the sea calm and the killer far away.
func aboard(t *testing.T, plot string, people int, seed uint64) *Game {
	t.Helper()
	g := newPlay(t, cruise, plot, people, seed)
	g.killer.timer, g.wave.Left = 1e6, 1e6
	g.cfg.Duration, g.left = 1e6, 1e6
	return g
}

// after solves the puzzles before this one, just by saying so.
func after(g *Game, puzzle string) {
	for _, z := range g.plot.Puzzles {
		if z.ID == puzzle {
			return
		}
		g.done.done[z.ID] = true
	}
}

// stroll walks one person to a place at the speed of people, by a way that has no walls, and says if it got there.
func stroll(g *Game, p *player, goal Vec, speed float64) bool {
	far := g.walks.from(goal)
	at := nearest(far, p.pos)
	next := goal
	if far[at] > 0.6 {
		next = at.pos()
		if flat(next, p.pos) < 0.2 {
			for _, n := range g.walks.house.around(at) {
				if d, ok := far[n]; ok && d < far[at] {
					next = n.pos()
				}
			}
		}
	}
	d := flat(p.pos, next)
	if d < 0.02 {
		return dist(p.pos, goal) < 0.6
	}
	step := math.Min(d, speed*dt)
	p.yaw = heading(p.pos, next)
	p.pos = g.house.settle(Vec{p.pos.X + (next.X-p.pos.X)/d*step, p.pos.Z + (next.Z-p.pos.Z)/d*step, p.pos.F})
	return dist(p.pos, goal) < 0.6
}

// takeTheMicrophones crosses the salon with everybody, who stop a moment after she holds the note.
func takeTheMicrophones(t *testing.T, g *Game) {
	s := &g.toys.Statue
	for _, p := range helpers(g) {
		p.pos = divaBack[p.id%len(divaBack)]
	}
	heard := 0.0
	for clock := 0.0; clock < 240 && !g.done.done[puzzleStatue]; clock += dt {
		if s.Mood == divaSinging {
			heard = 0
		} else {
			heard += dt
		}
		for _, p := range helpers(g) {
			switch {
			case heard > 0.5:
			case !s.Fair[p.id]:
				stroll(g, p, divaBack[p.id%len(divaBack)], 4)
			case g.near(p, kindDiva):
				g.Handle(p.id, Action{Kind: "use", ID: kindDiva})
			default:
				stroll(g, p, g.objects[kindDiva].pos(), 4)
			}
		}
		g.Tick(dt)
	}
}

// pileUp drops a glass by turns. Each one waits for the moment that leaves the tower straighter.
func pileUp(t *testing.T, g *Game) {
	s := &g.toys.Glasses
	for _, p := range helpers(g) {
		put(g, p.id, kindTower)
	}
	who := 1
	for clock := 0.0; clock < 120 && !g.done.done[puzzleGlasses]; clock += dt {
		if at := math.Sin(s.Phase); s.Wait == 0 && math.Abs(at+s.Lean*1.2) < 0.25 {
			g.Handle(who, Action{Kind: "stack", X: at})
			who = who%2 + 1
		}
		g.Tick(dt)
	}
}

// bounce puts people with trays where the light turns, looking at the next point.
func bounce(t *testing.T, g *Game) {
	way := []Vec{{6.5, 12.2, -1}, {5.4, 5, -1}}
	if g.traysNeeded() == 3 {
		way = []Vec{{14.8, 12.2, -1}, {14.8, 2, -1}, {6, 1.2, -1}}
	}
	for i, at := range way {
		use(g, i+1, fmt.Sprintf("%s%d", trayPrefix, i+1))
		p := g.player(i + 1)
		p.pos = at
		next := g.objects[kindHatch].pos()
		if i+1 < len(way) {
			next = way[i+1]
		}
		p.yaw = heading(at, next)
	}
	ticks(g, beamHold+0.2)
}

// singAlong reads the word on the bridge and sings it on the stage.
func singAlong(t *testing.T, g *Game) {
	use(g, 1, kindPrompter)
	use(g, 2, kindKaraoke)
	word := ""
	for clock := 0.0; clock < 120 && !g.done.done[puzzleKaraoke]; clock += 0.5 {
		var options []string
		for _, o := range g.Drain() {
			s, ok := o.Msg.(Show)
			switch {
			case !ok:
			case s.Kind == kindPrompter && o.To == 1 && s.Nums[0] >= 0:
				word = s.Names[1]
			case s.Kind == kindKaraoke && o.To == 2 && len(s.Names) == 5:
				options = s.Names[1:]
			case s.Kind == kindKaraoke && o.To == 1:
				t.Fatal("whoever reads the lyrics also sees the options")
			}
		}
		if options != nil {
			ticks(g, songDeaf+dt)
			g.Handle(2, Action{Kind: "sing", Turn: slices.Index(options, word)})
			continue
		}
		ticks(g, 0.5)
	}
}

func init() {
	solvers[puzzleStatue], solvers[puzzleGlasses], solvers[puzzleMirrors], solvers[puzzleKaraoke] = takeTheMicrophones, pileUp, bounce, singAlong
}

func TestDivaCatchesWhoMoves(t *testing.T) {
	g := aboard(t, "karaoke", 3, 2)
	s := &g.toys.Statue
	for i, p := range g.players {
		p.pos = divaBack[i]
	}
	ticks(g, dt)
	if len(s.Fair) != 3 {
		t.Fatalf("out of line: %v", s.Fair)
	}
	g.player(1).pos, g.player(2).pos = Vec{14, 4, 0}, Vec{13, 5, 0}
	s.Mood, s.Left, s.Looked = divaWatching, 5, 0
	ticks(g, divaGrace+0.2)
	g.Drain()
	g.player(1).pos.X -= 0.2 // a little slip is fine
	g.player(2).pos.X -= 0.5
	g.player(3).pos.X = 19 // behind the line, people do what they want
	ticks(g, 0.2)
	if h := events(g); h["scream"] != 1 || g.player(2).pos.X < startLine || g.player(1).pos.X > 14 || g.player(2).mess != 1 {
		t.Fatalf("%v happened, and the people are at %v and %v", h, g.player(1).pos, g.player(2).pos)
	}
}

func TestMicrophoneNeedsTheWholeWay(t *testing.T) {
	g := aboard(t, "karaoke", 4, 2)
	s := &g.toys.Statue
	s.Left = 100
	put(g, 1, kindDiva) // straight from the dressing room
	g.Tick(dt)
	if g.Handle(1, Action{Kind: "use", ID: kindDiva}); s.Taken != 0 {
		t.Fatal("took the microphone without leaving the line")
	}
	for n := 1; n <= 2; n++ {
		s.Mood, s.Left = divaSinging, 100
		g.player(1).pos = divaBack[0]
		g.Tick(dt)
		put(g, 1, kindDiva)
		g.Tick(dt)
		g.Handle(1, Action{Kind: "use", ID: kindDiva})
		if s.Taken != n {
			t.Fatalf("there should be %d microphones, and there are %d", n, s.Taken)
		}
	}
	if !g.done.done[puzzleStatue] {
		t.Fatal("with every microphone gone, the diva should give up")
	}
}

func TestTowerNeedsMoreThanOnePerson(t *testing.T) {
	g := aboard(t, "karaoke", 3, 1)
	s := &g.toys.Glasses
	put(g, 1, kindTower)
	put(g, 2, kindTower)
	drop := func(who int, at float64) {
		s.Wait, s.Phase = 0, math.Asin(at)
		g.Handle(who, Action{Kind: "stack", X: at})
	}
	drop(1, 0.5)
	drop(1, 0.1)
	if s.Up != 1 || math.Abs(s.Lean-0.25) > 0.01 {
		t.Fatalf("%d glasses, leaning %.2f", s.Up, s.Lean)
	}
	drop(2, 0.95)
	if h := events(g); s.Up != 1 || h["shatter"] != 1 {
		t.Fatalf("the glass fell outside, and %v happened", h)
	}
	drop(1, -0.5)
	if math.Abs(s.Lean) > 0.01 {
		t.Fatalf("the other end should straighten the tower: %.2f", s.Lean)
	}
	drop(2, 0.8)
	drop(1, 0.8)
	drop(2, 0.8)
	if h := events(g); h["collapse"] != 1 || s.Up != 0 || s.Lean != 0 {
		t.Fatalf("the crooked tower should fall: %v, %+v", h, s)
	}
}

// Somebody with a slow connection lets go of the glass where they saw it, and nobody chooses a place it never was.
func TestGlassFallsWhereItWasSeen(t *testing.T) {
	s := Glasses{Phase: 1}
	seen := math.Sin(1 - 0.3*s.pace())
	if got := s.swung(seen); math.Abs(got-seen) > 0.06 {
		t.Errorf("whoever saw it at %.2f dropped it at %.2f", seen, got)
	}
	if got := s.swung(-0.9); got != math.Sin(1) {
		t.Errorf("nobody saw the glass at -0.9, and it fell at %.2f", got)
	}
}

func TestLightNeedsEnoughTrays(t *testing.T) {
	g := aboard(t, "karaoke", 4, 1)
	after(g, puzzleMirrors)
	g.done.open["door-engine"] = true
	g.rebuild()
	m := &g.toys.Mirrors
	hatch := g.objects[kindHatch].pos()
	for i := range 3 {
		g.player(i + 1).pos = Vec{27, 8, 0}
	}
	g.Tick(dt)
	if len(m.Rays) != 1 || m.Rays[0].Far < 11 {
		t.Fatalf("the light should go up to the wall: %+v", m.Rays)
	}
	use(g, 1, "silver-1")
	p := g.player(1)
	p.pos = Vec{6.2, 12.2, -1}
	p.yaw = heading(p.pos, hatch)
	g.Drain()
	ticks(g, 3)
	if g.done.done[puzzleMirrors] || m.Heat > 0 || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "mirrors-weak" }) {
		t.Fatalf("a single tray should not be enough: %+v", m)
	}
	// Looking into the lamp hurts.
	p.yaw = heading(p.pos, g.objects[kindLamp].pos())
	g.Drain()
	ticks(g, glareTime+0.2)
	if h := events(g); h["dazzle"] != 1 || p.item != "" || p.mess != 1 {
		t.Fatalf("looked at the light, and %v happened with %q in hand", h, p.item)
	}
	// Without a tray, a person is only in the way.
	p.yaw = heading(p.pos, hatch)
	if ticks(g, 1); len(m.Rays) != 1 || m.Rays[0].Far > 11 {
		t.Fatalf("the person should block the light: %+v", m.Rays)
	}
	bounce(t, g)
	if !g.done.done[puzzleMirrors] {
		t.Fatalf("the light did not arrive: %+v", m)
	}
}

func TestSongsAreSingable(t *testing.T) {
	seen := map[string]bool{}
	for _, s := range songs {
		if !singable(s) {
			t.Errorf("%s has %d verses", s.name, len(s.verses))
		}
		for _, v := range s.verses {
			if strings.Count(v.text, "_") != 1 || seen[v.text] {
				t.Errorf("%s: %q needs a single gap and cannot be repeated", s.name, v.text)
			}
			seen[v.text] = true
			for i, w := range v.words {
				if w == "" || slices.Contains(v.words[:i], w) {
					t.Errorf("%s: the words of %q are repeated", s.name, v.text)
				}
			}
		}
	}
}

func TestAudienceBoosAndForgives(t *testing.T) {
	for fans, want := range map[int]int{0: 2, 1: 3, 2: 4} {
		g := aboard(t, "karaoke", 4, 1)
		after(g, puzzleKaraoke)
		k := &g.toys.Karaoke
		if use(g, 2, kindKaraoke); g.at(kindKaraoke) != nil {
			t.Fatal("started singing with nobody at the lyrics")
		}
		use(g, 1, kindPrompter)
		use(g, 2, kindKaraoke)
		first := k.Song
		for i, p := range g.players[2:] {
			if p.pos = (Vec{14, 4, 0}); i >= fans {
				p.pos = Vec{27, 8, 0}
			}
		}
		ticks(g, songCount+0.1)
		g.Drain()
		wrong := 0
		for k.Song != songNobody && wrong < 10 {
			ticks(g, songDeaf)
			g.Handle(2, Action{Kind: "sing", Turn: (slices.Index(k.Order, 0) + 1) % 4})
			wrong++
		}
		if h := events(g); wrong != want+1 || h["booed"] != 1 || h["sour"] != want || g.at(kindKaraoke) != nil {
			t.Fatalf("with %d in the audience, they booed at mistake %d: %v", fans, wrong, h)
		}
		use(g, 2, kindKaraoke)
		if k.Song == first {
			t.Fatal("the same song started again")
		}
		// Whoever says nothing also gets it wrong.
		if ticks(g, songCount+songBeat+0.2); k.Wrong != 1 || k.Line != 1 {
			t.Fatalf("kept quiet, and the verse is %d, with %d mistakes", k.Line, k.Wrong)
		}
		g.Handle(2, Action{Kind: "leave"})
		if ticks(g, dt); k.Song != songNobody {
			t.Fatal("let go of the microphone, and the song went on")
		}
	}
}

// Who stays on the stage never learns which word is right, and only the two panels get the words.
func TestLyricsStayOnTheBridge(t *testing.T) {
	g := aboard(t, "karaoke", 3, 1)
	after(g, puzzleKaraoke)
	use(g, 1, kindPrompter)
	use(g, 2, kindKaraoke)
	for range int(20 / dt) {
		g.Tick(dt)
		for _, o := range g.Drain() {
			s, ok := o.Msg.(Show)
			if ok && (o.To == 3 || o.To == 0 || s.Kind == kindPrompter && o.To != 1) {
				t.Fatalf("the lyrics went to %d: %+v", o.To, s)
			}
		}
	}
	use(g, 3, kindPrompter) // whoever peeks at the lyrics does not sing them
	g.Handle(2, Action{Kind: "leave"})
	if use(g, 3, kindKaraoke); g.at(kindKaraoke) != nil {
		t.Fatal("whoever peeked at the lyrics went to sing")
	}
}

// Both looked at the bridge screen before any song. There was nothing to see there, so both can sing.
func TestEmptyLyricsSpoilNobody(t *testing.T) {
	g := aboard(t, "karaoke", 2, 1)
	after(g, puzzleKaraoke)
	g.done.open["door-bridge"] = true
	g.rebuild()
	for _, who := range []int{1, 2} {
		use(g, who, kindPrompter)
		use(g, 3-who, kindPrompter)
		g.Handle(who, Action{Kind: "leave"})
		g.Handle(3-who, Action{Kind: "leave"})
	}
	use(g, 1, kindPrompter)
	use(g, 2, kindKaraoke)
	if g.toys.Karaoke.Song == songNobody {
		t.Fatal("nobody else can start the song")
	}
}

func TestLateTapIsNotAnAnswer(t *testing.T) {
	for seed := range uint64(40) {
		g := aboard(t, "karaoke", 2, seed)
		after(g, puzzleKaraoke)
		use(g, 1, kindPrompter)
		use(g, 2, kindKaraoke)
		k := &g.toys.Karaoke
		ticks(g, songCount+songDeaf+0.2)
		right := Action{Kind: "sing", Turn: slices.Index(k.Order, 0)}
		g.Handle(2, right)
		g.Handle(2, right) // a double tap, before the new words show up
		if k.Line != 1 || k.Wrong != 0 {
			t.Fatalf("the second touch counted for the next verse: verse %d, mistakes %d", k.Line, k.Wrong)
		}
		ticks(g, songDeaf+0.1)
		if g.Handle(2, Action{Kind: "sing", Turn: slices.Index(k.Order, 0)}); k.Line != 2 || k.Wrong != 0 {
			t.Fatal("after a moment, the answer counts")
		}
	}
}

func TestFewPeopleNeedFewTrays(t *testing.T) {
	g := aboard(t, "karaoke", 5, 1)
	for here, want := range map[int]int{5: 3, 4: 3, 3: 2, 2: 2} {
		for i, p := range g.players {
			p.connected = i < here
		}
		if got := g.traysNeeded(); got != want {
			t.Errorf("with %d people, %d trays; want %d", here, got, want)
		}
	}
}
