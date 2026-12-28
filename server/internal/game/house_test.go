package game

import (
	"math"
	"slices"
	"testing"
)

// opened é a casa com todas as portas abertas, do jeito que fica no fim.
func opened(s Scenario) House {
	open := map[string]bool{}
	for _, b := range s.house.Boxes {
		open[b.ID] = b.ID != "" && b.ID != poolID // each plot says if the pool is there
	}
	h := s.house.without(open)
	h.Boxes = slices.DeleteFunc(h.Boxes, func(b Box) bool { return b.Kind == kindGate })
	return h
}

func TestEveryoneHasAPlace(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		count := map[string]int{}
		for _, o := range s.house.Objects {
			count[o.Kind]++
		}
		// Um a menos do que pessoas, e outros tantos para revezar.
		if need := 2 * (MaxPlayers - 1); count[kindHide] < need {
			t.Errorf("%d esconderijos, mas revezar pede %d", count[kindHide], need)
		}
		if count[kindCloset] < MaxPlayers {
			t.Errorf("%d armários para %d pessoas", count[kindCloset], MaxPlayers)
		}
		if len(s.spawns) < MaxPlayers {
			t.Errorf("%d inícios para %d pessoas", len(s.spawns), MaxPlayers)
		}
		for i, a := range s.spawns {
			for _, b := range s.spawns[:i] {
				if dist(a, b) < 0.6 {
					t.Errorf("inícios colados: %v e %v", a, b)
				}
			}
		}
	})
}

func TestEverythingIsReachable(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		h := opened(s)
		w := newWalks(h)
		far := w.from(s.spawns[0])
		// near confere se existe um ponto livre e alcançável de onde dá para usar o objeto.
		near := func(h House, far map[square]float64, o Object) bool {
			for sq := range far {
				if p := sq.pos(); dist(p, o.pos()) <= reach-0.6 && !h.crosses(p, o.pos(), Box.wall) {
					return true
				}
			}
			return false
		}
		check := func(h House, far map[square]float64, places []Object) {
			for _, o := range places {
				if !near(h, far, o) {
					t.Errorf("ninguém alcança %s %q (andar %d, %.1f, %.1f)", o.Kind, o.ID, o.F, o.X, o.Z)
				}
			}
		}
		check(h, far, slices.Concat(s.house.Objects, s.bells))
		for _, p := range s.Plots {
			h, far := h, far
			if len(p.cleared) > 0 {
				gone := map[string]bool{}
				for _, id := range p.cleared {
					gone[id] = true
				}
				h = h.without(gone)
				far = newWalks(h).from(s.spawns[0])
			}
			check(h, far, slices.Concat(p.Objects, p.slots))
		}
		for _, v := range s.spawns {
			if h.blocked(v, bodyWidth) || math.IsInf(to(far, v), 1) {
				t.Errorf("início preso em %v", v)
			}
		}
		for _, o := range s.house.Objects {
			front, ok := s.closetFronts[o.ID]
			if o.Kind == kindCloset && (!ok || h.blocked(front, bodyWidth) || math.IsInf(to(far, front), 1)) {
				t.Errorf("saída do %s bloqueada", o.ID)
			}
		}
	})
}

// O que está atrás de uma porta só pode ser alcançado depois que ela abre.
func TestLockedDoorsHoldTheirFloor(t *testing.T) {
	g := newTestGame(t, 2)
	for _, id := range []string{"arca", "quadro-adega"} {
		if d := to(g.walks.from(g.player(1).pos), g.objects[id].pos()); !math.IsInf(d, 1) {
			t.Errorf("chegou em %s com as portas trancadas, a %.0f m", id, d)
		}
	}
}

