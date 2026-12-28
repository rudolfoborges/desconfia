package game

import (
	"fmt"
	"math"
	"slices"
)

// The queue: everybody takes a ticket that nobody else sees, and the group goes to the counter from the lowest to the highest
// without saying a word. The skeletons who have been waiting since 1994 have tickets too, and each goes exactly at the right
// time, so they set the pace: a hurried row, or a slow one. Whoever goes too early, or falls asleep, gets everybody new tickets.

const (
	puzzleTicket = "ticket"

	ticketLow    = 6
	ticketHigh   = 50
	ticketGap    = 4   // two tickets are never closer than this
	ticketRows   = 3   // how many rows in the right order
	ticketCards  = 5   // tickets in a row, with skeletons to make up for the people
	ticketBones  = 3   // there are no more skeletons than this in the line
	ticketOpens  = 6.0 // seconds from the last ticket until the counter opens
	ticketFirst  = 14.0
	ticketRest   = 5.0  // seconds to look at a new ticket, after a row
	ticketAsleep = 14.0 // seconds after the last number until the clerk gives up
	ticketFast   = 0.55 // seconds for each number
	ticketSlow   = 0.95
	ticketShush  = 3 // noises until everybody loses the turn
	ticketQuiet  = 2.5
	ticketBan    = 2
	ticketBeat   = 5 // in the first row, the clerk stamps something every so many numbers
)

const (
	kindTicketMachine = "ticket-machine"
	kindTicketWindow  = "ticket-window"
)

var ticketRoom = Area{0, 0, 8.5, 14}

const (
	queueIdle    = iota // nobody has a ticket
	queueTaking         // tickets are being taken
	queueRunning        // the counter is open
)

// Ticket tells a person which number they have in hand. Zero is none. Nobody else gets to know it.
type Ticket struct{ Number int }

// Queue is the row of now.
type Queue struct {
	On    bool
	Stage int
	Wait  float64
	Held  map[int]int // what each person has in hand
	Bones []int       // the same for each skeleton: zero after its turn
	Pace  float64     // seconds for each number
	Clock float64     // seconds since the counter opened
	Last  int         // the number that was called last
	Got   int
	Need  int
	Done  int // how many people have had their turn in this row
	By    int // and who was the last one
	Hush  int
	Loud  map[int]int
	Quiet map[int]float64
	Blame map[int]int
	Crew  map[int]bool
}

func (d *draw) queue() {
	t := &d.toys.Queue
	t.On, t.Need = true, ticketRows
}

func ticketObjects() []Object {
	return []Object{
		place(0, kindTicketMachine, kindTicketMachine, "a máquina de senhas", 7.7, 1.2, 8.5),
		place(0, kindTicketWindow, kindTicketWindow, "o guichê", 5, 1.2, 1.85),
	}
}

// fair counts who is here and has not messed up the row too often.
func (g *Game) fair(blame map[int]int, limit int) int {
	n := 0
	for _, p := range g.players {
		if p.connected && blame[p.id] < limit {
			n++
		}
	}
	return n
}

