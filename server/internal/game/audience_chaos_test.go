package game

import (
	"fmt"
	"maps"
	"slices"
	"strings"
	"sync/atomic"
	"testing"
)

// People pressing everything at random, in every plot. Each person has a make-believe screen that follows the same rules
// as the page (receive, in main.ts), and after every touch it has to show what the server thinks.

type screen struct {
	kind string
	by   int // the operator, when the person only watches
}

func (s *screen) receive(me *player, msg any) {
	switch m := msg.(type) {
	case Open:
		switch {
		case m.Next:
			if s.by != 0 && s.kind == m.Kind {
				s.by = 0
			}
		default:
			*s = screen{m.Kind, m.By}
		}
	case Audience:
		if _, ok := panels[s.kind]; !ok {
			return
		}
		switch {
		case m.By == me.id:
			s.by = 0
		case m.By != 0:
			s.by = m.By
		case s.by != 0:
			*s = screen{}
		}
	case Read, Torn:
		*s = screen{kind: "read"}
	case Event:
		washer := s.kind == kindWasher && (m.Kind == "splash" || m.Kind == "pair" && (m.Who == me.id || m.Text == me.name))
		crash := m.Kind == "wreck" && s.kind == kindHelm
		hung := s.kind == kindHotline && (m.Kind == "stamped" || m.Kind == "hangup") || s.kind == kindKaraoke && m.Kind == "booed"
		drunk := m.Who == me.id && (m.Kind == "sipped" && s.kind == kindVials || m.Kind == "vials-checked" && s.kind == kindVialChart || m.Kind == "consult-wrong" && s.kind == kindConsult)
		if drunk || hung || crash || m.Kind == "caught" && m.Who == me.id || m.Kind == "meet" || m.Kind == "solved" && panels[s.kind].puzzle == m.ID || m.Kind == "tray" && s.kind == kindCounter || washer {
			*s = screen{}
		}
	}
}

const chaosSeeds = 12

// byPanel are the puzzles solved by sending the answer through a panel.
var byPanel = []string{puzzleSafe, puzzleBill, puzzleChest, puzzleSeats, puzzleBand, puzzleFace, puzzleGhost, puzzleWires}

type chaos struct {
	*Game
	t       *testing.T
	screens map[int]*screen
	seen    map[string]int
	caught  *atomic.Int64 // caught with a panel open
	log     []string
}

func (c *chaos) fail(format string, args ...any) {
	c.t.Helper()
	c.t.Fatalf("%s\nthe last steps:\n%s", fmt.Sprintf(format, args...), strings.Join(c.log[max(0, len(c.log)-14):], "\n"))
}

// do runs an action, delivers the messages and checks the rules of the turn.
func (c *chaos) do(what string, id int, act func()) {
	c.t.Helper()
	if line := fmt.Sprintf("%d %s", id, strings.NewReplacer("X:0 Y:0 Z:0 Yaw:0 Run:false Fall:false ", "", " Label:", "").Replace(what)); line != c.log[len(c.log)-1] {
		c.log = append(c.log, line)
	}
	was, solved := "", len(c.done.done)
	var peeked []string
	if p := c.player(id); p != nil {
		was, peeked = p.panel, slices.Clone(p.peeked)
	}
	before := map[int]screen{}
	for _, p := range c.players {
		before[p.id] = *c.screens[p.id]
	}
	done := map[string]bool{}
	for k, v := range c.done.done {
		done[k] = v
	}
	act()
	for _, o := range c.Drain() {
		for _, p := range c.players {
			if !p.connected || o.To != 0 && o.To != p.id {
				continue
			}
			s := c.screens[p.id]
			if e, ok := o.Msg.(Event); ok && e.Kind == "caught" && e.Who == p.id && s.kind != "" {
				c.caught.Add(1)
			}
			s.receive(p, o.Msg)
			switch o.Msg.(type) {
			case Show, Draft, Tune, Wires:
				if _, now := panels[s.kind]; !now && panels[before[p.id].kind].puzzle == "" {
					c.fail("%d got %T without being at any panel", p.id, o.Msg)
				}
			}
		}
	}
	for _, k := range byPanel {
		if !c.done.done[k] || done[k] || id == 0 {
			continue
		}
		if c.panelAt(was).puzzle != k {
			c.fail("%d solved %s without having the turn (was at %q)", id, k, was)
		}
		if slices.ContainsFunc(peeked, func(kind string) bool { return panels[kind].puzzle == k }) {
			c.fail("%d peeked at the answer and solved %s", id, k)
		}
	}
	if len(c.done.done) > solved {
		c.seen["solved"]++
	}
	c.check()
}

// wait lets time pass and checks at every step, like the page, which gets all of them.
func (c *chaos) wait(seconds float64) {
	c.t.Helper()
	for t := 0.0; t < seconds; t += dt {
		c.do("tempo", 0, func() { c.Tick(dt) })
	}
}