func TestKillerPathIsClear(t *testing.T) {
	const shoulders = 0.25
	eachScenario(t, func(t *testing.T, s Scenario) {
		h := opened(s)
		for _, r := range s.routes {
			if len(r.Path) < 6 {
				t.Errorf("rota %s curta demais", r.ID)
			}
			pos := r.Path[0]
			for i, goal := range r.Path[1:] {
				for flat(pos, goal) > 0.05 {
					d := flat(pos, goal)
					pos = h.settle(Vec{pos.X + (goal.X-pos.X)/d*0.05, pos.Z + (goal.Z-pos.Z)/d*0.05, pos.F})
					if h.blocked(pos, shoulders) {
						t.Errorf("rota %s: trecho %d raspa em algo em %.2f, %.2f, andar %d", r.ID, i+1, pos.X, pos.Z, pos.F)
						break
					}
				}
				if pos.F != goal.F {
					t.Errorf("rota %s: trecho %d deveria chegar ao andar %d, e está no %d", r.ID, i+1, goal.F, pos.F)
				}
				pos = goal
			}
		}
	})
}

// Quem ficou sem esconderijo precisa ter para onde fugir, de qualquer lugar da casa e em qualquer rota.
func TestEveryRouteLeavesAnEscape(t *testing.T) {
	if testing.Short() {
		t.Skip("demora alguns segundos")
	}
	const slice = pace / 4.0 // o tempo de correr um quadradinho, a 4 m/s
	eachScenario(t, func(t *testing.T, s Scenario) {
		for _, r := range s.routes {
			t.Run(r.ID, func(t *testing.T) {
				t.Parallel()
				open := map[string]bool{r.Needs: true} // o pior caso: só a porta por onde ele vem
				for _, id := range nightDoorsAway() {
					open[id] = true // these open by themselves when he comes
				}
				h := s.house.without(open)
				reachable := newWalks(h).from(s.spawns[0])

				// Refaz a passagem dele, instante por instante.
				var trail []killer
				g := &Game{scenario: s, house: h}
				k := killer{pos: r.Path[0], next: 1, yaw: heading(r.Path[0], r.Path[1])}
				for k.next < len(r.Path) {
					trail = append(trail, k)
					goal, step := r.Path[k.next], killerSpeed*slice
					if d := flat(k.pos, goal); d > step {
						turn := turned(k.yaw, heading(k.pos, goal))
						k.yaw += math.Max(-killerTurn*slice, math.Min(killerTurn*slice, turn))
						k.pos = g.house.settle(Vec{k.pos.X + (goal.X-k.pos.X)/d*step, k.pos.Z + (goal.Z-k.pos.Z)/d*step, k.pos.F})
					} else {
						k.pos = goal
						k.next++
					}
				}

				// De trás para a frente: de onde ainda dá para terminar a passagem sem ser visto?
				safe := map[square]bool{}
				for sq := range reachable {
					safe[sq] = true
				}
				for i := len(trail) - 1; i >= 0; i-- {
					before := make(map[square]bool, len(safe))
					for sq := range reachable {
						if trail[i].notices(h, sq.pos()) {
							continue
						}
						ok := safe[sq]
						for _, n := range h.around(sq) {
							ok = ok || safe[n]
						}
						if ok {
							before[sq] = true
						}
					}
					safe = before
				}
				// Na contagem dá para correr até um lugar seguro.
				run := 4.0 * Default.Warning * 0.6
				far := map[square]float64{}
				var queue []square
				for sq := range safe {
					far[sq] = 0
					queue = append(queue, sq)
				}
				for len(queue) > 0 {
					sq := queue[0]
					queue = queue[1:]
					for _, n := range h.around(sq) {
						_, seen := far[n]
						if _, in := reachable[n]; in && !seen {
							far[n] = far[sq] + pace
							queue = append(queue, n)
						}
					}
				}
				for sq := range reachable {
					if d, ok := far[sq]; !ok || d > run {
						t.Errorf("de %v não dá para fugir: o lugar seguro mais perto fica a %.0f m", sq.pos(), d)
					}
				}
				if len(safe) == len(reachable) {
					t.Error("a rota não ameaça ninguém")
				}
			})
		}
	})
}
