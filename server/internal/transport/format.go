package transport

import (
	"encoding/json"
	"fmt"

	"desconfia/server/internal/game"
	"desconfia/server/internal/legacy"
	"desconfia/server/internal/rooms"
)

// The format of the messages, the same as in web/src/types.ts. The field "t" is the type.

type hello struct {
	T     string         `json:"t"`
	Name  string         `json:"name"`
	Token string         `json:"token"`
	Plays map[string]int `json:"plays"`
}

// action is everything the browser can ask for.
type action struct {
	Kind  string  `json:"t"`
	X     float64 `json:"x"`
	Y     float64 `json:"y"`
	Z     float64 `json:"z"`
	Yaw   float64 `json:"yaw"`
	Run   bool    `json:"run"`
	Fall  bool    `json:"fall"`
	ID    string  `json:"id"`
	Code  string  `json:"code"`
	Turn  int     `json:"turn"`
	Label string  `json:"label"`
}

// signal is a message that connects the voice of two people. Data only matters to the browsers.
type signal struct {
	T    string `json:"t"`
	To   int    `json:"to,omitempty"`
	From int    `json:"from,omitempty"`
	Data string `json:"data"`
}

// report is a complaint about somebody in the room, and Reported is the answer.
type report struct {
	T      string `json:"t"`
	Who    int    `json:"who"`
	Reason string `json:"reason,omitempty"`
}

// scenario still carries the puzzles and the crime, for pages opened before the plots existed. New ones use plot.
type scenario struct {
	ID        string     `json:"id"`
	Name      string     `json:"name"`
	Puzzles   []puzzle   `json:"puzzles"`
	Questions []question `json:"questions"`
	Clues     []clue     `json:"clues"`
}

type plot struct {
	ID        string     `json:"id"`
	Name      string     `json:"name"`
	Light     string     `json:"light"`
	Letter    string     `json:"letter"`
	Puzzles   []puzzle   `json:"puzzles"`
	Questions []question `json:"questions"`
	Clues     []clue     `json:"clues"`
	Objects   []object   `json:"objects"`
}

type question struct {
	ID      string   `json:"id"`
	Label   string   `json:"label"`
	Options []string `json:"options"`
}

type clue struct {
	ID       string `json:"id"`
	Label    string `json:"label"`
	Puzzle   string `json:"puzzle"`
	Question string `json:"question"`
}

type puzzle struct {
	ID    string   `json:"id"`
	Label string   `json:"label"`
	Goal  string   `json:"goal"`
	Clues string   `json:"clues"`
	Needs []string `json:"needs"`
}

type floor struct {
	F    int     `json:"f"`
	Name string  `json:"name"`
	X1   float64 `json:"x1"`
	Z1   float64 `json:"z1"`
	X2   float64 `json:"x2"`
	Z2   float64 `json:"z2"`
}

type stair struct {
	F  int     `json:"f"`
	X1 float64 `json:"x1"`
	Z1 float64 `json:"z1"`
	X2 float64 `json:"x2"`
	Z2 float64 `json:"z2"`
	DX int     `json:"dx"`
	DZ int     `json:"dz"`
}

type box struct {
	Kind string  `json:"kind"`
	ID   string  `json:"id,omitempty"`
	F    int     `json:"f"`
	X1   float64 `json:"x1"`
	Z1   float64 `json:"z1"`
	X2   float64 `json:"x2"`
	Z2   float64 `json:"z2"`
	Y    float64 `json:"y"`
	H    float64 `json:"h"`
}

type object struct {
	ID    string  `json:"id"`
	Kind  string  `json:"kind"`
	Label string  `json:"label"`
	F     int     `json:"f"`
	X     float64 `json:"x"`
	Y     float64 `json:"y"`
	Z     float64 `json:"z"`
}

type house struct {
	Floors  []floor  `json:"floors"`
	Stairs  []stair  `json:"stairs"`
	Boxes   []box    `json:"boxes"`
	Objects []object `json:"objects"`
}

type welcome struct {
	T        string   `json:"t"`
	You      int      `json:"you"`
	Max      int      `json:"max"`
	Phase    string   `json:"phase"`
	Scenario scenario `json:"scenario"`
	Plot     plot     `json:"plot"`
	House    house    `json:"house"`
	Finds    []object `json:"finds"`
	F        int      `json:"f"`
	X        float64  `json:"x"`
	Z        float64  `json:"z"`
	Progress progress `json:"progress"`
	End      *end     `json:"end,omitempty"`
}

