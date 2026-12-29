package game

import (
	"encoding/json"
	"math/bits"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func init() {
	solvers[puzzleGuinea], solvers[puzzleHiccups], solvers[puzzleBlend], solvers[puzzleAirlock] = tasteThemAll, scareThemAll, mixGerms, crossOver
}

// tasteThemAll finds out what each vial does only by looking at the body of who drinks.
func tasteThemAll(t *testing.T, g *Game) {
	known := map[int]int{}
	p := g.player(1)
	for range 4 {
		for vial := range brews {
			if _, ok := known[vial]; ok {
				continue
			}
			was := p.build
			use(g, 1, kindVials)
			g.Handle(1, Action{Kind: "sip", Turn: vial})
			for part := range was {
				if step := p.build[part] - was[part]; step != 0 {
					known[vial] = slices.IndexFunc(brews, func(b brew) bool { return b.part == part && b.step == step })
				}
			}
		}
	}
	for vial := range brews {
		if _, ok := known[vial]; !ok { // after all the others, the only one that never did anything
			known[vial] = len(brews) - 1
		}
	}
	use(g, 2, kindVialChart)
	for vial, what := range known {
		g.Handle(2, Action{Kind: "label", Turn: vial*10 + what})
	}
	g.Handle(2, Action{Kind: "check"})
	if !g.done.done[puzzleGuinea] {
		t.Fatalf("the labels did not match: %v, and it was %v", known, g.toys.Guinea.Vials)
	}
}

func TestVialsChangeTheBodyUntilTheOpposite(t *testing.T) {
	g := newPlay(t, hospital, "patient-zero", 3, 1)
	g.killer.timer, g.outbreak.Left = 500, 500
	p := g.player(1)
	vial := func(id string) int {
		return slices.Index(g.toys.Guinea.Vials, slices.IndexFunc(brews, func(b brew) bool { return b.id == id }))
	}
	sip := func(id string) {
		use(g, 1, kindVials)
		g.Handle(1, Action{Kind: "sip", Turn: vial(id)})
	}
	for _, c := range []struct{ sip, want string }{{"big-head", "+00"}, {"big-head", "+00"}, {"placebo", "+00"}, {"short", "+-0"}, {"small-head", "0-0"}, {"small-head", "--0"}, {"tall", "-00"}, {"big-head", ""}} {
		if sip(c.sip); g.State().Players[0].Build != c.want {
			t.Fatalf("after %s, the body was %q", c.sip, g.State().Players[0].Build)
		}
	}
	sip("wide")
	g.Drain()
	if use(g, 1, kindVialChart); p.panel == kindVialChart {
		t.Fatal("whoever is changed filled in the form")
	}
	if !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "vials-dizzy" }) {
		t.Fatal("nobody explained why")
	}
}

func TestWrongLabelsSpill(t *testing.T) {
	g := newPlay(t, hospital, "patient-zero", 3, 2)
	g.killer.timer, g.outbreak.Left = 500, 500
	use(g, 2, kindVialChart)
	g.Handle(2, Action{Kind: "check"})
	if !has(g, func(to int, n Note) bool { return to == 2 && n.ID == "vials-blank" }) {
		t.Fatal("checked a blank form")
	}
	for vial, what := range g.toys.Guinea.Vials {
		g.Handle(2, Action{Kind: "label", Turn: vial*10 + (what+1)%len(brews)})
	}
	put(g, 3, kindVialChart)
	g.player(1).pos = Vec{2, 9, 0}
	g.Drain()
	g.Handle(2, Action{Kind: "check"})
	if e := happened(g, "vials-checked"); len(e) != 1 || e[0].Turn != 0 {
		t.Fatalf("the count of right labels came out wrong: %v", e)
	}
	if g.player(2).build.normal() || g.player(3).build.normal() || !g.player(1).build.normal() || g.player(2).panel != "" {
		t.Fatal("the vial should splash whoever is close, and only them")
	}
	// The same label is never on two vials, and touching it again takes it off.
	g.player(2).build = Build{}
	use(g, 2, kindVialChart)
	g.Handle(2, Action{Kind: "label", Turn: 3})
	g.Handle(2, Action{Kind: "label", Turn: 13})
	if l := g.toys.Guinea.Labels; l[0] == 3 || l[1] != 3 {
		t.Fatalf("label on two vials: %v", l)
	}
	g.Handle(2, Action{Kind: "label", Turn: 13})
	if g.toys.Guinea.Labels[1] != noLabel {
		t.Fatal("a label cannot be erased")
	}
}

