package game

import (
	"encoding/json"
	"math"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// overboard starts Homem ao mar with the sea calm and the killer far away.
func overboard(t *testing.T, people int, seed uint64) *Game {
	t.Helper()
	g := newPlay(t, cruise, "overboard", people, seed)
	g.killer.timer, g.wave.Left = 1e6, 1e6
	g.cfg.Duration, g.left = 1e6, 1e6
	return g
}

type cell [2]int

func cellAt(p Vec) cell { return cell{int(math.Round(p.X * 4)), int(math.Round(p.Z * 4))} }

func (c cell) pos() Vec { return Vec{float64(c[0]) / 4, float64(c[1]) / 4, 0} }

var around8 = []cell{{1, 0}, {-1, 0}, {0, 1}, {0, -1}, {1, 1}, {1, -1}, {-1, 1}, {-1, -1}}

// salonMap is the salon and the buffet in squares: from is how far each one is from a point, for something of this size.
type salonMap struct {
	free map[cell]bool
	far  map[cell]map[cell]int
}

func newSalon(g *Game, radius float64) *salonMap {
	m := &salonMap{map[cell]bool{}, map[cell]map[cell]int{}}
	a := g.toys.Melon.Area
	for x := int(a.X1 * 4); x <= int(a.X2*4)+1; x++ {
		for z := int(a.Z1 * 4); z <= int(a.Z2*4)+1; z++ {
			if p := (cell{x, z}).pos(); a.holds(p) && !g.house.blocked(p, radius) {
				m.free[cell{x, z}] = true
			}
		}
	}
	return m
}

func (m *salonMap) near(p Vec) cell {
	c, best, out := cellAt(p), 1000, cell{}
	if m.free[c] {
		return c
	}
	for n := range m.free {
		if d := (n[0]-c[0])*(n[0]-c[0]) + (n[1]-c[1])*(n[1]-c[1]); d < best || d == best && (n[0] < out[0] || n[0] == out[0] && n[1] < out[1]) {
			best, out = d, n
		}
	}
	return out
}

func (m *salonMap) from(goal Vec) map[cell]int {
	c := m.near(goal)
	if far, ok := m.far[c]; ok {
		return far
	}
	far, queue := map[cell]int{c: 0}, []cell{c}
	for len(queue) > 0 {
		c := queue[0]
		queue = queue[1:]
		for _, d := range around8[:4] {
			n := cell{c[0] + d[0], c[1] + d[1]}
			if _, seen := far[n]; !seen && m.free[n] {
				far[n] = far[c] + 1
				queue = append(queue, n)
			}
		}
	}
	m.far[c] = far
	return far
}

// down is the point a few squares ahead on the way to where far is zero.
func (m *salonMap) down(far map[cell]int, p Vec, steps int) Vec {
	c := m.near(p)
	for range steps {
		best := c
		for _, d := range around8 {
			n := cell{c[0] + d[0], c[1] + d[1]}
			if v, ok := far[n]; ok && v < far[best] {
				best = n
			}
		}
		c = best
	}
	return c.pos()
}

// herd says where the group should pull the floor to, looking a bit ahead on the way of the melon.
func herd(g *Game, m *salonMap, pace float64) (x, z float64) {
	t := &g.toys.Melon
	next := m.down(m.from(t.Drain), t.At, 5)
	dx, dz := next.X-t.At.X, next.Z-t.At.Z
	d := math.Max(0.3, math.Hypot(dx, dz))
	x, z = 2.8*(dx/d*pace-t.VX)/melonPull, 2.8*(dz/d*pace-t.VZ)/melonPull
	if n := math.Hypot(x, z); n > 1 {
		x, z = x/n, z/n
	}
	return x, z
}

// rollTheMelon plays the puzzle at the speed of people, who take lag seconds to change their minds.
func rollTheMelon(g *Game, lag, limit float64) (clock float64, hits int) {
	t := &g.toys.Melon
	melons, walkers := newSalon(g, melonRadius+0.2), newSalon(g, 0.32)
	a := t.Area
	var goal Vec
	for think := 0.0; clock < limit && !g.done.done[puzzleMelon]; clock += dt {
		if think -= dt; think <= 0 {
			x, z := herd(g, melons, 1.2)
			goal = Vec{(a.X1+a.X2)/2 + x*(a.X2-a.X1)/2*0.93, (a.Z1+a.Z2)/2 + z*(a.Z2-a.Z1)/2*0.95, 0}
			think = lag
		}
		far := walkers.from(goal)
		for _, p := range helpers(g) {
			if p.fall = t.Grudge[p.id] > melonGrudge*float64(t.Hits[p.id])-1.6; p.fall && t.Hits[p.id] > 0 {
				continue
			}
			next := walkers.down(far, p.pos, 1)
			if d := flat(p.pos, next); d > 0.01 {
				step := math.Min(d, 4*dt)
				p.pos.X, p.pos.Z = p.pos.X+(next.X-p.pos.X)/d*step, p.pos.Z+(next.Z-p.pos.Z)/d*step
			}
		}
		g.Tick(dt)
		for _, o := range g.Drain() {
			if e, ok := o.Msg.(Event); ok && e.Kind == "squash" {
				hits++
			}
		}
	}
	return clock, hits
}

// saveTheDolls lights a doll with one person and throws with the other, who lets go at the right strength.
func saveTheDolls(t *testing.T, g *Game) {
	r := &g.toys.Rescue
	use(g, 1, kindSearchlight)
	for throws := 0; throws < 60 && !g.done.done[puzzleRescue]; throws++ {
		put(g, 1, kindSearchlight)
		put(g, 2, kindLauncher)
		doll := func() Floater {
			return r.Afloat[slices.IndexFunc(r.Afloat, func(f Floater) bool { return f.Decoy == 0 })]
		}
		aim := func(p *player) float64 {
			at := Vec{doll().X, doll().Z, p.pos.F}
			p.yaw = heading(p.pos, at)
			return flat(p.pos, at)
		}
		g.Handle(2, Action{Kind: "use", ID: kindLauncher})
		for range int(3 / dt) {
			aim(g.player(1))
			far := aim(g.player(2))
			if math.Abs(tossNear+(tossFar-tossNear)*r.strength()-far) < 0.6 {
				break
			}
			g.Tick(dt)
		}
		g.Handle(2, Action{Kind: "release"})
		for r.Stage != tossReady && !g.done.done[puzzleRescue] {
			g.Tick(dt)
		}
	}
}

// dryTheHull keeps somebody on each hole and one person at the pump.
func dryTheHull(t *testing.T, g *Game) {
	l := &g.toys.Leak
	use(g, 1, kindPump)
	for clock := 0.0; clock < 60 && !g.done.done[puzzleLeak]; clock += dt {
		for i, id := range l.Open {
			g.player(2 + i).pos = g.objects[id].pos()
		}
		g.Tick(dt)
	}
}

// sailThrough steers with what the lookout shouts, half a second late.
func sailThrough(t *testing.T, g *Game) {
	h := &g.toys.Helm
	use(g, 1, kindHelm)
	for _, p := range helpers(g)[1:] {
		p.pos = Vec{1, 6, 2}
	}
	g.Drain()
	var shouted []int
	for clock := 0.0; clock < 200 && !g.done.done[puzzleHelm]; clock += dt {
		if g.player(1).panel == "" {
			use(g, 1, kindHelm)
		}
		g.Tick(dt)
		for _, o := range g.Drain() {
			l, ok := o.Msg.(Lookout)
			if !ok {
				continue
			}
			if o.To == 1 {
				t.Fatal("whoever is at the helm saw the rocks")
			}
			if o.To == 2 {
				shouted = append(shouted, shout(l))
			}
		}
		if late := len(shouted) - 3; late >= 0 && h.Wheel != shouted[late] {
			g.Handle(1, Action{Kind: "steer", Turn: shouted[late]})
		}
	}
}

// shout is the side somebody on the deck would call: the one with less rock ahead.
func shout(l Lookout) int {
	best, turn := math.Inf(1), 0
	for _, side := range []int{0, 1, -1} {
		cost := 0.0
		for _, r := range l.Rocks {
			if r.X > helmPast {
				continue
			}
			ahead := (helmBow - r.X) / l.Sail
			z := r.Z - float64(side)*helmSide*math.Max(0, ahead-0.8)
			cost += math.Max(0, math.Min(z+r.R, shipWide)-math.Max(z-r.R, 0)+0.8)
		}
		if cost < best-0.01 {
			best, turn = cost, side
		}
	}
	return turn
}

// events counts what the house heard since the last time, by kind.
func events(g *Game) map[string]int {
	heard := map[string]int{}
	for _, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok {
			heard[e.Kind]++
		}
	}
	return heard
}

