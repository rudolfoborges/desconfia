package game

import (
	"cmp"
	"fmt"
	"math"
	"math/bits"
	"math/rand/v2"
	"slices"
)

// The quarantine: everybody has to cross an airlock where only a few fit, and somebody has to come back to open it for the
// rest. Two people with a bracelet of the same colour cannot be left alone anywhere: not on one side, not on the other, and not
// inside. A mistake sounds the alarm, and everybody starts again. While it runs the killer stays away, because he is terrified
// of germs. With few people, skeletons in wheelchairs take part, and somebody has to push them.

const (
	puzzleAirlock = "quarantine"

	airlockLeast  = 4 // who crosses, counting the skeletons
	airlockSmall  = 2 // how many fit
	airlockLarge  = 3 // with more than four to cross
	airlockShort  = 5 // crossings: fewer would be no puzzle
	airlockLong   = 7
	airlockTurn   = 1.3 // seconds with both doors shut
	airlockBase   = 32.0
	airlockEach   = 10.0 // seconds for each crossing
	airlockRest   = 3.0  // seconds between an alarm and a new start
	airlockMercy  = 2    // after this many alarms, one may stay behind
	airlockBanned = 2    // whoever sets it off this many times is replaced by a skeleton
	airlockPairs  = 3
	chairAhead    = 0.8 // meters in front of who pushes
)

const (
	kindAirlock      = "airlock" // the button outside
	kindAirlockLever = "airlock-lever"
	kindAirlockDoor  = "airlock-door"
	kindAirlockGlass = "airlock-glass"
	kindChair        = "quarantine-chair"

	airlockWest  = "airlock-w"
	airlockEast  = "airlock-e"
	airlockSouth = "airlock-s"
)

var (
	chamber      = Area{23.4, 2.95, 25.93, 4.55}
	cleanRoom    = Area{26.07, 0.07, 31.93, 7.93}
	dirtyRoom    = Area{14.07, 0.07, 25.93, 7.93}
	airlockDoors = []string{airlockWest, airlockEast, airlockSouth}
	airlockWalls = []string{"airlock-n", "airlock-glass"}
	chairNames   = []string{"o esqueleto Ivone", "o esqueleto Juarez"}
	chairSpots   = []Vec{{17.6, 6.9, 2}, {18.9, 6.9, 2}}
	// Where people land when the alarm throws them out, all of them on the dirty side.
	outSpots = []Vec{{22.7, 3.9, 2}, {22.6, 3, 2}, {22, 2.2, 2}, {22.7, 1.4, 2}, {21.9, 1.2, 2}, {23.4, 2.2, 2}, {23.6, 5.4, 2}, {24.4, 5.4, 2}}
)

// airlockBoxes are the glass, the two doors and the seal of the other way into the clean room.
func airlockBoxes() []Box {
	const t = 0.05
	named := func(id string, b Box) Box { b.ID = id; return b }
	return []Box{
		named("airlock-n", item(kindAirlockGlass, chamber.X1-t, chamber.Z1-2*t, 25.93, chamber.Z1, 1.4)),
		named("airlock-glass", item(kindAirlockGlass, chamber.X1-t, chamber.Z2, 25.93, chamber.Z2+2*t, 1.4)),
		named(airlockWest, item(kindAirlockDoor, chamber.X1-t, chamber.Z1, chamber.X1+t, chamber.Z2, 2.3)),
		named(airlockEast, item(kindAirlockDoor, 25.95, 3, 26.05, 4.5, 2.3)),
		named(airlockSouth, item(kindAirlockDoor, 28.5, hallSouth-t, 30, hallSouth+t, 2.3)),
	}
}

func isAirlock(id string) bool {
	return slices.Contains(airlockDoors, id) || slices.Contains(airlockWalls, id)
}

// airlockAway is what the plots without a quarantine take out of the house.
func airlockAway() []string { return slices.Concat(airlockDoors, airlockWalls) }

