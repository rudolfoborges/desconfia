package game

import "slices"

// The runaway pet: it runs from whoever gets close, always through the same stops. If somebody is already waiting at the
// next one, it freezes between the two and can be caught.

const (
	puzzlePet = "animal"

	petSpeed  = 5.4 // faster than a person running
	petFear   = 2.7 // how close somebody has to be to scare it
	petCorner = 3.2 // how close somebody waiting blocks the way
	petStuck  = 6.0 // seconds it stays frozen
)

type Pet struct {
	Stops []Vec
	At    int
	Pos   Vec
	Yaw   float64
	Path  []Vec
	Next  int
	Stuck float64
	From  int // who last scared it
}

// mood is its face: 0 still, 1 running, 2 cornered.
func (p Pet) mood() int {
	switch {
	case p.Stuck > 0:
		return 2
	case p.Next < len(p.Path):
		return 1
	}
	return 0
}

// pet sets the animal loose at some of the stops.
func (d *draw) pet(label string, stops []Object, n int) {
	next := deal(d.r, stops)
	for range n {
		d.toys.Pet.Stops = append(d.toys.Pet.Stops, next().pos())
	}
	d.toys.Pet.Pos = d.toys.Pet.Stops[0]
	d.thing(Object{F: d.toys.Pet.Pos.F, X: d.toys.Pet.Pos.X, Y: 0.4, Z: d.toys.Pet.Pos.Z}, kindPet, kindPet, label)
}

func (g *Game) layPet() {
	if g.done.done[puzzlePet] {
		delete(g.objects, kindPet)
		return
	}
	o := g.objects[kindPet]
	o.F, o.X, o.Z = g.toys.Pet.Pos.F, g.toys.Pet.Pos.X, g.toys.Pet.Pos.Z
	g.objects[kindPet] = o
}

func (g *Game) runPet(dt float64) {
	t := &g.toys.Pet
	if len(t.Stops) == 0 || g.done.done[puzzlePet] {
		return
	}
	switch {
	case t.Stuck > 0:
		if t.Stuck -= dt; t.Stuck <= 0 {
			g.flee(t.From)
		}
	case t.Next < len(t.Path):
		step := petSpeed * dt
		for step > 0 && t.Next < len(t.Path) {
			goal := t.Path[t.Next]
			d := flat(t.Pos, goal)
			if d > 0.01 {
				t.Yaw = heading(t.Pos, goal)
			}
			if d > step {
				t.Pos = Vec{t.Pos.X + (goal.X-t.Pos.X)/d*step, t.Pos.Z + (goal.Z-t.Pos.Z)/d*step, t.Pos.F}
				step = 0
			} else {
				t.Pos, step = goal, step-d
				t.Next++
			}
		}
		if t.Next == len(t.Path) && g.waiting(t.From) {
			t.Stuck = petStuck
			g.all(Event{Kind: "cornered", F: t.Pos.F, X: t.Pos.X, Z: t.Pos.Z})
		}
	default:
		if who := g.closest(petFear, 0); who != nil {
			g.flee(who.id)
		}
	}
	g.layPet()
}

// closest is the free person nearest to the pet, with no wall between them. except is left out.
func (g *Game) closest(within float64, except int) *player {
	var best *player
	for _, p := range g.players {
		if p.id == except || !p.free() {
			continue
		}
		if d := dist(p.pos, g.toys.Pet.Pos); d <= within && !g.house.crosses(p.pos, g.toys.Pet.Pos, Box.wall) {
			best, within = p, d
		}
	}
	return best
}

func (g *Game) waiting(from int) bool { return g.closest(petCorner, from) != nil }

func (g *Game) flee(who int) {
	t := &g.toys.Pet
	next := (t.At + 1) % len(t.Stops)
	path := g.walks.path(g.walks.from(t.Stops[next]), t.Pos)
	if len(path) == 0 {
		return
	}
	t.At, t.Path, t.Next, t.Stuck, t.From = next, append(slices.Clone(path), t.Stops[next]), 0, 0, who
	g.all(Event{Kind: "yap", Who: who, F: t.Pos.F, X: t.Pos.X, Z: t.Pos.Z})
}

func (g *Game) catchPet(p *player) {
	t := &g.toys.Pet
	if t.Stuck <= 0 {
		g.note(p, "animal-flees", "")
		return
	}
	actors := []*player{p}
	if other := g.player(t.From); other != nil && other != p {
		actors = append(actors, other)
	} else if other := g.closest(petCorner+1, p.id); other != nil {
		actors = append(actors, other)
	}
	t.Stuck, t.Path, t.Next = 0, nil, 0
	g.solve(puzzlePet, actors...)
	g.layPet()
}
