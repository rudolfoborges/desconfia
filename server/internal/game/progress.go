package game

import (
	"math"
	"slices"
)

// Which puzzles there are, which ones are solved and how many clues to each one the group has found.

const (
	firstHelp = 150 // seconds with nothing new until the butler helps
	nextHelp  = 120
)

type progress struct {
	done  map[string]bool            // solved puzzles
	open  map[string]bool            // open doors
	found map[string]map[string]bool // puzzle → objects with a clue that somebody has read
	idle  float64                    // how long nobody has found anything
	turn  int                        // which hint comes next, when there is more than one thing to do
}

func newProgress() progress {
	return progress{done: map[string]bool{}, open: map[string]bool{}, found: map[string]map[string]bool{}}
}

func (g *Game) progress() Progress {
	p := Progress{Doors: []string{}, Pot: slices.Concat(g.stew.pot, g.toys.Stamps.Done, g.toys.Map.down(), g.toys.Magnet.In)}
	if g.done.done[puzzleStamps] {
		p.Pot = append(p.Pot, paperID)
	}
	for _, z := range g.plot.Puzzles {
		found, total := g.tally(z.ID)
		p.Puzzles = append(p.Puzzles, PuzzleState{z.ID, g.done.done[z.ID], g.ready(z), found, total})
	}
	for _, b := range g.scenario.house.Boxes {
		if b.ID != "" && b.Kind != kindGate && g.done.open[b.ID] {
			p.Doors = append(p.Doors, b.ID)
		}
	}
	for id, at := range g.stew.strewn {
		p.Strewn = append(p.Strewn, Strewn{id, at.F, round2(at.X), round2(at.Z)})
	}
	return p
}

// tally is the count shown next to the puzzle: the clues read or, where there is nothing to read, how much is done.
func (g *Game) tally(puzzle string) (found, total int) {
	t := g.toys
	switch puzzle {
	case puzzleCandles:
		return len(t.Candles.Left), t.Candles.Want
	case puzzleSocks:
		return len(t.Socks.Paired) / 2, len(t.Socks.In) / 2
	case puzzleWake:
		return t.Wake.Count, t.Wake.Need
	case puzzlePhoto:
		return t.Photo.Shot, t.Photo.Need
	case puzzleRescue:
		return t.Rescue.Saved, t.Rescue.Want
	case puzzleStatue:
		return t.Statue.Taken, t.Statue.Want
	case puzzleGlasses:
		return t.Glasses.Up, t.Glasses.Need
	case puzzleScent:
		return t.Scent.Found, t.Scent.Need
	case puzzleXRay:
		return t.XRay.Caught, t.XRay.Need
	case puzzleCrane:
		return t.Crane.Got, t.Crane.Need
	case puzzleMap:
		return t.Map.laid(), len(t.Map.Slots)
	case puzzleMagnet:
		return len(t.Magnet.In), t.Magnet.Need
	case puzzleRefloat:
		return t.Refloat.Count, t.Refloat.Need
	case puzzleRam:
		return t.Ram.Dents, ramHits
	case puzzleScrawl:
		return t.Scrawl.Round, t.Scrawl.Need
	case puzzleShelves:
		return t.Shelves.Got, t.Shelves.Need
	case puzzleSurgery:
		return t.Surgery.At, len(t.Surgery.List)
	case puzzleGuinea:
		return t.Guinea.labeled(), len(t.Guinea.Labels)
	case puzzleHiccups:
		return t.Hiccups.Count, t.Hiccups.Need
	case puzzleBlend:
		return t.Blend.At, len(t.Blend.Want)
	case puzzleCotton:
		return t.Consult.Got, t.Consult.Need
	case puzzleTube:
		return t.Tube.Got, t.Tube.Need
	case puzzleMummy:
		return t.Mummy.unwound()
	case puzzleTicket:
		return t.Queue.Got, t.Queue.Need
	case puzzleJelly:
		return t.Jelly.Got, len(t.Jelly.Keys)
	case puzzleLaughter:
		return t.Laughter.Mark, laughMarks
	}
	return len(g.done.found[puzzle]), g.mystery.clues(puzzle)
}

// ready says whether everything the puzzle needs has been solved.
func (g *Game) ready(z Puzzle) bool { return g.missing(z.Needs) == "" }

func (g *Game) missing(needs []string) string {
	for _, id := range needs {
		if !g.done.done[id] {
			return id
		}
	}
	return ""
}

func (g *Game) news() {
	g.done.idle = 0
	g.all(g.progress())
}

