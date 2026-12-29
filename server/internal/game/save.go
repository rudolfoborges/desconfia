package game

import (
	"errors"
	"maps"
	"math/rand/v2"
	"slices"
)

// savedVersion changes when a match saved by the previous version would no longer make sense.
const savedVersion = 2

// ErrSaved says that the saved match is from another version of the rules, or from a scenario that no longer exists.
var ErrSaved = errors.New("the match was saved in a format that cannot go on")

// Saved is a whole match as plain data, to keep outside memory and go on later.
// It has every secret: it never goes to the browser. TestSaveKeepsEverything tells when a field is missing.
type Saved struct {
	Version  int
	Scenario string // empty until the first match, when nobody picked a place
	Pick     string // empty in rooms saved before the lobby, which go on in the same place
	Plot     string // empty in the rooms saved before plots existed
	Phase    Phase
	Round    int
	Left     float64
	NextID   int
	Creator  string // empty in rooms saved before the host
	Host     int
	Players  []SavedPlayer
	Result   End
	Telling  float64

	// What was drawn
	Finds     []Object
	Pages     map[string]SavedPage
	Code      string
	RightTime int
	Symbols   []int
	Guests    []string
	Seats     []int
	Keys      []int
	Recipe    []string
	Answers   map[string]string
	Truth     []int
	Clues     map[string]SavedPage
	Lies      map[string]string
	Saboteur  int
	Fallen    int
	Harmony   bool
	Errand    Errand

	// How far the group got
	Done, Doors map[string]bool
	Found       map[string]map[string]bool
	Idle        float64
	Turn        int
	Lever       int
	Hands       int
	WiresAt     [2]int
	WiresOrder  []int
	WiresStep   int
	Crank       int
	Tune        []int
	Played      []int
	Pot         []string
	Strewn      map[string]Vec
	Owners      map[string]int
	OpenClues   map[string]bool
	Waited      map[string]float64
	Letter      bool
	Voting      bool
	Marks       map[int][]int
	Tied        []string
	Said        []int
	Meeting     float64
	Accusations map[int]int

	Hides    []string
	Crowns   Crowns
	Sheet    Sheet
	Peels    []Peel
	Toys     Toys
	Wave     Wave
	Outbreak Outbreak
	Killer   SavedKiller
}

type SavedPage struct {
	Title, Text, Helps string
	Clue               bool
}

type SavedPlayer struct {
	ID                           int
	Name, Character, Token       string
	Chose, Connected             bool
	Gone                         float64
	Pos, Back                    Vec
	Yaw, Budget, Grace           float64
	Run, Fall, Loose, HidNow     bool
	Hide, Closet, Panel          string
	Watch, Draft                 string
	Still                        float64
	Peeked                       []string
	LockedPass                   int
	Knows                        map[string]bool
	Memos                        []Memo
	Solved, Freed, Hid, Escaped  int
	Caught, Cuckoo, Pages, Falls int
	Bangs, Shocks                int
	Walked                       float64
	Right                        bool
	Tricks, Toppled              int
	Giggles, Sips                int
	Peel                         bool
	Taste, LastTaste             string
	TasteLeft, Hic               float64
	Bell, Sharp                  bool
	Item                         string
	Plays                        map[string]int
	Tray                         bool
	Sway, Rest                   float64
	Broken, Burps, Mess          int
	Load                         bool
	Informed, Spread             int
	Ail                          Illness
	Gathered                     bool
	Shape                        Shape
	Build                        Build
	Gown                         bool
}

type SavedKiller struct {
	State            int
	Timer            float64
	Pass, Cue        int
	Route            string
	Pos              Vec
	Yaw, Fall, Gloat float64
	Next, Trip       int
	Path             []Vec // the detour to whoever made a noise
	PathNext, Nose   int
	Sniff            float64
	Prey, Visits     int
	Chased, Listen   float64
	Sea              Queasy
	Ail              Illness
	Nap              float64
}

