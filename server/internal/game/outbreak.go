package game

import (
	"math"
	"math/rand/v2"
	"strings"
)

// The outbreak: every now and then somebody catches a silly disease, and whoever touches this person takes it away. It makes
// a game of tag in the middle of the puzzles, with no new button. The killer catches it too. Only scenarios that say so have it.
// What each disease does to the body is applied by the browser of whoever is ill, in web/src/outbreak.ts. Here is who has it,
// who gets it and what the whole house hears.

const (
	outbreakFirst = 30.0 // the first one comes early, to teach
	outbreakEvery = 45.0 // healthy time between two outbreaks: from this to twice this
	outbreakCalm  = 14.0 // no outbreak this close to the next blackout: there must be time to pass it on

	illnessLasts = 60.0
	illnessEnd   = 5.0  // almost over, it does not go to anybody else
	immunity     = 20.0 // before the same person can catch it again
	contagion    = 0.85 // meters between two people touching
	incubation   = 1.0  // seconds before a new patient passes it on

	sneezeMin   = 3.5
	sneezeMax   = 6.0
	sneezeHeld  = 2.0 // in a hiding place people hold their nose, so it takes this many times longer
	sneezeReach = 1.9
	sneezeAngle = 100 * math.Pi / 180
	sneezePush  = 1.0 // meters the sneeze can throw somebody, on top of their own steps
	sneezeSway  = 0.45

	killerSneeze = 1.1 // seconds with his eyes shut
	killerNap    = 2.6
	killerWobble = 0.62 // how much of his speed is left on jelly legs
)

// The diseases. The butler explains each one with the line "dica-ill-<kind>".
const (
	illSneeze = "sneeze"
	illJelly  = "jelly"
	illEcho   = "echo"
	illDrowsy = "drowsy"
)

var illnesses = []string{illSneeze, illJelly, illEcho, illDrowsy}

// Illness is what somebody has now. Kind is empty in good health.
type Illness struct {
	Kind string
	Left float64
	Held float64 // seconds with it
	Next float64 // until the next sneeze, or the next nap of the killer
	Safe float64 // immune for this long
	Bad  bool    // a blend that nobody asked for: see blend.go
}

func (i Illness) ill() bool { return i.Kind != "" }

// Outbreak is the health of the house.
type Outbreak struct {
	Left float64 // seconds to the next one
	Last int     // who was the first patient of the last one
	Kind string  // and what it was
	Told bool    // the butler has already explained that it goes from one to another
}

func (g *Game) seedOutbreak() {
	if g.outbreak = (Outbreak{}); g.scenario.catches {
		g.outbreak.Left = outbreakFirst + 10*g.rng.Float64()
	}
}

// spread moves the diseases forward: who heals, who sneezes and who has just been touched.
func (g *Game) spread(dt float64) {
	if !g.scenario.catches {
		return
	}
	sick := false
	for _, p := range g.players {
		p.ail.Safe = math.Max(0, p.ail.Safe-dt)
		if !p.ail.ill() {
			continue
		}
		p.ail.Held += dt
		if p.ail.Left -= dt; p.ail.Left <= 0 {
			if p.ail.Bad {
				p.ail = Illness{}
				continue
			}
			g.heal(p)
			continue
		}
		sick = true
		if carries(p.ail.Kind, illSneeze) && p.connected {
			pace := dt
			if p.hide != "" {
				pace /= sneezeHeld
			}
			if p.ail.Next -= pace; p.ail.Next <= 0 {
				p.ail.Next = nextSneeze(g.rng)
				g.sneeze(p)
			}
		}
	}
	for _, p := range g.players {
		if q := g.touched(p); q != nil {
			g.infect(q, p)
		}
	}
	g.blend()
	if sick || g.killer.ail.ill() {
		return
	}
	if g.outbreak.Left -= dt; g.outbreak.Left <= 0 && g.killer.state == resting && g.killer.timer > outbreakCalm {
		g.breakOut()
	}
}

func nextSneeze(r *rand.Rand) float64 { return sneezeMin + (sneezeMax-sneezeMin)*r.Float64() }

// breakOut makes somebody the first patient. Not the same person twice in a row, nor the same disease.
func (g *Game) breakOut() {
	o := &g.outbreak
	o.Left = outbreakEvery * (1 + g.rng.Float64())
	var able []*player
	for _, p := range g.players {
		if p.free() && p.id != o.Last {
			able = append(able, p)
		}
	}
	if len(able) == 0 {
		return
	}
	var kinds []string
	for _, k := range illnesses {
		if k != o.Kind {
			kinds = append(kinds, k)
		}
	}
	p := able[g.rng.IntN(len(able))]
	o.Last, o.Kind = p.id, kinds[g.rng.IntN(len(kinds))]
	g.sicken(p, o.Kind, illnessLasts)
	g.all(Event{Kind: "outbreak", Who: p.id, ID: o.Kind})
	g.explain(p)
}

