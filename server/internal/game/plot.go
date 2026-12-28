package game

import "slices"

// Plot is the story of a match, with its puzzles, its clues and its crime.
// The house belongs to the scenario, and one scenario has several plots.
type Plot struct {
	ID        string
	Name      string
	Puzzles   []Puzzle // in the order they show up on screen; solving the last one releases the final answer
	Questions []Question
	Clues     []Clue
	Light     string   // the puzzle that lights the cellar and the attic; empty when the lights were always on
	Letter    string   // the object that holds the letter, released with the last puzzle
	Objects   []Object // what only exists in this plot: the puzzles and the clues to the crime

	doors   map[string][]string // the puzzles that unlock each door of the house
	cleared []string            // boxes of the house that this plot takes away
	slots   []Object            // places where a drawn find may show up
	mystery func(*draw)
}

type Puzzle struct {
	ID    string
	Label string
	Goal  string   // what to do, in one line
	Clues string   // the name of the clues, in the plural; empty when there is nothing to count
	Needs []string // the puzzles that come before it
}

func (p Plot) final() string { return p.Puzzles[len(p.Puzzles)-1].ID }

func (p Plot) has(puzzle string) bool {
	return slices.ContainsFunc(p.Puzzles, func(z Puzzle) bool { return z.ID == puzzle })
}

// plot finds a plot by its ID. Empty is the first one: the only one there was in the rooms saved before plots existed.
func (s Scenario) plot(id string) (Plot, bool) {
	if id == "" {
		return s.Plots[0], true
	}
	for _, p := range slices.Concat(s.Plots, s.retired) {
		if p.ID == id {
			return p, true
		}
	}
	return Plot{}, false
}

const manyPlays = 99 // the browser sends its own count, and an absurd number would tip the choice

// Remember keeps how many times somebody's device has played each plot.
// nil is a page opened since before the plots existed, which can only draw the first one.
func (g *Game) Remember(id int, plays map[string]int) {
	p := g.player(id)
	if p == nil {
		return
	}
	defer g.tellVenues()
	p.plays = nil
	if plays == nil {
		return
	}
	p.plays = map[string]int{}
	for _, s := range Scenarios { // of every place, because the next match may be in another one
		for _, plot := range s.Plots {
			if n := plays[plot.ID]; n > 0 {
				p.plays[plot.ID] = min(n, manyPlays)
			}
		}
	}
}

// pickPlot picks the plot that the fewest people in the room have played and, on a tie, the least repeated one.
// Whoever has never played starts with the first, which teaches the game.
func (g *Game) pickPlot() Plot {
	var best Plot
	fewest := -1
	for _, plot := range g.scenario.Plots {
		cost := 0
		for _, p := range g.players {
			if !p.connected {
				continue
			}
			if p.plays == nil {
				return g.scenario.Plots[0]
			}
			if n := p.plays[plot.ID]; n > 0 {
				cost += manyPlays*MaxPlayers + n
			}
		}
		if fewest < 0 || cost < fewest {
			best, fewest = plot, cost
		}
	}
	return best
}
