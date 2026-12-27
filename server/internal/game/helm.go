package game

import "math"

// The helm: the glass of the bridge is covered in gull droppings, so who steers sees nothing. Somebody on the deck sees
// the rocks and shouts which side to go. A crash knocks everybody down, and the stretch starts over.

const (
	puzzleHelm = "helm"

	helmFrom    = -31.0 // where the rocks show up, ahead of the bow
	helmBow     = 0.0
	helmPast    = 3.5 // from here on, the rocks are alongside and can't be hit
	helmGone    = 34.0
	helmSail    = 2.7 // meters per second
	helmHurry   = 0.2 // more for each stretch
	helmSide    = 2.5 // meters per second, with the wheel all the way
	helmTurn    = 1.2 // how fast the ship obeys
	helmWatch   = 0.2 // seconds between one look and the next
	helmStunned = 10.0
	helmMiddle  = shipWide / 2
	helmNeed    = 4
	shipWide    = hullWide
	rockRadius  = 3.6
)

type Rock struct{ X, Z, R float64 }

type Helm struct {
	Need   int
	Passed int
	Rocks  []Rock
	Wheel  int     // -1 to starboard, 1 to port
	Speed  float64 // sideways, positive to port
	Look   float64 // seconds to the next look
	Stun   int     // who crashed last, and for how long the wheel refuses them
	For    float64
}

// Lookout is what only the people on the open deck see: the rocks ahead, and how fast they come.
type Lookout struct {
	Rocks []Rock
	Sail  float64
	Side  float64
}

func (d *draw) helm() { d.toys.Helm.Need = helmNeed }

func (g *Game) useHelm(p *player) {
	t := &g.toys.Helm
	switch {
	case g.solvedNote(p, puzzleHelm):
	case !g.canSolve(puzzleHelm):
		g.note(p, "helm-early", "")
	case t.Stun == p.id && t.For > 0 && g.Connected() > MinPlayers && g.vacant(p, kindHelm):
		g.note(p, "helm-dizzy", "")
	default:
		g.open(p, kindHelm, Open{})
		g.showHelm()
	}
}

func (g *Game) showHelm() {
	t := &g.toys.Helm
	g.show(kindHelm, Show{Kind: kindHelm, Nums: []int{t.Passed, t.Need, t.Wheel}})
}

func (g *Game) steer(p *player, turn int) {
	if !g.handling(p, kindHelm) || turn < -1 || turn > 1 {
		return
	}
	g.touch(p)
	g.toys.Helm.Wheel = turn
	g.done.idle = 0
	g.showHelm()
}

// nextStretch puts rocks ahead. Most of the time one side is closed. Now and then, both are, and the way is straight ahead.
func (g *Game) nextStretch() {
	t := &g.toys.Helm
	t.Rocks = nil
	side := float64(2*g.rng.IntN(2) - 1)
	if t.Passed > 0 && g.rng.IntN(4) == 0 {
		for _, s := range []float64{-1, 1} {
			t.Rocks = append(t.Rocks, Rock{helmFrom, helmMiddle + s*(12.6+g.rng.Float64()), rockRadius}, Rock{helmFrom - 2, helmMiddle + s*20, rockRadius})
		}
		return
	}
	first := 0.5 + 2*g.rng.Float64()
	for i := range 3 {
		t.Rocks = append(t.Rocks, Rock{helmFrom - 1.5*float64(i%2), helmMiddle + side*(first+7*float64(i)), rockRadius})
	}
}

func (g *Game) tickHelm(dt float64) {
	t := &g.toys.Helm
	if t.Need == 0 || g.done.done[puzzleHelm] {
		return
	}
	t.For = math.Max(0, t.For-dt)
	pilot := g.at(kindHelm)
	if pilot == nil {
		if t.Wheel, t.Speed = 0, 0; len(t.Rocks) > 0 { // nobody steers, nobody sails
			t.Rocks = nil
			g.lookOut()
		}
		return
	}
	if len(t.Rocks) == 0 {
		g.nextStretch()
	}
	t.Speed += (float64(t.Wheel)*helmSide - t.Speed) * math.Min(1, dt*helmTurn)
	sail := g.sailing()
	passed := true
	for i := range t.Rocks {
		r := &t.Rocks[i]
		r.X += sail * dt
		drift := -t.Speed * dt
		if r.X > helmPast {
			if (r.Z-helmMiddle)*drift < 0 {
				drift = 0 // already alongside: it only gets farther
			}
		} else {
			passed = false
		}
		r.Z += drift
		if r.X > helmBow-r.R*0.7 && r.X <= helmPast && r.Z+r.R > 0.5 && r.Z-r.R < shipWide-0.5 {
			g.wreck(pilot)
			return
		}
	}
	if passed {
		t.Passed++
		if t.Passed >= t.Need {
			g.arrive(pilot)
			return
		}
		g.all(Event{Kind: "skim", Turn: t.Passed})
		g.showHelm()
		old := t.Rocks
		g.nextStretch()
		t.Rocks = append(t.Rocks, old...)
	}
	for len(t.Rocks) > 0 && t.Rocks[len(t.Rocks)-1].X > helmGone {
		t.Rocks = t.Rocks[:len(t.Rocks)-1]
	}
	if t.Look -= dt; t.Look <= 0 {
		t.Look = helmWatch
		g.lookOut()
	}
}

func (g *Game) sailing() float64 { return helmSail + helmHurry*float64(g.toys.Helm.Passed) }

// onWatch says if someone is under the open sky, where the rocks show. Inside the bridge, nobody sees a thing.
func (g *Game) onWatch(p *player) bool {
	bridge := Area{2, 3, 8, 9}
	return p.connected && p.pos.F == g.objects[kindHelm].F && !bridge.holds(p.pos)
}

func (g *Game) lookOut() {
	t := &g.toys.Helm
	l := Lookout{Rocks: append([]Rock{}, t.Rocks...), Sail: g.sailing(), Side: round2(t.Speed)}
	for i, r := range l.Rocks {
		l.Rocks[i] = Rock{round2(r.X), round2(r.Z), r.R}
	}
	for _, p := range g.players {
		if g.onWatch(p) {
			g.to(p.id, l)
		}
	}
}

func (g *Game) wreck(pilot *player) {
	t := &g.toys.Helm
	pilot.mess++
	t.Stun, t.For = pilot.id, helmStunned
	t.Rocks, t.Wheel, t.Speed = nil, 0, 0
	for _, p := range g.players {
		if p.panel == kindHelm {
			p.panel = ""
		}
		if p.watch == kindHelm {
			p.watch = ""
		}
		if p.holding {
			g.spill(p)
		}
	}
	g.all(Event{Kind: "wreck", Who: pilot.id})
	g.lookOut()
}

func (g *Game) arrive(pilot *player) {
	actors := []*player{pilot}
	for _, p := range g.players {
		if g.onWatch(p) {
			actors = append(actors, p)
		}
	}
	g.toys.Helm.Rocks = nil
	g.lookOut()
	g.solve(puzzleHelm, actors...)
}

func (g *Game) helmThings() []ThingState {
	t := &g.toys.Helm
	if t.Need == 0 || g.done.done[puzzleHelm] || g.at(kindHelm) == nil {
		return nil
	}
	return []ThingState{{ID: kindHelm, F: g.objects[kindHelm].F, X: round2(t.Speed / helmSide), N: t.Wheel}}
}
