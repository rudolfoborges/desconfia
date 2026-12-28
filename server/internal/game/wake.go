package game

import (
	"math"
	"slices"
)

// The wake-up call: only whoever is at the key board sees which godparent has to wake up now. The others run to knock
// on the right door before they turn over and go back to sleep.

const (
	puzzleWake = "wake-up"
	wakePace   = 2.6 // metres per second that the time of each call expects from a runner
	wakeExtra  = 7.0 // seconds to hear it, understand it and get going
)

type Wake struct {
	Room  string // the current door, or empty
	Left  float64
	Count int
	Need  int
}

func (d *draw) wake() { d.toys.Wake.Need = 3 + d.people/2 }

func (g *Game) useKeys(p *player) {
	if !g.solvedNote(p, puzzleWake) {
		g.open(p, kindKeys, Open{})
		if g.toys.Wake.Room == "" {
			g.nextCall()
		}
		g.showCall()
	}
}

func (g *Game) nextCall() {
	t := &g.toys.Wake
	var doors []Object
	for _, o := range g.house.Objects {
		if o.Kind == kindGuest && o.ID != t.Room {
			doors = append(doors, o)
		}
	}
	door := pick(g.rng, doors)
	far, best := g.walks.from(door.pos()), math.Inf(1)
	for _, p := range g.players {
		if p.free() && p.panel != kindKeys {
			best = math.Min(best, to(far, p.pos))
		}
	}
	if math.IsInf(best, 1) {
		best = 40
	}
	t.Room, t.Left = door.ID, wakeExtra+best/wakePace
}

func (g *Game) showCall() {
	t := &g.toys.Wake
	g.show(kindKeys, Show{Kind: kindKeys, Nums: []int{roomNumber(t.Room), int(math.Ceil(t.Left)), t.Count, t.Need}})
}

func (g *Game) waitCall(dt float64) {
	t := &g.toys.Wake
	if t.Room == "" || g.done.done[puzzleWake] {
		return
	}
	if t.Left -= dt; t.Left > 0 {
		return
	}
	t.Count = max(0, t.Count-1)
	g.all(Event{Kind: "snore", ID: t.Room})
	g.nextCall()
	g.showCall()
	g.all(g.progress())
}

func (g *Game) wakeUp(p *player, id string) {
	t := &g.toys.Wake
	switch {
	case g.at(kindKeys) == nil:
		g.all(Event{Kind: "knock", Who: p.id, ID: id})
		g.note(p, "wake-up-no-board", "")
		return
	case id != t.Room:
		p.mess++
		g.all(Event{Kind: "wrong-room", Who: p.id, ID: id})
		return
	}
	t.Count++
	p.knows[puzzleWake] = true
	g.all(Event{Kind: "awake", Who: p.id, ID: id})
	if t.Count < t.Need {
		g.nextCall()
		g.showCall()
		g.news()
		return
	}
	reader := g.at(kindKeys)
	t.Room = ""
	actors := []*player{p}
	if !slices.Contains(actors, reader) {
		actors = append(actors, reader)
	}
	g.solve(puzzleWake, actors...)
}