// readPage hands a page to its reader. The clue counts for the group, but the text only goes to that person.
func (g *Game) readPage(p *player, id string) bool {
	page, ok := g.mystery.pages[id]
	if !ok {
		return false
	}
	p.pages++
	g.to(p.id, Read{Title: page.Title, Text: page.Text})
	g.jot(p, Memo{id, g.objects[id].Kind, page.Title, page.Text})
	if page.helps == "" {
		return true
	}
	p.knows[page.helps] = true
	if found := g.done.found[page.helps]; page.clue && !found[id] {
		if found == nil {
			found = map[string]bool{}
			g.done.found[page.helps] = found
		}
		found[id] = true
		g.news()
	}
	return true
}

// jot writes what the person read in their notebook, only once.
func (g *Game) jot(p *player, m Memo) {
	if slices.ContainsFunc(p.memos, func(old Memo) bool { return old.ID == m.ID }) {
		return
	}
	p.memos = append(p.memos, m)
	g.to(p.id, g.notebook(p))
}

// solve marks a puzzle as solved and rewards whoever acted and whoever had found a clue to it. Mere readers find out at the end.
func (g *Game) solve(id string, actors ...*player) {
	if g.done.done[id] {
		return
	}
	g.done.done[id] = true
	for _, p := range g.players {
		switch {
		case slices.Contains(actors, p):
			p.solved++
		case p.knows[id]:
			p.informed++
		}
	}
	g.closePanels(id)
	if id == g.plot.final() {
		g.file.voting = true
	}
	g.all(Event{Kind: "solved", ID: id, Who: actors[0].id})
	g.news()
	g.tellCase()
	if g.file.voting {
		g.showBell()
	}
}

// answer is the one that was missing, for the group to regret at the end.
func (g *Game) answer() string {
	for _, z := range g.plot.Puzzles {
		if !g.done.done[z.ID] && g.mystery.answers[z.ID] != "" {
			return g.mystery.answers[z.ID]
		}
	}
	return ""
}

// help makes the butler give a plainer hint when nobody has found anything new for a while.
func (g *Game) help(dt float64) {
	if g.done.idle += dt; g.done.idle < firstHelp || g.killer.state != resting {
		return
	}
	g.done.idle = firstHelp - nextHelp
	var tips []string
	if slices.ContainsFunc(g.plot.Clues, g.loose) {
		tips = append(tips, "help-clue")
	}
	for _, z := range g.plot.Puzzles {
		if g.ready(z) && !g.done.done[z.ID] {
			tips = append(tips, helpID(z.ID, len(g.done.found[z.ID]) < g.mystery.clues(z.ID)))
		}
	}
	if g.file.voting {
		tips = append(tips, "help-vote")
	}
	g.all(Event{Kind: "help", ID: tips[g.done.turn%len(tips)]})
	g.done.turn++
}

// helpID is the line "hint-<id>": one for whoever is still looking for clues, another for whoever has them all.
func helpID(puzzle string, searching bool) string {
	if searching {
		return "help-" + puzzle + "-find"
	}
	return "help-" + puzzle + "-use"
}

// useDoor opens a door if the group has what it asks for. The key belongs to everybody.
func (g *Game) useDoor(p *player, id string) {
	if g.done.open[id] {
		return
	}
	if puzzle := g.missing(g.plot.doors[id]); puzzle != "" {
		g.note(p, id+"-"+puzzle, "")
		return
	}
	g.done.open[id] = true
	g.rebuild()
	g.all(Event{Kind: "door", ID: id, Who: p.id})
	g.news()
}

// rebuild makes the plan again with the doors that have opened.
func (g *Game) rebuild() {
	g.base = g.scenario.house.without(g.done.open)
	g.refit()
	// To measure paths, the lift counts as open: whoever is in it needs a hiding place too.
	// The spring doors too, because all of them are open while the killer is around.
	open := g.base
	open.Boxes = slices.DeleteFunc(slices.Clone(open.Boxes), func(b Box) bool { return b.Kind == kindGate || b.Kind == kindNightDoor })
	g.walks, g.toHide = newWalks(open), map[string]map[square]float64{}
}

// walkTo is the walking distance from p to a hiding place.
func (g *Game) walkTo(hide string, p Vec) float64 {
	far, ok := g.toHide[hide]
	if !ok {
		far = g.walks.from(g.objects[hide].pos())
		g.toHide[hide] = far
	}
	return to(far, p)
}

func round2(v float64) float64 { return math.Round(v*100) / 100 }
