package game

import "slices"

// The consultation: whoever sits down gets cotton in the ears and hears nobody, so the friends have to act out the complaint
// that is written on the file at the reception. A complaint is two gestures put together, in any order, and the desk has a few
// that look alike. The doctor hears the wrong one gladly, and prescribes a diet.

const (
	puzzleCotton = "cotton"

	mimeCount    = 6 // hands on the head, on the belly, a jump, the shivers, a spin and a fall
	mimeEvery    = 0.7
	deskCards    = 8
	consultRest  = 1.6  // seconds the doctor takes to write
	dietLasts    = 14.0 // seconds
	consultCrowd = 4    // with more people than this, one more patient
)

const (
	kindConsult = "consult-desk"
	kindFile    = "consult-file"
)

var (
	patientSeat = Vec{13.15, 1.4, 0}
	// From where the patient can see somebody: the triage room, and the corridor in front of its door.
	mimeStage = []Area{{8.6, 0, 15, 5.4}, {11.4, 5.4, 14.5, 7.95}}
)

// complaints are all the pairs of gestures. The browser has a name for each one, in the same order.
var complaints = func() (all [][2]int) {
	for a := range mimeCount {
		for b := a + 1; b < mimeCount; b++ {
			all = append(all, [2]int{a, b})
		}
	}
	return all
}()

// Consult is the case of now: the cards on the desk, as places in complaints, and which of them is the right one.
type Consult struct {
	On    bool
	Cards []int
	Right int
	Got   int
	Need  int
	Rest  float64
	Read  map[int]bool    // who knows what the file says
	Mute  map[int]float64 // until this person can make another gesture
	Crew  map[int]bool
	Out   int // who got the last one wrong: the doctor wants to see somebody else
}

func (d *draw) consult() {
	t := &d.toys.Consult
	t.On, t.Need = true, 3
	if d.people > consultCrowd {
		t.Need = 4
	}
	t.Cards = dealCase(d.r.Perm, -1)
	t.Right = d.r.IntN(deskCards)
}

// dealCase puts on the desk one complaint, the ones that have a gesture in common with it, and strangers.
func dealCase(perm func(int) []int, last int) []int {
	order := slices.DeleteFunc(perm(len(complaints)), func(c int) bool { return c == last })
	main := complaints[order[0]]
	slices.SortStableFunc(order[1:], func(a, b int) int { return shares(complaints[b], main) - shares(complaints[a], main) })
	// Half of them look like the right one. The rest is there so that seeing a single gesture is not enough either.
	cards := slices.Concat(order[:1+deskCards/2], order[len(order)-deskCards/2+1:])
	slices.Sort(cards)
	return cards
}

func shares(a, b [2]int) int {
	n := 0
	for _, x := range a {
		if x == b[0] || x == b[1] {
			n++
		}
	}
	return n
}

func (t *Consult) complaint() int { return t.Cards[t.Right] }

// nextCase changes the file. Whoever is still looking at it reads the new one.
func (g *Game) nextCase() {
	t := &g.toys.Consult
	last := t.complaint()
	t.Cards = dealCase(g.rng.Perm, last)
	t.Right = g.rng.IntN(len(t.Cards))
	clear(t.Read)
	for _, p := range g.players {
		if p.panel == kindFile || p.watch == kindFile {
			t.Read[p.id] = true
		}
	}
	g.showFile()
	g.showConsult()
}

func (g *Game) showFile() {
	g.show(kindFile, Show{Kind: kindFile, Nums: []int{g.toys.Consult.complaint()}})
}

func (g *Game) showConsult() {
	t := &g.toys.Consult
	g.show(kindConsult, Show{Kind: kindConsult, Nums: append([]int{t.Got, t.Need}, t.Cards...)})
}

func (g *Game) useFile(p *player) {
	t := &g.toys.Consult
	if g.solvedNote(p, puzzleCotton) {
		return
	}
	p.knows[puzzleCotton] = true
	t.Read[p.id] = true
	g.open(p, kindFile, Open{})
	g.showFile()
}

func (g *Game) useConsult(p *player) {
	t := &g.toys.Consult
	switch {
	case g.solvedNote(p, puzzleCotton):
		return
	case t.Out == p.id && g.Connected() > MinPlayers:
		g.note(p, "consult-again", "")
		return
	}
	if by := g.at(kindConsult); by != nil && by != p {
		g.note(p, "consult-busy", by.name) // the room is for the gestures, and an audience would only cover them
		return
	}
	if t.Read[p.id] {
		g.nextCase()
		g.note(p, "consult-swap", "")
	}
	p.knows[puzzleCotton] = true
	p.pos, p.yaw = patientSeat, heading(patientSeat, Vec{patientSeat.X, patientSeat.Z + 1, 0})
	g.fix(p)
	g.open(p, kindConsult, Open{Size: len(t.Cards)})
	g.showConsult()
}

// diagnose is the patient picking what the friends are trying to say.
func (g *Game) diagnose(p *player, card int) {
	t := &g.toys.Consult
	if !t.On || t.Rest > 0 || card < 0 || card >= len(t.Cards) || !g.handling(p, kindConsult) {
		return
	}
	g.touch(p)
	g.done.idle = 0
	t.Rest = consultRest
	t.Crew[p.id] = true
	e := Event{Kind: "consult-right", Who: p.id, ID: complaintID(t.Cards[card]), Turn: t.Got + 1, X: patientSeat.X, Z: patientSeat.Z}
	if card != t.Right {
		e.Kind, e.Turn = "consult-wrong", t.Got
		p.mess++
		p.soup = soup{taste: soupThin, last: soupThin, left: dietLasts}
		t.Out = p.id
		g.all(e)
		g.leavePanel(p) // the browser closes it by the event
		g.nextCase()
		return
	}
	t.Got++
	t.Out = 0
	g.all(e)
	if t.Got >= t.Need {
		g.solve(puzzleCotton, g.team(p, t.Crew)...)
		return
	}
	g.nextCase()
	g.news()
}

func complaintID(n int) string { return string(rune('a' + n)) }

// mime is a gesture of somebody who is in sight of the patient.
func (g *Game) mime(p *player, n int) {
	t := &g.toys.Consult
	if !t.On || g.done.done[puzzleCotton] || n < 0 || n >= mimeCount || !p.free() || p.panel != "" || t.Mute[p.id] > 0 || g.at(kindConsult) == nil {
		return
	}
	if p.pos.F != 0 || !slices.ContainsFunc(mimeStage, func(a Area) bool { return a.holds(p.pos) }) {
		return
	}
	t.Mute[p.id] = mimeEvery
	t.Crew[p.id] = true
	g.done.idle = 0
	g.all(Event{Kind: "mime", Who: p.id, Turn: n, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
}

func (g *Game) tickConsult(dt float64) {
	t := &g.toys.Consult
	if t.Rest > 0 {
		t.Rest -= dt
	}
	for id, left := range t.Mute {
		if t.Mute[id] = left - dt; t.Mute[id] <= 0 {
			delete(t.Mute, id)
		}
	}
}

// consultThings says who is in the chair.
func (g *Game) consultThings() []ThingState {
	t, o := &g.toys.Consult, g.objects[kindConsult]
	if !t.On || g.done.done[puzzleCotton] {
		return nil
	}
	n := 0
	if p := g.at(kindConsult); p != nil {
		n = p.id
	}
	return []ThingState{{ID: kindConsult, F: o.F, X: o.X, Z: o.Z, N: n}}
}