func (g *Game) sicken(p *player, kind string, left float64) {
	p.ail = Illness{Kind: kind, Left: left, Next: sneezeMin, Safe: p.ail.Safe}
}

func (g *Game) heal(p *player) {
	p.ail = Illness{Safe: immunity}
	g.all(Event{Kind: "healed", Who: p.id})
}

// touched is who has just bumped into a patient.
func (g *Game) touched(p *player) *player {
	if !p.ail.ill() || p.ail.Bad || p.ail.Held < incubation || p.ail.Left < illnessEnd || !p.free() {
		return nil
	}
	for _, q := range g.players {
		if q != p && q.free() && !q.ail.ill() && q.ail.Safe == 0 && dist(p.pos, q.pos) <= contagion && !g.house.crosses(p.pos, q.pos, Box.wall) {
			return q
		}
	}
	return nil
}

// infect takes the disease away from one person and gives it to another. The time is the same, so an outbreak always ends.
func (g *Game) infect(q, from *player) {
	g.sicken(q, from.ail.Kind, from.ail.Left)
	from.ail = Illness{Safe: immunity}
	from.spread++
	g.all(Event{Kind: "infected", Who: q.id, ID: q.ail.Kind, Turn: from.id})
	g.explain(q)
}

func (g *Game) explain(p *player) {
	if strings.Contains(p.ail.Kind, blendJoin) {
		g.note(p, "ill-mixed", "")
	} else {
		g.note(p, "ill-"+p.ail.Kind, "")
	}
	if g.outbreak.Told {
		return
	}
	g.outbreak.Told = true
	for _, q := range g.players {
		if q != p {
			g.note(q, "outbreak", "")
		}
	}
}

// sneeze throws whoever is in front, and the patient the other way. The steps are taken by each one's browser, so here they
// only get the right to them.
func (g *Game) sneeze(p *player) {
	g.all(Event{Kind: "achoo", Who: p.id, F: p.pos.F, X: p.pos.X, Z: p.pos.Z})
	g.noise(p)
	g.tremor(p)
	if !p.free() {
		return
	}
	p.budget += sneezePush
	if p.holding {
		if p.sway += sneezeSway; p.sway >= 1 {
			g.spill(p)
		}
	}
	for _, q := range g.players {
		if q != p && q.free() && g.blownBy(p.pos, p.yaw, q.pos) {
			q.budget += sneezePush
			g.all(Event{Kind: "blown", Who: q.id, X: round2(q.pos.X - p.pos.X), Z: round2(q.pos.Z - p.pos.Z)})
		}
	}
}

func (g *Game) blownBy(at Vec, yaw float64, q Vec) bool {
	return dist(at, q) <= sneezeReach && math.Abs(turned(yaw, heading(at, q))) <= sneezeAngle/2 && !g.house.crosses(at, q, Box.wall)
}

// shake is what happens when he grabs somebody: a disease goes from the one who has it to the one who does not.
func (g *Game) shake(p *player) {
	k := &g.killer
	switch {
	case p.ail.ill() && !k.ail.ill():
		k.ail = Illness{Kind: p.ail.Kind, Next: 1.5}
		p.ail = Illness{Safe: immunity}
		p.spread++
		g.all(Event{Kind: "infected", ID: k.ail.Kind, Turn: p.id})
	case k.ail.ill() && !p.ail.ill():
		g.sicken(p, k.ail.Kind, illnessLasts/2)
		k.ail = Illness{}
		g.all(Event{Kind: "infected", Who: p.id, ID: p.ail.Kind})
		g.explain(p)
	}
}

// ache is the disease of the killer. It says if he is too busy with it to do anything else.
func (g *Game) ache(dt float64) bool {
	k := &g.killer
	if k.nap > 0 {
		k.nap -= dt
		return true
	}
	if !carries(k.ail.Kind, illSneeze) && k.ail.Kind != illDrowsy {
		return false
	}
	if k.ail.Next -= dt; k.ail.Next > 0 {
		return false
	}
	k.ail.Next = nextSneeze(g.rng)
	kind := "achoo"
	if k.nap = killerSneeze; k.ail.Kind == illDrowsy {
		kind, k.nap = "doze", killerNap
	}
	g.all(Event{Kind: kind, F: k.pos.F, X: k.pos.X, Z: k.pos.Z})
	return true
}

func (k killer) speed() float64 {
	if carries(k.ail.Kind, illJelly) {
		return killerSpeed * killerWobble
	}
	return killerSpeed
}
