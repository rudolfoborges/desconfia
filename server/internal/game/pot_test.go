package game

import "testing"

// Every house has a pot, but only one plot has a recipe: whoever comes with something else in hand just takes a sip.
func TestPotIgnoresWhatIsNotFood(t *testing.T) {
	g := newPlay(t, mansion, "will", 2, 1)
	use(g, 1, paperID)
	if g.player(1).item != paperID {
		t.Fatal("the person did not take the paper")
	}
	use(g, 1, "cauldron")
	if p := g.player(1); p.item != paperID || p.sips != 1 {
		t.Fatalf("with %q in hand, drank %d times", p.item, p.sips)
	}
}