func seen(g *Game, prefix string) (list []ThingState) {
	for _, s := range g.State().Things {
		if strings.HasPrefix(s.ID, prefix) {
			list = append(list, s)
		}
	}
	return list
}

func TestOnlyTheLightShowsWhoIsAfloat(t *testing.T) {
	g := overboard(t, 3, 4)
	r := &g.toys.Rescue
	ticks(g, 1)
	if len(seen(g, afloatID)) > 0 {
		t.Fatal("whoever is in the sea can be seen with the searchlight off")
	}
	use(g, 1, kindSearchlight)
	p := g.player(1)
	p.yaw = heading(p.pos, Vec{r.Afloat[0].X, r.Afloat[0].Z, 2})
	g.Tick(dt)
	lit := seen(g, afloatID)
	if len(lit) == 0 || len(lit) == len(r.Afloat) {
		t.Fatalf("the searchlight shows %d of %d", len(lit), len(r.Afloat))
	}
	p.yaw += math.Pi
	ticks(g, afterglow+0.2)
	if len(seen(g, afloatID)) > 0 {
		t.Fatal("the light went away, and they can still be seen")
	}
	// One person can't hold the light and throw at the same time.
	p.pos = Vec{16.8, 0.6, 2}
	g.Handle(1, Action{Kind: "use", ID: kindLauncher})
	if r.Stage != tossCharging || r.Light != 0 {
		t.Fatal("whoever takes the lifebuoy has to let go of the searchlight")
	}
	g.Handle(1, Action{Kind: "use", ID: kindSearchlight})
	if r.Light != 0 {
		t.Fatal("a single person does both things")
	}
}

