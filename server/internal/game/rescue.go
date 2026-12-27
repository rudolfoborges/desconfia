package game

import (
	"math"
	"strconv"
)

// The rescue: training dolls drift in the dark sea. One person aims the searchlight, and another holds the button to
// gather strength and lets go to throw the life buoy. It goes where the thrower looks, as far as the strength says.

const (
	puzzleRescue = "rescue"

	beamHalf   = 9 * math.Pi / 180
	afterglow  = 0.5 // seconds a floater stays in sight after the light leaves
	tossNear   = 3.0
	tossFar    = 14.0
	tossCharge = 1.5 // seconds from nothing to full. Then the strength goes back down
	tossTired  = 6.0 // nobody holds the only buoy forever
	tossFlight = 0.9
	tossFloat  = 1.6 // how long the buoy waits in the water for someone to drift into it
	tossBack   = 1.2
	tossGrab   = 1.3
	tossGripe  = 3.0 // who was hit by mistake holds the buoy for as long as the complaint lasts
	bonkReach  = 0.9
	decoys     = 2
	gripeLines = 3   // lines gripe-<decoy>, in web/src/lines.json
	tossAway   = 101 // what the launcher shows while the buoy is out
	seaNear    = -4.6
	seaLane    = 1.25
	seaWest    = 11.5
	seaEast    = 24.5
	lifeBuoyID = "life-buoy"
	afloatID   = "afloat-"
	tossShort  = "short"
	tossLong   = "long"
	tossMissed = "wide"
)

type tossStage int

const (
	tossReady tossStage = iota
	tossCharging
	tossFlying
	tossFloating
	tossReturning
)

// Floater is a doll to save or somebody who was minding their own business: Decoy is 0 for a doll.
type Floater struct {
	Decoy int
	X, Z  float64
	Speed float64
	Turn  float64 // seconds to the next change of mind
	Lit   float64
}

type Rescue struct {
	Afloat []Floater
	Saved  int
	Want   int
	Light  int // who holds the searchlight
	Yaw    float64
	Stage  tossStage
	Who    int
	For    float64 // seconds charging, or left in the other stages
	X, Z   float64 // where the buoy lands
}

// rescue spreads the dolls and the others, each in its own lane, so that nobody hides behind anybody.
func (d *draw) rescue() {
	t := &d.toys.Rescue
	t.Want = 1 + (d.people+1)/2
	lanes := d.r.Perm(t.Want + decoys)
	looks := d.r.Perm(gripeLines)
	for i, lane := range lanes {
		f := Floater{X: seaWest + (seaEast-seaWest)*d.r.Float64(), Z: seaNear - seaLane*float64(lane)}
		if i >= t.Want {
			f.Decoy = 1 + looks[i-t.Want]
		}
		t.Afloat = append(t.Afloat, f)
	}
}

// strength goes up and down while the button is held.
func (r Rescue) strength() float64 {
	t := math.Mod(r.For/tossCharge, 2)
	return math.Min(t, 2-t)
}

func (g *Game) useSearchlight(p *player) {
	t := &g.toys.Rescue
	if g.solvedNote(p, puzzleRescue) {
		return
	}
	if t.Light == p.id {
		t.Light = 0
		return
	}
	if t.Stage == tossCharging && t.Who == p.id {
		return // two hands, one job each
	}
	t.Light, t.Yaw = p.id, p.yaw
	p.knows[puzzleRescue] = true
	g.done.idle = 0
	g.all(Event{Kind: "beam", Who: p.id, ID: kindSearchlight})
}

func (g *Game) useLauncher(p *player) {
	t := &g.toys.Rescue
	if g.solvedNote(p, puzzleRescue) || t.Stage != tossReady {
		return
	}
	if t.Light == p.id {
		t.Light = 0
	}
	t.Stage, t.Who, t.For = tossCharging, p.id, 0
	p.knows[puzzleRescue] = true
	g.done.idle = 0
}

// toss lets the buoy go.
func (g *Game) toss(p *player) {
	t := &g.toys.Rescue
	if t.Stage != tossCharging || t.Who != p.id {
		return
	}
	far := tossNear + (tossFar-tossNear)*t.strength()
	t.X, t.Z = p.pos.X-math.Sin(p.yaw)*far, p.pos.Z-math.Cos(p.yaw)*far
	t.Stage, t.For = tossFlying, tossFlight
	g.all(Event{Kind: "toss", Who: p.id, F: p.pos.F, X: round2(t.X), Z: round2(t.Z)})
}

func (g *Game) tickRescue(dt float64) {
	t := &g.toys.Rescue
	if len(t.Afloat) == 0 || g.done.done[puzzleRescue] {
		return
	}
	for i := range t.Afloat {
		g.float(&t.Afloat[i], dt)
	}
	if p := g.player(t.Light); t.Light != 0 && (p == nil || !p.free() || !g.near(p, kindSearchlight)) {
		t.Light = 0
	} else if p != nil {
		t.Yaw = p.yaw
	}
	g.sweep(dt)
	if t.Stage == tossReady {
		return
	}
	if t.Stage == tossCharging {
		if p := g.player(t.Who); p == nil || !p.free() || !g.near(p, kindLauncher) {
			t.Stage, t.For = tossReady, 0
			return
		}
		if t.For += dt; t.For >= tossTired {
			g.toss(g.player(t.Who))
		}
		return
	}
	if t.For -= dt; t.Stage == tossFloating && g.catch(false) {
		return
	}
	if t.For > 0 {
		return
	}
	switch t.Stage {
	case tossFlying:
		if t.Z > -0.4 {
			g.bonk()
			t.Stage, t.For = tossReturning, tossBack
			return
		}
		if t.Stage, t.For = tossFloating, tossFloat; !g.catch(true) {
			g.all(Event{Kind: "plunk", X: round2(t.X), Z: round2(t.Z), ID: g.missedBy()})
		}
	case tossFloating:
		t.Stage, t.For = tossReturning, tossBack
	case tossReturning:
		t.Stage, t.For, t.Who = tossReady, 0, 0
	}
}

