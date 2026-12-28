package game

import "math"

// Walking distances inside the house, with stairs and locked doors.

const (
	pace      = 0.25 // side of each square, in metres
	bodyWidth = 0.32 // radius of a person in the browser
)

type square struct{ x, z, f int }

func squareAt(p Vec) square {
	return square{int(math.Round(p.X / pace)), int(math.Round(p.Z / pace)), p.F}
}

func (s square) pos() Vec { return Vec{float64(s.x) * pace, float64(s.z) * pace, s.f} }

// around are the neighbouring squares, at the right level when the step is on a staircase.
func (h House) around(s square) [4]square {
	out := [4]square{{s.x + 1, s.z, s.f}, {s.x - 1, s.z, s.f}, {s.x, s.z + 1, s.f}, {s.x, s.z - 1, s.f}}
	for i, n := range out {
		out[i].f = h.settle(n.pos()).F
	}
	return out
}

// walks remembers which squares are known to be free.
type walks struct {
	house House
	free  map[square]bool
}

func newWalks(h House) *walks { return &walks{h, map[square]bool{}} }

func (w *walks) open(s square) bool {
	free, known := w.free[s]
	if !known {
		free = !w.house.blocked(s.pos(), bodyWidth)
		w.free[s] = free
	}
	return free
}

// from is how many metres there are between p and each square within reach.
func (w *walks) from(p Vec) map[square]float64 {
	far := map[square]float64{}
	var queue []square
	const ring = 6 // the point may be inside a piece of furniture, so it starts around it
	c := squareAt(p)
	for r := 0; r <= ring && len(queue) == 0; r++ {
		for dx := -r; dx <= r; dx++ {
			for dz := -r; dz <= r; dz++ {
				if s := (square{c.x + dx, c.z + dz, c.f}); max(dx, -dx, dz, -dz) == r && w.open(s) {
					far[s] = float64(r) * pace
					queue = append(queue, s)
				}
			}
		}
	}
	for len(queue) > 0 {
		s := queue[0]
		queue = queue[1:]
		for _, n := range w.house.around(s) {
			if _, seen := far[n]; !seen && w.open(n) {
				far[n] = far[s] + pace
				queue = append(queue, n)
			}
		}
	}
	return far
}

// to looks up any point in the table of from, accepting the nearest free square.
func to(far map[square]float64, p Vec) float64 {
	best, c := math.Inf(1), squareAt(p)
	for dx := -2; dx <= 2; dx++ {
		for dz := -2; dz <= 2; dz++ {
			if d, ok := far[square{c.x + dx, c.z + dz, c.f}]; ok {
				best = math.Min(best, d)
			}
		}
	}
	return best
}

const shoulders = 0.3 // the killer is thinner than he looks

// path goes down the table of from to its end, starting at p, and returns the way with the fewest turns.
// It stays on one level: if it needs stairs, there is no path.
func (w *walks) path(far map[square]float64, p Vec) []Vec {
	at, best, c := square{}, math.Inf(1), squareAt(p)
	for dx := -2; dx <= 2; dx++ {
		for dz := -2; dz <= 2; dz++ {
			s := square{c.x + dx, c.z + dz, c.f}
			if _, ok := far[s]; ok && dist(p, s.pos()) < best {
				at, best = s, dist(p, s.pos())
			}
		}
	}
	if math.IsInf(best, 1) {
		return nil
	}
	steps := []Vec{at.pos()}
	for {
		next := at
		for _, n := range w.house.around(at) {
			if d, ok := far[n]; ok && d < far[next] {
				next = n
			}
		}
		if next == at {
			break
		}
		if next.f != p.F {
			return nil
		}
		at = next
		steps = append(steps, at.pos())
	}
	// Cuts the corners: from each point, goes straight to the farthest one it can.
	var out []Vec
	for from, i := p, 0; i < len(steps); {
		j := len(steps) - 1
		for j > i && !w.house.straight(from, steps[j]) {
			j--
		}
		from = steps[j]
		out = append(out, from)
		i = j + 1
	}
	return out
}

// straight says whether the killer can walk in a straight line from a to b without touching anything.
func (h House) straight(a, b Vec) bool {
	d := flat(a, b)
	for t := 0.0; t < d; t += 0.1 {
		if h.blocked(Vec{a.X + (b.X-a.X)*t/d, a.Z + (b.Z-a.Z)*t/d, a.F}, shoulders) {
			return false
		}
	}
	return true
}