// Passenger is somebody on the list: a person, or the skeleton of a chair. Side is 0 where everybody starts.
type Passenger struct {
	Who   int
	Chair int // -1 for a person
	Pair  int // the colour of the bracelet, or 0
	Side  int
}

// Chair is a skeleton in a wheelchair, and who is pushing it.
type Chair struct {
	At  Vec
	Yaw float64
	By  int
}

// Airlock is the crossing. Side is the door that is open.
type Airlock struct {
	On    bool
	Run   bool
	Left  float64
	Rest  float64
	Busy  float64
	Side  int
	Room  int
	Crew  []Passenger
	Chair []Chair
	Fails int
	Blame map[int]int
}

func (d *draw) airlock() {
	t := &d.toys.Airlock
	t.On = true
	for i, name := range chairNames {
		at := chairSpots[i]
		t.Chair = append(t.Chair, Chair{At: at})
		d.thing(slot(at.F, at.X, 0.7, at.Z), fmt.Sprintf("chair-%d", i), kindChair, name)
	}
}

func chairOf(id string) int { return int(id[len(id)-1] - '0') }

// crossing finds the shortest way to take everybody across: who is inside at each trip, as a mask. People are the ones who can
// work the lever, and pairs has the colour of each one.
func crossing(people int, pairs []int, room int) []int {
	n := len(pairs)
	all := 1<<n - 1
	hands := 1<<people - 1
	var bad []int // the masks that cannot be left alone
	for i := range n {
		for j := range i {
			if pairs[i] != 0 && pairs[i] == pairs[j] {
				bad = append(bad, 1<<i|1<<j)
			}
		}
	}
	alone := func(mask int) bool { return slices.Contains(bad, mask) }
	type state struct{ west, side int }
	type step struct {
		from state
		in   int
	}
	start := state{all, 0}
	seen := map[state]step{start: {}}
	for queue := []state{start}; len(queue) > 0; queue = queue[1:] {
		s := queue[0]
		if s.west == 0 {
			var way []int
			for s != start {
				way = append(way, seen[s].in)
				s = seen[s].from
			}
			slices.Reverse(way)
			return way
		}
		here := s.west
		if s.side == 1 {
			here = all &^ s.west
		}
		for in := 1; in <= all; in++ {
			if in&here != in || in&hands == 0 || bits.OnesCount(uint(in)) > room || alone(in) || alone(here&^in) {
				continue
			}
			next := state{s.west ^ in, 1 - s.side}
			if _, known := seen[next]; known || alone(next.west) || alone(all&^next.west) {
				continue
			}
			seen[next] = step{s, in}
			queue = append(queue, next)
		}
	}
	return nil
}

// bracelets draws who cannot be with whom, so that there is always a way across, and never an obvious one.
func bracelets(r *rand.Rand, people, total, room int) (pairs []int, trips int) {
	for try := range 60 {
		next := make([]int, total)
		for i, who := range r.Perm(total) {
			if i < 2*min(airlockPairs, total/2) {
				next[who] = i/2 + 1
			}
		}
		n := len(crossing(people, next, room))
		if n == 0 || pairs != nil && try < 59 && (n < airlockShort || n > airlockLong) {
			continue
		}
		pairs, trips = next, n
		if n >= airlockShort && n <= airlockLong {
			break
		}
	}
	return pairs, trips
}

// quarantined tells if a crossing is going on. The killer waits for it to end.
func (g *Game) quarantined() bool { return g.toys.Airlock.Run }

func (g *Game) useAirlock(p *player) {
	t := &g.toys.Airlock
	switch {
	case g.solvedNote(p, puzzleAirlock):
		return
	case !g.canSolve(puzzleAirlock):
		g.note(p, "quarantine-early", "")
		return
	case t.Run || t.Rest > 0:
		return
	case g.killer.state != resting:
		g.note(p, "quarantine-dark", "")
		return
	}
	var here []*player
	for _, q := range g.players {
		if q.free() && q.pos.F == 2 && (dirtyRoom.holds(q.pos) || cleanRoom.holds(q.pos)) {
			here = append(here, q)
		}
	}
	if len(here) < 2 {
		g.note(p, "quarantine-alone", "")
		return
	}
	if fair := slices.DeleteFunc(slices.Clone(here), func(q *player) bool { return t.Blame[q.id] >= airlockBanned }); len(fair) >= 2 {
		here = fair
	}
	g.startCrossing(here)
	for _, q := range here {
		q.knows[puzzleAirlock] = true
	}
	g.done.idle = 0
	g.all(Event{Kind: "airlock-run", Who: p.id, Turn: t.Room, ID: fmt.Sprint(len(t.Crew))})
}

