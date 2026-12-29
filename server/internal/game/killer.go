package game

import (
	"fmt"
	"math"
)

const (
	killerSpeed = 2.4
	killerTurn  = 4.0 // radians per second: he turns his body, he does not show up already turned
	killerSight = 7.0
	killerAngle = 110 * math.Pi / 180
	killerTouch = 1.2 // this close he notices people even behind his back
	gloating    = 1.8 // while he celebrates whoever he caught, he sees nobody else
	allLocked   = 120 // seconds the clock loses when everybody is locked up
	lastChance  = 30
)

// How many lines there are of each kind. The text and the voice are in web/src/lines.json.
const (
	mutterLines = 8
	tripLines   = 4
	caughtLines = 3
)

// The noise from where he will come, in seconds before he does.
var cues = []float64{6, 2.5}

type killerState int

const (
	resting killerState = iota
	warning
	walking
)

type killer struct {
	state killerState
	timer float64
	pass  int
	route Route
	cue   int
	pos   Vec
	yaw   float64
	next  int
	trip  int
	fall  float64
	gloat float64
	sea   Queasy
	ail   Illness
	nap   float64 // seconds with his eyes shut, for a sneeze or for real
	detour
}

func (k killer) blind() bool { return k.fall > 0 || k.gloat > 0 || k.nap > 0 || k.sea.busy() }

func (g *Game) say(kind string, count int) {
	g.all(Event{Kind: "say", ID: fmt.Sprintf("%s-%d", kind, g.rng.IntN(count))})
}

// drawRoute draws the way he comes in. It never repeats the last one, and prefers a level with people on it.
func (g *Game) drawRoute() Route {
	var any, near []Route
	for _, r := range g.scenario.routes {
		if r.ID == g.killer.route.ID || r.Needs != "" && !g.done.open[r.Needs] {
			continue
		}
		any = append(any, r)
		if g.meets(r) {
			near = append(near, r)
		}
	}
	if len(near) > 0 {
		any = near
	}
	return any[g.rng.IntN(len(any))]
}

func (g *Game) meets(r Route) bool {
	for _, p := range g.players {
		for _, v := range r.Path {
			if p.free() && p.pos.F == v.F {
				return true
			}
		}
	}
	return false
}

func (g *Game) moveKiller(dt float64) {
	k := &g.killer
	switch k.state {
	case resting:
		if g.quarantined() {
			return // he is not going anywhere near that
		}
		if k.timer -= dt; k.timer <= 0 {
			k.route = g.drawRoute()
			k.state, k.timer, k.cue = warning, g.cfg.Warning, 0
			k.pass++
			g.drawHides()
			g.blowOut()
			g.cutLift()
			g.all(Event{Kind: "dark"})
		}
	case warning:
		k.timer -= dt
		if k.cue < len(cues) && k.timer <= cues[k.cue] {
			k.cue++
			at := k.route.Path[0]
			g.all(Event{Kind: "cue", ID: k.route.ID, F: at.F, X: at.X, Z: at.Z})
		}
		if k.timer <= 0 {
			g.enterKiller()
		}
	case walking:
		if k.fall > 0 {
			k.fall -= dt
			return
		}
		if k.gloat > 0 {
			k.gloat -= dt
			return
		}
		if g.tilting() && !k.sea.busy() {
			k.sea = Queasy{Adrift: true, Home: k.pos}
		}
		if k.sea.busy() {
			if g.stagger(dt); k.state == walking {
				g.slipKiller()
			}
			return
		}
		if g.ache(dt) {
			return
		}
		switch {
		case k.listen > 0:
			k.listen -= dt
		case k.detour.active():
			g.stepDetour(dt)
		default:
			g.stepKiller(dt)
		}
		if k.state == walking && !g.slipKiller() {
			g.look(dt)
		}
	}
}

