package game

import (
	"math"
	"slices"
)

// Surgery: the training dummy has swallowed what it should not. One person works the tweezers, in and out of a narrow way,
// and only sees where the others hold a light. Touching the sides lights up the nose, and the dummy screams. Any noise near
// the table makes the hand shake, so nobody can laugh.

const (
	puzzleSurgery = "surgery"

	bodyLong    = 100.0 // the dummy, in the units of the panel
	bodyWide    = 50.0
	lampCount   = 3 // each one lights a third of the body
	lampWarm    = 4.0
	lampAlone   = 8.0 // a single pair of hands has to light more than one place
	grabReach   = 2.6
	buzzTime    = 1.2
	restTime    = 0.5 // after an object comes out: the hand of the operator is still moving
	tremorEvery = 3.0
	tremorReach = 5.0 // meters
	tremorTired = 4   // after shaking the hand this many times, the dummy gets used to that person
	tremorCalm  = 20.0
)

const (
	kindDummy       = "dummy"
	kindSurgeryLamp = "surgery-lamp"
)

// cavity is the way from the cut to what was swallowed.
type cavity struct {
	id   string
	name string
	wide float64
	way  []point2
}

var cavities = []cavity{
	{"duck", "um pato de borracha", 8, []point2{{8, 14}, {20, 14}, {26, 26}, {38, 30}, {44, 22}}},
	{"phone", "um celular, tocando", 8, []point2{{30, 46}, {30, 36}, {42, 34}, {48, 20}, {60, 18}}},
	{"snack", "uma coxinha inteira", 9, []point2{{52, 4}, {52, 14}, {40, 20}, {42, 34}, {56, 38}}},
	{"dentures", "a dentadura do diretor", 7.5, []point2{{94, 12}, {82, 12}, {76, 24}, {64, 22}, {58, 34}}},
	{"key", "a chave da ambulância", 7, []point2{{94, 38}, {80, 38}, {74, 28}, {64, 32}, {54, 24}, {44, 28}}},
	{"whistle", "um apito", 7.5, []point2{{16, 46}, {22, 34}, {34, 38}, {40, 26}, {32, 14}}},
}

// Surgery is the operation. X and Y are the tip of the tweezers.
type Surgery struct {
	On    bool
	List  []int // the cavities of this match, in order
	At    int
	X, Y  float64
	Held  bool
	Buzz  float64
	Rest  float64
	Lit   [lampCount]float64
	Hands map[int]int     // who is at each lamp, by person
	Calm  map[int]float64 // until this person can shake the hand again
	Shook map[int]int
	Crew  map[int]bool
}

func (d *draw) surgery() {
	t := &d.toys.Surgery
	n := 3
	if d.people > 3 {
		n = 4
	}
	t.On, t.List = true, d.r.Perm(len(cavities))[:n]
	t.restart()
}

func (t *Surgery) now() cavity { return cavities[t.List[min(t.At, len(t.List)-1)]] }

func (t *Surgery) restart() {
	start := t.now().way[0]
	t.X, t.Y, t.Held = start[0], start[1], false
}