// crossers is how many are on the list. Five would cross in three trips, with nothing to think about, so a skeleton joins them.
func crossers(people int) int { return max(airlockLeast, people+people%2) }

func (g *Game) startCrossing(here []*player) {
	t := &g.toys.Airlock
	total := crossers(len(here))
	t.Room = airlockSmall
	if total > airlockLeast {
		t.Room = airlockLarge
	}
	pairs, trips := bracelets(g.rng, len(here), total, t.Room)
	t.Crew = nil
	for i := range total {
		c := Passenger{Chair: -1, Pair: pairs[i]}
		if i < len(here) {
			c.Who = here[i].id
		} else {
			c.Chair = i - len(here)
		}
		t.Crew = append(t.Crew, c)
	}
	t.Run, t.Side, t.Busy, t.Left = true, 0, 0, airlockBase+airlockEach*float64(trips)
	g.sendOut()
	g.setAirlock()
}

// setAirlock shuts and opens the doors: all of them are open when nobody is crossing.
func (g *Game) setAirlock() {
	t := &g.toys.Airlock
	for i, id := range airlockDoors {
		if !t.Run || t.Busy <= 0 && i == t.Side {
			g.done.open[id] = true
		} else {
			delete(g.done.open, id)
		}
	}
	g.rebuild()
	g.all(g.progress())
}

// sendOut puts back where everybody starts who is in the airlock or past it, and the skeletons in their corner.
func (g *Game) sendOut() {
	t := &g.toys.Airlock
	n := 0
	for _, p := range g.players {
		if p.connected && p.pos.F == 2 && p.closet == "" && (chamber.grown(0.45).holds(p.pos) || cleanRoom.holds(p.pos)) {
			p.hide = ""
			p.pos = outSpots[n%len(outSpots)]
			n++
			g.fix(p)
		}
	}
	for i := range t.Chair {
		t.Chair[i] = Chair{At: chairSpots[i]}
	}
	g.layChairs()
}

func (a Area) grown(by float64) Area { return Area{a.X1 - by, a.Z1 - by, a.X2 + by, a.Z2 + by} }

// inside is who on the list is in the airlock now, as a mask, and how many are people.
func (g *Game) inside() (mask, people int) {
	t := &g.toys.Airlock
	for i, c := range t.Crew {
		if c.Side != t.Side {
			continue
		}
		if c.Chair >= 0 {
			by := g.player(t.Chair[c.Chair].By)
			if by != nil && by.pos.F == 2 && chamber.holds(by.pos) || by == nil && chamber.holds(t.Chair[c.Chair].At) {
				mask |= 1 << i
			}
		} else if p := g.player(c.Who); p != nil && p.free() && p.pos.F == 2 && chamber.holds(p.pos) {
			mask |= 1 << i
			people++
		}
	}
	return mask, people
}

// lonely is a pair with nobody else among these ones, or 0.
func (t *Airlock) lonely(mask int) int {
	if bits.OnesCount(uint(mask)) != 2 {
		return 0
	}
	first := bits.TrailingZeros(uint(mask))
	second := bits.TrailingZeros(uint(mask &^ (1 << first)))
	if a, b := t.Crew[first].Pair, t.Crew[second].Pair; a == b {
		return a
	}
	return 0
}

// on is who is on one side, as a mask.
func (t *Airlock) on(side int) int {
	mask := 0
	for i, c := range t.Crew {
		if c.Side == side {
			mask |= 1 << i
		}
	}
	return mask
}

