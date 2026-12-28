package game

import "testing"

// comeIn brings the killer in by the first route.
func comeIn(g *Game) {
	g.killer.route = g.scenario.routes[0]
	g.enterKiller()
}

func TestGownLastsUntilTheNextBlackout(t *testing.T) {
	g := ward(t, 3, 1)
	a := g.players[0]
	comeIn(g)
	g.lock(a)
	if a.gown {
		t.Fatal("dressed inside the wardrobe")
	}
	g.unlock(a)
	if !a.gown || !g.State().Players[0].Gown {
		t.Fatal("left the wardrobe in the clothes of before")
	}
	g.endPass()
	if !a.gown {
		t.Fatal("the light took the gown away")
	}
	comeIn(g)
	if a.gown {
		t.Fatal("still in the gown in the next blackout")
	}
}

func TestOnlyTheHospitalHasGowns(t *testing.T) {
	for _, s := range Scenarios {
		if s.catches {
			continue
		}
		g := newPlay(t, s, s.Plots[0].ID, 3, 1)
		p := g.players[0]
		comeIn(g)
		g.lock(p)
		if g.unlock(p); p.gown {
			t.Errorf("%s: a gown out of the hospital", s.ID)
		}
	}
}