func (g *Game) enterKiller() {
	k := &g.killer
	path := k.route.Path
	k.state, k.pos, k.next, k.fall, k.gloat, k.sea, k.ail, k.nap, k.detour = walking, path[0], 1, 0, 0, Queasy{}, Illness{}, 0, detour{}
	k.yaw = heading(path[0], path[1])
	k.trip = 2 + g.rng.IntN(len(path)-4)
	k.timer = 3
	g.undress()
	for _, p := range g.players {
		p.hidNow, p.loose = false, p.connected && p.closet == ""
	}
	g.all(Event{Kind: "enter", ID: k.route.ID})
}

func heading(from, to Vec) float64 { return math.Atan2(-(to.X - from.X), -(to.Z - from.Z)) }

// turned is how far one angle is from another, by the shorter side.
func turned(from, to float64) float64 { return math.Remainder(to-from, 2*math.Pi) }

func (g *Game) stepKiller(dt float64) {
	k := &g.killer
	path := k.route.Path
	if k.timer -= dt; k.timer <= 0 {
		k.timer = 6 + 3*g.rng.Float64()
		g.mutter()
	}
	step := k.speed() * dt
	for step > 0 {
		if step = g.walkKiller(path[k.next], step, dt); step == 0 {
			return
		}
		k.next++
		if k.next == len(path) {
			g.endPass()
			return
		}
		if k.next == k.trip {
			k.fall = 2.2
			g.all(Event{Kind: "trip"})
			g.say("tumble", tripLines)
			return
		}
	}
}

// notices says whether he notices somebody at p: ahead, within his field of view, or right next to him.
func (k killer) notices(h House, p Vec) bool {
	d := flat(k.pos, p)
	if d > killerSight || !h.sees(k.pos, p) {
		return false
	}
	return d <= killerTouch || math.Abs(turned(k.yaw, heading(k.pos, p))) <= killerAngle/2
}

// look catches whoever he sees at once. One at a time: he stops to celebrate, and the others get a moment.
func (g *Game) look(dt float64) {
	k := &g.killer
	var seen *player
	for _, p := range g.players {
		p.grace = math.Max(0, p.grace-dt)
		if p.hide != "" && p.connected {
			p.hidNow = true
		}
		g.brush(p)
		if p.free() && p.grace == 0 && g.spots(p) && (seen == nil || flat(k.pos, p.pos) < flat(k.pos, seen.pos)) {
			seen = p
		}
	}
	if seen != nil {
		k.yaw = heading(k.pos, seen.pos)
		k.gloat = gloating
		if g.lock(seen); g.crowned(seen) {
			g.say("majesty", majestyLines)
		} else {
			g.say("found", caughtLines)
		}
	} else {
		g.wonder()
	}
	locked := 0
	for _, p := range g.players {
		if p.connected && p.closet != "" {
			locked++
		}
	}
	if locked > 0 && locked == g.Connected() {
		g.left = math.Max(math.Min(g.left, lastChance), g.left-allLocked)
		g.all(Event{Kind: "allLocked"})
		for _, p := range g.players {
			g.unlock(p)
		}
		g.endPass()
	}
}

func (g *Game) endPass() {
	k := &g.killer
	k.state, k.timer, k.fall, k.gloat, k.sea, k.ail, k.nap, k.detour = resting, g.cfg.PassEvery, 0, 0, Queasy{}, Illness{}, 0, detour{}
	brave := g.bravest()
	for _, p := range g.players {
		switch {
		case g.covered(p): // the sheet is worth no points
		case p.hidNow:
			p.hid++
		case p.loose && p.connected:
			p.escaped++
		}
		p.hidNow, p.loose, p.grace = false, false, 0
		g.leaveHide(p)
		if p.closet != "" && p.lockedPass < k.pass {
			g.unlock(p)
			g.all(Event{Kind: "opened", Who: p.id})
		}
	}
	g.all(Event{Kind: "light"})
	g.tidy()
	g.foldSheet(brave) // the last to speak, or the butler would cut his own explanation
	g.sendErrand()
}