// facing puts the patient at a place looking north, with the scarer out of sight behind.
func facing(g *Game, q, p *player, at Vec) {
	q.pos, q.yaw = at, 0
	p.pos = Vec{at.X, at.Z + 1.2, at.F}
}

var scarePlaces = []Vec{{2, 9, 0}, {12, 7, 0}, {24, 11, 0}, {5, 8, 1}}

func scareThemAll(t *testing.T, g *Game) {
	h := &g.toys.Hiccups
	for range 200 {
		if g.patient() != nil {
			break
		}
		ticks(g, 0.2)
	}
	for _, at := range scarePlaces {
		if h.Cured {
			break
		}
		for clock := 0.0; clock < 2*hiccupBored && g.patient().name == idler; clock += dt {
			g.Tick(dt) // it moves on to somebody else
		}
		q := g.patient()
		friends := slices.DeleteFunc(helpers(g), func(p *player) bool { return p == q })
		p := friends[q.id%len(friends)]
		facing(g, q, p, at)
		ticks(g, scareGone+0.2)
		q.yaw = heading(q.pos, p.pos) // the patient turns around, and there is a friend right there
		ticks(g, 0.5)
		g.Handle(p.id, Action{Kind: "use", ID: kindHiccups})
	}
	if !h.Cured {
		t.Fatalf("the hiccups did not go away: %+v", h)
	}
	use(g, 2, kindScanDesk)
}

func hiccuping(t *testing.T, people int, seed uint64) (g *Game, q, p *player) {
	t.Helper()
	g = newPlay(t, hospital, "patient-zero", people, seed)
	g.killer.timer, g.outbreak.Left = 500, 500
	ticks(g, hiccupFirst+0.2)
	if q = g.patient(); q == nil || len(happened(g, "hic-on")) != 1 {
		t.Fatal("nobody got the hiccups")
	}
	return g, q, g.players[q.id%len(g.players)]
}

func TestScareNeedsSurprise(t *testing.T) {
	g, q, p := hiccuping(t, 3, 4)
	at := Vec{2, 9, 0}
	facing(g, q, p, at)
	ticks(g, 4)
	g.Handle(p.id, Action{Kind: "use", ID: kindHiccups})
	if g.toys.Hiccups.Count != 0 || g.patient() != q {
		t.Fatal("frightened him from behind")
	}
	q.yaw = heading(q.pos, p.pos)
	ticks(g, scareWindow+0.3)
	g.Handle(p.id, Action{Kind: "use", ID: kindHiccups})
	if g.patient() != p || len(happened(g, "hic-caught")) != 1 {
		t.Fatal("whoever was seen coming should catch the hiccups")
	}
	// Now the other way around, and it works. The same corner does not work again.
	facing(g, p, q, at)
	ticks(g, 4)
	p.yaw = heading(p.pos, q.pos)
	ticks(g, 0.4)
	g.Handle(q.id, Action{Kind: "use", ID: kindHiccups})
	if g.toys.Hiccups.Count != 1 || g.patient() != p {
		t.Fatalf("the scare did not count: %+v", g.toys.Hiccups)
	}
	facing(g, p, q, at)
	ticks(g, 4)
	p.yaw = heading(p.pos, q.pos)
	ticks(g, 0.4)
	g.Drain()
	g.Handle(q.id, Action{Kind: "use", ID: kindHiccups})
	if g.toys.Hiccups.Count != 1 || g.patient() != p || !has(g, func(_ int, n Note) bool { return n.ID == "hiccups-here" }) {
		t.Fatal("the same corner counted twice")
	}
	// The machine does not work yet.
	use(g, 1, kindScanDesk)
	if g.done.done[puzzleHiccups] {
		t.Fatal("the picture was taken with somebody jumping")
	}
}

