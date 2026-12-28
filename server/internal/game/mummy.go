package game

import (
	"cmp"
	"fmt"
	"math"
	"slices"
)

// The mummy: the bandages of the oldest patient went around the columns of the operating room, one over the other. Each end
// is held by one person, who walks around a column the opposite way to take a turn off. Only the turn on top comes off, so the
// colours have to take turns. The wrong way tightens it, and whoever holds the end stays tied to the column for a while. An end
// that nobody holds winds itself up again.

const (
	puzzleMummy = "mummy"

	pillarHalf   = 0.2
	bandageReach = 2.3  // meters from the column that still count as walking around it
	bandageFull  = 0.92 // of a full circle
	bandageTurns = 3    // for each end
	bandageLoose = 8.0  // seconds on the floor until it winds back
	bandageTied  = 4.0  // seconds tied to a column
	bandageIdle  = 45.0 // seconds holding an end without a single turn until it slips from the hand
	bandageWorst = 5    // it does not get tighter than this
	bandageBan   = 2
	bandageCrowd = 4 // with this many people, one more end
)

const (
	kindMummy   = "mummy"
	kindBandage = "bandage"
	kindPillar  = "pillar"
)

var pillars = []Vec{{16.2, 5.6, 2}, {18.7, 6.5, 2}, {23, 6.6, 2}, {24.5, 1.6, 2}, {20.3, 1.3, 2}}

func pillarID(n int) string { return fmt.Sprintf("pillar-%d", n) }

func pillarBoxes() []Box {
	var out []Box
	for i, v := range pillars {
		b := item(kindPillar, v.X-pillarHalf, v.Z-pillarHalf, v.X+pillarHalf, v.Z+pillarHalf, 3.2)
		b.ID = pillarID(i)
		out = append(out, b)
	}
	return out
}

// pillarsAway is what the plots without a mummy take out of the house.
func pillarsAway() []string {
	var out []string
	for i := range pillars {
		out = append(out, pillarID(i))
	}
	return out
}

func isPillar(id string) bool { return slices.Contains(pillarsAway(), id) }

// Wrap is a turn around a column. Way is 1 when it went around from north to west, and -1 the other way.
type Wrap struct{ End, Pillar, Way int }

// Bandage is one of the ends, and who holds it.
type Bandage struct {
	At    Vec
	By    int
	Near  int     // the column that this person is walking around, or -1
	Angle float64 // where they were around it
	Turn  float64 // and how much they have walked since
	Loose float64
	Held  float64
	Off   []Wrap // what has come off, for when it winds back
}

// Mummy has all the turns in the order they were made: on each column, the last one is on top.
type Mummy struct {
	On    bool
	Wraps []Wrap
	Ends  []Bandage
	Blame map[int]int
	Crew  map[int]bool
	Tied  map[int]float64
}

func bandageID(n int) string { return fmt.Sprintf("bandage-%d", n) }

var bandageNames = []string{"a ponta branca", "a ponta rosa", "a ponta verde"}

func (d *draw) mummy() {
	t := &d.toys.Mummy
	t.On = true
	ends := 2
	if d.people >= bandageCrowd {
		ends = 3
	}
	for {
		t.Wraps = nil
		for turn := range bandageTurns {
			for _, e := range d.r.Perm(ends) {
				last := -1
				if turn > 0 {
					last = t.last(e).Pillar
				}
				at := d.r.IntN(len(pillars))
				for at == last {
					at = d.r.IntN(len(pillars))
				}
				t.Wraps = append(t.Wraps, Wrap{e, at, 1 - 2*d.r.IntN(2)})
			}
		}
		if t.crossed() >= ends {
			break
		}
	}
	for e := range ends {
		t.Ends = append(t.Ends, Bandage{Near: -1})
		t.drop(e)
		at := t.Ends[e].At
		d.thing(slot(at.F, at.X, 0.35, at.Z), bandageID(e), kindBandage, bandageNames[e])
	}
}

// crossed counts the turns that have one of another colour on top.
func (t *Mummy) crossed() int {
	n := 0
	for i, w := range t.Wraps {
		if slices.ContainsFunc(t.Wraps[i+1:], func(o Wrap) bool { return o.Pillar == w.Pillar && o.End != w.End }) {
			n++
		}
	}
	return n
}