func (c *chaos) check() {
	c.t.Helper()
	busy := map[string]int{}
	for _, p := range c.players {
		s := c.screens[p.id]
		if !p.connected {
			if p.panel != "" || p.watch != "" {
				c.fail("%d dropped out and stayed at the panel", p.id)
			}
			continue
		}
		if p.closet != "" || p.hide != "" {
			*s = screen{} // the page closes the panel of whoever hid or was caught
		}
		if c.phase != Playing || c.meeting.active() {
			continue
		}
		if p.panel != "" && p.watch != "" {
			c.fail("%d operates %s and watches %s", p.id, p.panel, p.watch)
		}
		want := screen{}
		if p.panel != "" {
			want.kind = c.objects[p.panel].Kind
			if busy[p.panel]++; busy[p.panel] > 1 && !panels[want.kind].shared {
				c.fail("two people operating %s", p.panel)
			}
			c.seen["operates "+want.kind]++
		}
		if p.watch != "" {
			by := c.at(p.watch)
			if by == nil {
				c.fail("%d watches %s, and nobody is operating it", p.id, p.watch)
			}
			want = screen{c.objects[p.watch].Kind, by.id}
			c.seen["watches "+want.kind]++
		}
		got := *s
		if _, ok := panels[got.kind]; !ok {
			got = screen{}
		}
		if got != want {
			c.fail("the screen of %d shows %+v, and the server thinks %+v", p.id, got, want)
		}
	}
}

// rightAnswer is the panel's right answer, when there is one that is sent at once.
func (c *chaos) rightAnswer(kind string) (Action, bool) {
	switch kind {
	case kindSafe, kindTill:
		return Action{Kind: "code", Code: c.mystery.code}, true
	case kindChest:
		return Action{Kind: "symbols", Code: symbolCode(c.Game)}, true
	case kindSeats:
		return Action{Kind: "seats", Code: seatCode(c.Game)}, true
	case kindEasel:
		return Action{Kind: "face", Code: digits(c.toys.Portrait.Face)}, true
	case kindCounter:
		return Action{Kind: "dish", Code: digits(c.toys.Order.Dish)}, true
	case kindBall:
		return Action{Kind: "accuse-ghost", Turn: c.toys.Ghost.Who}, true
	case kindPanel:
		if c.wires.step < len(c.wires.order) {
			return Action{Kind: "pull", Turn: c.wires.order[c.wires.step]}, true
		}
	case kindPiano:
		if len(c.band.tune) > 0 {
			return Action{Kind: "key", Turn: slices.Index(c.mystery.keys, c.band.tune[c.rng.IntN(len(c.band.tune))])}, true
		}
	case kindWasher:
		return Action{Kind: "pair"}, true
	case kindHotline:
		if t := &c.toys.Customs; t.Talking && !t.checking() {
			return Action{Kind: "answer"}, true
		} else if t.Talking {
			return Action{Kind: "answer", Turn: slices.Index(t.Order, t.Said[customsScript[t.Step]])}, true
		}
	case kindKaraoke:
		if _, on := c.toys.Karaoke.line(); on {
			return Action{Kind: "sing", Turn: slices.Index(c.toys.Karaoke.Order, 0)}, true
		}
	case kindBottles:
		return Action{Kind: "bottle", Turn: slices.IndexFunc(c.toys.Scrawl.Bottles, func(b []int) bool { return slices.Equal(b, c.toys.Scrawl.Face) })}, true
	case kindCrank:
		return Action{Kind: "crank", Turn: 1 - 2*c.rng.IntN(2)}, true
	case kindVials:
		return Action{Kind: "sip", Turn: c.rng.IntN(len(brews))}, true
	case kindVialChart:
		for i, what := range c.toys.Guinea.Vials {
			if c.toys.Guinea.Labels[i] != what {
				return Action{Kind: "label", Turn: i*10 + what}, true
			}
		}
		return Action{Kind: "check"}, true
	case kindConsult:
		return Action{Kind: "diagnose", Turn: c.toys.Consult.Right}, true
	case kindDummy:
		return Action{Kind: "tweezers", X: float64(c.rng.IntN(100)), Y: float64(c.rng.IntN(50))}, true
	}
	return Action{}, false
}

