package game

import (
	"math"
	"slices"
)

// The wave: every minute or two the ship whistles and, three seconds later, the floor tilts and everything loose slides
// to the same side. Only scenarios that sail have it.
// The push on people is applied by their own browser, in web/src/wave.ts, which needs the same waveDrift. Here is the rest:
// when the wave comes, the killer, the trays, the loads and the banana peels.

const (
	waveWarning = 3.0 // seconds between the whistle and the tilt
	waveTilt    = 4.0
	waveFirst   = 40.0 // the first one comes early, to teach
	waveEvery   = 60.0 // and the next ones between this and twice this
	waveDrift   = 2.5  // meters per second the floor pushes: walking against it holds you in place
	waveSway    = 0.12 // per second, for who stands still with a tray
	waveShake   = 0.15 // per second, for a load carried by two
	peelDrift   = 0.7

	killerDrift  = 0.6
	seasickOdds  = 0.4
	seasickSpeed = 4.0
	seasickTime  = 6.0
	seasickReach = 16.0 // how far a bucket can be for him to make it
	bucketGap    = 0.55 // he stops this short of it
)

const seasickLines = 3 // lines seasick-<n>, in web/src/lines.json

type seaPhase int

const (
	calm seaPhase = iota
	rising
	tilting
)

// Wave is the sea now. The saved match carries the whole struct, so every field is exported.
type Wave struct {
	Phase seaPhase
	Left  float64 // seconds to the next phase
	Side  float64 // 1 pushes to +z, -1 to -z
	Pass  int     // the last visit of the killer that had a wave
	Told  bool    // the butler has already explained it
}

// Queasy is what the sea does to the killer: he slides, goes back to where he was and, some times, looks for a bucket.
type Queasy struct {
	Adrift bool
	Home   Vec   // where he left his route
	Path   []Vec // the way to the bucket
	Next   int
	Left   float64 // seconds bent over it
}

func (q Queasy) sick() bool { return len(q.Path) > 0 }
func (q Queasy) busy() bool { return q.Adrift || q.sick() }

func (g *Game) tilting() bool { return g.wave.Phase == tilting }

// sail starts the sea of a match. On land it draws nothing, so the other places stay as they are.
func (g *Game) sail() {
	if g.wave = (Wave{}); g.scenario.sails {
		g.wave.Left = waveFirst + 15*g.rng.Float64()
	}
}

// seaMayRise keeps the wave from deciding the match: none during the blackout countdown and one per visit of the killer.
func (g *Game) seaMayRise() bool {
	switch k := g.killer; k.state {
	case resting:
		return k.timer > waveWarning+waveTilt+1
	case walking:
		return g.wave.Pass != k.pass
	}
	return false
}

// roll moves the sea forward.
func (g *Game) roll(dt float64) {
	if !g.scenario.sails {
		return
	}
	w := &g.wave
	if w.Left -= dt; w.Left > 0 {
		if g.tilting() {
			g.shove(dt)
		}
		return
	}
	switch w.Phase {
	case calm:
		if !g.seaMayRise() {
			w.Left = 5 + 10*g.rng.Float64()
			return
		}
		w.Phase, w.Left, w.Side = rising, waveWarning, float64(2*g.rng.IntN(2)-1)
		if g.killer.state == walking {
			w.Pass = g.killer.pass
		}
		g.all(Event{Kind: "horn"})
		if !w.Told {
			w.Told = true
			for _, p := range g.players {
				g.note(p, "wave", "")
			}
		}
	case rising:
		w.Phase, w.Left = tilting, waveTilt
		g.all(Event{Kind: "wave"})
	case tilting:
		w.Phase, w.Left = calm, waveEvery*(1+g.rng.Float64())
		if g.killer.sea.Adrift && g.rng.Float64() < seasickOdds && g.seekBucket() {
			g.all(Event{Kind: "seasick"})
			g.say("seasick", seasickLines)
		}
	}
}

// still calms the sea at once, for the bell meeting.
func (g *Game) still() {
	if g.wave.Phase != calm {
		g.wave.Phase, g.wave.Left = calm, waveEvery
	}
}

// shove pushes what is loose. Furniture and walls hold everything.
func (g *Game) shove(dt float64) {
	for i, c := range g.peels {
		if at, ok := g.drift(c.At, peelDrift*dt, bodyRadius); ok {
			g.peels[i].At = at
		}
	}
	for _, p := range g.players {
		if !p.holding {
			continue
		}
		push := waveSway * dt
		if g.helper(p) != nil {
			push *= swayHelp
		}
		p.rest = 0 // standing still does not calm the tray while the floor is tilted
		if p.sway += push; p.sway >= 1 {
			g.spill(p)
		}
	}
}

// drift slides a point along the slope, or says that something holds it. Stairs have handrails.
func (g *Game) drift(at Vec, step, radius float64) (Vec, bool) {
	next := Vec{at.X, at.Z + g.wave.Side*step, at.F}
	for _, s := range g.house.Stairs {
		if s.holds(at) || s.holds(next) {
			return at, false
		}
	}
	return next, !g.house.blocked(next, radius)
}

// stagger is the killer out of his route because of the sea. Meanwhile he sees nobody.
func (g *Game) stagger(dt float64) {
	k := &g.killer
	q := &k.sea
	switch {
	case q.Adrift && g.tilting():
		if at, ok := g.drift(k.pos, killerDrift*dt, shoulders); ok {
			k.pos = at
		}
	case q.Adrift: // back along his own skid, which is known to be clear
		if g.walkKiller(q.Home, killerSpeed*dt, dt) > 0 {
			q.Adrift = false
		}
	case q.Left > 0:
		if q.Left -= dt; q.Left <= 0 {
			g.endPass() // enough for one night
		}
	default:
		for step := seasickSpeed * dt; step > 0; {
			if step = g.walkKiller(q.Path[q.Next], step, dt); step == 0 {
				return
			}
			if q.Next++; q.Next == len(q.Path) {
				q.Left = seasickTime
				g.all(Event{Kind: "bucket", F: k.pos.F, X: k.pos.X, Z: k.pos.Z})
				return
			}
		}
	}
}

// seekBucket sends him to the nearest bucket he can walk to without stairs. He gives up on everything else.
func (g *Game) seekBucket() bool {
	k := &g.killer
	best := math.Inf(1)
	var path []Vec
	for _, o := range g.scenario.house.Objects {
		b := o.pos()
		if o.Kind != kindBucket || b.F != k.pos.F {
			continue
		}
		far := g.walks.from(b)
		if d := to(far, k.pos); d < best && d <= seasickReach {
			if way := g.walks.path(far, k.pos); len(way) > 0 {
				best, path = d, way
			}
		}
	}
	if path == nil {
		return false
	}
	from := k.pos
	if n := len(path); n > 1 {
		from = path[n-2]
	}
	last := path[len(path)-1]
	if d := flat(from, last); d > bucketGap {
		path[len(path)-1] = Vec{last.X + (from.X-last.X)*bucketGap/d, last.Z + (from.Z-last.Z)*bucketGap/d, last.F}
	}
	k.detour, k.sea = detour{}, Queasy{Path: path}
	return true
}

// SeaState is the wave as everyone sees it. It is nil while the sea is calm.
type SeaState struct {
	Side    float64
	Left    float64
	Tilting bool // false while the ship is only whistling
}

func (g *Game) sea() *SeaState {
	if g.phase != Playing || g.wave.Phase == calm {
		return nil
	}
	return &SeaState{g.wave.Side, round2(g.wave.Left), g.tilting()}
}

func (q Queasy) copied() Queasy {
	q.Path = slices.Clone(q.Path)
	return q
}
