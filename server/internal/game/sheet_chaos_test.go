package game

import (
	"encoding/json"
	"math/rand/v2"
	"reflect"
	"slices"
	"testing"
)

// People doing everything at once, in every plot: whatever happens, the sheet is with one person at most, nobody else hears
// about it, and the live score never tells more than it should.
func TestSheetAndScoreSurviveChaos(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		for _, plot := range s.Plots {
			t.Run(plot.ID, func(t *testing.T) {
				t.Parallel()
				worn, won, ended := 0, 0, 0
				for seed := range uint64(5) {
					r := rand.New(rand.NewPCG(seed, 77))
					g := newPlay(t, s, plot.ID, 2+int(seed), seed)
					was := Sheet{}
					for i := range 5000 {
						if g.killer.state == resting {
							g.killer.timer = min(g.killer.timer, 2) // one blackout after the other
						}
						p := g.players[r.IntN(len(g.players))]
						switch n := r.IntN(100); {
						case n < 2 && p.free() && len(g.killer.route.Path) > 0 && g.killer.state == walking: // around him
							at := g.killer.pos
							p.pos, p.run = Vec{at.X + r.Float64()*18 - 9, at.Z + r.Float64()*18 - 9, at.F}, r.IntN(3) == 0
						case n < 45:
							g.Handle(p.id, Action{Kind: "sheet"})
						case n < 46:
							g.Handle(p.id, Action{Kind: "noise"})
						case n < 47 && len(g.hides) > 0 && p.free():
							o := g.hides[r.IntN(len(g.hides))]
							put(g, p.id, o)
							g.Handle(p.id, Action{Kind: "use", ID: o})
						case n < 60 && p.closet == "":
							g.Handle(p.id, Action{Kind: "use"}) // out of the hiding place
						case n < 61:
							g.Leave(p.id)
						case n < 70:
							if !p.connected {
								g.Join(p.name, p.token)
							}
						case n < 71 && r.IntN(20) == 0:
							g.finish(r.IntN(2) == 0)
						case n < 72 && r.IntN(20) == 0:
							g.solve(g.plot.Puzzles[r.IntN(len(g.plot.Puzzles))].ID, p)
						case n < 73:
							p.bell = !p.bell
						}
						g.Tick(dt)
						if g.phase == Over {
							ended++
							on, killer := crownsOf(g)
							if (len(on) == 0) != killer {
								t.Fatalf("seed %d, %d: crown on %v and on the killer %v", seed, i, on, killer)
							}
							g.telling = 0
							g.Handle(g.players[0].id, Action{Kind: "again"})
							for _, q := range g.players {
								if !q.connected {
									g.Join(q.name, q.token)
								}
							}
							g.Handle(g.players[0].id, Action{Kind: "again"})
							was = Sheet{}
						}
						sh := g.sheet
						owner := g.player(sh.Owner)
						if sh.On && (g.killer.state == resting || owner != nil && (owner.hide != "" || owner.closet != "")) {
							t.Fatalf("seed %d, %d: the sheet is on in the wrong place: %+v", seed, i, sh)
						}
						if had := slices.Clone(sh.Had); len(had) > 0 {
							slices.Sort(had)
							if len(slices.Compact(had)) != len(sh.Had) {
								t.Fatalf("seed %d, %d: somebody won it twice: %v", seed, i, sh.Had)
							}
						}
						if sh.On && !was.On {
							worn++
						}
						if len(sh.Had) > len(was.Had) {
							won++
						}
						was = Sheet{On: sh.On, Had: slices.Clone(sh.Had)}
						for _, o := range g.Drain() {
							if l, ok := o.Msg.(Linen); ok && (o.To == 0 || l.Left > 0 && o.To != sh.Owner && sh.Owner != 0) {
								t.Fatalf("seed %d, %d: %d heard about the sheet of %d", seed, i, o.To, sh.Owner)
							}
						}
						under := 0
						for n, q := range g.State().Players {
							if q.Sheet {
								under++
							}
							if q.Score != g.players[n].open() {
								t.Fatalf("%d shows %d", q.ID, q.Score)
							}
						}
						if under > 1 {
							t.Fatal("two sheets in the house")
						}
						if i%1500 == 0 {
							raw, _ := json.Marshal(g.Save())
							var saved Saved
							if err := json.Unmarshal(raw, &saved); err != nil {
								t.Fatal(err)
							}
							back, err := load(g.cfg, saved, g.rng)
							if err != nil {
								t.Fatal(err)
							}
							if !reflect.DeepEqual(back.State(), g.State()) {
								t.Fatalf("seed %d, %d: came back different", seed, i)
							}
						}
					}
				}
				if worn == 0 || won == 0 || ended == 0 {
					t.Errorf("too quiet: worn %d, won %d, ended %d", worn, won, ended)
				}
				t.Logf("worn %d, won %d, ended %d", worn, won, ended)
			})
		}
	})
}

// A room that was open before the score, the crown and the sheet existed goes on with the new server.
func TestRoomsFromBeforeTheCrownGoOn(t *testing.T) {
	g := newTestGame(t, 3)
	g.player(1).solved, g.player(2).hid = 2, 1
	for g.killer.state != walking {
		g.Tick(dt)
	}
	raw, _ := json.Marshal(g.Save())
	var old map[string]any
	if err := json.Unmarshal(raw, &old); err != nil {
		t.Fatal(err)
	}
	delete(old, "Crowns")
	delete(old, "Sheet")
	for _, p := range old["Players"].([]any) {
		delete(p.(map[string]any), "Informed")
	}
	raw, _ = json.Marshal(old)
	var saved Saved
	if err := json.Unmarshal(raw, &saved); err != nil {
		t.Fatal(err)
	}
	r, err := Restore(g.cfg, saved, rand.New(rand.NewPCG(9, 9)))
	if err != nil {
		t.Fatal(err)
	}
	for i := range 3 {
		r.Join("Ana", g.players[i].token)
	}
	if s := r.State().Players; s[0].Score != 200 || s[1].Score != 20 || s[0].Crown || s[0].Sheet {
		t.Fatalf("%+v", s)
	}
	walkUpTo(r, 1, 6)
	r.player(1).loose, r.killer.yaw = true, r.killer.yaw+3
	r.brush(r.player(1))
	r.endPass()
	if r.sheet.Owner != 1 {
		t.Fatalf("the sheet went to %d", r.sheet.Owner)
	}
	r.finish(true)
	if on, _ := crownsOf(r); len(on) != 1 || on[0] != 1 {
		t.Fatalf("crown on %v", on)
	}
}