// Somebody who spoils it on purpose gets the hiccups, and soon nobody is afraid of them. They do not keep them forever either.
func TestHiccupsMoveOn(t *testing.T) {
	g, q, p := hiccuping(t, 3, 5)
	for range scareFlops {
		p.pos, q.pos, q.yaw = Vec{2, 9, 0}, Vec{2, 10.5, 0}, 0
		ticks(g, 4)
		if g.Handle(p.id, Action{Kind: "use", ID: kindHiccups}); g.patient() != p {
			t.Fatal("did not catch it")
		}
		g.catchHiccups(q)
	}
	ticks(g, 4)
	g.Drain()
	if g.Handle(p.id, Action{Kind: "use", ID: kindHiccups}); g.patient() != q || !has(g, func(_ int, n Note) bool { return n.ID == "hiccups-tired" }) {
		t.Fatal("whoever failed on purpose keeps getting in the way")
	}
	for _, r := range g.players {
		r.pos = Vec{2, 9 + float64(r.id)/2, 0}
	}
	ticks(g, hiccupBored+1)
	if g.patient() == q {
		t.Fatal("the hiccups did not wear off")
	}
	g.Leave(g.patient().id)
	ticks(g, hiccupFirst+1)
	if r := g.patient(); r == nil || !r.connected {
		t.Fatal("the hiccups left with whoever went away")
	}
}

func bump(g *Game, a, b *player, at Vec) {
	a.pos, b.pos = at, Vec{at.X + 0.5, at.Z, at.F}
	ticks(g, incubation+0.3)
}

func mixGerms(t *testing.T, g *Game) {
	b := &g.toys.Blend
	g.outbreak.Left = 500
	apart := []Vec{{30, 9.4, -1}, {17, 12.5, -1}, {29, 6, -1}, {19.5, 6.5, -1}, {6, 10, -1}, {24, 12, -1}}
	for !g.done.done[puzzleBlend] {
		for _, p := range g.players {
			p.ail = Illness{}
			p.pos = apart[p.id-1]
		}
		a, c := g.player(1), g.player(2)
		got := 0
		for i := range dishCount {
			if b.Want[b.At]&(1<<i) == 0 {
				continue
			}
			who := a
			if a.ail.ill() {
				who = c
			}
			if use(g, who.id, "dish-"+string(rune('0'+i))); got > 0 {
				bump(g, a, c, Vec{22, 12, -1})
				if c.ail.ill() {
					a, c = c, a
				}
			}
			got++
		}
		was := b.At
		if use(g, a.id, kindMicro); b.At == was && !g.done.done[puzzleBlend] {
			t.Fatalf("the microscope did not want %q, and asked for %d", a.ail.Kind, b.Want[was])
		}
	}
}

func TestWrongBlendGoesToEverybody(t *testing.T) {
	g := newPlay(t, hospital, "patient-zero", 4, 3)
	g.killer.timer, g.outbreak.Left = 500, 500
	g.done.done[puzzleGuinea] = true
	g.toys.Blend.Want = []int{germRed | germYellow, germYellow | germBlue, germAllThree}
	a, b := g.player(1), g.player(2)
	use(g, 1, "dish-0")
	if a.ail.Kind != illJelly {
		t.Fatalf("the red dish gave %q", a.ail.Kind)
	}
	if use(g, 1, "dish-2"); a.ail.Kind != illJelly {
		t.Fatal("the dish worked on somebody already ill")
	}
	use(g, 2, "dish-2")
	bump(g, a, b, Vec{22, 12, -1})
	if e := happened(g, "blend-wrong"); len(e) != 1 {
		t.Fatalf("the wrong mixture went unnoticed: %v", e)
	}
	for _, p := range g.players {
		if germsOf(p.ail.Kind) != germRed|germBlue || !p.ail.Bad {
			t.Fatalf("%d ended up with %+v", p.id, p.ail)
		}
	}
	use(g, 1, kindMicro)
	if g.toys.Blend.At != 0 {
		t.Fatal("the test accepted the wrong mixture")
	}
	ticks(g, blendBurst+0.2)
	for _, p := range g.players {
		if p.ail.ill() {
			t.Fatal("the wrong mixture did not wear off")
		}
	}
	// After a few of these, only who makes it catches it.
	g.toys.Blend.Bad = blendTired
	g.player(3).pos, g.player(4).pos = Vec{29, 6, -1}, Vec{6, 10, -1}
	use(g, 1, "dish-0")
	use(g, 2, "dish-2")
	if bump(g, a, b, Vec{22, 12, -1}); !a.ail.Bad || !b.ail.Bad || g.player(3).ail.ill() {
		t.Fatal("the wrong mixture should have stayed with the two of them only")
	}
}

