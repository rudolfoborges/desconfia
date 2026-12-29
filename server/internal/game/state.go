package game

import "math"

// State is the picture of the match that everybody gets several times per second. Nothing here can be a secret.
type State struct {
	Phase   Phase
	Left    float64
	Total   float64
	Paused  bool
	Dark    bool
	Coming  float64  // seconds until the killer comes in; 0 outside the countdown
	Hides   []string // the hiding places that count in this blackout
	Lever   int
	Hands   int
	Disc    int // who turns the gramophone, 0 if nobody
	Host    int // who picks the place and starts the match, 0 during one
	Players []PlayerState
	Peels   []PeelState
	Killer  *KillerState  // nil when he is not in the house
	Meeting *MeetingState // nil outside the bell meeting
	Sea     *SeaState     // nil while the sea is calm
	Things  []ThingState  // the puzzle pieces that move or change their looks
	Pranks  []string      // what the saboteur left around the house, without saying who did it
}

type PlayerState struct {
	ID        int
	Name      string
	Character string
	Chose     bool // the character was chosen, not drawn
	On        bool
	F         int
	X, Z      float64
	Yaw       float64
	Run       bool
	Fall      bool
	Hide      string
	Closet    string
	Peel      bool   // with a banana peel in their hand
	Soup      string // the effect of the soup, or empty
	Bell      bool   // wears the bell
	Item      string // the ingredient they carry, or empty
	Tray      bool   // carries the tray
	Sway      float64
	Load      bool   // holds the coffin
	Score     int    // only what everybody can see; the rest waits for the end
	Crown     bool   // won the last match
	Sheet     bool   // goes around under the ghost sheet
	Ill       string // the disease this person has, or empty
	Reading   bool   // still at the ranking, while the others may be in the lobby
	Shape     string // what an accident did to this body, or empty
	Build     string // a sign for the head, the height and the girth, or empty: what the vials did
	Gown      bool   // wears the gown of the hospital, since the last wardrobe
}

// MeetingState is how long the meeting still has and who has voted, without saying for whom.
type MeetingState struct {
	Left  float64
	Voted []int
}

// PeelState is a peel on the floor. Who is the person that dropped it: each one has only one.
type PeelState struct {
	Who, F int
	X, Z   float64
}

type KillerState struct {
	F     int
	X, Z  float64
	Yaw   float64
	Fall  bool
	Blind bool // down, or busy with whoever he has just caught: he sees nobody
	Sniff bool // sniffing at a hiding place
	Sick  bool // running to a bucket, or bent over it
	Crown bool // nobody deserved it in the last match
	Ill   string
}

func (g *Game) State() State {
	s := State{
		Phase: g.phase, Left: round2(g.left), Total: g.cfg.Duration, Paused: g.paused(),
		Dark: g.phase == Playing && g.killer.state != resting, Lever: g.lever, Hands: g.hands, Disc: g.band.crank,
		Hides: []string{}, Players: make([]PlayerState, 0, len(g.players)), Peels: make([]PeelState, 0, len(g.peels)),
	}
	for _, p := range g.players {
		s.Players = append(s.Players, PlayerState{p.id, p.name, p.character, p.chose, p.connected, p.pos.F, round2(p.pos.X), round2(p.pos.Z),
			round2(p.yaw), p.run, p.fall, p.hide, p.closet, p.peel, p.taste, p.bell, p.item, p.holding, round2(p.sway), p.load, p.open(), g.crowned(p), g.covered(p), p.ail.Kind, g.phase == Over && !p.gathered, p.shape.Kind, p.build.text(), p.gown})
	}
	for _, c := range g.peels {
		s.Peels = append(s.Peels, PeelState{c.Owner, c.At.F, round2(c.At.X), round2(c.At.Z)})
	}
	if g.phase != Playing {
		s.Host = g.host
	}
	if g.phase == Playing {
		s.Things, s.Sea, s.Pranks = g.things(), g.sea(), g.errand.Done
	}
	if s.Dark {
		s.Hides = append(s.Hides, g.hides...)
	}
	if g.phase == Playing && g.killer.state == warning {
		s.Coming = math.Max(0.01, round2(g.killer.timer)) // zero means that there is no countdown
	}
	if g.phase == Playing && g.killer.state == walking {
		k := g.killer
		s.Killer = &KillerState{k.pos.F, round2(k.pos.X), round2(k.pos.Z), round2(k.yaw), k.fall > 0, k.blind(), k.sniff > 0 || k.sea.Left > 0 || g.sheet.Lean && k.gloat > 0, k.sea.sick(), g.crowns.Killer, k.ail.Kind}
	}
	if g.phase == Playing && g.meeting.active() {
		m := MeetingState{Left: round2(g.meeting.left), Voted: []int{}}
		for _, p := range g.players {
			if g.meeting.votes[p.id] != 0 {
				m.Voted = append(m.Voted, p.id)
			}
		}
		s.Meeting = &m
	}
	return s
}
