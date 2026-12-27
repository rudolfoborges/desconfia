package game

import (
	"fmt"
	"math"
	"slices"
	"strings"
)

// The doctor's handwriting: a prescription painted in pieces over the walls of a whole floor. From one single spot the
// pieces come together into a face. Whoever finds the spot describes it, and somebody else, at the pharmacy, takes the bottle
// with the same face on it. The wrong medicine makes whoever took it ill.
//
// The page only gets the pieces of paint, never the spot. The server throws the drawing from there onto the walls.

const (
	puzzleScrawl = "scrawl"

	scrawlFloor   = 1
	scrawlEye     = 1.5  // the height of the eyes, the same as in the browser
	scrawlSize    = 0.36 // the tangent of half of the angle that the drawing takes
	scrawlPen     = 0.075
	scrawlStep    = 0.05
	scrawlNear    = 0.55 // who is this close to the spot sees the face
	scrawlFacing  = 0.6
	scrawlHelp    = 80.0 // seconds in the same round until footprints show the spot
	scrawlBottles = 6
	scrawlShade   = 0.01 // from the wall to the paint
)

const (
	kindBottles   = "bottles"
	footprintsID  = "footprints"
	kindFootprint = "footprints"
)

// Scrawl is the prescription of this round. Eye and Yaw are secret until the footprints show up.
type Scrawl struct {
	On      bool
	Round   int
	Need    int
	Eye     Vec
	Yaw     float64
	Face    []int
	Bottles [][]int
	Clock   float64
	Seen    map[int]bool // who has seen the face in this round
}

// Paint is every piece of the drawing, for the whole house: four corners, with x, y and z each.
type Paint struct {
	F      int
	Pieces [][12]float64
}

// scrawlSpots are places from where the drawing falls on several walls, near and far, with nothing in front.
// They came out of a search over the whole floor, and TestScrawlSpots checks them.
var scrawlSpots = []struct{ X, Z, Yaw float64 }{
	{27.72, 10.94, 0.35}, {27.9, 6.24, 4.86}, {21.56, 6.45, 5.29}, {22.96, 6.08, 1.1}, {9.01, 7.25, 0.19}, {7.29, 6.82, 5.45}, {12.29, 6.61, 3.91},
	{17.65, 8.71, 2.52}, {29.48, 9.3, 1.23}, {29.18, 7.41, 2.06}, {7.42, 9.74, 5.52}, {16.68, 6.94, 0.71}, {10.19, 6.49, 5.23}, {15.19, 9.54, 3.44},
	{19.23, 9.85, 6.05}, {4.94, 3.07, 5.37}, {12.2, 9.36, 5.47}, {19.19, 6.55, 2.37}, {28.4, 8.57, 5.1}, {23.79, 9.93, 0.2}, {3.97, 1.87, 5.05},
}

// faceParts is how many ways there are to draw each part: the head, the eyes, the mouth and what is on top.
var faceParts = []int{4, 4, 4, 4}

func (d *draw) scrawl() {
	t := &d.toys.Scrawl
	t.On, t.Need = true, 3
	if d.people == 2 {
		t.Need = 2
	}
	t.next(d.r.IntN)
}

// next makes up another face, seen from another spot, and fills the shelf with bottles that look like it.
func (t *Scrawl) next(intn func(int) int) {
	was := t.Eye
	for range 20 {
		s := scrawlSpots[intn(len(scrawlSpots))]
		t.Eye, t.Yaw = Vec{s.X, s.Z, scrawlFloor}, s.Yaw
		if flat(was, t.Eye) > 3 {
			break
		}
	}
	face := make([]int, len(faceParts))
	for i, n := range faceParts {
		face[i] = intn(n)
	}
	t.Face, t.Bottles, t.Clock = face, [][]int{face}, 0
	clear(t.Seen)
	for len(t.Bottles) < scrawlBottles { // each of the others is wrong in one part or two
		other := slices.Clone(face)
		for range 1 + intn(2) {
			i := intn(len(other))
			other[i] = (other[i] + 1 + intn(faceParts[i]-1)) % faceParts[i]
		}
		if !slices.ContainsFunc(t.Bottles, func(b []int) bool { return slices.Equal(b, other) }) {
			t.Bottles = append(t.Bottles, other)
		}
	}
	t.shuffle(intn)
}