func TestTheBlendHasBothSymptoms(t *testing.T) {
	if diseaseOf(germRed|germYellow) != illJelly+blendJoin+illSneeze || germsOf(illDrowsy) != 0 || germsOf(diseaseOf(germAllThree)) != germAllThree {
		t.Fatal("the names of the mixtures do not match the colours")
	}
	k := killer{ail: Illness{Kind: diseaseOf(germAllThree)}}
	if k.speed() >= killerSpeed {
		t.Fatal("his leg should go soft with the mixture too")
	}
}

// crossOver follows the shortest way across, with the people walking and pushing the chairs.
func crossOver(t *testing.T, g *Game) {
	a := &g.toys.Airlock
	for i, p := range g.players {
		p.pos = Vec{16 + float64(i%3), 6.2 + 0.7*float64(i/3), 2}
	}
	g.killer.timer = max(g.killer.timer, 5)
	use(g, 1, kindAirlock)
	if !a.Run {
		t.Fatal("the crossing did not start")
	}
	var pairs []int
	people := 0
	for _, c := range a.Crew {
		pairs = append(pairs, c.Pair)
		if c.Chair < 0 {
			people++
		}
	}
	home := []Vec{{22.3, 3.2, 2}, {28, 5, 2}}
	for _, in := range crossing(people, pairs, a.Room) {
		door := []Vec{{23.9, 3.3, 2}, {25.4, 3.3, 2}}[a.Side]
		for i, c := range a.Crew {
			if c.Side != a.Side {
				continue
			}
			if c.Chair >= 0 {
				by := 0
				if in&(1<<i) != 0 {
					by = a.Crew[bits.TrailingZeros(uint(in))].Who
				}
				a.Chair[c.Chair].By = by
				if by == 0 {
					a.Chair[c.Chair].At = home[a.Side]
				}
				continue
			}
			p := g.player(c.Who)
			if p.pos = home[a.Side]; in&(1<<i) != 0 {
				p.pos = Vec{door.X, door.Z + 0.3*float64(i%4), 2}
			}
		}
		g.Handle(a.Crew[bits.TrailingZeros(uint(in))].Who, Action{Kind: "use", ID: kindAirlockLever})
		if a.Busy == 0 {
			t.Fatalf("the chamber did not turn with %b", in)
		}
		ticks(g, airlockTurn+0.1)
	}
	if !g.done.done[puzzleAirlock] {
		t.Fatalf("nobody finished the crossing: %+v", a)
	}
	if !g.done.open[airlockSouth] || !g.done.open[airlockWest] || !g.done.open[airlockEast] {
		t.Fatal("some door stayed closed")
	}
}

func TestThereIsAlwaysAWayAcross(t *testing.T) {
	r := rand.New(rand.NewPCG(1, 1))
	for people := 2; people <= 6; people++ {
		total, room, most := crossers(people), airlockSmall, 0
		if total > airlockLeast {
			room = airlockLarge
		}
		counts := map[int]int{}
		for range 60 {
			pairs, trips := bracelets(r, people, total, room)
			if trips == 0 || len(crossing(people, pairs, room)) != trips {
				t.Fatalf("%d people had no way out, with %v", people, pairs)
			}
			most = max(most, trips)
			counts[trips]++
			if !slices.Contains(pairs, 1) {
				t.Fatal("nobody has a wristband")
			}
		}
		if most > airlockLong+2 {
			t.Errorf("%d people need up to %d crossings", people, most)
		}
		t.Logf("%d people: %v", people, counts)
	}
}