// Save takes a picture of the match. It shares nothing with the match, which goes on.
func (g *Game) Save() Saved {
	f, k := g.file, g.killer
	s := Saved{
		Version: savedVersion, Scenario: g.scenario.ID, Pick: g.pick, Plot: g.plot.ID, Phase: g.phase, Round: g.round, Left: g.left, NextID: g.nextID, Creator: g.creator, Host: g.host, Result: g.result, Telling: g.telling,
		Finds: slices.Clone(g.finds), Pages: savePages(g.mystery.pages), Code: g.mystery.code, RightTime: g.mystery.hands,
		Guests: slices.Clone(g.mystery.guests), Seats: slices.Clone(g.mystery.seats), Keys: slices.Clone(g.mystery.keys), Recipe: slices.Clone(g.mystery.recipe),
		Crank: g.band.crank, Tune: slices.Clone(g.band.tune), Played: slices.Clone(g.band.played), Pot: slices.Clone(g.stew.pot), Strewn: maps.Clone(g.stew.strewn),
		Symbols: slices.Clone(g.mystery.symbols), Answers: maps.Clone(g.mystery.answers), Truth: slices.Clone(f.truth), Clues: savePages(f.pages),
		Lies: maps.Clone(f.lies), Saboteur: g.saboteur, Fallen: g.fallen, Harmony: g.harmony, Errand: clone(g.errand), Meeting: g.meeting.left, Accusations: maps.Clone(g.meeting.votes),
		Done: maps.Clone(g.done.done), Doors: maps.Clone(g.done.open), Found: map[string]map[string]bool{}, Idle: g.done.idle, Turn: g.done.turn,
		Lever: g.lever, Hands: g.hands, WiresAt: g.wires.at, WiresOrder: slices.Clone(g.wires.order), WiresStep: g.wires.step,
		Owners: maps.Clone(f.owner), OpenClues: maps.Clone(f.open), Waited: maps.Clone(f.waited), Letter: f.letter,
		Voting: f.voting, Marks: map[int][]int{}, Tied: slices.Clone(f.tied), Said: slices.Clone(f.said),
		Hides: slices.Clone(g.hides), Crowns: clone(g.crowns), Sheet: clone(g.sheet),
		Peels: slices.Clone(g.peels),
		Toys:  clone(g.toys),
		Killer: SavedKiller{int(k.state), k.timer, k.pass, k.cue, k.route.ID, k.pos, k.yaw, k.fall, k.gloat, k.next, k.trip,
			slices.Clone(k.path), k.detour.next, k.nose, k.sniff, k.prey, k.visits, k.chased, k.listen, k.sea.copied(), k.ail, k.nap},
		Wave: g.wave, Outbreak: g.outbreak,
	}
	for id, found := range g.done.found {
		s.Found[id] = maps.Clone(found)
	}
	for id, marks := range f.marks {
		s.Marks[id] = slices.Clone(marks)
	}
	for _, p := range g.players {
		s.Players = append(s.Players, SavedPlayer{
			ID: p.id, Name: p.name, Character: p.character, Token: p.token, Chose: p.chose, Connected: p.connected, Gone: p.gone,
			Pos: p.pos, Back: p.back, Yaw: p.yaw, Budget: p.budget, Grace: p.grace, Run: p.run, Fall: p.fall, Loose: p.loose, HidNow: p.hidNow,
			Hide: p.hide, Closet: p.closet, Panel: p.panel, Watch: p.watch, Draft: p.draft, Still: p.still, Peeked: slices.Clone(p.peeked), LockedPass: p.lockedPass, Knows: maps.Clone(p.knows), Memos: slices.Clone(p.memos),
			Solved: p.solved, Freed: p.freed, Hid: p.hid, Escaped: p.escaped, Caught: p.caught, Cuckoo: p.cuckoo, Pages: p.pages, Falls: p.falls,
			Bangs: p.bangs, Shocks: p.shocks, Walked: p.walked, Right: p.right,
			Tricks: p.tricks, Toppled: p.toppled, Giggles: p.giggles, Sips: p.sips, Peel: p.peel,
			Taste: p.taste, LastTaste: p.last, TasteLeft: p.soup.left, Hic: p.hic, Bell: p.bell, Sharp: p.sharp,
			Item: p.item, Plays: maps.Clone(p.plays), Tray: p.holding, Sway: p.sway, Rest: p.rest, Broken: p.broken, Burps: p.burps, Mess: p.mess, Load: p.load, Informed: p.informed, Spread: p.spread, Ail: p.ail, Gathered: p.gathered, Shape: p.shape, Build: p.build, Gown: p.gown,
		})
	}
	return s
}

// Restore continues a saved match. Everybody comes back disconnected, each in their place, and time only moves with people in.
func Restore(cfg Config, s Saved, rng *rand.Rand) (*Game, error) {
	g, err := load(cfg, s, rng)
	if err != nil {
		return nil, err
	}
	for _, p := range slices.Clone(g.players) {
		if p.connected {
			g.Leave(p.id)
		}
	}
	g.out = nil // nobody is listening yet
	return g, nil
}