func (t *Scrawl) shuffle(intn func(int) int) {
	for i := len(t.Bottles) - 1; i > 0; i-- {
		j := intn(i + 1)
		t.Bottles[i], t.Bottles[j] = t.Bottles[j], t.Bottles[i]
	}
}

type point2 = [2]float64

func arc(cx, cy, r, from, to float64) []point2 {
	n := max(3, int(math.Abs(to-from)*r/0.12))
	var out []point2
	for i := range n + 1 {
		a := from + (to-from)*float64(i)/float64(n)
		out = append(out, point2{cx + r*math.Cos(a), cy + r*math.Sin(a)})
	}
	return out
}

// strokes draws a face with a pen, inside a square that goes from -1 to 1, with y up.
func strokes(face []int) [][]point2 {
	var out [][]point2
	add := func(lines ...[]point2) { out = append(out, lines...) }
	top := 0.45
	switch face[0] {
	case 0:
		add(arc(0, -0.25, 0.7, 0, 2*math.Pi))
	case 1:
		add([]point2{{-0.68, 0.45}, {0.68, 0.45}, {0.68, -0.92}, {-0.68, -0.92}, {-0.68, 0.45}})
	case 2:
		add([]point2{{-0.95, 0.45}, {0.95, 0.45}, {0, -0.98}, {-0.95, 0.45}})
	default:
		add([]point2{{0, 0.45}, {0.95, -0.95}, {-0.95, -0.95}, {0, 0.45}})
	}
	eyes := -0.05
	if face[0] == 3 {
		eyes = -0.3
	}
	for _, s := range []float64{-1, 1} {
		x := 0.27 * s
		switch face[1] {
		case 0:
			add(arc(x, eyes, 0.1, 0, 2*math.Pi))
		case 1:
			add([]point2{{x - 0.11, eyes - 0.11}, {x + 0.11, eyes + 0.11}}, []point2{{x - 0.11, eyes + 0.11}, {x + 0.11, eyes - 0.11}})
		case 2:
			add([]point2{{x - 0.14, eyes}, {x + 0.14, eyes}})
		}
	}
	if face[1] == 3 {
		add(arc(0, eyes, 0.19, 0, 2*math.Pi))
	}
	low := eyes - 0.4
	switch face[2] {
	case 0:
		add(arc(0, low+0.17, 0.26, math.Pi*1.1, math.Pi*1.9))
	case 1:
		add(arc(0, low-0.22, 0.26, math.Pi*0.1, math.Pi*0.9))
	case 2:
		add([]point2{{-0.28, low - 0.06}, {-0.14, low + 0.07}, {0, low - 0.06}, {0.14, low + 0.07}, {0.28, low - 0.06}})
	default:
		add(arc(0, low, 0.12, 0, 2*math.Pi))
	}
	switch face[3] {
	case 0: // three hairs
		for _, x := range []float64{-0.28, 0, 0.28} {
			if face[0] == 3 {
				x *= 0.6
			}
			add([]point2{{x * 0.6, top + 0.03}, {x * 1.5, top + 0.5}})
		}
	case 1: // a top hat
		add([]point2{{-0.55, top + 0.06}, {0.55, top + 0.06}}, []point2{{-0.3, top + 0.06}, {-0.3, top + 0.53}, {0.3, top + 0.53}, {0.3, top + 0.06}})
	case 2: // an antenna
		add([]point2{{0, top + 0.02}, {0, top + 0.28}}, arc(0, top+0.4, 0.12, 0, 2*math.Pi))
	default: // horns
		for _, s := range []float64{-1, 1} {
			add([]point2{{0.12 * s, top + 0.04}, {0.42 * s, top + 0.16}, {0.5 * s, top + 0.52}})
		}
	}
	return out
}

// sketchPath is the same face as the path of a drawing, for the label of a bottle, in a square of 100.
func sketchPath(face []int) string {
	var b strings.Builder
	for _, line := range strokes(face) {
		for i, p := range line {
			c := 'L'
			if i == 0 {
				c = 'M'
			}
			fmt.Fprintf(&b, "%c%.0f %.0f", c, 50+p[0]*48, 50-p[1]*48)
		}
	}
	return b.String()
}

type vec3 [3]float64

func (a vec3) plus(b vec3, k float64) vec3 {
	return vec3{a[0] + b[0]*k, a[1] + b[1]*k, a[2] + b[2]*k}
}

func (a vec3) dot(b vec3) float64 { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2] }

