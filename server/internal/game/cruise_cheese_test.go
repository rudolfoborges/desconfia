package game

import (
	"math"
	"slices"
	"strings"
	"testing"
)

// openTheCheeses gives the clothespin to one person and lets the nose of another one lead the way.
func openTheCheeses(t *testing.T, g *Game) {
	s := &g.toys.Scent
	use(g, 1, pegID)
	for clock := 0.0; clock < 400 && !g.done.done[puzzleScent]; clock += 0.5 {
		if g.player(1).item != pegID {
			use(g, 1, pegID)
		}
		use(g, 1, s.At)
		ticks(g, 0.5)
	}
}

// pickBags has one person at the screen and the other by the belt. Each one uses only what that person can see.
func pickBags(t *testing.T, g *Game) {
	use(g, 1, kindScanner)
	put(g, 2, kindBelt)
	inside := map[int]int{}
	for clock := 0.0; clock < 400 && !g.done.done[puzzleXRay]; clock += dt {
		g.Tick(dt)
		for _, o := range g.Drain() {
			s, ok := o.Msg.(Show)
			if !ok || s.Kind != kindScanner {
				continue
			}
			if o.To != 1 {
				t.Fatalf("the X-ray screen showed up for %d", o.To)
			}
			for i := 3; i < len(s.Nums); i += 3 {
				inside[s.Nums[i]] = s.Nums[i+1]
			}
		}
		p := g.player(2)
		var rules [][2]int
		for _, o := range g.xrayThings() {
			if strings.HasPrefix(o.ID, "rule-") {
				rules = append(rules, [2]int{int(o.X), o.N})
			}
		}
		for _, b := range g.toys.XRay.Bags {
			if what, seen := inside[b.N]; seen && slices.Contains(rules, [2]int{what, b.Color}) && math.Abs(b.X-p.pos.X) < 1 {
				g.Handle(2, Action{Kind: "bag", Turn: b.N})
				break
			}
		}
	}
}

// workTheCrane has two people at the levers, each one at one end of the hold, who let go a little early.
func workTheCrane(t *testing.T, g *Game) {
	c := &g.toys.Crane
	lever := func(who int, minus, plus string, off, speed float64) bool {
		stop := speed * math.Abs(speed) / (2 * cranePush)
		want := ""
		switch {
		case off-stop > 0.18:
			want = plus
		case off-stop < -0.18:
			want = minus
		}
		for _, id := range []string{minus, plus} {
			if c.Hold[id] == who && id != want {
				g.Handle(who, Action{Kind: "release"})
			}
		}
		if want != "" && c.Hold[want] != who {
			use(g, who, want)
		}
		return want == "" && math.Abs(speed) < 0.05
	}
	for clock := 0.0; clock < 400 && !g.done.done[puzzleCrane]; clock += dt {
		goal := g.objects[kindChute].pos()
		if c.Carry < 0 {
			goal = c.Wheels[0]
		}
		x := lever(1, "crane-w", "crane-e", goal.X-c.At.X, c.V.X)
		z := lever(2, "crane-s", "crane-n", goal.Z-c.At.Z, c.V.Z)
		if x && z && flat(c.hook(), goal) < 0.4 && c.Claw == 0 {
			use(g, 1, craneGrab)
		}
		g.Tick(dt)
	}
}

// answerTheInspector: whoever is called says the first thing that comes up, and tells the others.
func answerTheInspector(t *testing.T, g *Game) {
	use(g, 1, kindRadio)
	agreed := map[string]string{}
	for clock := 0.0; clock < 400 && !g.done.done[puzzleCustoms]; clock += 0.5 {
		c := &g.toys.Customs
		if c.Phone != "" && !c.Talking && g.player(c.Who).name != idler {
			g.Drain()
			who := c.Who
			use(g, who, c.Phone)
			call := show(t, g, kindHotline)
			said, ok := agreed[call.Text]
			if again := call.Nums[3] == 1; again != ok {
				t.Fatalf("question %q came as repeated=%v, and the group already knew=%v", call.Text, again, ok)
			}
			if !ok {
				said = call.Names[2]
				agreed[call.Text] = said
			}
			g.Handle(who, Action{Kind: "answer", Turn: slices.Index(call.Names, said)})
		}
		ticks(g, 0.5)
	}
}

func init() {
	solvers[puzzleScent], solvers[puzzleXRay], solvers[puzzleCrane], solvers[puzzleCustoms] = openTheCheeses, pickBags, workTheCrane, answerTheInspector
}