func (g *Game) useTicketMachine(p *player) {
	t := &g.toys.Queue
	switch {
	case g.solvedNote(p, puzzleTicket):
		return
	case g.killer.state != resting:
		g.note(p, "ticket-dark", "")
		return
	case t.Held[p.id] > 0:
		g.note(p, "ticket-have", "")
		return
	case t.Stage == queueRunning:
		g.note(p, "ticket-late", "")
		return
	case t.Blame[p.id] >= ticketBan && g.fair(t.Blame, ticketBan) >= MinPlayers:
		g.note(p, "ticket-banned", "")
		return
	}
	p.knows[puzzleTicket] = true
	g.done.idle = 0
	if t.Stage == queueIdle {
		t.Stage, t.Wait, t.Last, t.Hush = queueTaking, ticketFirst, 0, 0
		clear(t.Loud)
	} else if len(t.Held)+1 >= g.Connected() {
		t.Wait = math.Min(t.Wait, ticketOpens)
	} else {
		t.Wait = math.Max(t.Wait, ticketOpens)
	}
	g.handTicket(p)
	g.all(Event{Kind: "ticket", Who: p.id, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
}

// handTicket gives a number that is not close to any other.
func (g *Game) handTicket(p *player) {
	t := &g.toys.Queue
	t.Held[p.id] = t.free(g.rng.IntN)
	g.to(p.id, Ticket{t.Held[p.id]})
}

func (t *Queue) free(roll func(int) int) int {
	var left []int
	for n := ticketLow; n <= ticketHigh; n++ {
		near := func(o int) bool { return o > 0 && max(o-n, n-o) < ticketGap }
		if slices.ContainsFunc(t.Bones, near) {
			continue
		}
		clash := false
		for _, o := range t.Held {
			clash = clash || near(o)
		}
		if !clash {
			left = append(left, n)
		}
	}
	return left[roll(len(left))]
}

// takeBack leaves this person without a ticket, and without blame.
func (g *Game) takeBack(id int) {
	if t := &g.toys.Queue; t.Held[id] > 0 {
		delete(t.Held, id)
		g.to(id, Ticket{})
	}
}

func (g *Game) closeQueue() {
	t := &g.toys.Queue
	for _, p := range g.players {
		g.takeBack(p.id)
	}
	clear(t.Held)
	t.Stage, t.Wait, t.Bones, t.Hush = queueIdle, 0, nil, 0
}

// useTicketWindow is somebody who thinks that it is their turn.
func (g *Game) useTicketWindow(p *player) {
	t := &g.toys.Queue
	n := t.Held[p.id]
	switch {
	case g.solvedNote(p, puzzleTicket):
		return
	case n == 0:
		p.knows[puzzleTicket] = true
		g.note(p, "ticket-none", "")
		return
	case t.Stage != queueRunning:
		g.note(p, "ticket-shut", "")
		return
	}
	g.done.idle = 0
	t.Crew[p.id] = true
	for i, b := range t.Bones {
		if b > 0 && b < n { // it was not late: that one goes by the clock
			g.wrongTurn(p, t.Bones[i])
			return
		}
	}
	if low := t.lowest(); t.Held[low] < n {
		// Of the two, the one who was further away from the right time is to blame.
		late, early := t.Clock/t.Pace-float64(t.Held[low]), float64(n)-t.Clock/t.Pace
		if q := g.player(low); q != nil && late > early {
			g.wrongTurn(q, t.Held[low])
		} else {
			g.wrongTurn(p, t.Held[low])
		}
		return
	}
	t.Last, t.By = n, p.id
	t.Done++
	delete(t.Held, p.id)
	g.to(p.id, Ticket{})
	at := g.objects[kindTicketWindow]
	g.all(Event{Kind: "ticket-right", Who: p.id, Turn: n, F: at.F, X: at.X, Z: at.Z})
	g.rowDone()
}

// waiting tells if there is a skeleton that has not been called.
func (t *Queue) waiting() bool {
	return slices.ContainsFunc(t.Bones, func(b int) bool { return b > 0 })
}

// fewest is how many people a row needs.
func (g *Game) fewest() int { return max(1, min(MinPlayers, g.fair(g.toys.Queue.Blame, ticketBan))) }

// lowest is who has the lowest ticket among the people.
func (t *Queue) lowest() int {
	who, n := 0, math.MaxInt
	for id, v := range t.Held {
		if v < n {
			who, n = id, v
		}
	}
	return who
}

// rowDone checks if that was the last ticket of the row.
func (g *Game) rowDone() {
	t := &g.toys.Queue
	if len(t.Held) > 0 || t.waiting() {
		return
	}
	p := g.player(t.By)
	if t.Done < g.fewest() || p == nil {
		g.dealAgain() // the others went for a walk, and this row does not count
		return
	}
	t.Got++
	if t.Got >= t.Need {
		g.closeQueue()
		g.solve(puzzleTicket, g.team(p, t.Crew)...)
		return
	}
	at := g.objects[kindTicketWindow]
	g.all(Event{Kind: "ticket-row", Who: p.id, Turn: t.Got, F: at.F, X: at.X, Z: at.Z})
	g.dealAgain()
	g.news()
}

// wrongTurn is the clerk noticing that somebody jumped the queue. Low is the number that should have been first.
func (g *Game) wrongTurn(p *player, low int) {
	t := &g.toys.Queue
	t.Blame[p.id]++
	p.mess++
	at := g.objects[kindTicketWindow]
	g.all(Event{Kind: "ticket-wrong", Who: p.id, Turn: low, F: at.F, X: at.X, Z: at.Z})
	g.dealAgain()
}

// dealAgain hands new tickets to whoever is still in the room.
func (g *Game) dealAgain() {
	t := &g.toys.Queue
	var stay []*player
	for _, p := range g.players {
		if t.Crew[p.id] && g.queuing(p) && (t.Blame[p.id] < ticketBan || g.fair(t.Blame, ticketBan) < MinPlayers) {
			stay = append(stay, p)
		}
	}
	g.closeQueue()
	clear(t.Loud)
	if len(stay) == 0 {
		return
	}
	t.Stage, t.Wait, t.Last = queueTaking, ticketRest, 0
	for _, p := range stay {
		g.handTicket(p)
	}
}

func (g *Game) queuing(p *player) bool { return p.free() && p.pos.F == 0 && ticketRoom.holds(p.pos) }

// openCounter puts the skeletons in the line and starts the clock.
func (g *Game) openCounter() {
	t := &g.toys.Queue
	t.Stage, t.Clock, t.Last, t.Done = queueRunning, 0, 0, 0
	t.Pace = ticketFast + g.rng.Float64()*(ticketSlow-ticketFast)
	t.Bones = nil
	for range min(ticketBones, max(1, ticketCards-len(t.Held))) {
		t.Bones = append(t.Bones, t.free(g.rng.IntN))
	}
	for id := range t.Held {
		t.Crew[id] = true
	}
	at := g.objects[kindTicketWindow]
	g.all(Event{Kind: "ticket-open", F: at.F, X: at.X, Z: at.Z})
}

func (g *Game) tickQueue(dt float64) {
	t := &g.toys.Queue
	if !t.On || g.done.done[puzzleTicket] || t.Stage == queueIdle {
		return
	}
	if g.killer.state != resting {
		g.closeQueue() // in the dark, nobody minds the row
		return
	}
	for id := range t.Quiet {
		if t.Quiet[id] -= dt; t.Quiet[id] <= 0 {
			delete(t.Quiet, id)
		}
	}
	for _, p := range g.players {
		if t.Held[p.id] > 0 && !g.queuing(p) {
			g.takeBack(p.id)
			g.note(p, "ticket-left", "")
		}
	}
	if len(t.Held) == 0 && !t.waiting() {
		g.closeQueue()
		return
	}
	if t.Stage == queueTaking {
		if t.Wait -= dt; t.Wait > 0 {
			return
		}
		if len(t.Held) < g.fewest() {
			t.Wait = ticketOpens
			g.note(g.player(t.lowest()), "ticket-alone", "")
			return
		}
		g.openCounter()
		return
	}
	was := int(t.Clock / t.Pace)
	t.Clock += dt
	now := int(t.Clock / t.Pace)
	at := g.objects[kindTicketWindow]
	if t.Got == 0 && now/ticketBeat != was/ticketBeat && now <= ticketHigh {
		g.all(Event{Kind: "ticket-beat", F: at.F, X: at.X, Z: at.Z})
	}
	if now > ticketHigh+int(ticketAsleep/t.Pace) {
		if p := g.player(t.lowest()); p != nil {
			g.wrongTurn(p, t.Held[p.id])
		} else {
			g.closeQueue()
		}
		return
	}
	for i, b := range t.Bones {
		if b == 0 || now < b {
			continue
		}
		if p := g.player(t.lowest()); p != nil && t.Held[p.id] < b {
			g.wrongTurn(p, t.Held[p.id])
			return
		}
		t.Bones[i], t.Last = 0, b
		g.all(Event{Kind: "ticket-bones", ID: queueBonesID(i), Turn: b, F: at.F, X: at.X, Z: at.Z})
		if len(t.Held) == 0 && !t.waiting() {
			g.rowDone()
			return
		}
	}
}

func queueBonesID(n int) string { return fmt.Sprintf("queue-bones-%d", n) }

// shush is the clerk hearing somebody in the row.
func (g *Game) shush(p *player) {
	t := &g.toys.Queue
	if t.Stage != queueRunning || t.Held[p.id] == 0 || t.Quiet[p.id] > 0 {
		return
	}
	t.Quiet[p.id] = ticketQuiet
	t.Loud[p.id]++
	t.Hush++
	at := g.objects[kindTicketWindow]
	g.all(Event{Kind: "ticket-shush", Who: p.id, Turn: ticketShush - t.Hush, F: at.F, X: at.X, Z: at.Z})
	if t.Hush < ticketShush {
		return
	}
	loud := p
	for _, q := range g.players {
		if t.Loud[q.id] > t.Loud[loud.id] {
			loud = q
		}
	}
	g.wrongTurn(loud, 0)
}

// queueThings has the counter, with the last number and how many tickets are out, the skeletons and who has a ticket. The
// numbers themselves are a secret until they are called.
func (g *Game) queueThings() []ThingState {
	t := &g.toys.Queue
	if !t.On || g.done.done[puzzleTicket] {
		return nil
	}
	list := []ThingState{{ID: kindTicketWindow, X: float64(t.Last), Z: math.Ceil(math.Max(0, t.Wait)), N: t.Stage}}
	for i := range ticketBones {
		n := 0 // still sitting there
		if i < len(t.Bones) {
			if n = 1; t.Bones[i] == 0 {
				n = 2
			}
		}
		list = append(list, ThingState{ID: queueBonesID(i), N: n})
	}
	for _, p := range g.players {
		if t.Held[p.id] > 0 {
			list = append(list, ThingState{ID: fmt.Sprintf("ticket-%d", p.id), N: 1})
		}
	}
	return list
}