func TestBuoyHitsWhoItShouldNot(t *testing.T) {
	g := overboard(t, 3, 4)
	r := &g.toys.Rescue
	throw := func(at Vec) map[string]int {
		put(g, 2, kindLauncher)
		p := g.player(2)
		p.yaw = heading(p.pos, at)
		g.Handle(2, Action{Kind: "use", ID: kindLauncher})
		r.For = (flat(p.pos, at) - tossNear) / (tossFar - tossNear) * tossCharge
		g.Drain()
		g.Handle(2, Action{Kind: "release"})
		heard := map[string]int{}
		for r.Stage != tossReady {
			g.Tick(dt)
			for k, n := range events(g) {
				heard[k] += n
			}
		}
		return heard
	}
	for i := range r.Afloat {
		r.Afloat[i] = Floater{Decoy: i, X: 13 + 3*float64(i), Z: -7, Turn: 1e6}
	}
	left := len(r.Afloat)
	if h := throw(Vec{16, -7, 2}); h["gripe"] != 1 || r.Saved != 0 || len(r.Afloat) != left || g.player(2).mess != 1 {
		t.Fatalf("the lifebuoy hit whoever it should not, and %v happened", h)
	}
	if h := throw(Vec{13, -7, 2}); h["rescued"] != 1 || r.Saved != 1 || len(r.Afloat) != left-1 {
		t.Fatalf("the lifebuoy hit the dummy, and %v happened", h)
	}
	if h := throw(Vec{13, -7, 2}); h["plunk"] != 1 || r.Saved != 1 {
		t.Fatalf("the lifebuoy fell in the water, and %v happened", h)
	}
	put(g, 3, kindLauncher)
	g.player(3).pos.Z += 4
	if h := throw(g.player(3).pos); h["bonk"] != 1 || g.player(2).tricks != 1 {
		t.Fatalf("the lifebuoy fell on the deck, and %v happened", h)
	}
}

