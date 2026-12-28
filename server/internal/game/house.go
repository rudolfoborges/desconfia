package game

import "math"

// Vec is a point on the floor of the house, in metres. F is the level: 0 is the ground floor and -1 is the cellar.
type Vec struct {
	X float64
	Z float64
	F int
}

// flat measures on the plan only, without the level.
func flat(a, b Vec) float64 { return math.Hypot(a.X-b.X, a.Z-b.Z) }

// dist is the distance between two points. Another level is always too far.
func dist(a, b Vec) float64 { return flat(a, b) + 100*math.Abs(float64(a.F-b.F)) }

type Floor struct {
	F    int
	Name string
	X1   float64
	Z1   float64
	X2   float64
	Z2   float64
}

// Box is a wall, a door or a piece of furniture. Y is the height of its base; when Y > 0 people can pass below.
type Box struct {
	Kind string
	ID   string // only doors, which can open, and what some plot takes out of the way
	F    int
	X1   float64
	Z1   float64
	X2   float64
	Z2   float64
	Y    float64
	H    float64
}

func (b Box) solid() bool { return b.Y == 0 }

// tall says whether the box blocks the killer's view.
func (b Box) tall() bool { return b.solid() && b.H >= 1.5 }

// wall says whether the box separates two rooms.
func (b Box) wall() bool {
	return b.solid() && (b.Kind == kindWall || b.Kind == kindDoor || b.Kind == kindGate || b.Kind == kindAirlockDoor || b.Kind == kindNightDoor)
}

// Stair joins level F to the one above. The rectangle is the opening, and it goes up in the direction of DX and DZ.
// Whoever is on the first half counts as on the lower level; on the second, as on the upper one.
type Stair struct {
	F  int
	X1 float64
	Z1 float64
	X2 float64
	Z2 float64
	DX int
	DZ int
}

func (s Stair) holds(p Vec) bool {
	return (p.F == s.F || p.F == s.F+1) && p.X > s.X1 && p.X < s.X2 && p.Z > s.Z1 && p.Z < s.Z2
}

// climbed goes from 0, at the foot of the stairs, to 1, at the top.
func (s Stair) climbed(p Vec) float64 {
	switch {
	case s.DX > 0:
		return (p.X - s.X1) / (s.X2 - s.X1)
	case s.DX < 0:
		return (s.X2 - p.X) / (s.X2 - s.X1)
	case s.DZ > 0:
		return (p.Z - s.Z1) / (s.Z2 - s.Z1)
	}
	return (s.Z2 - p.Z) / (s.Z2 - s.Z1)
}

// Object is something people can use.
type Object struct {
	ID    string
	Kind  string
	Label string
	F     int
	X     float64
	Y     float64 // height from the floor of its level
	Z     float64
}

func (o Object) pos() Vec { return Vec{o.X, o.Z, o.F} }

// House is the plan that the server checks and the browser draws.
type House struct {
	Floors  []Floor
	Stairs  []Stair
	Boxes   []Box
	Objects []Object
}

const (
	kindWall = "wall"
	kindDoor = "door"

	kindBook   = "book"
	kindLetter = "letter"
	kindMark   = "mark"
	kindClue   = "clue"
	kindPoem   = "picture"
	kindSafe   = "safe"
	kindLever  = "lever"
	kindClock  = "clock"
	kindPanel  = "fuse-box"
	kindChest  = "chest"
	kindHide   = "hideout"
	kindCloset = "wardrobe"
	kindFruit  = "fruit-bowl"
	kindSoup   = "cauldron"
	kindBell   = "bell"

	// From O jantar do general. An object that is one of a kind has its kind as ID.
	kindSeats = "seating"
	kindDisc  = "gramophone"
	kindPiano = "piano"
	kindTray  = "tray"
	kindTable = "set-table"
	kindItem  = "ingredient"
)

// settle corrects the level of whoever is on a staircase.
func (h House) settle(p Vec) Vec {
	for _, s := range h.Stairs {
		if s.holds(p) {
			p.F = s.F
			if s.climbed(p) >= 0.5 {
				p.F++
			}
			return p
		}
	}
	return p
}

// levels are the ones from which somebody can be seen: on a staircase, the lower and the upper one.
func (h House) levels(p Vec) []int {
	for _, s := range h.Stairs {
		if s.holds(p) {
			return []int{s.F, s.F + 1}
		}
	}
	return []int{p.F}
}

// sees says whether nothing tall blocks the view between two points.
func (h House) sees(a, b Vec) bool {
	for _, f := range h.levels(a) {
		for _, g := range h.levels(b) {
			if f == g && !h.crosses(Vec{a.X, a.Z, f}, Vec{b.X, b.Z, f}, Box.tall) {
				return true
			}
		}
	}
	return false
}

// blocked says whether a circle of radius r at p touches something solid or leaves the floor.
func (h House) blocked(p Vec, r float64) bool {
	inside := false
	for _, f := range h.Floors {
		inside = inside || f.F == p.F && p.X >= f.X1 && p.Z >= f.Z1 && p.X <= f.X2 && p.Z <= f.Z2
	}
	if !inside {
		return true
	}
	for _, b := range h.Boxes {
		if b.F != p.F || !b.solid() {
			continue
		}
		nx := math.Max(b.X1, math.Min(p.X, b.X2))
		nz := math.Max(b.Z1, math.Min(p.Z, b.Z2))
		if math.Hypot(p.X-nx, p.Z-nz) < r {
			return true
		}
	}
	return false
}

// crosses says whether the segment a-b goes through some box that keep accepts.
func (h House) crosses(a, b Vec, keep func(Box) bool) bool {
	for _, box := range h.Boxes {
		if (box.F == a.F || box.F == b.F) && keep(box) && segmentHits(a, b, box) {
			return true
		}
	}
	return false
}

func segmentHits(a, b Vec, box Box) bool {
	_, hits := segmentEnters(a, b, box)
	return hits
}

// segmentEnters also says at which part of the segment it enters the box, from 0 to 1.
func segmentEnters(a, b Vec, box Box) (float64, bool) {
	t0, t1 := 0.0, 1.0
	clip := func(start, delta, lo, hi float64) bool {
		if math.Abs(delta) < 1e-9 {
			return start > lo && start < hi
		}
		u, v := (lo-start)/delta, (hi-start)/delta
		if u > v {
			u, v = v, u
		}
		t0, t1 = math.Max(t0, u), math.Min(t1, v)
		return t0 < t1
	}
	hits := clip(a.X, b.X-a.X, box.X1, box.X2) && clip(a.Z, b.Z-a.Z, box.Z1, box.Z2)
	return t0, hits
}

// without is the same house without the doors that have opened.
func (h House) without(open map[string]bool) House {
	boxes := make([]Box, 0, len(h.Boxes))
	for _, b := range h.Boxes {
		if b.ID == "" || !open[b.ID] {
			boxes = append(boxes, b)
		}
	}
	h.Boxes = boxes
	return h
}
