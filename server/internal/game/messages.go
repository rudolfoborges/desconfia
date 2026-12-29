package game

// The messages that a match sends. The format in which they travel is at the edge, in transport.

// Out is a message for one person, or for everybody when To is 0.
type Out struct {
	To  int
	Msg any
}

// Welcome is everything somebody needs to draw the house when they come in.
type Welcome struct {
	You      int
	Max      int
	Phase    Phase // where this person is; in the lobby there may be no house yet
	Scenario Scenario
	Plot     Plot
	House    House
	Finds    []Object
	At       Vec
	Progress Progress
	End      *End // only for whoever has not read the ranking yet
}

// Start opens a match. Finds are the books, papers and everything else that was drawn.
type Start struct {
	Round    int
	Scenario string // the group may have moved to another house
	House    House
	Plot     Plot
	Finds    []Object
}

// Progress is how the puzzles are going, which everybody sees.
type Progress struct {
	Puzzles []PuzzleState
	Doors   []string // the ones that have opened
	Pot     []string // what is already in the soup
	Strewn  []Strewn // the ingredients left out of their place
}

type Strewn struct {
	ID   string
	F    int
	X, Z float64
}

type PuzzleState struct {
	ID    string
	Done  bool
	Open  bool // it can be solved now
	Found int  // clues that somebody has read
	Total int
}

// Notebook belongs to one person: what is known about each clue and how the vote is going.
type Notebook struct {
	Clues  []ClueState
	Voting bool     // the answer can be given now
	Letter bool     // the chest's letter has been used
	Voted  []int    // who has voted, without saying for what
	Tied   []string // questions that tied in the last count
	Mine   []int    // this person's vote
	Memos  []Memo   // what this person has read around the house, in order
}

// Memo is a note that writes itself: everything a person reads goes into their notebook, and only theirs.
// Kind is the kind of the object. Whether it helps with a puzzle is for them to find out.
type Memo struct{ ID, Kind, Title, Text string }

type ClueState struct {
	ID    string
	Out   bool   // it has shown up in the house
	Owner int    // who took it; 0 if nobody
	Open  bool   // everybody can read it
	Text  string // empty for whoever cannot read it
	Lie   string // only the saboteur gets it, on the clues they took
}

// Fix sends the person back to their last valid place.
type Fix struct{ At Vec }

// Read is the page that only its reader gets. Lie is what the saboteur can say instead.
type Read struct{ Title, Text, Lie string }

// Role is a person's secret role. It is only sent when the match has a saboteur. Over says that there is
// none any more, and Saboteur then tells who had been one.
type Role struct{ Saboteur, Over bool }

// Tally is the end of the meeting: who got the bell, or 0, and who accused whom. Caught says that it was the saboteur, and
// Clues are the ones they had taken, which everybody can now read. Line is what the butler says about it.
type Tally struct {
	Who    int
	Votes  []Accusation
	Caught bool
	Clues  []string
	Line   string
}

type Accusation struct{ From, To int }

// Open opens the panel of a puzzle. Size is how many places the answer has, and Names, the options that change per match.
// By is the operator, when the person only watches. Next says that the turn went from the audience to them.
type Open struct {
	Kind  string
	Size  int
	Names []string
	By    int
	Next  bool
}

// Tune is the music of the record, which only whoever turns the crank gets.
type Tune struct{ Notes []string }

// Wires is what a fuse box shows. Key is the switch that the other box has to pull, or -1.
type Wires struct {
	Step  int
	Total int
	Alone bool
	Yours bool
	Key   int
}

// Note is a short warning only for whoever acted. Its text and voice are the line "hint-<id>" of web/src/lines.json.
type Note struct{ ID, Who string }

// Event is something that the whole house sees or hears.
type Event struct {
	Kind    string
	Who     int
	ID      string
	Text    string
	F       int
	X, Y, Z float64
	Turn    int
}

// Verdict puts the truth next to the group's answer. Said is empty when nobody answered in time.
type Verdict struct{ Label, Truth, Said string }

type End struct {
	Won      bool
	Left     float64
	Solved   int
	Total    int
	Answer   string // of a puzzle left unsolved
	Crime    []Verdict
	Ranking  []Rank
	Saboteur int  // 0 if the match ended without one
	Fallen   int  // who was the saboteur until the match went on without one
	King     bool // the killer took the crown
}

func (g *Game) to(id int, msg any) { g.out = append(g.out, Out{id, msg}) }
func (g *Game) all(msg any)        { g.to(0, msg) }

func (g *Game) note(p *player, id, who string) { g.to(p.id, Note{id, who}) }
func (g *Game) fix(p *player)                  { g.to(p.id, Fix{p.pos}) }

// Drain hands over what the match has to say since the last call.
func (g *Game) Drain() []Out {
	out := g.out
	g.out = nil
	return out
}

func (g *Game) welcome(p *player) {
	// The page starts from nothing, so it needs to be told again.
	delete(g.toys.Scent.Level, p.id)
	delete(g.toys.Magnet.Told, p.id)
	w := Welcome{You: p.id, Max: MaxPlayers, Phase: g.phaseOf(p), Scenario: g.scenario, Plot: g.plot, House: g.scenario.house, Finds: g.finds, At: p.pos, Progress: g.progress()}
	if w.Phase == Over {
		w.End = &g.result
	}
	g.to(p.id, w)
	if g.phase == Playing {
		g.tellRole(p)
		g.tellSheet(p)
		if n := g.toys.Queue.Held[p.id]; n > 0 {
			g.to(p.id, Ticket{n})
		}
		g.to(p.id, g.notebook(p))
		if g.toys.Scrawl.On {
			g.to(p.id, g.painted())
		}
	}
}