func TestTheClothespinIsAwayFromTheFirstCheese(t *testing.T) {
	for seed := range uint64(300) {
		g := aboard(t, "cheese", 2, seed)
		for _, o := range g.finds {
			if o.ID != pegID {
				continue
			}
			if far := g.walkTo(g.toys.Scent.At, o.pos()); far <= scentSteps[len(scentSteps)-1] {
				t.Fatalf("seed %d: the cheese is %.1f m from the clothes peg", seed, far)
			}
		}
	}
}

func smellOf(g *Game, who int) (int, bool) {
	level, told := 0, false
	for _, o := range g.Drain() {
		if s, ok := o.Msg.(Smell); ok && o.To == who {
			level, told = s.Level, true
		}
	}
	return level, told
}

func TestOnlyTheClearNoseSmells(t *testing.T) {
	g := aboard(t, "cheese", 3, 4)
	s := &g.toys.Scent
	s.At = "stash-2"
	g.player(1).pos, g.player(2).pos, g.player(3).pos = Vec{3, 5, 0}, Vec{18.8, 6.8, 0}, Vec{15.3, 4.3, 0}
	ticks(g, 0.3)
	levels := map[int]int{}
	gagged := 0
	for _, o := range g.Drain() {
		switch m := o.Msg.(type) {
		case Smell:
			if o.To == 0 {
				t.Fatal("the smell went to the whole house")
			}
			levels[o.To] = m.Level
		case Event:
			if m.Kind == "gag" {
				gagged = m.Who
			}
		}
	}
	if levels[1] >= levels[2] || levels[2] >= levels[3] || levels[3] != 4 || gagged != 3 {
		t.Fatalf("the smells are %v, and the sick one was %d", levels, gagged)
	}
	if use(g, 1, s.At); s.Found != 0 {
		t.Fatal("opened the crate without the peg")
	}
	use(g, 1, pegID)
	put(g, 1, s.At)
	g.Drain()
	ticks(g, 0.3)
	if level, _ := smellOf(g, 1); level != noseShut {
		t.Fatalf("with the peg on, %d could smell it", level)
	}
	g.Drain()
	use(g, 1, "stash-1")
	if h := events(g); h["stash"] != 1 || s.At == "stash-2" || s.At == "stash-1" || g.player(1).mess != 1 {
		t.Fatalf("opened the wrong one, and %v happened; the cheese is in %s", h, s.At)
	}
	put(g, 1, s.At)
	ticks(g, pegHold+1)
	if g.player(1).item != "" || events(g)["peg"] != 1 {
		t.Fatal("the peg should have popped off")
	}
	use(g, 2, pegID)
	first := s.At
	use(g, 2, s.At)
	if s.Found != 1 || s.At == first || g.done.done[puzzleScent] {
		t.Fatalf("there should be one cheese in hand and another to look for: %+v", s)
	}
}

// Where the cheese is and what is inside the bags never leave the server in a message to everybody.
func TestContrabandStaysHidden(t *testing.T) {
	g := aboard(t, "cheese", 2, 3)
	use(g, 1, kindScanner)
	put(g, 2, kindBelt)
	for range int(40 / dt) {
		g.Tick(dt)
	}
	for _, o := range g.things() {
		if isStash(o.ID) {
			t.Errorf("crate %s gave itself away", o.ID)
		}
		if strings.HasPrefix(o.ID, "bag-") && (o.Z != 0 || o.Yaw != 0) {
			t.Errorf("the bag tells more than the colour: %+v", o)
		}
	}
	for _, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok && (e.Kind != "smuggled" || e.Turn != 0) {
			t.Errorf("nobody touched anything, and %+v came", e)
		}
		if s, ok := o.Msg.(Show); ok && o.To != 1 {
			t.Errorf("the screen went to %d: %+v", o.To, s)
		}
	}
}

func TestBeltStopsForTheOwner(t *testing.T) {
	g := aboard(t, "cheese", 4, 3)
	x := &g.toys.XRay
	put(g, 2, kindBelt)
	if ticks(g, 6); len(x.Bags) != 0 {
		t.Fatal("the belt moved with nobody at the screen")
	}
	use(g, 1, kindScanner)
	g.Tick(dt)
	at := g.player(2).pos.X
	rule := x.Rules[0]
	x.Bags = []Bag{{N: 90, What: rule[0], Color: rule[1], X: at}, {N: 91, What: rule[0], Color: x.Rules[1][1], X: at + 0.6}}
	g.Drain()
	g.Handle(2, Action{Kind: "bag", Turn: 90})
	if x.Caught != 1 || events(g)["seized"] != 1 {
		t.Fatalf("the bag was forbidden: %+v", x)
	}
	g.Handle(2, Action{Kind: "bag", Turn: 91})
	if x.Caught != 0 || events(g)["outrage"] != 1 || g.player(2).mess != 1 {
		t.Fatalf("the bag belonged to somebody: %+v", x)
	}
	x.Bags = []Bag{{N: 92, What: rule[0], Color: rule[1], X: at}}
	if g.Handle(2, Action{Kind: "bag", Turn: 92}); x.Caught != 0 {
		t.Fatal("took another bag with the owner complaining")
	}
	if ticks(g, 1); x.Bags[0].X != at {
		t.Fatal("the belt moved with the owner complaining")
	}
}

