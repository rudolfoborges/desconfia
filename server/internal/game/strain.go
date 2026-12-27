package game

import "math"

// Strain is how long somebody has been at something that the others also need, such as a lever. Past the limit, that
// person has to rest. Without it, one person who does not let go, by mistake or on purpose, would lock a puzzle.
// A positive number is the seconds of strain, and a negative one is the rest still to come.

const strainEases = 3.0 // how much faster the strain goes away

// tire adds to the strain of somebody, and says if it is over the limit now.
func tire[K comparable](strain map[K]float64, who K, dt, limit, rest float64) bool {
	if strain[who] < 0 {
		return false
	}
	if strain[who] += dt; strain[who] < limit {
		return false
	}
	strain[who] = -rest
	return true
}

// ease lets time pass for whoever is resting and for whoever is not busy.
func ease[K comparable](strain map[K]float64, dt float64, busy func(K) bool) {
	for who, long := range strain {
		if long > 0 {
			if busy(who) {
				continue
			}
			long = math.Max(0, long-strainEases*dt)
		} else {
			long = math.Min(0, long+dt)
		}
		if strain[who] = long; long == 0 {
			delete(strain, who)
		}
	}
}
