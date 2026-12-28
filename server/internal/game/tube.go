package game

import (
	"fmt"
	"math"
	"slices"
)

// The tube mail: a capsule with the key of the closed ward runs along the walls of two floors. At each junction it goes
// straight on, unless somebody holds the switch at that very moment, and whether it should depends on its colour. The plate of
// the junction says which colours turn there. A capsule that takes the wrong way out hits whoever is under it.

const (
	puzzleTube = "tube"

	tubeSpeed  = 1.8 // meters per second: slower than somebody walking, so whoever runs along gets there first
	tubeDelay  = 2.0 // seconds between the button and the capsule leaving
	tubeGap    = 7.0 // and between two capsules
	tubeFlip   = 1.5 // for how long a switch stays turned
	tubeColors = 4
	tubeNeed   = 3
	tubeCrowd  = 4   // with this many people, two capsules at the same time
	tubeHit    = 1.5 // meters
	tubeJammed = 3   // whoever turns the switch at the wrong time this often does not get to touch it any more
	story      = 3.4 // meters between two floors, as in the browser
)

const (
	kindTubeStation = "tube-station"
	kindTubeSwitch  = "tube-switch"
	kindTubeBend    = "tube-bend"
)

// bend is a corner of the pipe. The ones with a junction have its number, counted from one.
type bend struct {
	f, junction int
	x, y, z     float64
}

// tubeHigh is over the plates of the doors, and under the ceiling.
const tubeHigh = 2.9

var tubeWay = []bend{
	{0, 0, 7.3, 1.3, 0.22}, {0, 0, 7.3, tubeHigh, 0.22}, {0, 0, 8.3, tubeHigh, 0.22}, {0, 0, 8.3, tubeHigh, 5.62},
	{0, 1, 14.6, tubeHigh, 5.62}, {0, 0, 22.6, tubeHigh, 5.62}, {0, 2, 22.6, tubeHigh, 7.78}, {0, 0, 26, tubeHigh, 7.78},
	{1, 0, 26, tubeHigh, 7.78}, {1, 3, 21.5, tubeHigh, 7.78}, {1, 0, 17.35, tubeHigh, 7.78}, {1, 0, 17.35, tubeHigh, 5.62},
	{1, 0, 8.95, tubeHigh, 5.62}, {1, 4, 8.95, tubeHigh, 8.16}, {1, 0, 8.95, tubeHigh, 10.9}, {1, 0, 9.72, tubeHigh, 10.9},
}

const junctions = 4

// tubeAt is how far along the pipe each bend is.
var tubeAt = func() []float64 {
	at := make([]float64, len(tubeWay))
	for i := 1; i < len(tubeWay); i++ {
		a, b := tubeWay[i-1], tubeWay[i]
		at[i] = at[i-1] + math.Hypot(math.Hypot(b.x-a.x, b.z-a.z), b.y-a.y+story*float64(b.f-a.f))
	}
	return at
}()

var tubeLong = tubeAt[len(tubeAt)-1]

// junctionAt is how far along the pipe a junction is, counted from zero.
func junctionAt(n int) float64 {
	return tubeAt[slices.IndexFunc(tubeWay, func(b bend) bool { return b.junction == n+1 })]
}

// tubeObjects is the pipe as the browser draws it, with the switches under the junctions.
func tubeObjects() []Object {
	first := tubeWay[0]
	list := []Object{place(first.f, kindTubeStation, kindTubeStation, "o correio de tubo", first.x, first.y, first.z)}
	for i, b := range tubeWay {
		list = append(list, place(b.f, fmt.Sprintf("tube-bend-%02d", i), kindTubeBend, "o cano", b.x, b.y, b.z))
		if b.junction > 0 {
			list = append(list, place(b.f, switchID(b.junction-1), kindTubeSwitch, fmt.Sprintf("o desvio %d", b.junction), b.x, 1.35, b.z))
		}
	}
	return list
}

func switchID(n int) string { return fmt.Sprintf("tube-switch-%d", n) }

// Capsule is one on the way. A negative At is the time until it leaves.
type Capsule struct {
	No    int // tells them apart on the screen
	Color int
	At    float64
	By    int
}

// Tube is the mail. Turns has the colours that turn at each junction, one bit for each.
type Tube struct {
	On    bool
	Turns []int
	Flip  []float64
	Last  []int // who turned each switch last
	Out   []Capsule
	Next  int // the colour of the next one
	Sent  int
	Wait  float64
	Got   int
	Need  int
	Blame map[int]int
	Crew  map[int]bool
}

func (d *draw) tube() {
	t := &d.toys.Tube
	t.On, t.Need, t.Next = true, tubeNeed, d.r.IntN(tubeColors)
	t.Turns, t.Flip, t.Last = make([]int, junctions), make([]float64, junctions), make([]int, junctions)
	// Each colour turns at two of the four junctions, and each junction turns two of the four colours.
	colors, order := d.r.Perm(tubeColors), d.r.Perm(junctions)
	for i, j := range order {
		t.Turns[j] = 1<<colors[i] | 1<<colors[(i+1)%tubeColors]
	}
}