// off is how far a point is from the middle of the way.
func (c cavity) off(x, y float64) float64 {
	best := math.Inf(1)
	for i := 1; i < len(c.way); i++ {
		a, b := c.way[i-1], c.way[i]
		dx, dy := b[0]-a[0], b[1]-a[1]
		k := math.Max(0, math.Min(1, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
		best = math.Min(best, math.Hypot(x-a[0]-k*dx, y-a[1]-k*dy))
	}
	return best
}

func (g *Game) operating() bool {
	return g.toys.Surgery.On && !g.done.done[puzzleSurgery] && g.canSolve(puzzleSurgery)
}

func (g *Game) useDummy(p *player) {
	switch {
	case g.solvedNote(p, puzzleSurgery):
		return
	case !g.canSolve(puzzleSurgery):
		g.note(p, "surgery-early", "")
		return
	}
	p.knows[puzzleSurgery] = true
	g.open(p, kindDummy, Open{})
	g.showDummy()
}

// lit is which thirds of the body can be seen, one bit for each.
func (t *Surgery) lit() int {
	n := 0
	for i, left := range t.Lit {
		if left > 0 {
			n |= 1 << i
		}
	}
	return n
}

// showDummy sends the way of now: progress, light, what the tweezers hold, where the tip is, the width and the points.
func (g *Game) showDummy() {
	t := &g.toys.Surgery
	c := t.now()
	held := 0
	if t.Held {
		held = 1
	}
	nums := []int{t.At, len(t.List), t.lit(), held, int(math.Round(t.X * 10)), int(math.Round(t.Y * 10)), int(c.wide * 10)}
	for _, p := range c.way {
		nums = append(nums, int(p[0]), int(p[1]))
	}
	g.show(kindDummy, Show{Kind: kindDummy, Nums: nums, Names: []string{c.id}, Text: c.name})
}

// tweezers moves the tip to where the hand of the operator is now.
func (g *Game) tweezers(p *player, x, y float64) {
	t := &g.toys.Surgery
	if !g.operating() || !g.handling(p, kindDummy) || t.Buzz > 0 || t.Rest > 0 || !finite(x, y) || x < 0 || x > bodyLong || y < 0 || y > bodyWide {
		return
	}
	g.touch(p)
	g.done.idle = 0
	t.Crew[p.id] = true
	g.slideTip(p, x, y)
}

// slideTip goes in a straight line, and stops at the first touch.
func (g *Game) slideTip(p *player, x, y float64) {
	t := &g.toys.Surgery
	c := t.now()
	n := max(1, int(math.Ceil(math.Hypot(x-t.X, y-t.Y)/0.5)))
	fx, fy := t.X, t.Y
	for i := 1; i <= n; i++ {
		k := float64(i) / float64(n)
		t.X, t.Y = fx+(x-fx)*k, fy+(y-fy)*k
		if c.off(t.X, t.Y) > c.wide/2 {
			g.buzz(p)
			return
		}
		end, start := c.way[len(c.way)-1], c.way[0]
		if !t.Held && math.Hypot(t.X-end[0], t.Y-end[1]) <= grabReach {
			t.Held = true
			g.all(Event{Kind: "grabbed", Who: p.id, ID: c.id, F: 2, X: g.objects[kindDummy].X, Z: g.objects[kindDummy].Z})
			g.showDummy()
		}
		if t.Held && math.Hypot(t.X-start[0], t.Y-start[1]) <= grabReach {
			g.extract(p, c)
			return
		}
	}
}

func (g *Game) buzz(p *player) {
	t := &g.toys.Surgery
	t.restart()
	t.Buzz = buzzTime
	p.mess++
	at := g.objects[kindDummy]
	g.all(Event{Kind: "jolt", Who: p.id, F: at.F, X: at.X, Z: at.Z})
	g.showDummy()
}

func (g *Game) extract(p *player, c cavity) {
	t := &g.toys.Surgery
	t.At++
	at := g.objects[kindDummy]
	g.all(Event{Kind: "extracted", Who: p.id, ID: c.id, Text: c.name, Turn: t.At, F: at.F, X: at.X, Z: at.Z})
	if t.At < len(t.List) {
		t.restart()
		t.Rest = restTime
		g.showDummy()
		g.news()
		return
	}
	actors := []*player{p}
	for _, q := range g.players {
		if q != p && t.Crew[q.id] {
			actors = append(actors, q)
		}
	}
	g.solve(puzzleSurgery, actors...)
}

func lampOf(id string) int {
	return slices.Index([]string{"surgery-lamp-0", "surgery-lamp-1", "surgery-lamp-2"}, id)
}

// useSurgeryLamp holds a light on a third of the body, for as long as the button is down.
func (g *Game) useSurgeryLamp(p *player, id string) {
	t := &g.toys.Surgery
	switch {
	case g.solvedNote(p, puzzleSurgery):
	case !g.canSolve(puzzleSurgery):
		g.note(p, "surgery-early", "")
	default:
		t.Hands[p.id] = lampOf(id)
		t.Crew[p.id] = true
		p.knows[puzzleSurgery] = true
		g.done.idle = 0
	}
}

func (g *Game) tickSurgery(dt float64) {
	t := &g.toys.Surgery
	if !g.operating() {
		return
	}
	t.Buzz = math.Max(0, t.Buzz-dt)
	t.Rest = math.Max(0, t.Rest-dt)
	for id := range t.Calm {
		if t.Calm[id] -= dt; t.Calm[id] <= 0 {
			delete(t.Calm, id)
		}
	}
	was := t.lit()
	for i := range t.Lit {
		t.Lit[i] = math.Max(0, t.Lit[i]-dt)
	}
	warm := lampWarm
	if g.Connected() == 2 {
		warm = lampAlone
	}
	for id, i := range t.Hands {
		p := g.player(id)
		if p == nil || !p.free() || p.panel != "" || i < 0 || !g.near(p, lampName(i)) {
			delete(t.Hands, id)
			continue
		}
		t.Lit[i] = warm
	}
	if t.lit() != was {
		g.showDummy()
	}
}

func lampName(i int) string { return "surgery-lamp-" + string(rune('0'+i)) }

// tremor is somebody making a noise close to the operation. The tip jumps, and the closer to the side it was, the worse.
func (g *Game) tremor(p *player) {
	t := &g.toys.Surgery
	by := g.at(kindDummy)
	if !g.operating() || by == nil || t.Buzz > 0 || t.Rest > 0 || !p.free() || dist(p.pos, g.objects[kindDummy].pos()) > tremorReach || t.Calm[p.id] > 0 {
		return
	}
	t.Calm[p.id] = tremorEvery
	if t.Shook[p.id]++; t.Shook[p.id]%tremorTired == 0 {
		t.Calm[p.id] = tremorCalm
	}
	turn, jump := g.rng.Float64()*2*math.Pi, t.now().wide*0.34
	dx, dy := math.Cos(turn)*jump, math.Sin(turn)*jump
	at := g.objects[kindDummy]
	g.all(Event{Kind: "tremor", Who: by.id, ID: "noise", Turn: p.id, F: at.F, X: round2(dx), Z: round2(dy)})
	g.slideTip(by, t.X+dx, t.Y+dy)
}

func (g *Game) surgeryThings() []ThingState {
	t := &g.toys.Surgery
	if !g.operating() {
		return nil
	}
	n := t.lit()
	if t.Buzz > 0 {
		n |= 8
	}
	if g.at(kindDummy) != nil {
		n |= 16
	}
	return []ThingState{{ID: kindDummy, F: 2, X: round2(t.X), Z: round2(t.Y), N: n}}
}