func TestMelonRunsPeopleOver(t *testing.T) {
	g := overboard(t, 2, 1)
	m := &g.toys.Melon
	p := g.player(1)
	p.pos, g.player(2).pos = Vec{15, 4, 0}, Vec{5, 6, 2}
	m.At, m.VX = Vec{14, 4, 0}, 3
	ticks(g, 1)
	if h := events(g); h["squash"] != 1 || m.At != m.Start || p.mess != 1 {
		t.Fatalf("the melon rolled over them, and %v happened, with it at %v", h, m.At)
	}
	m.At, m.VX, m.Wait = Vec{14, 4, 0}, 3, 0
	ticks(g, 1)
	if h := events(g); h["squash"] != 0 {
		t.Fatal("whoever is still on the floor was run over again")
	}
	// With nobody in the salon, not even a lucky roll counts.
	p.pos = Vec{5, 6, 2}
	m.At, m.VX, m.VZ, m.LeanX, m.LeanZ = m.Drain, 0, 0, 0, 0
	if ticks(g, 1); g.done.done[puzzleMelon] {
		t.Fatal("the melon went down the drain with nobody around")
	}
}

// The saboteur can pull the other way, and the rest still win.
func TestOnePersonCannotHoldTheMelon(t *testing.T) {
	g := overboard(t, 4, 2)
	m := &g.toys.Melon
	a := m.Area
	m.At = Vec{12, 4, 0}
	for _, p := range g.players {
		p.pos = Vec{a.X2 - 0.5, 4, 0}
	}
	g.player(1).pos.X = a.X1 + 0.5
	if ticks(g, 2); m.LeanX < 0.3 {
		t.Fatalf("three against one, and the ballroom leans %.2f", m.LeanX)
	}
}

func TestLeakFollowsTheGroup(t *testing.T) {
	for people, want := range map[int]int{2: 1, 3: 1, 4: 2, 6: 4} { // from 3 on, there is a saboteur
		g := overboard(t, people, 1)
		ticks(g, 1)
		if len(g.toys.Leak.Open) > 0 {
			t.Fatal("the hull sprang a leak too early")
		}
		g.done.done[puzzleRescue] = true
		if g.Tick(dt); (g.saboteur != 0) != (people >= saboteurFrom) || len(g.toys.Leak.Open) != want {
			t.Errorf("%d people and %d leaks, with saboteur %d", people, len(g.toys.Leak.Open), g.saboteur)
		}
	}
}

func TestLeavingTheHoleBringsTheWaterBack(t *testing.T) {
	g := overboard(t, 3, 1)
	l := &g.toys.Leak
	g.done.done[puzzleRescue] = true
	g.Tick(dt)
	cover := func() {
		for i, id := range l.Open {
			g.player(2 + i).pos = g.objects[id].pos()
		}
	}
	cover()
	ticks(g, 2)
	if l.Water != 1 {
		t.Fatal("the water went down with nobody at the pump")
	}
	use(g, 1, kindPump)
	ticks(g, 2)
	low := l.Water
	if low > 0.9 {
		t.Fatalf("the pump takes no water out: %.2f", low)
	}
	g.Drain()
	g.player(2).pos = Vec{5, 6, 2}
	g.Tick(dt)
	if h := events(g); h["jet"] != 1 || l.Water < low+leakJet || g.player(2).mess != 1 {
		t.Fatalf("the person let go of the leak, and %v happened, with %.2f of water", h, l.Water)
	}
	low = l.Water
	if ticks(g, 2); l.Water <= low {
		t.Fatal("with an open leak, the water should rise")
	}
	cover()
	g.Handle(1, Action{Kind: "release"})
	ticks(g, 0.2)
	low = l.Water
	if ticks(g, 2); l.Pump != 0 || l.Water != low {
		t.Fatal("they let go of the pump, and it went on by itself")
	}
	use(g, 1, kindPump)
	bursts := 0
	for clock := 0.0; clock < 40 && !g.done.done[puzzleLeak]; clock += dt {
		cover()
		g.Tick(dt)
		bursts += events(g)["burst"]
	}
	if !g.done.done[puzzleLeak] || bursts != len(leakBursts) {
		t.Fatalf("%d new holes, solved: %v", bursts, g.done.done[puzzleLeak])
	}
}

func atTheHelm(t *testing.T, people int) *Game {
	t.Helper()
	g := overboard(t, people, 1)
	for _, z := range g.plot.Puzzles[:3] {
		g.done.done[z.ID] = true
	}
	for _, p := range g.players {
		p.pos = Vec{1, 6, 2}
	}
	use(g, 1, kindHelm)
	g.Drain()
	return g
}