// surface is what a line of sight ends at. Paint only sticks to walls and to the floor.
type surface struct {
	box    int // -1 for the floor
	axis   int
	normal vec3
	at     float64 // along the axis
	paint  bool
}

// lookAt follows a line of sight to the first thing in its way.
func (h House) lookAt(f int, eye, dir vec3) (surface, float64) {
	best, far := surface{box: -2}, math.Inf(1)
	for i, b := range h.Boxes {
		if b.F != f {
			continue
		}
		lo, hi := vec3{b.X1, b.Y, b.Z1}, vec3{b.X2, b.Y + b.H, b.Z2}
		enter, leave, axis := 0.0, math.Inf(1), -1
		for k := range 3 {
			if math.Abs(dir[k]) < 1e-9 {
				if eye[k] < lo[k] || eye[k] > hi[k] {
					enter = math.Inf(1)
				}
				continue
			}
			a, z := (lo[k]-eye[k])/dir[k], (hi[k]-eye[k])/dir[k]
			if a > z {
				a, z = z, a
			}
			if a > enter {
				enter, axis = a, k
			}
			leave = math.Min(leave, z)
		}
		if enter >= leave || enter >= far || axis < 0 {
			continue
		}
		s := surface{box: i, axis: axis, at: lo[axis], paint: b.Kind == kindWall && axis != 1}
		s.normal[axis] = -1
		if dir[axis] < 0 {
			s.normal[axis], s.at = 1, hi[axis]
		}
		best, far = s, enter
	}
	if dir[1] > 1e-9 {
		if t := (wallTall - eye[1]) / dir[1]; t < far {
			return surface{box: -2}, t // the ceiling has pipes and lamps
		}
	}
	if dir[1] < -1e-9 {
		if t := -eye[1] / dir[1]; t < far {
			at := eye.plus(dir, t)
			hole := slices.ContainsFunc(h.Stairs, func(s Stair) bool {
				return (s.F == f || s.F+1 == f) && at[0] > s.X1-0.2 && at[0] < s.X2+0.2 && at[2] > s.Z1-0.2 && at[2] < s.Z2+0.2
			})
			return surface{box: -1, axis: 1, normal: vec3{0, 1, 0}, paint: !hole}, t
		}
	}
	return best, far
}

// gaze turns a point of the drawing into a line of sight. The browser looks to -z at yaw 0.
func gaze(yaw float64, p point2) vec3 {
	sin, cos := math.Sin(yaw), math.Cos(yaw)
	u, v := p[0]*scrawlSize, p[1]*scrawlSize
	return vec3{-sin + u*cos, v, -cos - u*sin}
}

// dabs cuts the strokes into short bits, each with a direction and a width.
func dabs(lines [][]point2) [][4]point2 {
	var out [][4]point2
	for _, line := range lines {
		for i := 1; i < len(line); i++ {
			a, b := line[i-1], line[i]
			dx, dy := b[0]-a[0], b[1]-a[1]
			long := math.Hypot(dx, dy)
			n := max(1, int(math.Ceil(long/scrawlStep)))
			nx, ny := -dy/long*scrawlPen/2, dx/long*scrawlPen/2
			for k := range n {
				t, u := float64(k)/float64(n), float64(k+1)/float64(n)+0.12/float64(n)
				p, q := point2{a[0] + dx*t, a[1] + dy*t}, point2{a[0] + dx*u, a[1] + dy*u}
				out = append(out, [4]point2{{p[0] + nx, p[1] + ny}, {q[0] + nx, q[1] + ny}, {q[0] - nx, q[1] - ny}, {p[0] - nx, p[1] - ny}})
			}
		}
	}
	return out
}

