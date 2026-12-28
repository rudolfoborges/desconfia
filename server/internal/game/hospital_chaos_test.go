package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"testing"
)

// People touching everything at random in the plots of the hospital, with blackouts, bells and falls in the connection.
// Nobody may end up inside a wall, and a match saved halfway goes on the same way.
func TestHospitalSurvivesChaos(t *testing.T) {
	for _, plot := range hospital.Plots {
		t.Run(plot.ID, func(t *testing.T) {
			t.Parallel()
			for seed := range uint64(24) {
				g := newPlay(t, hospital, plot.ID, 2+int(seed%5), seed)
				r := rand.New(rand.NewPCG(seed, 3))
				if seed%3 == 0 {
					g.killer.timer = 8
				}
				for i := range int(seed) % len(plot.Puzzles) {
					g.done.done[plot.Puzzles[i].ID] = true
				}
				var log []string
				kinds := []string{"use", "use", "use", "use", "use", "move", "move", "release", "noise", "leave", "drop", "bottle", "crank", "tweezers", "sip", "label", "check", "diagnose", "mime", "sheet", "laugh"}
				for step := range 700 {
					p := g.players[r.IntN(len(g.players))]
					if !p.connected {
						g.Join("Ana", p.token)
						continue
					}
					ids := slices.Sorted(func(yield func(string) bool) {
						for id := range g.objects {
							if !yield(id) {
								return
							}
						}
					})
					a := Action{Kind: kinds[r.IntN(len(kinds))], ID: ids[r.IntN(len(ids))], Turn: r.IntN(6) - 1, X: p.pos.X + r.Float64() - 0.5, Z: p.pos.Z + r.Float64() - 0.5, Y: r.Float64() * 50, Yaw: r.Float64() * 6, Run: r.IntN(2) == 0}
					if a.Kind == "use" && r.IntN(3) > 0 && p.free() && !g.riding(p) && !g.meeting.active() {
						o := g.objects[a.ID]
						if at := o.pos(); !g.house.blocked(at, bodyRadius) {
							p.pos = at
						}
					}
					if r.IntN(120) == 0 {
						a.Kind = "gone"
						g.Leave(p.id)
					} else {
						g.Handle(p.id, a)
					}
					log = append(log, fmt.Sprintf("%d %s %s %d", p.id, a.Kind, a.ID, a.Turn))
					for range 1 + r.IntN(4) {
						g.Tick(dt)
					}
					if g.phase != Playing {
						break
					}
					for _, q := range g.players {
						if q.hide == "" && q.closet == "" && !g.toys.Ram.Diving && g.house.blocked(q.pos, bodyRadius-0.02) {
							t.Fatalf("semente %d: %d ficou preso em %v\n%v", seed, q.id, q.pos, log[max(0, len(log)-12):])
						}
					}
					if step%90 == 0 {
						saved := g.Save()
						back, err := load(Default, saved, rand.New(rand.NewPCG(1, 1)))
						if err != nil {
							t.Fatal(err)
						}
						for id, o := range g.objects {
							if back.objects[id] != o {
								t.Fatalf("semente %d: %s voltou em %+v, e não em %+v", seed, id, back.objects[id], o)
							}
						}
					}
				}
			}
		})
	}
}