// The rocks are a secret for whoever is not outside: they only go out in Lookout, and never to the bridge.
func TestRocksAreOnlyForTheDeck(t *testing.T) {
	g := atTheHelm(t, 4)
	use(g, 3, kindHelm) // watching the helm, inside the bridge
	g.player(4).pos = Vec{14, 4, 0}
	saw := map[int]int{}
	for range int(4 / dt) {
		g.Tick(dt)
		for _, o := range g.Drain() {
			l, ok := o.Msg.(Lookout)
			if ok && len(l.Rocks) > 0 {
				saw[o.To]++
			}
			if raw, _ := json.Marshal(o.Msg); !ok && strings.Contains(string(raw), "Rock") {
				t.Fatalf("the rocks got out in %s", raw)
			}
		}
		if raw, _ := json.Marshal(g.State()); strings.Contains(string(raw), "Rock") {
			t.Fatal("the rocks got out in the state, which everybody gets")
		}
	}
	if saw[2] == 0 || len(saw) != 1 {
		t.Fatalf("saw the rocks: %v, and only person 2 is at the bow", saw)
	}
}

func TestCrashStartsTheStretchOver(t *testing.T) {
	g := atTheHelm(t, 3)
	h := &g.toys.Helm
	h.Passed = 2
	use(g, 3, kindHelm)
	g.Tick(dt)
	h.Rocks = []Rock{{-6, helmMiddle, rockRadius}}
	g.Drain()
	ticks(g, 4)
	if e := events(g); e["wreck"] != 1 || h.Passed != 2 || len(h.Rocks) != 0 || g.at(kindHelm) != nil || g.player(3).watch != "" {
		t.Fatalf("crashed, and %v happened: %+v", e, h)
	}
	if use(g, 1, kindHelm); g.at(kindHelm) != nil {
		t.Fatal("whoever crashed should be dizzy for a while")
	}
	if use(g, 3, kindHelm); g.at(kindHelm) != g.player(3) {
		t.Fatal("somebody else should be able to take the helm")
	}
	if ticks(g, 1); len(h.Rocks) == 0 {
		t.Fatal("the stretch did not start again")
	}
	g.Handle(3, Action{Kind: "leave"})
	if ticks(g, 1); len(h.Rocks) != 0 || h.Passed != 2 {
		t.Fatal("with nobody at the helm, the ship should wait")
	}
}

// Going straight never works for long, and there is always a side to go.
func TestHelmNeedsTheLookout(t *testing.T) {
	straight, crashes := 0, 0
	for seed := range uint64(30) {
		g := atTheHelm(t, 2)
		g.rng = rand.New(rand.NewPCG(seed, 3))
		for clock := 0.0; clock < 120 && g.player(1).panel != ""; clock += dt {
			g.Tick(dt)
		}
		if g.done.done[puzzleHelm] {
			straight++
		}
		g = atTheHelm(t, 2)
		g.rng = rand.New(rand.NewPCG(seed, 3))
		if sailThrough(t, g); !g.done.done[puzzleHelm] {
			t.Errorf("seed %d: with the lookout, crashed %d times and did not arrive", seed, g.player(1).mess)
		}
		crashes += g.player(1).mess
	}
	if straight > 0 || crashes > 10 {
		t.Fatalf("%d of 30 got through without steering, and whoever listened to the lookout crashed %d times", straight, crashes)
	}
}

// Taking a plot out of the draw does not throw away a match that is already going on.
func TestRetiredPlotStillFinishes(t *testing.T) {
	g := overboard(t, 2, 1)
	saved := g.Save()
	saved.Plot = rehearsalPlot.ID
	g, err := Restore(g.cfg, saved, rand.New(rand.NewPCG(1, 1)))
	if err != nil || g.plot.ID != rehearsalPlot.ID {
		t.Fatalf("the room with the old plot was lost: %v", err)
	}
	for range 20 {
		if g.pickPlot().ID == rehearsalPlot.ID {
			t.Fatal("the old plot is still in the draw")
		}
	}
}

// Whoever holds the only buoy has to throw it at some point.
func TestNobodyHoldsTheBuoyForever(t *testing.T) {
	g := overboard(t, 4, 1)
	use(g, 1, kindLauncher)
	if ticks(g, tossTired+0.2); g.toys.Rescue.Stage == tossCharging {
		t.Fatal("the lifebuoy got stuck in somebody's hand")
	}
}
