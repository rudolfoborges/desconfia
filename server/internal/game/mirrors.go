package game

import (
	"fmt"
	"math"
	"strings"
)

// The mirrors: the wire of the stage burned, and the only light left is in the engine room. People hold silver trays and
// turn their bodies, and the beam goes from one to the next until it leaves through the hatch under the stage.
// Each tray polishes the light, so it has to pass through enough of them. Whoever looks into it drops the tray.

const (
	puzzleMirrors = "mirrors"

	trayPrefix  = "silver-"
	mirrorTrays = 4
	beamReach   = 20.0
	beamCatch   = 0.6 // meters from the middle of the beam to whoever holds the tray
	beamSkip    = 0.5 // the beam does not catch who is sending it
	beamHold    = 1.5 // seconds on the hatch
	beamCool    = 0.6 // how much slower the hatch loses the light
	glareWidth  = 28 * math.Pi / 180
	glareTime   = 0.7 // seconds looking into the light
	glareRest   = 3.0
	weakTell    = 6.0
)

type Mirrors struct {
	Need  int
	Rays  []Ray
	Heat  float64 // seconds of light on the hatch
	Glare map[int]float64
	Weak  float64 // seconds until it can say again that the light is weak
}

// Ray is a stretch of the beam, seen from above.
type Ray struct {
	X, Z, Yaw, Far float64
	By             int // who sends it; 0 is the lamp
}

func (d *draw) mirrors(next func() Object) {
	d.toys.Mirrors.Need = 2
	if d.people >= 4 {
		d.toys.Mirrors.Need = 3
	}
	for i := range mirrorTrays {
		d.thing(next(), fmt.Sprintf("%s%d", trayPrefix, i+1), kindItem, "a bandeja de prata")
	}
}

// traysNeeded goes down with the group: a few people can't hold three trays, and one of them may be the saboteur.
func (g *Game) traysNeeded() int {
	if g.Connected() < saboteurFrom {
		return min(g.toys.Mirrors.Need, MinPlayers)
	}
	return g.toys.Mirrors.Need
}

func ahead(at Vec, yaw, far float64) Vec {
	return Vec{at.X - math.Sin(yaw)*far, at.Z - math.Cos(yaw)*far, at.F}
}

// opening is how far somebody at a point sees in a direction, up to max.
func (h House) opening(at Vec, yaw, max float64) float64 {
	end := ahead(at, yaw, max)
	for _, b := range h.Boxes {
		if b.F != at.F || !b.tall() {
			continue
		}
		if t, ok := segmentEnters(at, end, b); ok {
			max = math.Min(max, t*max)
			end = ahead(at, yaw, max)
		}
	}
	return max
}

func (g *Game) tickMirrors(dt float64) {
	t := &g.toys.Mirrors
	if t.Need == 0 || g.done.done[puzzleMirrors] || !g.canSolve(puzzleMirrors) || g.killer.state != resting {
		t.Rays = nil
		return
	}
	t.Weak = math.Max(0, t.Weak-dt)
	lit, weak, seen := g.shine(dt)
	for id, long := range t.Glare {
		if !seen[id] {
			if long = long - dt*math.Copysign(1, long); math.Abs(long) < dt {
				delete(t.Glare, id)
				continue
			}
			t.Glare[id] = long
		}
	}
	if weak && !lit && t.Weak == 0 {
		t.Weak = weakTell
		for _, r := range t.Rays[1:] {
			g.note(g.player(r.By), "mirrors-weak", "")
		}
	}
	if !lit {
		t.Heat = math.Max(0, t.Heat-beamCool*dt)
		return
	}
	if t.Heat += dt; t.Heat < beamHold {
		return
	}
	var actors []*player
	for _, r := range t.Rays[1:] {
		actors = append(actors, g.player(r.By))
	}
	g.solve(puzzleMirrors, actors...)
	t.Rays = nil
}

// shine follows the light from the lamp, person by person. weak is the light that got to the hatch too early, and seen
// are the ones it is blinding.
func (g *Game) shine(dt float64) (lit, weak bool, seen map[int]bool) {
	t := &g.toys.Mirrors
	lamp, hatch := g.objects[kindLamp], g.objects[kindHatch].pos()
	at, yaw, by := lamp.pos(), lampYaw, 0
	used := map[int]bool{}
	seen = map[int]bool{}
	t.Rays = t.Rays[:0]
	for {
		far := g.house.opening(at, yaw, beamReach)
		dx, dz := -math.Sin(yaw), -math.Cos(yaw)
		// on says how far along the beam a point is, if the beam touches it.
		on := func(p Vec, wide float64) (float64, bool) {
			along := (p.X-at.X)*dx + (p.Z-at.Z)*dz
			off := math.Abs((p.X-at.X)*dz - (p.Z-at.Z)*dx)
			return along, p.F == at.F && off <= wide && along > beamSkip && along <= far
		}
		var next *player
		stop := far
		for _, p := range g.players {
			if !p.free() || used[p.id] {
				continue
			}
			if along, ok := on(p.pos, beamCatch); ok && along < stop {
				next, stop = p, along
			}
		}
		if along, ok := on(hatch, beamCatch); ok && along < stop {
			if lit = len(used) >= g.traysNeeded(); lit {
				next, stop = nil, along
			}
			weak = weak || !lit && by != 0
		}
		t.Rays = append(t.Rays, Ray{at.X, at.Z, yaw, stop, by})
		if next == nil {
			return lit, weak, seen
		}
		used[next.id] = true
		if math.Abs(turned(next.yaw, yaw+math.Pi)) < glareWidth {
			g.dazzle(next, by, dt)
			seen[next.id] = true
			return false, weak, seen
		}
		if !strings.HasPrefix(next.item, trayPrefix) {
			return false, weak, seen
		}
		next.knows[puzzleMirrors] = true
		at, yaw, by = next.pos, next.yaw, next.id
	}
}

// dazzle is somebody with the light in the eyes. It takes a moment to hurt, and then it gives a break.
func (g *Game) dazzle(p *player, by int, dt float64) {
	t := &g.toys.Mirrors
	was := t.Glare[p.id]
	if was < 0 {
		t.Glare[p.id] = math.Min(0, was+dt)
		return
	}
	if t.Glare[p.id] = was + dt; t.Glare[p.id] < glareTime {
		return
	}
	t.Glare[p.id] = -glareRest
	p.mess++
	if other := g.player(by); other != nil {
		other.tricks++
	}
	if strings.HasPrefix(p.item, trayPrefix) {
		g.dropItem(p)
	}
	g.all(Event{Kind: "dazzle", Who: p.id, ID: kindLamp})
}

func (g *Game) mirrorThings() []ThingState {
	t := &g.toys.Mirrors
	if t.Need == 0 {
		return nil
	}
	if g.done.done[puzzleMirrors] {
		return []ThingState{{ID: kindHatch, N: 100}}
	}
	if len(t.Rays) == 0 {
		return nil
	}
	list := []ThingState{{ID: kindHatch, N: int(99 * t.Heat / beamHold)}}
	for i, r := range t.Rays {
		list = append(list, ThingState{ID: fmt.Sprintf("beam-%d", i), F: g.objects[kindLamp].F, X: round2(r.X), Z: round2(r.Z), Yaw: round2(math.Remainder(r.Yaw, 2*math.Pi)), N: int(100 * r.Far)})
	}
	return list
}