// Every match has forbidden bags often enough, and never lets the color alone give them away.
func TestBagsAreTricky(t *testing.T) {
	for seed := range uint64(30) {
		g := aboard(t, "cheese", 3, seed)
		x := &g.toys.XRay
		bad, sameColor, dry := 0, 0, 0
		for range 200 {
			b := x.pack(g.rng)
			if x.forbidden(b.What, b.Color) {
				bad++
				dry = 0
				continue
			}
			if dry++; dry > 3 {
				t.Fatal("four allowed bags in a row")
			}
			if slices.ContainsFunc(x.Rules, func(r [2]int) bool { return r[1] == b.Color }) {
				sameColor++
			}
		}
		if bad < 70 || bad > 125 || sameColor < 30 {
			t.Fatalf("seed %d: %d forbidden ones and %d with the colour of a forbidden one", seed, bad, sameColor)
		}
	}
}

func TestCraneNeedsCare(t *testing.T) {
	g := aboard(t, "cheese", 4, 3)
	after(g, puzzleCrane)
	g.done.open["door-engine"] = true
	g.rebuild()
	c := &g.toys.Crane
	use(g, 1, "crane-w")
	use(g, 2, "crane-s")
	ticks(g, 1)
	if c.V.X >= 0 || c.V.Z >= 0 {
		t.Fatalf("the hook should go to the bow and to starboard: %+v", c.V)
	}
	if use(g, 1, "crane-e"); c.Hold["crane-w"] != 0 {
		t.Fatal("one person holds two levers")
	}
	if use(g, 3, "crane-s"); c.Hold["crane-s"] != 2 {
		t.Fatal("the lever changed hands without anybody letting go")
	}
	g.Handle(1, Action{Kind: "release"})
	g.Handle(2, Action{Kind: "release"})
	ticks(g, 12)
	if math.Hypot(c.V.X, c.V.Z) > 0.01 || math.Hypot(c.Off.X, c.Off.Z) > 0.05 {
		t.Fatalf("with nobody at the levers, the hook should stop: %+v", c)
	}
	c.At = Vec{X: c.Wheels[0].X, Z: c.Wheels[0].Z, F: -1}
	c.Off, c.W = Vec{}, Vec{}
	use(g, 3, craneGrab)
	if c.Carry != 0 {
		t.Fatal("the claw did not grab the cheese")
	}
	g.player(4).pos = Vec{c.At.X, c.At.Z, -1}
	ticks(g, clawRest+0.1)
	g.Drain()
	c.Off.X = hookSlip + 0.1 // a good shove
	g.Tick(dt)
	if h := events(g); c.Carry != -1 || h["slip-wheel"] != 1 || h["squash"] != 1 || !slices.Contains(wheelSpots, c.Wheels[0]) {
		t.Fatalf("the cheese should get loose and squash somebody: %v, %+v", h, c)
	}
}

func TestWaveShakesTheHook(t *testing.T) {
	g := aboard(t, "cheese", 2, 3)
	after(g, puzzleCrane)
	c := &g.toys.Crane
	g.wave = Wave{Phase: tilting, Left: 2, Side: 1}
	most := 0.0
	for range int(2 / dt) {
		g.tickCrane(dt)
		most = math.Max(most, c.Off.Z)
	}
	if most < 0.2 || most > hookSlip {
		t.Fatalf("the wave swung the hook by %.2f m", most)
	}
}