func (g *Game) pullAirlock(p *player) {
	t := &g.toys.Airlock
	if g.solvedNote(p, puzzleAirlock) || !t.Run || t.Busy > 0 || p.pos.F != 2 || !chamber.holds(p.pos) {
		return
	}
	mask, _ := g.inside()
	if !slices.ContainsFunc(t.Crew, func(c Passenger) bool { return c.Who == p.id && c.Chair < 0 }) {
		g.note(p, "quarantine-list", "")
		return
	}
	if bits.OnesCount(uint(mask)) > t.Room {
		g.note(p, "quarantine-full", fmt.Sprint(t.Room))
		return
	}
	g.done.idle = 0
	if pair := cmp.Or(t.lonely(mask), t.lonely(t.on(t.Side)&^mask)); pair > 0 {
		t.Blame[p.id]++
		p.mess++
		g.alarm("pair", pair)
		return
	}
	t.Busy = airlockTurn
	g.clearDoors(mask)
	for i := range t.Crew {
		if mask&(1<<i) != 0 {
			t.Crew[i].Side = 1 - t.Side
		}
	}
	at := g.objects[kindAirlockLever]
	g.all(Event{Kind: "airlock-turn", Who: p.id, Turn: 1 - t.Side, F: 2, X: at.X, Z: at.Z})
	g.setAirlock()
}

// clearDoors moves whoever is standing where a door is about to be, and takes out of the airlock who is not on the list.
func (g *Game) clearDoors(mask int) {
	t := &g.toys.Airlock
	riding := func(p *player) bool {
		return slices.ContainsFunc(t.Crew, func(c Passenger) bool { return c.Chair < 0 && c.Who == p.id && mask&(1<<slices.Index(t.Crew, c)) != 0 })
	}
	n := 0
	for _, p := range g.players {
		if !p.connected || p.pos.F != 2 || !chamber.grown(0.4).holds(p.pos) {
			continue
		}
		at := p.pos
		switch in := chamber.holds(p.pos); {
		case in && riding(p):
			at.X = math.Max(chamber.X1+0.4, math.Min(chamber.X2-0.3, at.X))
		case in:
			at = outSpots[n%len(outSpots)]
			n++
		case at.X < chamber.X1:
			at.X = chamber.X1 - 0.45
		case at.X > chamber.X2:
			at.X = 26.5
		}
		if at != p.pos {
			p.pos = at
			g.fix(p)
		}
	}
}

// alarm ends the crossing. Turn is the colour that was left alone.
func (g *Game) alarm(why string, pair int) {
	t := &g.toys.Airlock
	at := g.objects[kindAirlock]
	t.Run, t.Side, t.Busy, t.Rest = false, 0, 0, airlockRest
	t.Fails++
	g.sendOut()
	g.setAirlock()
	g.all(Event{Kind: "airlock-alarm", ID: why, Turn: pair, F: at.F, X: at.X, Z: at.Z})
}

// stopCrossing ends it without an alarm, because the whole house was called somewhere else.
func (g *Game) stopCrossing() {
	if t := &g.toys.Airlock; t.Run {
		t.Run, t.Side, t.Busy = false, 0, 0
		g.sendOut()
		g.setAirlock()
	}
}

// quitCrossing is somebody of the list losing the connection.
func (g *Game) quitCrossing(p *player) {
	t := &g.toys.Airlock
	if t.Run && slices.ContainsFunc(t.Crew, func(c Passenger) bool { return c.Chair < 0 && c.Who == p.id }) {
		g.alarm("gone", 0)
	}
}

func (g *Game) tickAirlock(dt float64) {
	t := &g.toys.Airlock
	if t.Rest > 0 {
		t.Rest -= dt
	}
	if !t.Run {
		return
	}
	g.pushChairs()
	if t.Busy > 0 {
		if t.Busy -= dt; t.Busy > 0 {
			return
		}
		t.Busy, t.Side = 0, 1-t.Side
		if g.landed() {
			return
		}
		g.setAirlock()
	}
	if t.Left -= dt; t.Left <= 0 {
		g.alarm("time", 0)
	}
}

