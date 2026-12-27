package game

import "testing"

// Every house has a pot, but only one plot has a recipe: whoever comes with something else in hand just takes a sip.
func TestPotIgnoresWhatIsNotFood(t *testing.T) {
	g := newPlay(t, mansion, "testamento", 2, 1)
	use(g, 1, paperID)
	if g.player(1).item != paperID {
		t.Fatal("a pessoa não pegou o papel")
	}
	use(g, 1, "caldeirao")
	if p := g.player(1); p.item != paperID || p.sips != 1 {
		t.Fatalf("com %q na mão, bebeu %d vezes", p.item, p.sips)
	}
}