// last is the turn that has to come off next for this end. Way 0 means that there is none left.
func (t *Mummy) last(end int) Wrap {
	for _, w := range slices.Backward(t.Wraps) {
		if w.End == end {
			return w
		}
	}
	return Wrap{End: end, Pillar: -1}
}

// over is the colour on top of a column, or -1.
func (t *Mummy) over(pillar int) int {
	for _, w := range slices.Backward(t.Wraps) {
		if w.Pillar == pillar {
			return w.End
		}
	}
	return -1
}

func (t *Mummy) count(end int) int {
	n := 0
	for _, w := range t.Wraps {
		if w.End == end {
			n++
		}
	}
	return n
}

// drop leaves an end on the floor, next to the column it comes from and on the side of the table.
func (t *Mummy) drop(end int) {
	b := &t.Ends[end]
	b.By, b.Near, b.Turn, b.Loose, b.Held = 0, -1, 0, bandageLoose, 0
	if w := t.last(end); w.Way != 0 {
		at := pillars[w.Pillar]
		turn := heading(at, Vec{20.2, 3.9, 2}) + (float64(end)-1)*0.7
		b.At = Vec{at.X - math.Sin(turn)*0.8, at.Z - math.Cos(turn)*0.8, 2}
	}
}

func (g *Game) useBandage(p *player, id string) {
	t := &g.toys.Mummy
	n := int(id[len(id)-1] - '0')
	b := &t.Ends[n]
	switch {
	case g.solvedNote(p, puzzleMummy):
		return
	case !g.canSolve(puzzleMummy):
		g.note(p, "mummy-early", "")
		return
	case b.By == p.id:
		t.drop(n)
		b.At = p.pos
		g.layBandages()
		return
	case b.By != 0 || t.count(n) == 0 || t.Tied[p.id] > 0:
		return
	case slices.ContainsFunc(t.Ends, func(o Bandage) bool { return o.By == p.id }):
		g.note(p, "mummy-hands", "")
		return
	case t.Blame[p.id] >= bandageBan && g.fairHands() >= len(t.Ends):
		g.note(p, "mummy-banned", "")
		return
	}
	p.knows[puzzleMummy] = true
	t.Crew[p.id] = true
	b.By, b.Near, b.Turn, b.Held = p.id, -1, 0, 0
	g.done.idle = 0
	g.all(Event{Kind: "bandage", Who: p.id, ID: id, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
}

// useMummy is somebody asking the patient how it is going.
func (g *Game) useMummy(p *player) {
	switch {
	case g.solvedNote(p, puzzleMummy):
	case !g.canSolve(puzzleMummy):
		g.note(p, "mummy-early", "")
	default:
		p.knows[puzzleMummy] = true
		g.note(p, "mummy-mumble", "")
	}
}

// fairHands is how many people here have not tightened it too often.
func (g *Game) fairHands() int {
	n := 0
	for _, p := range g.players {
		if p.connected && g.toys.Mummy.Blame[p.id] < bandageBan {
			n++
		}
	}
	return n
}

func (g *Game) tickMummy(dt float64) {
	t := &g.toys.Mummy
	if !t.On || g.done.done[puzzleMummy] {
		return
	}
	for id, left := range t.Tied {
		if t.Tied[id] = left - dt; t.Tied[id] <= 0 {
			delete(t.Tied, id)
		}
	}
	dark := g.killer.state != resting
	for i := range t.Ends {
		b := &t.Ends[i]
		p := g.player(b.By)
		if b.By != 0 && (p == nil || !p.free() || p.pos.F != 2) {
			t.drop(i)
			p = nil
		}
		if p == nil {
			if n := len(b.Off); dark {
				b.Loose = bandageLoose
			} else if b.Loose -= dt; b.Loose <= 0 && n > 0 && t.count(i) > 0 {
				w := b.Off[n-1]
				t.Wraps, b.Off = append(t.Wraps, w), b.Off[:n-1]
				t.drop(i)
				at := pillars[w.Pillar]
				g.all(Event{Kind: "bandage-back", ID: bandageID(i), Turn: w.Pillar, F: 2, X: at.X, Z: at.Z})
				g.news()
			}
			continue
		}
		b.At = p.pos
		if t.Tied[p.id] > 0 {
			b.Near = -1 // what they walk meanwhile does not count
			continue
		}
		if b.Held += dt; b.Held > bandageIdle {
			t.drop(i)
			g.note(p, "mummy-slip", "")
			continue
		}
		g.unwind(p, i)
		if g.done.done[puzzleMummy] {
			return
		}
	}
	g.layBandages()
}

// unwind follows somebody around the closest column.
func (g *Game) unwind(p *player, end int) {
	t := &g.toys.Mummy
	b := &t.Ends[end]
	near, best := -1, bandageReach
	for i, v := range pillars {
		if d := dist(p.pos, v); d < best {
			near, best = i, d
		}
	}
	if near < 0 {
		b.Near, b.Turn = -1, 0
		return
	}
	angle := heading(pillars[near], p.pos)
	if near != b.Near {
		b.Near, b.Turn, b.Angle = near, 0, angle
		return
	}
	b.Turn += turned(b.Angle, angle)
	b.Angle = angle
	if math.Abs(b.Turn) < bandageFull*2*math.Pi {
		return
	}
	way := 1
	if b.Turn < 0 {
		way = -1
	}
	b.Turn, b.Held = 0, 0
	at := pillars[near]
	e := Event{Who: p.id, ID: bandageID(end), Turn: near, F: 2, X: at.X, Z: at.Z}
	switch w := t.last(end); {
	case w.Pillar == near && w.Way == -way && t.over(near) == end:
		i := len(t.Wraps) - 1
		for t.Wraps[i] != w || t.Wraps[i].End != end {
			i--
		}
		t.Wraps = slices.Delete(t.Wraps, i, i+1)
		b.Off = append(b.Off, w)
		g.done.idle = 0
		e.Kind = "bandage-off"
		g.all(e)
		if len(t.Wraps) == 0 {
			g.solve(puzzleMummy, g.team(p, t.Crew)...)
			return
		}
		if t.count(end) == 0 {
			b.By, b.Off = 0, nil
		}
		g.news()
	case w.Pillar == near && w.Way == -way:
		e.Kind, e.Turn = "bandage-under", t.over(near)
		g.all(e)
	default:
		if t.count(end) < bandageWorst {
			t.Wraps = append(t.Wraps, Wrap{end, near, way})
		}
		t.Tied[p.id] = bandageTied
		t.Blame[p.id]++
		p.mess++
		e.Kind = "bandage-tight"
		g.all(e)
		g.news()
	}
}

func (g *Game) layBandages() {
	for i, b := range g.toys.Mummy.Ends {
		if o, ok := g.objects[bandageID(i)]; ok {
			o.F, o.X, o.Z = b.At.F, b.At.X, b.At.Z
			g.objects[bandageID(i)] = o
		}
	}
}

// unwound is how many turns have come off, of how many there are to take off.
func (t *Mummy) unwound() (off, all int) {
	all = bandageTurns * len(t.Ends)
	return max(0, all-len(t.Wraps)), cmp.Or(all, 1)
}

// mummyThings has the ends, with who holds each one and how far around the column they are, and every turn that is left.
func (g *Game) mummyThings() []ThingState {
	t := &g.toys.Mummy
	if !t.On {
		return nil
	}
	list := []ThingState{}
	for i, b := range t.Ends {
		if t.count(i) > 0 {
			list = append(list, ThingState{ID: bandageID(i), F: b.At.F, X: round2(b.At.X), Z: round2(b.At.Z), Yaw: round2(b.Turn / (2 * math.Pi)), N: b.By<<3 | (b.Near + 1)})
		}
	}
	for i, w := range t.Wraps {
		n := w.End << 1
		if w.Way > 0 {
			n |= 1
		}
		list = append(list, ThingState{ID: fmt.Sprintf("wrap-%d", i), F: 2, X: float64(w.Pillar), N: n})
	}
	return list
}