// landed checks who is together now that the other door opens. It says if the crossing is over.
func (g *Game) landed() bool {
	t := &g.toys.Airlock
	west := t.on(0)
	if left := bits.OnesCount(uint(west)); left == 0 || left == 1 && t.Fails >= airlockMercy {
		var actors []*player
		for _, c := range t.Crew {
			if p := g.player(c.Who); c.Chair < 0 && c.Side == 1 && p != nil {
				actors = append(actors, p)
			}
		}
		t.Run = false
		g.setAirlock()
		if len(actors) > 0 {
			g.solve(puzzleAirlock, actors...)
		}
		return true
	}
	if pair := cmp.Or(t.lonely(t.on(1)), t.lonely(west)); pair > 0 {
		g.alarm("pair", pair)
		return true
	}
	return false
}

// useChair takes the handles of a wheelchair, or lets them go.
func (g *Game) useChair(p *player, id string) {
	t := &g.toys.Airlock
	i := chairOf(id)
	switch {
	case g.solvedNote(p, puzzleAirlock):
	case !t.Run || !slices.ContainsFunc(t.Crew, func(c Passenger) bool { return c.Chair == i }):
		g.note(p, "chair-rest", "")
	case t.Chair[i].By == p.id:
		t.Chair[i].By = 0
	case t.Chair[i].By != 0 || slices.ContainsFunc(t.Chair, func(c Chair) bool { return c.By == p.id }):
	default:
		t.Chair[i].By = p.id
		g.done.idle = 0
		g.all(Event{Kind: "chair", Who: p.id, ID: id})
	}
}

// pushChairs keeps each chair in front of who pushes it.
func (g *Game) pushChairs() {
	t := &g.toys.Airlock
	for i := range t.Chair {
		c := &t.Chair[i]
		p := g.player(c.By)
		if p == nil {
			continue
		}
		if !p.free() || p.pos.F != 2 {
			c.By = 0
			continue
		}
		c.Yaw = p.yaw
		for far := chairAhead; ; far -= 0.2 {
			c.At = Vec{p.pos.X - math.Sin(p.yaw)*far, p.pos.Z - math.Cos(p.yaw)*far, 2}
			if far <= 0.1 || !g.house.blocked(c.At, 0.25) && !g.house.crosses(p.pos, c.At, Box.solid) {
				break
			}
		}
	}
	g.layChairs()
}

func (g *Game) layChairs() {
	for i, c := range g.toys.Airlock.Chair {
		id := fmt.Sprintf("chair-%d", i)
		if o, ok := g.objects[id]; ok {
			o.F, o.X, o.Z = c.At.F, c.At.X, c.At.Z
			g.objects[id] = o
		}
	}
}

// airlockThings has the clock and the doors, a line for each person on the list, and the chairs.
func (g *Game) airlockThings() []ThingState {
	t := &g.toys.Airlock
	if !t.On {
		return nil
	}
	n := t.Side << 2
	if t.Run {
		n |= 1
	}
	if t.Busy > 0 {
		n |= 2
	}
	list := []ThingState{{ID: kindAirlock, F: 2, X: math.Ceil(t.Left), Z: float64(t.Room), N: n}}
	pairs := map[int]Passenger{}
	if t.Run {
		for _, c := range t.Crew {
			if c.Chair >= 0 {
				pairs[c.Chair] = c
				continue
			}
			list = append(list, ThingState{ID: fmt.Sprintf("pass-%d", c.Who), F: 2, X: float64(c.Side), N: c.Pair})
		}
	}
	for i, c := range t.Chair {
		s := ThingState{ID: fmt.Sprintf("chair-%d", i), F: c.At.F, X: round2(c.At.X), Z: round2(c.At.Z), Yaw: round2(c.Yaw)}
		if q, ok := pairs[i]; ok {
			s.N = 1 + q.Pair + 4*q.Side + 8*c.By
		}
		list = append(list, s)
	}
	return list
}