type puzzleState struct {
	ID    string `json:"id"`
	Done  bool   `json:"done"`
	Open  bool   `json:"open"`
	Found int    `json:"found"`
	Total int    `json:"total"`
}

type progress struct {
	T       string        `json:"t"`
	Puzzles []puzzleState `json:"puzzles"`
	Doors   []string      `json:"doors"`
	Pot     []string      `json:"pot,omitempty"`
	Strewn  []strewn      `json:"strewn,omitempty"`
}

// strewn is an ingredient left out of its place.
type strewn struct {
	ID string  `json:"id"`
	F  int     `json:"f"`
	X  float64 `json:"x"`
	Z  float64 `json:"z"`
}

type notebook struct {
	T      string      `json:"t"`
	Clues  []clueState `json:"clues"`
	Voting bool        `json:"voting"`
	Letter bool        `json:"letter"`
	Voted  []int       `json:"voted"`
	Tied   []string    `json:"tied"`
	Mine   []int       `json:"mine"`
	Memos  []memo      `json:"memos"`
}

type memo struct {
	ID    string `json:"id"`
	Kind  string `json:"kind"`
	Title string `json:"title"`
	Text  string `json:"text"`
}

type clueState struct {
	ID    string `json:"id"`
	Out   bool   `json:"out"`
	Owner int    `json:"owner"`
	Open  bool   `json:"open"`
	Text  string `json:"text"`
	Lie   string `json:"lie,omitempty"`
}

// start carries the house too, because the group may have picked another one.
type start struct {
	T        string   `json:"t"`
	Round    int      `json:"round"`
	Scenario string   `json:"scenario"`
	House    house    `json:"house"`
	Plot     plot     `json:"plot"`
	Finds    []object `json:"finds"`
}

type venues struct {
	T        string  `json:"t"`
	Pick     string  `json:"pick"`
	Impostor bool    `json:"impostor"`
	List     []venue `json:"list"`
}

type venue struct {
	ID     string `json:"id"`
	Played int    `json:"played"`
	Total  int    `json:"total"`
}

type fix struct {
	T string  `json:"t"`
	F int     `json:"f"`
	X float64 `json:"x"`
	Z float64 `json:"z"`
}

type read struct {
	T     string `json:"t"`
	Title string `json:"title"`
	Text  string `json:"text"`
	Lie   string `json:"lie,omitempty"`
}

type role struct {
	T        string `json:"t"`
	Saboteur bool   `json:"saboteur"`
	Over     bool   `json:"over,omitempty"`
}

// task is the errand of the saboteur, and only for them.
type task struct {
	T      string  `json:"t"`
	Prank  string  `json:"prank"`
	F      int     `json:"f"`
	X      float64 `json:"x"`
	Y      float64 `json:"y"`
	Z      float64 `json:"z"`
	Left   float64 `json:"left"`
	Held   float64 `json:"held"`
	Busy   bool    `json:"busy"`
	Still  bool    `json:"still"`
	Rights int     `json:"rights"`
}

// linen: the ghost sheet is with this person for so many blackouts, or 0 without it.
type linen struct {
	T    string `json:"t"`
	Left int    `json:"left"`
}

type ticket struct {
	T string `json:"t"`
	N int    `json:"n"`
}

type tally struct {
	T      string       `json:"t"`
	Who    int          `json:"who"`
	Votes  []accusation `json:"votes"`
	Caught bool         `json:"caught,omitempty"`
	Clues  []string     `json:"clues,omitempty"`
	Line   string       `json:"line,omitempty"`
}

type accusation struct {
	From int `json:"from"`
	To   int `json:"to"`
}

type open struct {
	T     string   `json:"t"`
	Kind  string   `json:"k"`
	Size  int      `json:"size,omitempty"`
	Names []string `json:"names,omitempty"`
	By    int      `json:"by,omitempty"`   // the operator, if the person only watches
	Next  bool     `json:"next,omitempty"` // the turn is now theirs
}

// audience is who operates and who watches the open panel.
type audience struct {
	T    string `json:"t"`
	By   int    `json:"by"`
	Who  []int  `json:"who"`
	Idle bool   `json:"idle,omitempty"`
}

// draft is what the operator picked and has not confirmed, for the audience to see.
type draft struct {
	T    string `json:"t"`
	Code string `json:"code"`
}

// show is what the open panel shows now, only for the people at it.
type show struct {
	T     string   `json:"t"`
	Kind  string   `json:"k"`
	Nums  []int    `json:"nums,omitempty"`
	Names []string `json:"names,omitempty"`
	Text  string   `json:"text,omitempty"`
}