func (g *Game) tubeRoom() int {
	if g.Connected() >= tubeCrowd {
		return 2
	}
	return 1
}

// useStation sends a capsule.
func (g *Game) useStation(p *player) {
	t := &g.toys.Tube
	switch {
	case g.solvedNote(p, puzzleTube):
		return
	case g.killer.state != resting:
		g.note(p, "tube-dark", "")
		return
	case len(t.Out) >= g.tubeRoom() || t.Wait > 0:
		g.note(p, "tube-busy", "")
		return
	}
	p.knows[puzzleTube] = true
	g.done.idle = 0
	t.Sent++
	t.Out = append(t.Out, Capsule{No: t.Sent % 10, Color: t.Next, At: -tubeDelay * tubeSpeed, By: p.id})
	t.Crew[p.id] = true
	t.Wait = tubeGap
	at := g.objects[kindTubeStation]
	g.all(Event{Kind: "tube-sent", Who: p.id, Turn: t.Next, F: at.F, X: at.X, Z: at.Z})
	t.Next = (t.Next + 1 + g.rng.IntN(tubeColors-1)) % tubeColors
}

func (g *Game) useSwitch(p *player, id string) {
	t := &g.toys.Tube
	n := int(id[len(id)-1] - '0')
	switch {
	case g.solvedNote(p, puzzleTube):
		return
	case t.Blame[p.id] >= tubeJammed && g.Connected() > MinPlayers:
		g.note(p, "tube-jammed", "")
		return
	}
	p.knows[puzzleTube] = true
	g.done.idle = 0
	t.Flip[n], t.Last[n] = tubeFlip, p.id
	at := g.objects[id]
	g.all(Event{Kind: "tube-flip", Who: p.id, ID: id, F: at.F, X: at.X, Z: at.Z})
}

func (g *Game) tickTube(dt float64) {
	t := &g.toys.Tube
	if !t.On || g.done.done[puzzleTube] {
		return
	}
	for i := range t.Flip {
		t.Flip[i] = math.Max(0, t.Flip[i]-dt)
	}
	if g.killer.state != resting {
		return // the air stops, and the capsules stay where they are
	}
	t.Wait = math.Max(0, t.Wait-dt)
	for i := 0; i < len(t.Out); i++ {
		c := &t.Out[i]
		was := c.At
		c.At += tubeSpeed * dt
		lost := false
		for j := range junctions {
			if at := junctionAt(j); was < at && c.At >= at && !g.sorted(c, j) {
				lost = true
			}
		}
		if lost {
			t.Out = slices.Delete(t.Out, i, i+1)
			i--
			continue
		}
		if c.At < tubeLong {
			continue
		}
		t.Got++
		by := g.player(c.By)
		if by == nil {
			by = g.players[0]
		}
		last := tubeWay[len(tubeWay)-1]
		g.all(Event{Kind: "tube-in", Who: by.id, Turn: t.Got, F: last.f, X: last.x, Z: last.z})
		t.Out = slices.Delete(t.Out, i, i+1)
		i--
		if t.Got >= t.Need {
			t.Out = nil
			g.solve(puzzleTube, g.team(by, t.Crew)...)
			return
		}
		g.news()
	}
}

// sorted is a capsule going through a junction. If it takes the wrong way, it comes out right there.
func (g *Game) sorted(c *Capsule, j int) bool {
	t := &g.toys.Tube
	turned, should := t.Flip[j] > 0, t.Turns[j]&(1<<c.Color) != 0
	by := g.player(t.Last[j])
	if turned == should {
		if turned {
			t.Flip[j] = 0
			if by != nil {
				t.Crew[by.id] = true
			}
		}
		return true
	}
	if turned && by != nil {
		t.Blame[by.id]++
		by.mess++
	}
	at := g.objects[switchID(j)]
	e := Event{Kind: "tube-pop", ID: switchID(j), Turn: c.Color, F: at.F, X: at.X, Z: at.Z}
	near := tubeHit
	for _, p := range g.players {
		if d := dist(p.pos, at.pos()); p.free() && d < near {
			near, e.Who = d, p.id
		}
	}
	g.all(e)
	return false
}

// tubeThings has the capsules, by how far along they are, and the switches, with the colours that turn there.
func (g *Game) tubeThings() []ThingState {
	t := &g.toys.Tube
	if !t.On {
		return nil
	}
	list := []ThingState{{ID: kindTubeStation, N: t.Next}}
	for i := range junctions {
		n := t.Turns[i] << 1
		if t.Flip[i] > 0 {
			n |= 1
		}
		list = append(list, ThingState{ID: switchID(i), N: n})
	}
	for _, c := range t.Out {
		list = append(list, ThingState{ID: fmt.Sprintf("capsule-%d", c.No), X: round2(c.At), N: c.Color})
	}
	return list
}