func startQuarantine(t *testing.T, people int, seed uint64) *Game {
	t.Helper()
	g := newPlay(t, hospital, "patient-zero", people, seed)
	g.killer.timer, g.outbreak.Left = 40, 500
	for _, z := range []string{puzzleGuinea, puzzleHiccups, puzzleBlend} {
		g.done.done[z] = true
	}
	g.done.open["door-upper"] = true
	g.rebuild()
	for i, p := range g.players {
		p.pos = Vec{16 + float64(i%3), 6.2 + 0.7*float64(i/3), 2}
	}
	use(g, 1, kindAirlock)
	if !g.toys.Airlock.Run {
		t.Fatal("the crossing did not start")
	}
	return g
}

func TestLonelyPairSoundsTheAlarm(t *testing.T) {
	g := startQuarantine(t, 4, 6)
	a := &g.toys.Airlock
	was := g.killer.timer
	if g.done.open[airlockSouth] || !g.done.open[airlockWest] || g.done.open[airlockEast] {
		t.Fatal("the doors did not close")
	}
	ticks(g, 3)
	if g.killer.timer != was {
		t.Fatal("the killer did not respect the quarantine")
	}
	first := slices.IndexFunc(a.Crew, func(c Passenger) bool { return c.Pair == 1 })
	for i, c := range a.Crew {
		if c.Pair == 1 {
			g.player(c.Who).pos = Vec{24 + float64(i)*0.2, 3.6, 2}
		}
	}
	g.Drain()
	g.Handle(a.Crew[first].Who, Action{Kind: "use", ID: kindAirlockLever})
	if e := happened(g, "airlock-alarm"); len(e) != 1 || e[0].ID != "pair" || e[0].Turn != 1 {
		t.Fatalf("the alarm did not go off: %v", e)
	}
	for _, p := range g.players {
		if chamber.holds(p.pos) || cleanRoom.holds(p.pos) || g.house.blocked(p.pos, bodyRadius) {
			t.Fatalf("%d ended up at %v", p.id, p.pos)
		}
	}
	for _, id := range airlockDoors {
		if !g.done.open[id] {
			t.Fatalf("door %s stayed closed", id)
		}
	}
	// Too soon, and then it starts again.
	if use(g, 1, kindAirlock); a.Run {
		t.Fatal("started again at once")
	}
	ticks(g, airlockRest+0.1)
	for i, p := range g.players {
		p.pos = Vec{16 + float64(i%3), 6.2 + 0.7*float64(i/3), 2}
	}
	if use(g, 1, kindAirlock); !a.Run {
		t.Fatal("did not allow another try")
	}
	ticks(g, a.Left+0.2)
	if e := happened(g, "airlock-alarm"); a.Run || len(e) != 1 || e[0].ID != "time" {
		t.Fatalf("the time did not run out: %v", e)
	}
}

func TestQuarantineDoesNotStopForOne(t *testing.T) {
	g := startQuarantine(t, 5, 7)
	a := &g.toys.Airlock
	g.Leave(5)
	if e := happened(g, "airlock-alarm"); a.Run || len(e) != 1 || e[0].ID != "gone" {
		t.Fatal("whoever dropped out left the crossing hanging")
	}
	// Whoever keeps setting it off gives the place to a skeleton.
	a.Blame[2], a.Rest = airlockBanned, 0
	for i, p := range g.players {
		p.pos = Vec{16 + float64(i%3), 6.2 + 0.7*float64(i/3), 2}
	}
	use(g, 1, kindAirlock)
	if !a.Run || slices.ContainsFunc(a.Crew, func(c Passenger) bool { return c.Who == 2 }) || len(a.Crew) != 4 {
		t.Fatalf("a lista saiu %+v", a.Crew)
	}
	// After two alarms, one may stay behind.
	a.Fails = airlockMercy
	for i := range a.Crew {
		a.Crew[i].Side = 1
	}
	a.Crew[0].Side = 0
	if !g.landed() || !g.done.done[puzzleAirlock] {
		t.Fatal("a single one blocked the group")
	}
	// The bell takes everybody out of there.
	g = startQuarantine(t, 4, 8)
	g.player(1).pos = Vec{25, 3.5, 2}
	g.stopCrossing()
	if g.toys.Airlock.Run || chamber.holds(g.player(1).pos) {
		t.Fatal("the bell left somebody in the chamber")
	}
}

