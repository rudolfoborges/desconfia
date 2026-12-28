package game

import (
	"testing"
)

// ward starts a match in the hospital with the killer far away.
func ward(t *testing.T, people int, seed uint64) *Game {
	t.Helper()
	g := newPlay(t, hospital, hospital.Plots[0].ID, people, seed)
	g.killer.timer = 500
	return g
}

// scatter puts everybody in a different place, so nobody touches anybody.
func scatter(g *Game) {
	for i, p := range g.players {
		p.pos = Vec{9.4 + 3*float64(i), 6.7, 0}
	}
}

func patients(g *Game) []*player {
	var out []*player
	for _, p := range g.players {
		if p.ail.ill() {
			out = append(out, p)
		}
	}
	return out
}

func TestOnlyTheHospitalHasOutbreaks(t *testing.T) {
	for _, s := range Scenarios {
		if s.catches != (s.ID == "hospital") {
			t.Errorf("%s: contagion %v", s.ID, s.catches)
		}
	}
	g := newTestGame(t, 3)
	for range int(600 / dt) {
		if g.Tick(dt); len(patients(g)) > 0 {
			t.Fatal("somebody got ill in the mansion")
		}
	}
}

// Sooner or later somebody gets ill, everybody hears who and what, and it goes away by itself in a minute.
func TestOutbreakComesAndGoes(t *testing.T) {
	g := ward(t, 3, 1)
	g.killer.timer, g.left = 1e6, 1e6
	kinds, last, times := map[string]bool{}, 0, 0
	for range 30 {
		scatter(g)
		runUntil(t, g, 2*outbreakEvery+outbreakFirst, func() bool { scatter(g); return len(patients(g)) > 0 })
		p := patients(g)[0]
		if p.id == last {
			t.Fatalf("the same person twice in a row, on turn %d", times)
		}
		if !has(g, func(_ int, e Event) bool { return e.Kind == "outbreak" && e.Who == p.id && e.ID == p.ail.Kind }) {
			t.Fatal("nobody was told about the outbreak")
		}
		last, times = p.id, times+1
		kinds[p.ail.Kind] = true
		ill := 0.0
		for len(patients(g)) > 0 {
			scatter(g)
			g.Tick(dt)
			ill += dt
		}
		if ill < illnessLasts-1 || ill > illnessLasts+1 {
			t.Fatalf("was ill for %.0f s", ill)
		}
	}
	if len(kinds) != len(illnesses) {
		t.Errorf("only %v showed up", kinds)
	}
}

// No outbreak with the lights about to go out, nor with him in the house.
func TestNoOutbreakInTheDark(t *testing.T) {
	g := ward(t, 2, 3)
	g.left = 1e6
	for range int(3000 / dt) {
		scatter(g)
		g.out = nil
		was := g.killer
		g.Tick(dt)
		if has(g, event("outbreak")) && (was.state != resting || was.timer < outbreakCalm-0.2) {
			t.Fatalf("outbreak with him at %v, %.0f s from the blackout", was.state, was.timer)
		}
		for _, p := range g.players {
			g.unlock(p)
		}
	}
}

func TestTouchingPassesItOn(t *testing.T) {
	g := ward(t, 3, 1)
	scatter(g)
	a, b := g.player(1), g.player(2)
	g.sicken(a, illEcho, 40)
	b.pos = Vec{a.pos.X + 0.7, a.pos.Z, 0}
	g.Tick(dt)
	if b.ail.ill() {
		t.Fatal("wore off before the person knew they were ill")
	}
	runUntil(t, g, 2, func() bool { return b.ail.ill() })
	if a.ail.ill() || b.ail.Kind != illEcho || b.ail.Left > 40 {
		t.Fatalf("ended up %+v and %+v", a.ail, b.ail)
	}
	if !has(g, func(_ int, e Event) bool { return e.Kind == "infected" && e.Who == b.id && e.Turn == a.id }) {
		t.Error("nobody was told who passed it to whom")
	}
	for s := 0.0; s < immunity-3; s += dt { // still side by side
		if g.Tick(dt); a.ail.ill() {
			t.Fatalf("came back after %.0f s", s)
		}
	}
}

func TestWallsAndHidingPlacesProtect(t *testing.T) {
	g := ward(t, 2, 1)
	a, b := g.player(1), g.player(2)
	g.sicken(a, illEcho, 60)
	a.pos, b.pos = Vec{11, 5.05, 0}, Vec{11, 5.75, 0} // triage and corridor
	for range int(5 / dt) {
		if g.Tick(dt); b.ail.ill() {
			t.Fatal("went through the wall")
		}
	}
	b.pos, b.hide = a.pos, "gurney"
	for range int(5 / dt) {
		if g.Tick(dt); b.ail.ill() {
			t.Fatal("passed to somebody who is hiding")
		}
	}
}