// float takes a floater along its lane.
func (g *Game) float(f *Floater, dt float64) {
	if f.Turn -= dt; f.Turn <= 0 {
		f.Turn = 3 + 5*g.rng.Float64()
		f.Speed = (0.35 + 0.4*g.rng.Float64()) * float64(2*g.rng.IntN(2)-1)
	}
	f.X += f.Speed * dt
	if f.X < seaWest || f.X > seaEast {
		f.X = math.Max(seaWest, math.Min(seaEast, f.X))
		f.Speed = -f.Speed
	}
}

// sweep lights whoever is inside the beam.
func (g *Game) sweep(dt float64) {
	t := &g.toys.Rescue
	lamp := g.objects[kindSearchlight].pos()
	for i := range t.Afloat {
		f := &t.Afloat[i]
		f.Lit = math.Max(0, f.Lit-dt)
		if t.Light != 0 && math.Abs(turned(t.Yaw, heading(lamp, Vec{f.X, f.Z, lamp.F}))) <= beamHalf {
			f.Lit = afterglow
		}
	}
}

// catch gives the buoy to the nearest floater, wanted or not.
func (g *Game) catch(first bool) bool {
	t := &g.toys.Rescue
	best, d := -1, tossGrab
	for i, f := range t.Afloat {
		if !first && f.Decoy != 0 {
			continue // only the ones who need it swim to it
		}
		if far := math.Hypot(f.X-t.X, f.Z-t.Z); far <= d {
			best, d = i, far
		}
	}
	if best < 0 {
		return false
	}
	thrower := g.player(t.Who)
	f := t.Afloat[best]
	t.X, t.Z = f.X, f.Z
	if f.Decoy != 0 {
		t.Stage, t.For = tossReturning, tossGripe
		if thrower != nil {
			thrower.mess++
		}
		g.all(Event{Kind: "gripe", Who: t.Who, Turn: f.Decoy, X: round2(f.X), Z: round2(f.Z)})
		return true
	}
	t.Saved++
	t.Stage, t.For = tossReturning, tossBack
	t.Afloat = append(t.Afloat[:best:best], t.Afloat[best+1:]...)
	g.all(Event{Kind: "rescued", Who: t.Who, Turn: t.Saved, X: round2(f.X), Z: round2(f.Z)})
	if t.Saved < t.Want {
		g.news()
		return true
	}
	actors := []*player{}
	for _, id := range []int{t.Who, t.Light} {
		if p := g.player(id); p != nil {
			actors = append(actors, p)
		}
	}
	if len(actors) == 0 {
		actors = g.players[:1]
	}
	g.solve(puzzleRescue, actors...)
	return true
}

// missedBy compares the throw with the doll in the light that was closest to it.
func (g *Game) missedBy() string {
	t := &g.toys.Rescue
	from := g.objects[kindLauncher].pos()
	threw, best, far := math.Hypot(t.X-from.X, t.Z-from.Z), 25*math.Pi/180, 0.0
	for _, f := range t.Afloat {
		at := Vec{f.X, f.Z, from.F}
		if off := math.Abs(turned(heading(from, Vec{t.X, t.Z, from.F}), heading(from, at))); f.Decoy == 0 && f.Lit > 0 && off < best {
			best, far = off, flat(from, at)
		}
	}
	switch {
	case far == 0:
		return ""
	case threw < far-tossGrab:
		return tossShort
	case threw > far+tossGrab:
		return tossLong
	}
	return tossMissed
}

// bonk is what happens when the buoy never leaves the ship.
func (g *Game) bonk() {
	t := &g.toys.Rescue
	at := Vec{t.X, t.Z, g.objects[kindLauncher].F}
	hit := 0
	for _, p := range g.players {
		if p.free() && p.id != t.Who && dist(p.pos, at) <= bonkReach {
			hit = p.id
			if thrower := g.player(t.Who); thrower != nil {
				thrower.tricks++
			}
			break
		}
	}
	g.all(Event{Kind: "bonk", Who: hit, F: at.F, X: round2(at.X), Z: round2(at.Z)})
	if k := &g.killer; k.state == walking && dist(k.pos, at) <= bonkReach {
		g.topple(g.player(t.Who))
	}
}

// rescueThings is what everyone sees of the rescue. A floater out of the light stays a secret.
func (g *Game) rescueThings() []ThingState {
	t := &g.toys.Rescue
	if len(t.Afloat) == 0 || g.done.done[puzzleRescue] {
		return nil
	}
	list := []ThingState{{ID: kindSearchlight, F: g.objects[kindSearchlight].F, Yaw: round2(t.Yaw), N: t.Light}}
	launcher := ThingState{ID: kindLauncher}
	switch t.Stage {
	case tossReady:
	case tossCharging:
		launcher.N = 1 + int(99*t.strength())
	default:
		launcher.N = tossAway
		list = append(list, ThingState{ID: lifeBuoyID, X: round2(t.X), Z: round2(t.Z), N: int(t.Stage)})
	}
	list = append(list, launcher)
	for i, f := range t.Afloat {
		if f.Lit > 0 {
			list = append(list, ThingState{ID: afloatID + strconv.Itoa(i), X: round2(f.X), Z: round2(f.Z), N: f.Decoy})
		}
	}
	return list
}
