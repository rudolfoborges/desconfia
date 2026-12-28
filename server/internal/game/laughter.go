package game

import (
	"fmt"
	"math"
)

// The laughing gas: the generator of the hospital has always run on laughter. Everybody stands around it and laughs at the same
// time, looking at somebody's face, until the needle gets to the end. When one person gets serious, it goes down. At each mark
// it lets out some gas, and the voices get thinner. Whoever has no microphone laughs with the button.

const (
	puzzleLaughter = "laughter"

	laughMarks  = 3
	laughFill   = 7.0 // seconds for each mark, with everybody laughing
	laughDrain  = 1.2 // how much more a serious face weighs than a laughing one
	laughVoice  = 1.0 // seconds that a noise in the microphone lasts
	laughButton = 0.6 // and a press of the button
	laughFace   = 6.0 // meters
	laughEyes   = 0.75
	laughStill  = 2.5 // seconds until the machine points at whoever is serious
	laughPoint  = 6.0
)

const kindLaughMeter = "laugh-meter"

// laughRoom is around the machine.
var laughRoom = Area{19.6, 0.5, 29, 7.7}

func laughObjects() []Object {
	return []Object{place(-1, kindLaughMeter, kindLaughMeter, "o medidor de riso", 24.2, 1.2, 4.95)}
}

// Laughter is where the needle is, from zero to the last mark.
type Laughter struct {
	On     bool
	Needle float64
	Mark   int
	Best   int             // the most people laughing at the same time
	Until  map[int]float64 // for how long each person is still laughing
	Grave  map[int]float64 // and for how long they have been serious
	Point  float64
	Crew   map[int]bool
}

func (d *draw) laughter() { d.toys.Laughter.On = true }

func (g *Game) atGenerator(p *player) bool {
	return p.free() && p.pos.F == -1 && laughRoom.holds(p.pos)
}

// useLaughMeter is the button: ha, ha, ha.
func (g *Game) useLaughMeter(p *player) {
	switch {
	case g.solvedNote(p, puzzleLaughter):
	case !g.canSolve(puzzleLaughter):
		g.note(p, "laugh-early", "")
	default:
		g.laugh(p, laughButton)
	}
}

func (g *Game) laugh(p *player, lasts float64) {
	t := &g.toys.Laughter
	if !t.On || g.done.done[puzzleLaughter] || !g.canSolve(puzzleLaughter) || g.killer.state != resting || !g.atGenerator(p) {
		return
	}
	p.knows[puzzleLaughter] = true
	t.Crew[p.id] = true
	t.Until[p.id] = math.Max(t.Until[p.id], lasts)
	g.done.idle = 0
}

// facing tells if this person is looking at the face of somebody who is in this too. Nobody laughs alone.
func (g *Game) facing(p *player) bool {
	for _, q := range g.players {
		if d := flat(p.pos, q.pos); q != p && g.atGenerator(q) && d <= laughFace && d > 0.2 && off(p, q.pos) <= laughEyes {
			return true
		}
	}
	return false
}

func (g *Game) tickLaughter(dt float64) {
	t := &g.toys.Laughter
	if !t.On || g.done.done[puzzleLaughter] || !g.canSolve(puzzleLaughter) || g.killer.state != resting {
		return
	}
	for id := range t.Until {
		if t.Until[id] -= dt; t.Until[id] <= 0 {
			delete(t.Until, id)
		}
	}
	t.Point = math.Max(0, t.Point-dt)
	here, happy := 0, 0
	var grave *player
	for _, p := range g.players {
		if !g.atGenerator(p) {
			delete(t.Grave, p.id)
			continue
		}
		here++
		if t.Until[p.id] > 0 && g.facing(p) {
			happy++
			t.Grave[p.id] = 0
			continue
		}
		if t.Grave[p.id] += dt; t.Grave[p.id] > laughStill && (grave == nil || t.Grave[p.id] > t.Grave[grave.id]) {
			grave = p
		}
	}
	if here < MinPlayers {
		happy = 0
	}
	t.Best = max(t.Best, happy)
	part := float64(happy) / math.Max(1, float64(here))
	t.Needle += (part - (1-part)*laughDrain) * dt / laughFill
	t.Needle = math.Max(float64(t.Mark), t.Needle)
	if happy > 0 && grave != nil && t.Point == 0 {
		t.Point = laughPoint
		g.all(Event{Kind: "laugh-grave", Who: grave.id, F: grave.pos.F, X: round2(grave.pos.X), Z: round2(grave.pos.Z)})
	}
	if t.Needle < float64(t.Mark+1) {
		return
	}
	t.Mark++
	at := g.objects[kindLaughMeter]
	g.all(Event{Kind: "laugh-mark", Turn: t.Mark, F: at.F, X: at.X, Z: at.Z})
	if t.Mark < laughMarks {
		g.news()
		return
	}
	by := g.someone(0)
	for _, p := range g.players {
		if t.Until[p.id] > 0 {
			by = p
			break
		}
	}
	g.solve(puzzleLaughter, g.team(by, t.Crew)...)
}

// laughThings has the needle and who is laughing.
func (g *Game) laughThings() []ThingState {
	t := &g.toys.Laughter
	if !t.On {
		return nil
	}
	list := []ThingState{{ID: kindLaughMeter, X: round2(t.Needle), N: t.Mark}}
	if g.done.done[puzzleLaughter] {
		return list
	}
	for _, p := range g.players {
		if t.Until[p.id] > 0 {
			n := 1
			if g.facing(p) {
				n = 2
			}
			list = append(list, ThingState{ID: fmt.Sprintf("laughing-%d", p.id), N: n})
		}
	}
	return list
}