type torn struct {
	T     string `json:"t"`
	Title string `json:"title"`
	Text  string `json:"text"`
	Left  int    `json:"left"`
	Right int    `json:"right"`
}

type spin struct {
	T    string `json:"t"`
	Turn int    `json:"turn"`
}

type smell struct {
	T     string `json:"t"`
	Level int    `json:"level"`
}

// painted is the paint on the walls: each piece has four corners, with x, y and z.
type painted struct {
	T      string        `json:"t"`
	F      int           `json:"f"`
	Pieces [][12]float64 `json:"pieces"`
}

// lookout is the sea ahead, only for who is on the open deck. The rocks go as x, z and radius.
type lookout struct {
	T     string       `json:"t"`
	Rocks [][3]float64 `json:"rocks"`
	Sail  float64      `json:"sail"`
	Side  float64      `json:"side"`
}

type thing struct {
	ID  string  `json:"id"`
	F   int     `json:"f"`
	X   float64 `json:"x"`
	Z   float64 `json:"z"`
	Yaw float64 `json:"yaw"`
	N   int     `json:"n"`
}

type tune struct {
	T     string   `json:"t"`
	Notes []string `json:"notes"`
}

type wires struct {
	T     string `json:"t"`
	Step  int    `json:"step"`
	Total int    `json:"total"`
	Alone bool   `json:"alone"`
	Yours bool   `json:"yours"`
	Key   int    `json:"key"`
}

type note struct {
	T   string `json:"t"`
	ID  string `json:"id"`
	Who string `json:"who,omitempty"`
}

type event struct {
	T    string  `json:"t"`
	Kind string  `json:"k"`
	Who  int     `json:"who,omitempty"`
	ID   string  `json:"id,omitempty"`
	Text string  `json:"text,omitempty"`
	F    int     `json:"f,omitempty"`
	X    float64 `json:"x,omitempty"`
	Y    float64 `json:"y,omitempty"`
	Z    float64 `json:"z,omitempty"`
	Turn int     `json:"turn,omitempty"`
}

type rank struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	Character string `json:"character"`
	Score     int    `json:"score"`
	Title     string `json:"title"`
	Kept      []kept `json:"kept"`
	Crown     bool   `json:"crown,omitempty"`
	Crowns    int    `json:"crowns,omitempty"`
}

// kept are points that nobody knew until the end. ID says why.
type kept struct {
	ID     string `json:"id"`
	Points int    `json:"points"`
}

type verdict struct {
	Label string `json:"label"`
	Truth string `json:"truth"`
	Said  string `json:"said"`
}

type end struct {
	T        string    `json:"t"`
	Won      bool      `json:"won"`
	Left     float64   `json:"left"`
	Solved   int       `json:"solved"`
	Total    int       `json:"total"`
	Answer   string    `json:"answer"`
	Crime    []verdict `json:"crime"`
	Ranking  []rank    `json:"ranking"`
	Saboteur int       `json:"saboteur"`
	Fallen   int       `json:"fallen,omitempty"`
	King     bool      `json:"king,omitempty"`
}

type person struct {
	ID        int     `json:"id"`
	Name      string  `json:"name"`
	Character string  `json:"character"`
	Chose     bool    `json:"chose"`
	On        bool    `json:"on"`
	F         int     `json:"f"`
	X         float64 `json:"x"`
	Z         float64 `json:"z"`
	Yaw       float64 `json:"yaw"`
	Run       bool    `json:"run"`
	Fall      bool    `json:"fall"`
	Hide      string  `json:"hide"`
	Closet    string  `json:"closet"`
	Peel      bool    `json:"peel"`
	Soup      string  `json:"soup"`
	Bell      bool    `json:"bell"`
	Item      string  `json:"item,omitempty"`
	Tray      bool    `json:"tray,omitempty"`
	Sway      float64 `json:"sway,omitempty"`
	Load      bool    `json:"load,omitempty"`
	Score     int     `json:"score"`
	Crown     bool    `json:"crown,omitempty"`
	Sheet     bool    `json:"sheet,omitempty"`
	Ill       string  `json:"ill,omitempty"`
	Reading   bool    `json:"reading,omitempty"`
	Shape     string  `json:"shape,omitempty"`
	Build     string  `json:"build,omitempty"`
	Gown      bool    `json:"gown,omitempty"`
}

type meeting struct {
	Left  float64 `json:"left"`
	Voted []int   `json:"voted"`
}