func load(cfg Config, s Saved, rng *rand.Rand) (*Game, error) {
	scenario, ok := FindScenario(s.Scenario)
	if !ok && (s.Scenario != "" || s.Phase != Lobby) || s.Version != savedVersion {
		return nil, ErrSaved
	}
	k := s.Killer
	g := New(cfg, scenario, rng)
	if ok {
		if g.plot, ok = scenario.plot(s.Plot); !ok {
			return nil, ErrSaved
		}
	}
	if s.Pick != "" {
		g.pick = s.Pick
	}
	g.phase, g.round, g.left, g.nextID, g.result, g.telling = s.Phase, s.Round, s.Left, s.NextID, s.Result, s.Telling
	if g.creator, g.host = s.Creator, s.Host; g.creator == "" && len(s.Players) > 0 {
		g.creator = s.Players[0].Token // the first of the list came first
	}
	g.finds, g.hides, g.peels, g.lever, g.hands = s.Finds, s.Hides, s.Peels, s.Lever, s.Hands
	g.mystery = Mystery{pages: loadPages(s.Pages), code: s.Code, hands: s.RightTime, symbols: s.Symbols, guests: s.Guests, seats: s.Seats, keys: s.Keys, recipe: s.Recipe, answers: s.Answers}
	g.band, g.stew = band{crank: s.Crank, tune: s.Tune, played: s.Played}, stew{pot: s.Pot, strewn: filled(s.Strewn)}
	g.toys, g.wave, g.outbreak, g.crowns, g.sheet = s.Toys.filled(), s.Wave, s.Outbreak, s.Crowns, s.Sheet
	g.done = progress{done: filled(s.Done), open: filled(s.Doors), found: filled(s.Found), idle: s.Idle, turn: s.Turn}
	g.fallen, g.harmony, g.errand = s.Fallen, s.Harmony, s.Errand
	g.saboteur, g.meeting = s.Saboteur, meeting{left: s.Meeting, votes: s.Accusations}
	g.wires = wires{at: s.WiresAt, order: s.WiresOrder, step: s.WiresStep}
	g.file = caseFile{crime: crime{truth: s.Truth, pages: loadPages(s.Clues), lies: s.Lies}, owner: filled(s.Owners), open: filled(s.OpenClues), waited: filled(s.Waited), letter: s.Letter,
		vote: vote{voting: s.Voting, marks: filled(s.Marks), tied: s.Tied, said: s.Said}}
	g.killer = killer{state: killerState(k.State), timer: k.Timer, pass: k.Pass, cue: k.Cue, pos: k.Pos, yaw: k.Yaw, next: k.Next, trip: k.Trip, fall: k.Fall, gloat: k.Gloat, sea: k.Sea, ail: k.Ail, nap: k.Nap,
		detour: detour{path: k.Path, next: k.PathNext, nose: k.Nose, sniff: k.Sniff, prey: k.Prey, visits: k.Visits, chased: k.Chased, listen: k.Listen}}
	if i := slices.IndexFunc(scenario.routes, func(r Route) bool { return r.ID == k.Route }); i >= 0 {
		g.killer.route = scenario.routes[i]
	} else if g.killer.state != resting {
		return nil, ErrSaved // the route he was on no longer exists
	}
	for _, p := range s.Players {
		g.players = append(g.players, &player{
			id: p.ID, name: p.Name, character: p.Character, token: p.Token, chose: p.Chose, connected: p.Connected, gone: p.Gone,
			pos: p.Pos, back: p.Back, yaw: p.Yaw, budget: p.Budget, grace: p.Grace, run: p.Run, fall: p.Fall, loose: p.Loose, hidNow: p.HidNow,
			hide: p.Hide, closet: p.Closet, panel: p.Panel, watch: p.Watch, draft: p.Draft, still: p.Still, peeked: p.Peeked, lockedPass: p.LockedPass, knows: filled(p.Knows), memos: p.Memos,
			peel: p.Peel, bell: p.Bell, item: p.Item, load: p.Load, plays: p.Plays, ail: p.Ail, gathered: p.Gathered, shape: p.Shape, build: p.Build, gown: p.Gown, tray: tray{holding: p.Tray, sway: p.Sway, rest: p.Rest}, soup: soup{taste: p.Taste, last: p.LastTaste, left: p.TasteLeft, hic: p.Hic},
			stats: stats{solved: p.Solved, freed: p.Freed, hid: p.Hid, escaped: p.Escaped, caught: p.Caught, cuckoo: p.Cuckoo, pages: p.Pages, falls: p.Falls,
				bangs: p.Bangs, shocks: p.Shocks, walked: p.Walked, right: p.Right,
				tricks: p.Tricks, toppled: p.Toppled, giggles: p.Giggles, sips: p.Sips, sharp: p.Sharp, broken: p.Broken, burps: p.Burps, mess: p.Mess, informed: p.Informed, spread: p.Spread},
		})
	}
	if g.phase != Lobby {
		g.setHouse()
	}
	return g, nil
}

// filled replaces a map that came empty with one that can be written to.
func filled[K comparable, V any](m map[K]V) map[K]V {
	if m == nil {
		return map[K]V{}
	}
	return m
}

func savePages(pages map[string]page) map[string]SavedPage {
	saved := make(map[string]SavedPage, len(pages))
	for id, p := range pages {
		saved[id] = SavedPage{p.Title, p.Text, p.helps, p.clue}
	}
	return saved
}

func loadPages(saved map[string]SavedPage) map[string]page {
	pages := make(map[string]page, len(saved))
	for id, p := range saved {
		pages[id] = page{p.Title, p.Text, p.Helps, p.Clue}
	}
	return pages
}