func (c *chaos) step(spots [][]string) {
	r := c.rng
	p := c.players[r.IntN(len(c.players))]
	s := c.screens[p.id]
	send := func(a Action) { c.do(fmt.Sprintf("%+v", a), p.id, func() { c.Handle(p.id, a) }) }
	if !p.connected {
		c.do("back", p.id, func() { *s = screen{}; c.Join("Ana", p.token) })
		return
	}
	switch n := r.IntN(100); {
	case n < 3:
		c.do("cai", p.id, func() { *s = screen{}; c.Leave(p.id) })
		return
	case n < 5:
		c.wait(4)
		return
	case n < 12: // the operator stopped long ago
		c.do("stopped", 0, func() {
			for _, q := range c.players {
				q.still = max(q.still, idleSeat-dt/2)
			}
			c.Tick(dt)
		})
		return
	case n < 13 && s.kind == "" && p.free() && c.objects[kindBell].ID != "":
		put(c.Game, p.id, kindBell)
		send(Action{Kind: "gather"})
		c.meeting.left = min(c.meeting.left, 0.5) // nobody needs to sit through the whole meeting
		c.wait(1)
		return
	}
	if !p.free() {
		c.do("lets go", p.id, func() { p.closet, p.hide = "", "" })
		return
	}
	if s.kind == "" {
		alike := spots[r.IntN(len(spots))] // the kind first, or ten washers leave no turn for the only tray
		id := alike[r.IntN(len(alike))]
		if call := c.toys.Customs; call.Phone != "" && r.IntN(2) == 0 { // somebody has to answer it
			if id = call.Phone; !call.Talking {
				if q := c.player(call.Who); q != nil && q.free() && c.screens[q.id].kind == "" {
					p, s = q, c.screens[q.id]
				}
			}
		}
		c.do("vai a "+id, p.id, func() { p.pos = c.objects[id].pos() })
		send(Action{Kind: "use", ID: id})
		return
	}
	switch n := r.IntN(100); {
	case n < 22:
		*s = screen{} // the page closes it before telling
		send(Action{Kind: "leave"})
	case n < 40:
		send(Action{Kind: "draft", Code: fmt.Sprint(r.IntN(9999))})
	case n < 60:
		was := p.panel
		if send(Action{Kind: "take"}); was == "" && p.panel != "" {
			c.seen["takes "+c.objects[p.panel].Kind]++
		}
	case n < 75:
		switch a, ok := c.rightAnswer(s.kind); {
		case r.IntN(3) > 0:
		case ok:
			send(a)
		case r.IntN(8) == 0: // solved by somebody elsewhere, with the panel open here
			c.do("solves from outside", 0, func() { c.solve(panels[s.kind].puzzle, p) })
		}
	default:
		kinds := []string{"code", "symbols", "seats", "key", "face", "ask", "accuse-ghost", "dish", "pair", "snap", "pull", "turn", "ring", "steer"}
		if c.scenario.sails {
			kinds = append(kinds, "sing", "answer", "bag", "lay")
		}
		if c.scenario.catches {
			kinds = append(kinds, "bottle", "crank", "tweezers", "sip", "label", "check", "diagnose", "mime")
		}
		send(Action{Kind: kinds[r.IntN(len(kinds))], Code: "0000", Turn: r.IntN(6)})
	}
}

func TestAudienceSurvivesChaos(t *testing.T) {
	var caught atomic.Int64
	eachScenario(t, func(t *testing.T, s Scenario) {
		for _, plot := range s.Plots {
			t.Run(plot.ID, func(t *testing.T) {
				t.Parallel()
				seen, kinds := map[string]int{}, map[string]bool{}
				for seed := range uint64(chaosSeeds) {
					g := newPlay(t, s, plot.ID, 2+int(seed%5), seed)
					c := &chaos{Game: g, t: t, screens: map[int]*screen{}, seen: seen, caught: &caught, log: []string{fmt.Sprintf("seed %d", seed)}}
					byKind := map[string][]string{}
					for id, o := range g.objects {
						if _, ok := panels[o.Kind]; ok || o.Kind == "lever" {
							byKind[o.Kind], kinds[o.Kind] = append(byKind[o.Kind], id), true
						}
					}
					var spots [][]string
					for _, kind := range slices.Sorted(maps.Keys(byKind)) {
						slices.Sort(byKind[kind])
						spots = append(spots, byKind[kind])
					}
					if len(spots) == 0 {
						t.Skip("no panel in this plot")
					}
					if seed%2 == 1 {
						g.killer.timer = 6 // half of the matches have blackouts, with everybody at the panels
					}
					for _, p := range g.players {
						c.screens[p.id] = &screen{}
					}
					if last := plot.Puzzles[len(plot.Puzzles)-1]; s.sails && (plot.has(puzzleHelm) || seed/2%2 == 0) {
						for _, id := range last.Needs { // the bridge only answers after the other puzzles
							g.done.done[id] = true
						}
						if plot.has(puzzleCustoms) {
							g.toys.Customs.On = true
							g.newRound(dt)
						}
					}
					if s.catches { // half of the matches at the start, and half with only the last puzzle left
						late := seed/2%2 == 0
						for i, z := range plot.Puzzles {
							if last := i == len(plot.Puzzles)-1; last == late {
								for _, id := range z.Needs {
									g.done.done[id] = true
								}
							}
						}
					}
					for range 500 {
						if g.phase != Playing {
							break
						}
						c.step(spots)
					}
				}
				for o := range kinds {
					if panels[o].shared || panels[o].puzzle == "" || !plot.has(panels[o].puzzle) {
						continue
					}
					if seen["operates "+o] == 0 || seen["watches "+o] == 0 && !panels[o].alone || panels[o].swap && seen["takes "+o] == 0 {
						t.Errorf("%s was not tested: %v", o, seen)
					}
				}
				if seen["solved"] == 0 {
					t.Error("nobody solved anything")
				}
			})
		}
	})
	if caught.Load() == 0 {
		t.Error("the killer caught nobody with a panel open")
	}
}
