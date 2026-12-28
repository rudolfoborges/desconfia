package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"unicode/utf8"
)

// The seating plan: sit all the guests on the same side, following the gossip spread around the house.
// The gossip leaves a single order, and none of it is idle.

const puzzleSeats = "table"

// The kinds of gossip. The text of each one is in the plot.
const (
	gossipNext  = "beside"  // a right next to b, with a nearer the door
	gossipApart = "far"     // a and b never side by side
	gossipGap   = "between" // exactly one person between a and b
	gossipFirst = "door"    // a at the door end
	gossipLast  = "piano"   // a at the piano end
	gossipInner = "middle"  // a away from the ends
	gossipSide  = "side"    // a nearer the door than b
	perGossip   = 2         // how many of the same kind there can be, so as not to repeat the joke
)

type gossip struct {
	kind string
	a, b int
}

// holds says whether the gossip is true with each guest at chair at[guest]. Chair 0 is the one by the door.
func (f gossip) holds(at []int) bool {
	a, b, last := at[f.a], at[f.b], len(at)-1
	switch f.kind {
	case gossipNext:
		return b == a+1
	case gossipApart:
		return a-b != 1 && b-a != 1
	case gossipGap:
		return a-b == 2 || b-a == 2
	case gossipFirst:
		return a == 0
	case gossipLast:
		return a == last
	case gossipInner:
		return a != 0 && a != last
	case gossipSide:
		return a < b
	}
	return false
}

// orders are all the ways to seat n guests.
func orders(n int) [][]int {
	if n == 0 {
		return [][]int{{}}
	}
	var out [][]int
	for _, o := range orders(n - 1) {
		for i := range n {
			out = append(out, slices.Insert(slices.Clone(o), i, n-1))
		}
	}
	return out
}

func agree(all [][]int, list []gossip) [][]int {
	return slices.DeleteFunc(slices.Clone(all), func(at []int) bool {
		return slices.ContainsFunc(list, func(f gossip) bool { return !f.holds(at) })
	})
}

// drawSeats draws who sits on each chair and the gossip that leads to that order, and to no other.
func drawSeats(r *rand.Rand, n int) (seats []int, list []gossip) {
	all := orders(n)
	for {
		at := all[r.IntN(len(all))]
		var truths []gossip
		for a := range n {
			for _, kind := range []string{gossipFirst, gossipLast, gossipInner} {
				truths = append(truths, gossip{kind, a, a})
			}
			for b := range n {
				if a == b {
					continue
				}
				truths = append(truths, gossip{gossipNext, a, b}, gossip{gossipSide, a, b})
				if a < b {
					truths = append(truths, gossip{gossipApart, a, b}, gossip{gossipGap, a, b})
				}
			}
		}
		truths = slices.DeleteFunc(truths, func(f gossip) bool { return !f.holds(at) })
		r.Shuffle(len(truths), func(i, j int) { truths[i], truths[j] = truths[j], truths[i] })

		list = nil
		left, used, ends := all, map[string]int{}, 0
		for _, f := range truths {
			end := f.kind == gossipFirst || f.kind == gossipLast
			if used[f.kind] == perGossip || end && ends > 0 { // with both ends for free, there is little left to think about
				continue
			}
			rest := agree(left, []gossip{f})
			if len(rest) == len(left) {
				continue
			}
			list, left = append(list, f), rest
			if used[f.kind]++; end {
				ends++
			}
			if len(left) == 1 {
				break
			}
		}
		for i := len(list) - 1; i >= 0; i-- { // gossip that is no longer needed would only be one more walk around the house
			if without := slices.Delete(slices.Clone(list), i, i+1); len(agree(all, without)) == 1 {
				list = without
			}
		}
		if len(left) != 1 || len(list) < 3 || len(list) > n {
			continue
		}
		seats = make([]int, n)
		for guest, chair := range at {
			seats[chair] = guest
		}
		return seats, list
	}
}

func (g *Game) useSeats(p *player) {
	if g.done.done[puzzleSeats] {
		g.note(p, "table-done", "")
		return
	}
	g.open(p, kindSeats, Open{Size: len(g.mystery.seats), Names: g.mystery.guests})
}

// trySeats gets one digit per chair, from the door to the piano: the number of the guest in guests.
func (g *Game) trySeats(p *player, code string) {
	seats := g.mystery.seats
	if len(seats) == 0 || g.done.done[puzzleSeats] || !g.handling(p, kindSeats) || len(code) != len(seats) {
		return
	}
	for i, guest := range seats {
		if int(code[i])-'0' != guest {
			g.all(Event{Kind: "riot", Who: p.id})
			return
		}
	}
	g.solve(puzzleSeats, p)
}

// seating is the right order in words, for the end of the match.
func (m Mystery) seating() string {
	names := make([]string, len(m.seats))
	for i, guest := range m.seats {
		names[i] = m.guests[guest]
	}
	return listed(names)
}

// capital makes the first letter a capital: "o bispo" at the start of a sentence.
func capital(s string) string {
	_, n := utf8.DecodeRuneInString(s)
	return strings.ToUpper(s[:n]) + s[n:]
}

// of joins the preposition to the article: "do bispo", "da soprano".
func of(name string) string { return "d" + name }
