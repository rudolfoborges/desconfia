package game

import (
	"math"
	"slices"
)

// The ghost sheet: two holes in a bed sheet, and the killer takes the person for covered furniture. Whoever got away from
// him without hiding wins it, and wears it in one of the next blackouts to go around the house while he looks for the rest.

const (
	sheetNear  = 10.0 // meters from him, on the same floor, that make an escape worth the sheet
	sheetKeep  = 2    // blackouts until it goes back to the laundry
	sheetStare = 4.0  // from here he notices that this piece of furniture is new
	sheetGap   = 2.0  // how far he stops to sniff a sheet that laughed
	sheetReach = 4.0  // from here a second laugh gives it away
	sheetPause = 2.6  // seconds he spends on the new furniture
)

const sheetLines = 3 // lines sheet-<n>, in web/src/lines.json

// Sheet: there is only one in the house, and each person wins it once in a match.
type Sheet struct {
	Owner int // 0 while it is in the laundry
	Left  int // blackouts it still waits for the owner
	On    bool
	Had   []int           // who has already won it in this match
	Near  map[int]float64 // how close he came to each person in this pass
	Eyed  bool            // he has already remarked on it in this pass
	Lean  bool            // the last time he stopped, it was to look at it
}

// Linen tells a person that the sheet is with them, and for how many blackouts. Nobody else knows.
type Linen struct{ Left int }

// covered: from the lights going out until they are back, once it is on.
func (g *Game) covered(p *player) bool { return g.sheet.On && g.sheet.Owner == p.id }

func (g *Game) tellSheet(p *player) {
	if g.sheet.Owner == p.id && !g.sheet.On {
		g.to(p.id, Linen{g.sheet.Left})
		return
	}
	g.to(p.id, Linen{})
}

func (g *Game) wearSheet(p *player) {
	s := &g.sheet
	if s.Owner != p.id || s.On || !p.free() {
		return
	}
	if g.killer.state == resting {
		g.note(p, "sheet-early", "")
		return
	}
	s.On = true
	g.tellSheet(p)
}

// washSheet takes it back to the laundry.
func (g *Game) washSheet() {
	s := &g.sheet
	owner := g.player(s.Owner)
	s.Owner, s.Left, s.On = 0, 0, false
	if owner != nil {
		g.tellSheet(owner)
	}
}

// brush remembers how close he came to a person who is out in the open.
func (g *Game) brush(p *player) {
	if !p.free() || !p.loose || p.hidNow || p.pos.F != g.killer.pos.F {
		return
	}
	s := &g.sheet
	if s.Near == nil {
		s.Near = map[int]float64{}
	}
	d := flat(g.killer.pos, p.pos)
	if was, ok := s.Near[p.id]; !ok || d < was {
		s.Near[p.id] = d
	}
}

// spots says whether he recognizes a person. Under the sheet, only who runs before his eyes or bumps into him.
func (g *Game) spots(p *player) bool {
	k := g.killer
	return k.notices(g.house, p.pos) && (!g.covered(p) || p.run || flat(k.pos, p.pos) <= killerTouch)
}

// wonder makes him stop, once a pass, at the new furniture. Meanwhile he sees nobody.
func (g *Game) wonder() {
	k, s := &g.killer, &g.sheet
	p := g.player(s.Owner)
	if s.Eyed || p == nil || !g.covered(p) || !p.free() || !k.notices(g.house, p.pos) || flat(k.pos, p.pos) > sheetStare {
		return
	}
	s.Eyed, s.Lean = true, true
	k.yaw, k.gloat = heading(k.pos, p.pos), sheetPause
	g.say("sheet", sheetLines)
}

// bravest is who had him closest in this pass and got away without hiding, or nil. Comes before endPass forgets the pass.
func (g *Game) bravest() *player {
	var best *player
	for _, p := range g.players {
		d, near := g.sheet.Near[p.id]
		if !near || d > sheetNear || !p.loose || p.hidNow || !p.connected || slices.Contains(g.sheet.Had, p.id) {
			continue
		}
		if best == nil || d < g.sheet.Near[best.id] {
			best = p
		}
	}
	return best
}

// foldSheet settles where the sheet is when the lights come back.
func (g *Game) foldSheet(next *player) {
	s := &g.sheet
	s.Near, s.Eyed, s.Lean = nil, false, false
	owner := g.player(s.Owner)
	switch {
	case s.Owner == 0:
	case owner == nil || s.On:
		g.washSheet()
	case s.Left <= 1:
		g.washSheet()
		g.note(owner, "sheet-gone", "")
	default:
		s.Left--
		g.tellSheet(owner)
	}
	if s.Owner == 0 && next != nil {
		s.Owner, s.Left = next.id, sheetKeep
		s.Had = append(s.Had, next.id)
		g.tellSheet(next)
		g.note(next, "sheet-won", "")
	}
}

// stopShort ends a path some meters before its last point.
func stopShort(from Vec, path []Vec, short float64) []Vec {
	for n := len(path); n > 0; n = len(path) {
		before, last := from, path[n-1]
		if n > 1 {
			before = path[n-2]
		}
		d := flat(before, last)
		if d > short {
			t := math.Max(0, 1-short/d)
			path[n-1] = Vec{before.X + (last.X-before.X)*t, before.Z + (last.Z-before.Z)*t, last.F}
			return path
		}
		short -= d
		path = path[:n-1]
	}
	return []Vec{from}
}