func TestPairCrossesWithSkeletons(t *testing.T) {
	for seed := range uint64(12) {
		g := startQuarantine(t, 2, seed)
		if a := g.toys.Airlock; len(a.Crew) != 4 || a.Crew[2].Chair != 0 || a.Crew[3].Chair != 1 {
			t.Fatalf("skeletons missing: %+v", a.Crew)
		}
		g.stopCrossing()
		crossOver(t, g)
	}
	g := startQuarantine(t, 2, 3)
	p := g.player(1)
	use(g, 1, "chair-0")
	p.pos, p.yaw = Vec{18, 5.6, 2}, 0
	ticks(g, 0.1)
	if o := g.objects["chair-0"]; o.X != 18 || o.Z > 5 {
		t.Fatalf("the chair did not come along: %+v", o)
	}
	g.Handle(1, Action{Kind: "use", ID: "chair-0"})
	p.pos = Vec{16, 6, 2}
	if ticks(g, 0.1); g.objects["chair-0"].X != 18 {
		t.Fatal("the chair went after whoever let go of it")
	}
}

// The killer goes through the airlock on his way, with the glass standing.
func TestKillerFitsInTheAirlock(t *testing.T) {
	gone := map[string]bool{"door-upper": true, "door-basement": true}
	for _, id := range zeroPlot.cleared {
		gone[id] = true
	}
	h := hospital.house.without(gone)
	for _, r := range hospital.routes {
		pos := r.Path[0]
		for _, goal := range r.Path[1:] {
			for flat(pos, goal) > 0.05 {
				d := flat(pos, goal)
				pos = h.settle(Vec{pos.X + (goal.X-pos.X)/d*0.05, pos.Z + (goal.Z-pos.Z)/d*0.05, pos.F})
				if h.blocked(pos, 0.25) {
					t.Fatalf("route %s scrapes at %.2f, %.2f, level %d", r.ID, pos.X, pos.Z, pos.F)
				}
			}
			pos = goal
		}
	}
	for _, at := range outSpots {
		if h.blocked(at, bodyWidth) || chamber.holds(at) {
			t.Errorf("the alarm throws somebody to %v", at)
		}
	}
	for _, at := range chairSpots {
		if h.blocked(at, 0.3) {
			t.Errorf("the wheelchair starts inside something, at %v", at)
		}
	}
}

func TestZeroKeepsItsSecrets(t *testing.T) {
	g := newPlay(t, hospital, "patient-zero", 4, 9)
	g.killer.timer = 500
	g.done.done[puzzleGuinea], g.done.open["door-basement"] = true, true
	use(g, 1, kindVials)
	use(g, 2, kindMicro)
	for range 300 {
		g.Tick(dt)
		public, _ := json.Marshal([]any{g.State(), g.progress(), g.plot, g.finds})
		for _, o := range g.Drain() {
			if s, ok := o.Msg.(Show); ok && o.To == 0 {
				t.Fatalf("%s went to the whole house", s.Kind)
			} else if !ok {
				b, _ := json.Marshal(o.Msg)
				public = append(public, b...)
			}
		}
		for _, field := range []string{"Vials", "Want", "Flops", "Blame"} {
			if strings.Contains(string(public), `"`+field+`"`) {
				t.Fatalf("field %s leaked", field)
			}
		}
	}
}
