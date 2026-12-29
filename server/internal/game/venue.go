package game

// The group chooses where to play in the lobby, before each match. Everybody sees the places and argues about them, and only
// the host picks. The house changes when the match starts, not before: somebody may still be reading the last ranking.

// Venues is what the lobby shows: the places, and the one that was picked.
type Venues struct {
	Pick     string // empty until the host picks one
	Impostor bool   // there will be one, if enough people play
	List     []Venue
}

// Venue says how much of a place is still new for the people in the room. Which stories they are, nobody is told.
type Venue struct {
	ID     string
	Played int // stories that somebody here has already played
	Total  int
}

func (g *Game) choose(p *player, id string) {
	if g.phase == Playing || p.id != g.host || id == g.pick {
		return
	}
	if _, ok := FindScenario(id); !ok {
		return
	}
	g.pick = id
	g.tellVenues()
}

// allowSaboteur lets the host have a match where nobody has to suspect anybody.
func (g *Game) allowSaboteur(p *player, on bool) {
	if g.phase == Playing || p.id != g.host || on != g.harmony {
		return
	}
	g.harmony = !on
	g.tellVenues()
}

// comeBack takes one person from the ranking to the lobby. The others keep reading.
func (g *Game) comeBack(p *player) {
	if g.phase == Over {
		p.gathered = true
		g.regroup()
	}
}

func (g *Game) venues() Venues {
	v := Venues{Pick: g.pick, Impostor: !g.harmony}
	for _, s := range Scenarios {
		played := 0
		for _, plot := range s.Plots {
			for _, p := range g.players {
				if p.connected && p.plays[plot.ID] > 0 {
					played++
					break
				}
			}
		}
		v.List = append(v.List, Venue{s.ID, played, len(s.Plots)})
	}
	return v
}

func (g *Game) tellVenues() {
	if g.phase != Playing {
		g.all(g.venues())
	}
}

// moveTo changes the house. What was drawn for the last match is drawn again by whoever starts the next one.
func (g *Game) moveTo(s Scenario) {
	g.scenario, g.plot, g.house, g.base = s, s.Plots[0], s.house, s.house
}

// phaseOf is where one person is: after a match, each one leaves the ranking in their own time.
func (g *Game) phaseOf(p *player) Phase {
	if g.phase == Over && p.gathered {
		return Lobby
	}
	return g.phase
}

// regroup ends the last match for good once everybody is back in the lobby.
func (g *Game) regroup() {
	if g.phase != Over || len(g.players) == 0 {
		return
	}
	for _, p := range g.players {
		if !p.gathered {
			return
		}
	}
	g.phase = Lobby
}
