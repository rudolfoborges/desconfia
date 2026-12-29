package game

import "slices"

// The bell: whoever finds it can call everybody to the hall, once per match. Each person accuses somebody, and the most
// voted one has to wear the bell. It rings at every step, everybody knows where they are, and the killer goes after them.

const (
	talkTime   = 45.0 // seconds of talking
	lastWords  = 3.0  // after everybody has voted, to leave time for a change of heart
	afterTalk  = 15.0 // the blackout waits at least this long after the meeting
	chimeReach = 12.0 // metres on foot within which the killer hears the bell
	listening  = 2.8  // seconds standing still, listening, after the first ring
	reaction   = 1.0  // the start of them, so that the person has time to freeze
	chaseTime  = 20.0 // seconds chasing the bell on each pass; then he gets tired, or the lights would never come back
)

const bellLines = 3 // lines jingle-<n>, in web/src/lines.json

type meeting struct {
	left  float64
	votes map[int]int // who accused → who was accused
}

func (m meeting) active() bool { return m.left > 0 }

// placeBell picks a piece of furniture that nothing else in this match is using.
func (g *Game) placeBell() Object {
	free := slices.DeleteFunc(slices.Clone(g.scenario.bells), func(o Object) bool {
		return slices.ContainsFunc(slices.Concat(g.finds, g.plot.Objects), func(f Object) bool { return dist(f.pos(), o.pos()) < 0.4 })
	})
	o := free[g.rng.IntN(len(free))]
	o.ID, o.Kind, o.Label = kindBell, kindBell, "o sino"
	return o
}

// useBell asks whether the person really wants to ring it. Giving up leaves the bell in place.
func (g *Game) useBell(p *player) {
	if g.killer.state != resting {
		g.note(p, "bell-blackout", "")
		return
	}
	g.to(p.id, Open{Kind: kindBell})
}

func (g *Game) takeBell() {
	g.finds = slices.DeleteFunc(g.finds, func(o Object) bool { return o.ID == kindBell })
	delete(g.objects, kindBell)
}

// showBell tells where the bell is, for a group that got to the final answer without finding it.
func (g *Game) showBell() {
	if o, ok := g.objects[kindBell]; ok {
		g.all(Event{Kind: "bell-place", F: o.F, X: o.X, Y: o.Y, Z: o.Z})
	}
}

// gather takes everybody to the hall for the meeting. The bell leaves its place.
func (g *Game) gather(p *player) {
	if !p.free() || !g.near(p, kindBell) {
		return
	}
	if g.killer.state != resting {
		g.note(p, "bell-blackout", "")
		return
	}
	g.takeBell()
	if g.lever != 0 {
		g.dropLever()
	}
	g.meeting = meeting{left: talkTime, votes: map[int]int{}}
	g.still()
	g.toys.Ram.Rider = 0 // everybody gets up
	g.stopCrossing()
	circle := g.scenario.circle
	for _, q := range g.players {
		q.watch = "" // nobody inherits the turn
	}
	for i, q := range g.players {
		g.leavePanel(q)
		q.tray = tray{}
		q.closet, q.hide, q.run, q.fall, q.budget = "", "", false, false, 0
		q.pos = circle.seat(i, len(g.players))
		q.yaw = heading(q.pos, circle.At)
		g.fix(q)
	}
	g.all(Event{Kind: "meet", Who: p.id, F: circle.At.F, X: circle.At.X, Z: circle.At.Z})
}

// inMeeting handles what can be done during the meeting: turning the head, pointing and accusing.
func (g *Game) inMeeting(p *player, a Action) {
	switch a.Kind {
	case "move":
		if finite(a.Yaw) {
			p.yaw = a.Yaw
		}
	case "point":
		g.point(p, a)
	case "accuse":
		if a.Turn != p.id && g.player(a.Turn) != nil {
			g.meeting.votes[p.id] = a.Turn
		}
	}
}

func (g *Game) talk(dt float64) {
	m := &g.meeting
	missing := slices.ContainsFunc(g.players, func(p *player) bool { return p.connected && m.votes[p.id] == 0 })
	if !missing {
		m.left = min(m.left, lastWords)
	}
	if m.left -= dt; m.left <= 0 {
		g.hangBell()
	}
}

// hangBell counts the votes and puts the bell on the most voted person. On a tie, or with no votes, nobody gets it.
func (g *Game) hangBell() {
	t := Tally{Votes: []Accusation{}}
	count := map[int]int{}
	for _, p := range g.players {
		accused := g.player(g.meeting.votes[p.id])
		if accused == nil {
			continue
		}
		count[accused.id]++
		p.sharp = accused.id == g.saboteur
		t.Votes = append(t.Votes, Accusation{p.id, accused.id})
	}
	most := 0
	for _, p := range g.players {
		switch n := count[p.id]; {
		case n > most:
			most, t.Who = n, p.id
		case n > 0 && n == most:
			t.Who = 0
		}
	}
	if p := g.player(t.Who); p != nil {
		p.bell = true
		t.Caught = p.id == g.saboteur
		t.Line = g.verdictLine(t.Caught)
		if t.Caught {
			t.Clues = g.unmask()
		}
	}
	g.meeting = meeting{}
	g.done.idle = 0
	g.killer.timer = max(g.killer.timer, afterTalk)
	g.all(t)
}

// chime is one step of whoever wears the bell. At the first one he hears, the killer stops to listen. If it rings again,
// he goes after it and changes direction at every step. Guilty or innocent, it is all the same to him.
func (g *Game) chime(p *player) {
	k := &g.killer
	if k.state != walking || k.blind() || k.pos.F != p.pos.F || flat(k.pos, p.pos) > chimeReach || k.chased >= chaseTime {
		return
	}
	following, alert := k.detour.after(), k.listen > 0
	switch {
	case following && k.prey != 0, alert && k.listen > listening-reaction, !following && !alert && k.visits >= sniffsPerPass:
		return
	}
	far := g.walks.from(p.pos)
	if to(far, k.pos) > chimeReach {
		return
	}
	if following || alert {
		g.investigate(far, 0, 0)
		return
	}
	k.visits++
	k.listen = listening
	g.note(p, "bell-heard-it", "")
	g.say("jingle", bellLines)
}