// peel is a banana peel on the floor, and who is the person that dropped it.
type peel struct {
	Who int     `json:"who"`
	F   int     `json:"f"`
	X   float64 `json:"x"`
	Z   float64 `json:"z"`
}

type killer struct {
	F     int     `json:"f"`
	X     float64 `json:"x"`
	Z     float64 `json:"z"`
	Yaw   float64 `json:"yaw"`
	Fall  bool    `json:"fall"`
	Blind bool    `json:"blind"`
	Sniff bool    `json:"sniff"`
	Sick  bool    `json:"sick,omitempty"`
	Crown bool    `json:"crown,omitempty"`
	Ill   string  `json:"ill,omitempty"`
}

// sea is the wave: side is 1 or -1, and tilting is false while the ship is only whistling.
type sea struct {
	Side    float64 `json:"side"`
	Left    float64 `json:"left"`
	Tilting bool    `json:"tilting"`
}

type state struct {
	T       string   `json:"t"`
	Phase   string   `json:"phase"`
	Left    float64  `json:"left"`
	Total   float64  `json:"total"`
	Paused  bool     `json:"paused"`
	Dark    bool     `json:"dark"`
	Coming  float64  `json:"coming"`
	Hides   []string `json:"hides"`
	Lever   int      `json:"lever"`
	Hands   int      `json:"hands"`
	Disc    int      `json:"disc,omitempty"`
	Host    int      `json:"host,omitempty"`
	Players []person `json:"players"`
	Peels   []peel   `json:"peels"`
	Killer  *killer  `json:"killer"`
	Meeting *meeting `json:"meeting"`
	Sea     *sea     `json:"sea,omitempty"`
	Things  []thing  `json:"things,omitempty"`
	Pranks  []string `json:"pranks,omitempty"`
}

func each[A, B any](list []A, convert func(A) B) []B {
	if list == nil {
		return nil
	}
	out := make([]B, len(list))
	for i, v := range list {
		out[i] = convert(v)
	}
	return out
}

func objects(list []game.Object) []object {
	return each(list, func(o game.Object) object { return object(o) })
}

func rankOf(r game.Rank) rank {
	return rank{r.ID, r.Name, r.Character, r.Score, r.Title, append([]kept{}, each(r.Kept, func(k game.Kept) kept { return kept(k) })...), r.Crown, r.Crowns}
}

func endOf(e game.End) end {
	return end{"end", e.Won, e.Left, e.Solved, e.Total, e.Answer,
		each(e.Crime, func(v game.Verdict) verdict { return verdict(v) }),
		each(e.Ranking, rankOf), e.Saboteur, e.Fallen, e.King}
}

func progressOf(p game.Progress) progress {
	return progress{"progress", each(p.Puzzles, func(s game.PuzzleState) puzzleState { return puzzleState(s) }), p.Doors,
		p.Pot, each(p.Strewn, func(s game.Strewn) strewn { return strewn(s) })}
}

func houseOf(h game.House) house {
	return house{
		each(h.Floors, func(f game.Floor) floor { return floor(f) }),
		each(h.Stairs, func(s game.Stair) stair { return stair(s) }),
		each(h.Boxes, func(b game.Box) box { return box(b) }),
		objects(h.Objects),
	}
}

func plotOf(p game.Plot) plot {
	return plot{p.ID, p.Name, p.Light, p.Letter,
		each(p.Puzzles, func(z game.Puzzle) puzzle { return puzzle(z) }),
		each(p.Questions, func(q game.Question) question { return question(q) }),
		each(p.Clues, func(c game.Clue) clue { return clue{c.ID, c.Label, c.Puzzle, c.Question} }),
		objects(p.Objects)}
}