func TestInspectorWantsOneStory(t *testing.T) {
	for _, traitor := range []bool{false, true} {
		g := aboard(t, "cheese", 4, 3)
		after(g, puzzleCustoms)
		g.saboteur = 0
		if traitor {
			g.saboteur = 4
		}
		c := &g.toys.Customs
		if use(g, 1, "hotline-1"); g.at("hotline-1") != nil {
			t.Fatal("the telephone answered before the request on the radio")
		}
		use(g, 1, kindRadio)
		answer := func(same bool) int {
			t.Helper()
			for c.Phone == "" {
				ticks(g, dt)
			}
			who, phone := c.Who, c.Phone
			other := 1 + who%4
			if use(g, other, phone); g.at(phone) != nil {
				t.Fatal("somebody else answered")
			}
			use(g, who, phone)
			turn := 0
			if c.checking() {
				if c.By[customsScript[c.Step]] == who {
					t.Fatal("he checks with whoever had already answered")
				}
				turn = slices.Index(c.Order, c.Said[customsScript[c.Step]])
				if !same {
					turn = (turn + 1) % 4
				}
			}
			g.Handle(who, Action{Kind: "answer", Turn: turn})
			return who
		}
		called := map[int]bool{answer(true): true, answer(true): true}
		g.Drain()
		called[answer(false)] = true
		h := events(g)
		if h["busted"] != 1 {
			t.Fatalf("the contradiction got through: %v", h)
		}
		if traitor != (c.Step == 3) {
			t.Fatalf("with saboteur=%v, it went to call %d", traitor, c.Step)
		}
		if !traitor {
			for range 6 {
				called[answer(true)] = true
			}
			if !g.done.done[puzzleCustoms] || len(called) != 4 {
				t.Fatalf("everybody said the same, and only %d people were called", len(called))
			}
			continue
		}
		called[answer(true)] = true
		if answer(false); c.Step != 0 || c.Slips != 0 {
			t.Fatal("two contradictions should start it all over")
		}
	}
}

func TestPhoneRingsForSomebodyElse(t *testing.T) {
	g := aboard(t, "cheese", 3, 5)
	after(g, puzzleCustoms)
	use(g, 1, kindRadio)
	c := &g.toys.Customs
	ticks(g, callGap+0.2)
	first := c.Who
	if first == 0 {
		t.Fatal("nobody was called")
	}
	ticks(g, callRing+callGap+0.4)
	if c.Who == first || c.Who == 0 || c.Step != 0 {
		t.Fatalf("the missed call should go to somebody else: %+v", c)
	}
	// With the killer coming, the inspector waits.
	g.killer.timer = 0.1
	ticks(g, 0.5)
	if c.Phone != "" {
		t.Fatal("the telephone rings during the blackout")
	}
}

func TestInquiriesHaveNoTwins(t *testing.T) {
	seen := map[string]bool{}
	for _, q := range inquiries {
		if seen[q.text] || len([]rune(q.text)) > 48 {
			t.Errorf("%q is repeated or too long", q.text)
		}
		seen[q.text] = true
		for i, o := range q.options {
			if o == "" || len([]rune(o)) > 26 || slices.Contains(q.options[:i], o) || strings.Contains(o, "|") {
				t.Errorf("%q has a bad option: %q", q.text, o)
			}
		}
	}
}

// With another cheese in one corner, there are places where all the free corners are close.
func TestTheCheeseAlwaysHasWhereToRoll(t *testing.T) {
	g := aboard(t, "cheese", 4, 1)
	c := &g.toys.Crane
	for _, other := range wheelSpots {
		for x := craneArea.X1 - 0.5; x <= craneArea.X2+0.5; x += 0.1 {
			for z := craneArea.Z1 - 0.5; z <= craneArea.Z2+0.5; z += 0.1 {
				c.Wheels, c.Carry, c.At, c.Off = []Vec{other, {}}, 1, Vec{x, z, -1}, Vec{}
				g.dropWheel(g.player(1))
				if c.Carry != -1 || c.Wheels[1] == other || !slices.Contains(wheelSpots, c.Wheels[1]) {
					t.Fatalf("let go at %.1f, %.1f, with another at %v, the cheese went to %v", x, z, other, c.Wheels[1])
				}
			}
		}
	}
}

func TestTheNextBagIsNotToBlame(t *testing.T) {
	g := aboard(t, "cheese", 4, 3)
	x := &g.toys.XRay
	use(g, 1, kindScanner)
	put(g, 2, kindBelt)
	put(g, 3, kindBelt)
	at := g.player(2).pos.X
	bad, good := x.Rules[0], [2]int{x.Rules[0][0], x.Rules[1][1]}
	x.Bags = []Bag{{N: 90, What: bad[0], Color: bad[1], X: at - 0.4}, {N: 91, What: good[0], Color: good[1], X: at + 0.8}}
	g.Drain()
	g.Handle(2, Action{Kind: "bag", Turn: 90})
	g.Handle(3, Action{Kind: "bag", Turn: 90})
	if h := events(g); h["seized"] != 1 || h["outrage"] != 0 || len(x.Bags) != 1 {
		t.Fatalf("two hands on the same bag opened the one behind: %v", h)
	}
}
