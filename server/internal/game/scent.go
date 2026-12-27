package game

import (
	"strings"
)

// The scent: identical boxes are spread around the ship, and one of them holds a cheese that can be smelled from afar.
// Who smells it can't stand being near it. Who wears a clothespin on the nose can, and is the only one who opens the
// boxes, but smells nothing. A wrong box offends the cheese, which moves.

const (
	puzzleScent = "scent"
	pegID       = "clothespin"

	scentNear  = 4.5  // meters, walking, from which nobody without a clothespin can take it
	scentAgain = 4.0  // seconds between one retch and the next
	scentAway  = 8.0  // how far the cheese goes when it moves
	scentSniff = 0.25 // seconds between one sniff and the next
	pegHold    = 45.0 // seconds until the clothespin springs off
	scentCrowd = 4    // up to this many people look for two cheeses; more, for three
	sillyBoxes = 6    // what is in the wrong ones, in web/src/main.ts

	noseShut = -1 // the level of who wears the clothespin
)

// scentSteps are the distances, walking, at which the smell gets stronger.
var scentSteps = []float64{24, 16, 10, 6.5}

type Scent struct {
	Need, Found int
	At          string          // the box with the cheese: only the server knows
	Level       map[int]int     // the last level told to each person
	Retch       map[int]float64 // seconds until each one can retch again
	Peg         float64         // how long the clothespin still holds
	Sniff       float64
	Silly       int
}

// Smell is how strong the cheese is where one person stands. Only that person gets it.
type Smell struct{ Level int }

// scent hides the first cheese far from the clothespin: whoever goes for it still has a nose to lose.
func (d *draw) scent(peg Object, boxes []Object) {
	t := &d.toys.Scent
	if t.Need = 2; d.people > scentCrowd {
		t.Need = 3
	}
	var far []string
	for _, b := range boxes {
		if dist(b.pos(), peg.pos()) >= scentAway {
			far = append(far, b.ID)
		}
	}
	t.At, t.Silly = pick(d.r, far), d.r.IntN(sillyBoxes)
	d.thing(peg, pegID, kindItem, "o prendedor de roupa")
}

func (g *Game) stashes() []string {
	var ids []string
	for _, o := range g.plot.Objects {
		if o.Kind == kindStash {
			ids = append(ids, o.ID)
		}
	}
	return ids
}

func (g *Game) openStash(p *player, id string) {
	t := &g.toys.Scent
	at := g.objects[id]
	switch {
	case g.solvedNote(p, puzzleScent):
	case p.item != pegID:
		g.note(p, "scent-nose", "")
	case id != t.At:
		t.Peg, t.Silly = pegHold, (t.Silly+1)%sillyBoxes
		p.mess++
		g.done.idle = 0
		g.hideCheese(id)
		g.all(Event{Kind: "stash", Who: p.id, ID: id, F: at.F, X: at.X, Z: at.Z, Turn: t.Silly})
	default:
		t.Peg = pegHold
		t.Found++
		p.knows[puzzleScent] = true
		g.all(Event{Kind: "cheese", Who: p.id, ID: id, F: at.F, X: at.X, Z: at.Z, Turn: t.Found})
		if t.Found == t.Need {
			t.At = ""
			g.solve(puzzleScent, p)
			return
		}
		g.hideCheese(id)
		g.news()
	}
}

// hideCheese puts it in a box far from this one.
func (g *Game) hideCheese(from string) {
	var far, any []string
	for _, id := range g.stashes() {
		if id == from || id == g.toys.Scent.At {
			continue
		}
		any = append(any, id)
		if at := g.objects[id].pos(); at.F != g.objects[from].F || flat(at, g.objects[from].pos()) >= scentAway {
			far = append(far, id)
		}
	}
	if len(far) > 0 {
		any = far
	}
	g.toys.Scent.At = pick(g.rng, any)
}

func (g *Game) tickScent(dt float64) {
	t := &g.toys.Scent
	if t.Need == 0 {
		return
	}
	for id, left := range t.Retch {
		if t.Retch[id] = left - dt; left <= dt {
			delete(t.Retch, id)
		}
	}
	if t.At != "" {
		g.springPeg(dt)
	}
	if t.Sniff -= dt; t.Sniff > 0 {
		return
	}
	t.Sniff = scentSniff
	for _, p := range g.players {
		if !p.connected {
			delete(t.Level, p.id)
			continue
		}
		level := g.smells(p)
		if was, told := t.Level[p.id]; !told && level != 0 || told && was != level {
			g.to(p.id, Smell{level})
		}
		if t.Level[p.id] = level; level > 0 {
			g.retch(p)
		}
		if level >= len(scentSteps)-1 {
			p.knows[puzzleScent] = true
		}
	}
}

// springPeg makes the clothespin jump off after a while, so somebody else gets the nose for it.
func (g *Game) springPeg(dt float64) {
	t := &g.toys.Scent
	for _, p := range g.players {
		if p.item != pegID {
			continue
		}
		if t.Peg <= 0 {
			t.Peg = pegHold // just put on
			g.note(p, "scent-peg", "")
		}
		if t.Peg -= dt; t.Peg <= 0 {
			g.dropItem(p)
			g.all(Event{Kind: "peg", Who: p.id, F: p.pos.F, X: p.pos.X, Z: p.pos.Z})
		}
		return
	}
	t.Peg = 0
}

// smells is how strong the cheese is for one person, from 0 to 4.
func (g *Game) smells(p *player) int {
	t := &g.toys.Scent
	switch {
	case t.At == "":
		return 0
	case p.item == pegID:
		return noseShut
	}
	level, far := 0, g.walkTo(t.At, p.pos)
	for _, step := range scentSteps {
		if far <= step {
			level++
		}
	}
	return level
}

// retch knocks down who gets too close. Not with the killer aboard: that is trouble enough.
func (g *Game) retch(p *player) {
	t := &g.toys.Scent
	if _, wait := t.Retch[p.id]; wait || !p.free() || p.fall || g.killer.state != resting || g.walkTo(t.At, p.pos) > scentNear {
		return
	}
	t.Retch[p.id] = scentAgain
	g.done.idle = 0
	g.all(Event{Kind: "gag", Who: p.id, F: p.pos.F, X: p.pos.X, Z: p.pos.Z})
}

func isStash(id string) bool { return strings.HasPrefix(id, kindStash+"-") }