// Whoever sneezes goes back, and whoever is in front goes the other way.
func TestSneezeThrowsWhoIsInFront(t *testing.T) {
	g := ward(t, 3, 1)
	a, front, back := g.player(1), g.player(2), g.player(3)
	a.pos, a.yaw = Vec{14, 6.7, 0}, heading(Vec{14, 6.7, 0}, Vec{15, 6.7, 0})
	front.pos, back.pos = Vec{15.3, 6.7, 0}, Vec{12.7, 6.7, 0}
	g.sicken(a, illSneeze, 60)
	g.out = nil
	a.budget, front.budget, back.budget = 0, 0, 0
	g.sneeze(a)
	if !has(g, func(_ int, e Event) bool { return e.Kind == "blown" && e.Who == front.id && e.X > 0 }) {
		t.Error("whoever was in front did not fly")
	}
	g.sneeze(a)
	if has(g, func(_ int, e Event) bool { return e.Kind == "blown" && e.Who == back.id }) {
		t.Error("whoever was behind flew")
	}
	if a.budget < sneezePush || front.budget < sneezePush || back.budget != 0 {
		t.Errorf("%.1f, %.1f and %.1f of step were left", a.budget, front.budget, back.budget)
	}
}

func TestSneezeInAHidingPlaceIsNoise(t *testing.T) {
	g := ward(t, 2, 1)
	p := g.player(1)
	g.killer.route = hospital.routes[0]
	g.enterKiller()
	g.killer.pos = Vec{20, 6.2, 0}
	p.back, p.hide, p.pos = p.pos, "gurney", g.objects["gurney"].pos()
	g.sicken(p, illSneeze, 60)
	p.ail.Next = 0.2
	runUntil(t, g, 2, func() bool { return has(g, event("heard")) })
}

// He gets it from who he grabs, and it bothers him: he shuts his eyes when he sneezes, naps, or walks like a drunk.
func TestKillerCatchesItToo(t *testing.T) {
	for _, kind := range illnesses {
		g := ward(t, 2, 1)
		p := g.player(1)
		g.killer.route = hospital.routes[0]
		g.enterKiller()
		k := &g.killer
		k.trip = 99
		g.player(2).pos = Vec{2, 13.4, 1}
		g.sicken(p, kind, 60)
		p.pos, p.grace = Vec{k.pos.X, k.pos.Z - 2, 0}, 0
		runUntil(t, g, 3, func() bool { return p.closet != "" })
		if k.ail.Kind != kind || p.ail.ill() {
			t.Fatalf("%s: he got %q, and the person got %q", kind, k.ail.Kind, p.ail.Kind)
		}
		if kind == illJelly && k.speed() >= killerSpeed {
			t.Error("the jelly leg does not get in the way")
		}
		blind := false
		for s := 0.0; s < 200 && k.state == walking; s += dt {
			g.Tick(dt)
			blind = blind || k.nap > 0 && k.blind()
		}
		if k.state == walking || k.ail.ill() {
			t.Errorf("%s: he did not go away, or took the disease with him", kind)
		}
		if want := kind == illSneeze || kind == illDrowsy; blind != want {
			t.Errorf("%s: closed his eyes? %v", kind, blind)
		}
	}
}

// With everybody running around, there is never more than one patient, and every outbreak ends.
func TestOneDiseaseAtATime(t *testing.T) {
	for seed := range uint64(8) {
		g := ward(t, 2+int(seed)%5, seed)
		g.killer.timer, g.left = 30, 1e6
		ill, passed := 0.0, 0
		for range int(1200 / dt) {
			for _, p := range g.players {
				if p.free() {
					p.pos = Vec{9 + 6*g.rng.Float64(), 5.9 + 1.6*g.rng.Float64(), 0}
				}
			}
			g.out = nil
			g.Tick(dt)
			if has(g, event("infected")) {
				passed++
			}
			n := len(patients(g))
			if g.killer.ail.ill() {
				n++
			}
			if n > 1 {
				t.Fatalf("seed %d: %d people ill at the same time", seed, n)
			}
			if ill += dt; n == 0 {
				ill = 0
			}
			if ill > 2.5*illnessLasts { // his visit in the middle counts too
				t.Fatalf("seed %d: an outbreak that never ends", seed)
			}
		}
		if passed < 5 {
			t.Errorf("seed %d: only passed on %d times", seed, passed)
		}
	}
}
