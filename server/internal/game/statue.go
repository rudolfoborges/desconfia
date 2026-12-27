package game

import "slices"

// The statue: the diva rehearses with her back to the salon, and the group crosses it to take a microphone from her
// hand. When she stops singing and turns around, nobody may move. Who does gets the high note in the ear, back at the line.

const (
	puzzleStatue = "statue"

	divaWarn   = 0.9 // seconds from the held note to her eyes
	divaGrace  = 0.45
	divaSings  = 2.2 // at least, and up to divaMore longer
	divaMore   = 2.6
	divaLooks  = 1.8
	divaStares = 1.4
	divaSlack  = 0.3 // meters somebody can still move while she looks
	divaFakes  = 0.2 // how often the held note was only a held note
	startLine  = 18.6
)

type divaMood int

const (
	divaSinging divaMood = iota
	divaWarning
	divaWatching
	divaGone // without a microphone, there is no show
)

var (
	divaStage = Area{6.1, 0.1, 10.4, 7.2}
	divaSalon = Area{10.4, 0.1, 20.4, 7.2}
	// Where the scream sends people, one place for each.
	divaBack = on(0, 19.5, 1.2, 19.5, 2.4, 19.4, 3.6, 19.4, 4.8, 19.5, 6, 18.9, 6.5)
)

type Statue struct {
	Want   int
	Taken  int
	Mood   divaMood
	Left   float64      // seconds to the next mood
	Bluff  bool         // this time she will not turn
	Looked float64      // how long she has been looking
	From   map[int]Vec  // where each one was when she turned
	Fair   map[int]bool // who has come from the line since the last scream
}

func (d *draw) statue() {
	d.toys.Statue.Want, d.toys.Statue.Left = (d.people+1)/2, divaSings
}

// rehearsing says if a person is on the way between the line and her.
func rehearsing(p *player) bool {
	return p.free() && p.pos.F == 0 && (divaStage.holds(p.pos) || divaSalon.holds(p.pos))
}

func (g *Game) useDiva(p *player) {
	t := &g.toys.Statue
	switch {
	case g.solvedNote(p, puzzleStatue):
	case t.Mood == divaWatching:
		g.scream(p)
	case !t.Fair[p.id]:
		g.note(p, "statue-line", "")
	default:
		delete(t.Fair, p.id)
		t.Taken++
		p.knows[puzzleStatue] = true
		g.all(Event{Kind: "mic", Who: p.id, ID: kindDiva, Turn: t.Taken})
		if t.Taken < t.Want {
			t.Mood, t.Left, t.Bluff = divaWarning, divaWarn, false // she noticed something
			g.news()
			return
		}
		t.Mood = divaGone
		g.solve(puzzleStatue, p)
	}
}

func (g *Game) tickStatue(dt float64) {
	t := &g.toys.Statue
	if t.Want == 0 || g.done.done[puzzleStatue] {
		return
	}
	crowd := false
	for _, p := range g.players {
		if !rehearsing(p) {
			delete(t.Fair, p.id)
			delete(t.From, p.id)
			continue
		}
		crowd = true
		if p.pos.X >= startLine && !t.Fair[p.id] {
			t.Fair[p.id] = true
			p.knows[puzzleStatue] = true
		}
	}
	// Nobody to impress, everybody running for their lives, or the floor running with everybody: she sings for herself.
	if !crowd || g.killer.state != resting || g.tilting() {
		t.Mood, t.Left = divaSinging, divaSings
		return
	}
	if t.Mood == divaWatching {
		g.stare(dt)
	}
	if t.Left -= dt; t.Left > 0 {
		return
	}
	switch t.Mood {
	case divaSinging:
		t.Mood, t.Left, t.Bluff = divaWarning, divaWarn, g.rng.Float64() < divaFakes
	case divaWarning:
		if t.Bluff {
			t.Mood, t.Left = divaSinging, divaSings
			return
		}
		t.Mood, t.Left, t.Looked = divaWatching, divaLooks+divaStares*g.rng.Float64(), 0
		clear(t.From)
	case divaWatching:
		t.Mood, t.Left = divaSinging, divaSings+divaMore*g.rng.Float64()
	}
}

// stare catches who moves. Behind the line, people may do what they want.
func (g *Game) stare(dt float64) {
	t := &g.toys.Statue
	if t.Looked += dt; t.Looked < divaGrace {
		return
	}
	for _, p := range g.players {
		if !rehearsing(p) || p.pos.X >= startLine {
			continue
		}
		from, ok := t.From[p.id]
		if !ok {
			t.From[p.id] = p.pos
		} else if dist(from, p.pos) > divaSlack {
			g.scream(p)
		}
	}
}

// scream sends somebody back to the line.
func (g *Game) scream(p *player) {
	t := &g.toys.Statue
	delete(t.From, p.id)
	p.mess++
	g.done.idle = 0
	g.leavePanel(p)
	p.pos = divaBack[slices.Index(g.players, p)%len(divaBack)]
	g.fix(p)
	g.all(Event{Kind: "scream", Who: p.id, ID: kindDiva})
}

func (g *Game) statueThings() []ThingState {
	t := &g.toys.Statue
	if t.Want == 0 {
		return nil
	}
	n := t.Mood
	if g.done.done[puzzleStatue] {
		n = divaGone
	}
	return []ThingState{{ID: kindDiva, N: int(n)}}
}