// project throws a drawing from an eye onto the walls. lost is how many bits fell where no paint sticks.
func (h House) project(eye Vec, yaw float64, lines [][]point2) (pieces [][12]float64, lost int) {
	from := vec3{eye.X, scrawlEye, eye.Z}
	var throw func(dab [4]point2, cuts int)
	throw = func(dab [4]point2, cuts int) {
		mid := func(i, j int) point2 { return point2{(dab[i][0] + dab[j][0]) / 2, (dab[i][1] + dab[j][1]) / 2} }
		s, _ := h.lookAt(eye.F, from, gaze(yaw, mid(0, 2)))
		if !s.paint {
			lost++
			return
		}
		var piece [12]float64
		for i, corner := range dab {
			dir := gaze(yaw, corner)
			on, _ := h.lookAt(eye.F, from, dir)
			if on.box != s.box || on.axis != s.axis { // across an edge, half of it would hang in the air
				if cuts > 0 {
					top, low := mid(0, 1), mid(3, 2)
					throw([4]point2{dab[0], top, low, dab[3]}, cuts-1)
					throw([4]point2{top, dab[1], dab[2], low}, cuts-1)
				}
				return
			}
			at := from.plus(dir, (s.at+s.normal[s.axis]*scrawlShade-from[s.axis])/dir[s.axis])
			for k := range 3 {
				piece[3*i+k] = round3(at[k])
			}
		}
		pieces = append(pieces, piece)
	}
	for _, dab := range dabs(lines) {
		throw(dab, 3)
	}
	return pieces, lost
}

func round3(v float64) float64 { return math.Round(v*1000) / 1000 }

func (g *Game) painted() Paint {
	t := &g.toys.Scrawl
	if !t.On || g.done.done[puzzleScrawl] {
		return Paint{F: scrawlFloor, Pieces: [][12]float64{}}
	}
	pieces, _ := g.scenario.house.project(t.Eye, t.Yaw, strokes(t.Face))
	return Paint{F: scrawlFloor, Pieces: pieces}
}

func (g *Game) useBottles(p *player) {
	if g.solvedNote(p, puzzleScrawl) {
		return
	}
	g.open(p, kindBottles, Open{})
	g.showBottles()
}

func (g *Game) showBottles() {
	t := &g.toys.Scrawl
	s := Show{Kind: kindBottles, Nums: []int{t.Round, t.Need}}
	for _, b := range t.Bottles {
		s.Names = append(s.Names, sketchPath(b))
	}
	g.show(kindBottles, s)
}

func (g *Game) takeBottle(p *player, i int) {
	t := &g.toys.Scrawl
	if !g.handling(p, kindBottles) || i < 0 || i >= len(t.Bottles) || g.done.done[puzzleScrawl] {
		return
	}
	g.touch(p)
	g.done.idle = 0
	at := g.objects[kindBottles]
	if !slices.Equal(t.Bottles[i], t.Face) {
		t.shuffle(g.rng.IntN)
		p.mess++
		g.all(Event{Kind: "bottle-wrong", Who: p.id, F: at.F, X: at.X, Z: at.Z})
		if g.scenario.catches && !p.ail.ill() {
			g.sicken(p, pick(g.rng, illnesses), illnessLasts*0.6)
			g.all(Event{Kind: "infected", Who: p.id, ID: p.ail.Kind})
			g.explain(p)
		}
		g.showBottles()
		return
	}
	t.Round++
	g.all(Event{Kind: "bottle-right", Who: p.id, Turn: t.Round, F: at.F, X: at.X, Z: at.Z})
	if t.Round == t.Need {
		actors := []*player{p}
		for _, q := range g.players {
			if q != p && t.Seen[q.id] {
				actors = append(actors, q)
			}
		}
		g.solve(puzzleScrawl, actors...)
		g.all(g.painted())
		return
	}
	t.next(g.rng.IntN)
	g.all(g.painted())
	g.showBottles()
	g.news()
}

func (g *Game) tickScrawl(dt float64) {
	t := &g.toys.Scrawl
	if !t.On || g.done.done[puzzleScrawl] {
		return
	}
	was := t.Clock
	if t.Clock += dt; was < scrawlHelp && t.Clock >= scrawlHelp {
		g.all(Event{Kind: "footprints", F: t.Eye.F, X: t.Eye.X, Z: t.Eye.Z})
	}
	for _, p := range g.players {
		if !t.Seen[p.id] && p.free() && dist(p.pos, t.Eye) <= scrawlNear && math.Abs(turned(p.yaw, t.Yaw)) <= scrawlFacing {
			t.Seen[p.id] = true
			p.knows[puzzleScrawl] = true
			g.done.idle = 0
		}
	}
}

func (g *Game) scrawlThings() []ThingState {
	t := &g.toys.Scrawl
	if !t.On || g.done.done[puzzleScrawl] || t.Clock < scrawlHelp {
		return nil
	}
	return []ThingState{{ID: footprintsID, F: t.Eye.F, X: round2(t.Eye.X), Z: round2(t.Eye.Z), Yaw: round2(t.Yaw), N: 1}}
}