// encode writes a room message in the browser's format.
func encode(msg any) ([]byte, error) {
	switch m := msg.(type) {
	case game.State:
		return json.Marshal(state{"s", string(m.Phase), m.Left, m.Total, m.Paused, m.Dark, m.Coming, m.Hides, m.Lever, m.Hands, m.Disc, m.Host,
			each(m.Players, func(p game.PlayerState) person { return person(p) }),
			each(m.Peels, func(c game.PeelState) peel { return peel(c) }), (*killer)(m.Killer), (*meeting)(m.Meeting), (*sea)(m.Sea),
			each(m.Things, func(t game.ThingState) thing { return thing(t) }), m.Pranks})
	case game.Event:
		return json.Marshal(event{"ev", m.Kind, m.Who, m.ID, m.Text, m.F, m.X, m.Y, m.Z, m.Turn})
	case game.Fix:
		return json.Marshal(fix{"fix", m.At.F, m.At.X, m.At.Z})
	case game.Note:
		return json.Marshal(note{"note", m.ID, m.Who})
	case game.Read:
		return json.Marshal(read{"read", m.Title, m.Text, m.Lie})
	case game.Role:
		return json.Marshal(role{"role", m.Saboteur, m.Over})
	case game.Task:
		return json.Marshal(task{"task", m.Prank, m.F, m.X, m.Y, m.Z, m.Left, m.Held, m.Busy, m.Still, m.Rights})
	case game.Linen:
		return json.Marshal(linen{"sheet", m.Left})
	case game.Ticket:
		return json.Marshal(ticket{"ticket", m.Number})
	case game.Tally:
		return json.Marshal(tally{"tally", m.Who, each(m.Votes, func(a game.Accusation) accusation { return accusation(a) }), m.Caught, m.Clues, m.Line})
	case game.Open:
		return json.Marshal(open{"open", m.Kind, m.Size, m.Names, m.By, m.Next})
	case game.Audience:
		return json.Marshal(audience{"audience", m.By, m.Who, m.Idle})
	case game.Draft:
		return json.Marshal(draft{"draft", m.Code})
	case game.Show:
		return json.Marshal(show{"show", m.Kind, m.Nums, m.Names, m.Text})
	case game.Paint:
		return json.Marshal(painted{"paint", m.F, m.Pieces})
	case game.Lookout:
		return json.Marshal(lookout{"lookout", append([][3]float64{}, each(m.Rocks, func(r game.Rock) [3]float64 { return [3]float64{r.X, r.Z, r.R} })...), m.Sail, m.Side})
	case game.Torn:
		return json.Marshal(torn{"torn", m.Title, m.Text, m.Left, m.Right})
	case game.Spin:
		return json.Marshal(spin{"spin", m.Turn})
	case game.Smell:
		return json.Marshal(smell{"smell", m.Level})
	case game.Tune:
		return json.Marshal(tune{"tune", m.Notes})
	case game.Wires:
		return json.Marshal(wires{"wires", m.Step, m.Total, m.Alone, m.Yours, m.Key})
	case game.Notebook:
		return json.Marshal(notebook{"notebook", each(m.Clues, func(c game.ClueState) clueState { return clueState(c) }),
			m.Voting, m.Letter, m.Voted, m.Tied, m.Mine, each(m.Memos, func(n game.Memo) memo { return memo(n) })})
	case game.Progress:
		return json.Marshal(progressOf(m))
	case game.Welcome:
		h, p := houseOf(m.House), plotOf(m.Plot)
		h.Objects = append(h.Objects, p.Objects...)
		w := welcome{
			T: "welcome", You: m.You, Max: m.Max, Phase: string(m.Phase),
			Scenario: scenario{m.Scenario.ID, m.Scenario.Name, p.Puzzles, p.Questions, p.Clues},
			Plot:     p,
			House:    h,
			Finds:    objects(m.Finds), F: m.At.F, X: m.At.X, Z: m.At.Z, Progress: progressOf(m.Progress),
		}
		if m.End != nil {
			e := endOf(*m.End)
			w.End = &e
		}
		return json.Marshal(w)
	case game.Start:
		return json.Marshal(start{"start", m.Round, m.Scenario, houseOf(m.House), plotOf(m.Plot), objects(m.Finds)})
	case game.Venues:
		return json.Marshal(venues{"venues", m.Pick, m.Impostor, each(m.List, func(v game.Venue) venue { return venue(v) })})
	case game.End:
		return json.Marshal(endOf(m))
	case rooms.Signal:
		return json.Marshal(signal{T: "signal", From: m.From, Data: m.Data})
	case rooms.Reported:
		return json.Marshal(report{T: "reported", Who: m.Who})
	case rooms.Moved:
		return []byte(`{"t":"moved"}`), nil
	}
	return nil, fmt.Errorf("message without a format: %T", msg)
}

// current names the plots as they are now, for pages opened before the change of names.
func current(plays map[string]int) map[string]int {
	if plays == nil {
		return nil // such a page does not count at all
	}
	now := make(map[string]int, len(plays))
	for plot, times := range plays {
		now[legacy.ID(plot)] = times
	}
	return now
}

func decode(data []byte) (game.Action, error) {
	var a action
	err := json.Unmarshal(data, &a)
	a.ID = legacy.ID(a.ID)
	return game.Action(a), err
}
