package game

import (
	"encoding/json"
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func newDinner(t *testing.T, people int, seed uint64) *Game {
	t.Helper()
	g := New(Default, mansion, rand.New(rand.NewPCG(seed, 7)))
	for i := range people {
		id, _ := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16))
		g.Remember(id, map[string]int{"crime": 1})
	}
	g.Handle(1, Action{Kind: "start"})
	if g.plot.ID != "dinner" {
		t.Fatalf("started %q", g.plot.ID)
	}
	g.Drain()
	return g
}

func use(g *Game, id int, object string) {
	put(g, id, object)
	g.Handle(id, Action{Kind: "use", ID: object})
}

func seatCode(g *Game) string {
	code := ""
	for _, guest := range g.mystery.seats {
		code += fmt.Sprint(guest)
	}
	return code
}

// playTune makes person key repeat on the piano what person crank hears.
func playTune(g *Game, crank, key int) {
	use(g, crank, kindDisc)
	use(g, key, kindPiano)
	for _, n := range slices.Clone(g.band.tune) {
		g.Handle(key, Action{Kind: "key", Turn: slices.Index(g.mystery.keys, n)})
	}
}

func openDoors(g *Game) {
	for _, z := range []string{puzzleSeats, puzzleBand} {
		g.solve(z, g.players[0])
	}
	use(g, 1, "door-cellar")
	use(g, 1, "door-attic")
	g.Drain()
}

func TestDinnerIsWinnable(t *testing.T) {
	for seed := range uint64(200) {
		people := 2 + int(seed%5)
		g := newDinner(t, people, seed)

		for _, id := range []string{"door-cellar", "door-attic"} {
			if use(g, 1, id); g.done.open[id] {
				t.Fatalf("%s opened without a puzzle", id)
			}
		}
		// Person 1 reads everything, and person 2 only helps.
		for _, o := range g.finds {
			if o.Kind == kindLetter {
				use(g, 1, o.ID)
			}
		}
		for _, z := range g.progress().Puzzles {
			if z.Found != z.Total || (z.Total > 0) != (z.ID == puzzleSeats || z.ID == puzzleStew) {
				t.Fatalf("seed %d: %s with %d of %d clues", seed, z.ID, z.Found, z.Total)
			}
		}
		use(g, 1, kindSeats)
		g.Handle(1, Action{Kind: "seats", Code: seatCode(g)})
		use(g, 1, "door-cellar")
		playTune(g, 1, 2)
		use(g, 2, "door-attic")
		if len(g.progress().Doors) != 2 {
			t.Fatalf("seed %d: open doors: %v", seed, g.progress().Doors)
		}
		use(g, 1, kindTray)
		put(g, 2, kindTable)
		use(g, 1, kindTable)
		for i, id := range g.mystery.recipe {
			if g.file.voting {
				t.Fatal("the soup was done too early")
			}
			use(g, 1+i%2, id)
			use(g, 1+i%2, "cauldron")
		}
		if !g.file.voting {
			t.Fatalf("seed %d: the soup should release the answer", seed)
		}
		if use(g, 2, "cauldron"); !has(g, func(to int, o Open) bool { return to == 2 && o.Kind == "letter" }) {
			t.Fatal("the letter should be in the cauldron")
		}
		for i := range people {
			g.Handle(1+i, Action{Kind: "vote", Code: truth(g)})
		}
		g.Tick(dt)
		if g.Phase() != Over || !g.result.Won || g.result.Solved != 4 {
			t.Fatalf("seed %d: the right answer did not save the victim: %+v", seed, g.result)
		}
		for i, want := range []int{450, 450} { // both helped with all of them: the table is the only one that person 1 solved alone
			p := g.player(i + 1)
			if i == 1 {
				want -= 100
			}
			if p.id == g.saboteur {
				want -= 50
			}
			if got := g.score(p, true); got != want {
				t.Fatalf("seed %d: person %d scored %d points, want %d", seed, p.id, got, want)
			}
		}
	}
}

// The gossip leaves a single order, none of it is idle, and there are from 3 to one per guest.
func TestGossipLeavesOneOrder(t *testing.T) {
	kinds := map[string]bool{}
	for _, n := range []int{4, 5, 6} {
		all := orders(n)
		for seed := range uint64(150) {
			seats, list := drawSeats(rand.New(rand.NewPCG(seed, 3)), n)
			at := make([]int, n)
			for chair, guest := range seats {
				at[guest] = chair
			}
			left := agree(all, list)
			if len(left) != 1 || !slices.Equal(left[0], at) {
				t.Fatalf("%d guests, seed %d: %d orders left with %v", n, seed, len(left), list)
			}
			if len(list) < 3 || len(list) > n {
				t.Fatalf("%d pieces of gossip for %d guests", len(list), n)
			}
			for i, f := range list {
				kinds[f.kind] = true
				if len(agree(all, slices.Delete(slices.Clone(list), i, i+1))) == 1 {
					t.Fatalf("%d guests, seed %d: %v is left over", n, seed, f)
				}
			}
		}
	}
	for kind, lines := range gossipLines {
		if !kinds[kind] {
			t.Errorf("gossip %q never comes up", kind)
		}
		for _, line := range lines {
			if text := fill4(line, "o bispo", "a sogra"); strings.Contains(text, "%") || !strings.Contains(strings.ToLower(text), "o bispo") {
				t.Errorf("bad gossip: %s", text)
			}
		}
	}
}

func TestWrongSeatsStartAFight(t *testing.T) {
	g := newDinner(t, 3, 1)
	use(g, 1, kindSeats)
	code := []byte(seatCode(g))
	code[0], code[1] = code[1], code[0]
	for _, bad := range []string{"", "9999", "ação", "01234567890"} {
		g.Handle(1, Action{Kind: "seats", Code: bad})
	}
	g.Drain()
	g.Handle(1, Action{Kind: "seats", Code: string(code)})
	if g.done.done[puzzleSeats] || !has(g, event("riot")) {
		t.Fatal("the wrong order should end in a fight")
	}
}

func TestOrchestraNeedsTwoPeople(t *testing.T) {
	g := newDinner(t, 3, 1)
	if dist(g.objects[kindDisc].pos(), g.objects[kindPiano].pos()) <= 4*reach {
		t.Fatal("the record and the piano are too close")
	}
	use(g, 1, kindDisc)
	for _, o := range g.Drain() {
		if _, ok := o.Msg.(Tune); ok && o.To != 1 {
			t.Fatal("the tune went to somebody who is not turning the crank")
		}
	}
	if use(g, 2, kindDisc); g.band.crank != 1 || !has(g, func(to int, m Tune) bool { return to == 2 && len(m.Notes) == len(g.band.tune) }) {
		t.Fatal("whoever comes later should only hear")
	}
	g.Handle(2, Action{Kind: "leave"})
	use(g, 2, kindPiano)
	if g.Handle(2, Action{Kind: "use", ID: kindPiano}); g.player(2).panel != "" || !has(g, note("peeked")) {
		t.Fatal("whoever peeked at the record opened the piano")
	}
	g.Handle(1, Action{Kind: "leave"})
	use(g, 1, kindDisc)
	if g.State().Disc != 1 {
		t.Fatal("nobody saw the record turn")
	}

	// A mistake halfway is fine: the last keys are the ones that count.
	use(g, 2, kindPiano)
	wrong := slices.Index(g.mystery.keys, (g.band.tune[0]+1)%len(beasts))
	g.Handle(2, Action{Kind: "key", Turn: wrong})
	if !has(g, func(_ int, e Event) bool { return e.Kind == "key" && e.ID == beasts[(g.band.tune[0]+1)%len(beasts)] }) {
		t.Fatal("the house did not hear the key")
	}
	tune := slices.Clone(g.band.tune)
	for _, n := range tune[:len(tune)-1] {
		g.Handle(2, Action{Kind: "key", Turn: slices.Index(g.mystery.keys, n)})
	}

	// Letting go of the crank loses the tune, even one key away from the end.
	use(g, 1, kindPiano)
	g.Tick(dt)
	if g.band.crank != 0 || g.player(1).panel != "" {
		t.Fatal("whoever walks away should let go of the crank")
	}
	g.Handle(1, Action{Kind: "key", Turn: slices.Index(g.mystery.keys, tune[len(tune)-1])})
	if g.done.done[puzzleBand] {
		t.Fatal("the piano played with nobody at the record")
	}
	playTune(g, 3, 2)
	if !g.done.done[puzzleBand] || g.player(3).solved != 1 || g.player(2).solved != 1 || g.player(1).solved != 0 {
		t.Fatal("the pair should play the tune and get the points")
	}
}

// walkTray takes the tray in a straight line for some metres and says whether it arrived whole.
func walkTray(g *Game, p *player, metres float64, run bool) bool {
	step := 2.5 * dt
	if run {
		step = 4 * dt
	}
	dir := 1.0
	for d := 0.0; d < metres; d += step {
		g.Tick(dt)
		if p.pos.Z > 18 || p.pos.Z < 14.5 { // back and forth in the dining room
			dir = -dir
		}
		p.yaw = 0
		g.Handle(p.id, Action{Kind: "move", X: p.pos.X, Z: p.pos.Z + dir*step, Run: run})
		if !p.holding {
			return false
		}
	}
	return true
}

func TestTrayHatesARush(t *testing.T) {
	carry := func(help bool) (*Game, *player) {
		g := newDinner(t, 3, 1)
		openDoors(g)
		use(g, 1, kindTray)
		p := g.player(1)
		if !p.holding || !g.State().Players[0].Tray {
			t.Fatal("did not take the tray")
		}
		p.pos = Vec{8.6, 16.5, 0}
		g.player(2).pos, g.player(3).pos = Vec{3, 2, 0}, Vec{3, 3, 0}
		if help {
			g.player(2).pos = Vec{9.4, 16.5, 0}
		}
		return g, p
	}
	g, p := carry(false)
	if !walkTray(g, p, 6, false) || p.sway < 0.4 {
		t.Fatalf("walking 6 metres should only wobble: %.2f", p.sway)
	}
	was := p.sway
	for range 30 {
		g.Tick(dt)
	}
	if p.sway >= was/2 {
		t.Fatalf("stopping should calm the glasses: from %.2f to %.2f", was, p.sway)
	}
	if walkTray(g, p, 14, false) {
		t.Fatal("walking 14 metres without stopping and without help should drop them")
	}
	if crash := has(g, event("crash")); p.broken != 1 || !crash || p.open() != 190 { // 200 from the puzzles that opened the doors
		t.Fatalf("the broken glass did not count: %d times, event %v, %d points", p.broken, crash, p.open())
	}
	if g, p = carry(true); !walkTray(g, p, 14, false) {
		t.Fatal("with somebody alongside it should be possible to walk 14 metres")
	}
	if g, p = carry(false); walkTray(g, p, 4, true) {
		t.Fatal("running should drop it")
	}

	// Whoever hides, is caught or falls leaves the tray.
	g, p = carry(false)
	g.lock(p)
	if p.holding || p.broken != 1 {
		t.Fatal("was caught with the tray in hand")
	}
	g, p = carry(false)
	g.Leave(1)
	if use(g, 2, kindTray); p.holding || !g.player(2).holding {
		t.Fatal("whoever left kept the only tray")
	}
	if use(g, 3, kindTray); g.player(3).holding {
		t.Fatal("two trays at the same time")
	}
}

func TestIngredientsTravelOneAtATime(t *testing.T) {
	g := newDinner(t, 3, 1)
	openDoors(g)
	first, second := g.mystery.recipe[0], g.mystery.recipe[1]
	home := g.objects[first].pos()
	use(g, 1, first)
	if g.player(1).item != first || g.State().Players[0].Item != first {
		t.Fatal("did not take the ingredient")
	}
	if _, still := g.objects[first]; still {
		t.Fatal("the ingredient was in two places")
	}
	use(g, 1, second)
	if at := g.objects[first]; g.player(1).item != second || dist(at.pos(), g.player(1).pos) > 0.1 {
		t.Fatalf("swapping should leave the first one there: %+v", at)
	}
	if n := len(g.progress().Strewn); n != 1 {
		t.Fatalf("%d ingredients out of place", n)
	}

	// The soup only starts with the orchestra and the toast done.
	use(g, 1, "cauldron")
	if len(g.stew.pot) != 0 || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "soup-early" }) {
		t.Fatal("cooked too early")
	}
	g.solve(puzzleToast, g.players[0])
	g.Drain()

	// The wrong one goes back to its place, and whoever threw it tastes the soup.
	use(g, 1, "cauldron")
	if len(g.stew.pot) != 0 || g.player(1).item != "" || g.player(1).taste == "" || !has(g, event("burp")) {
		t.Fatal("the cauldron should spit out the wrong ingredient")
	}
	if _, back := g.objects[second]; !back || g.player(1).burps != 1 {
		t.Fatal("the wrong ingredient vanished")
	}

	// When he goes, the killer tidies the house.
	g.killer.state = walking
	g.endPass()
	if at := g.objects[first].pos(); at != home || len(g.stew.strewn) != 0 || !has(g, event("tidy")) {
		t.Fatalf("the ingredient should go back to %v, and it is at %v", home, at)
	}

	// Whoever is caught leaves the ingredient on the way.
	use(g, 2, first)
	g.lock(g.player(2))
	if _, there := g.objects[first]; g.player(2).item != "" || !there {
		t.Fatal("was caught with the ingredient in hand")
	}
	use(g, 1, first)
	use(g, 1, "cauldron")
	if !slices.Equal(g.progress().Pot, []string{first}) || !has(g, event("plop")) {
		t.Fatal("the right ingredient should stay in the cauldron")
	}
	g.setHouse()
	if _, there := g.objects[first]; there {
		t.Fatal("what is in the soup went back to the house")
	}
}

// Of the right ingredients, one is in the cellar and another in the attic, and the place does not tell which ones are right.
func TestRecipeNeedsBothDoors(t *testing.T) {
	for seed := range uint64(200) {
		g := newDinner(t, 2+int(seed%5), seed)
		good, bad := map[int]int{}, map[int]int{}
		var ids []string
		for _, o := range g.finds {
			if o.Kind != kindItem {
				continue
			}
			ids = append(ids, o.ID)
			if slices.Contains(g.mystery.recipe, o.ID) {
				good[o.F]++
			} else {
				bad[o.F]++
			}
		}
		if len(ids) != len(ingredients) || !slices.IsSorted(ids) || good[-1] != 1 || good[2] != 1 || bad[-1] != 1 || bad[2] != 1 {
			t.Fatalf("seed %d: %v, right ones per level %v, wrong ones %v", seed, ids, good, bad)
		}
	}
}

func TestBusyHands(t *testing.T) {
	g := newDinner(t, 2, 1)
	openDoors(g)
	item := g.mystery.recipe[0]
	busy := func(to int, n Note) bool { return to == 1 && n.ID == "hands-full" }
	use(g, 1, "fruit-bowl-dinner")
	if use(g, 1, item); g.player(1).item != "" || !has(g, busy) {
		t.Fatal("took the ingredient with the peel in hand")
	}
	g.Handle(1, Action{Kind: "drop"})
	use(g, 1, item)
	if use(g, 1, "fruit-bowl-dinner"); g.player(1).peel || !has(g, busy) {
		t.Fatal("took the banana with the ingredient in hand")
	}
	if use(g, 1, kindTray); g.player(1).holding || !has(g, busy) {
		t.Fatal("took the tray with the ingredient in hand")
	}
	g.Handle(1, Action{Kind: "drop"})
	if g.player(1).item != "" {
		t.Fatal("did not drop it")
	}
	use(g, 1, kindTray)
	if use(g, 1, kindPiano); !has(g, busy) {
		t.Fatal("played the piano while holding the tray")
	}
}

func TestDinnerSurvivesTheDatabase(t *testing.T) {
	g := newDinner(t, 2, 1)
	openDoors(g)
	g.solve(puzzleToast, g.players[0])
	first, second := g.mystery.recipe[0], g.mystery.recipe[1]
	use(g, 1, first)
	use(g, 1, "cauldron")
	use(g, 2, second)
	r, err := Restore(g.cfg, g.Save(), rand.New(rand.NewPCG(9, 9)))
	if err != nil {
		t.Fatal(err)
	}
	// Nobody is connected right after a restore, so what was in the hand falls at the person's feet.
	_, pot := r.objects[first]
	if at := r.objects[second]; r.plot.ID != "dinner" || pot || at.pos() != g.player(2).pos {
		t.Fatalf("the dinner came back different from the database: %+v", at)
	}
}

func TestDinnerKeepsItsSecrets(t *testing.T) {
	g := newDinner(t, 4, 3)
	var sent strings.Builder
	spread := func() {
		for _, o := range g.Drain() {
			switch o.Msg.(type) {
			case Role, Tune:
				continue // checked separately
			}
			b, _ := json.Marshal(o.Msg)
			sent.Write(b)
		}
		b, _ := json.Marshal(g.State())
		sent.Write(b)
	}
	for i := range 4 {
		g.Remember(i+1, map[string]int{"crime": 1})
	}
	b, _ := json.Marshal([]any{g.finds, g.plot})
	sent.Write(b)
	use(g, 1, kindSeats)
	use(g, 2, kindDisc)
	use(g, 3, kindPiano)
	for range 2500 {
		g.Tick(dt)
		spread()
	}
	secrets := []string{g.mystery.answers[puzzleSeats], g.mystery.answers[puzzleStew], strings.Join(g.mystery.recipe, `","`)}
	for _, p := range g.mystery.pages {
		secrets = append(secrets, p.Text)
	}
	for id, p := range g.file.pages {
		secrets = append(secrets, p.Text, g.file.lies[id])
	}
	var order []string
	for _, guest := range g.mystery.seats {
		order = append(order, g.mystery.guests[guest])
	}
	secrets = append(secrets, strings.Join(order, `","`))
	for _, secret := range secrets {
		b, _ := json.Marshal(secret)
		if inside := strings.Trim(string(b), `"`); strings.Contains(sent.String(), inside) || strings.Contains(sent.String(), secret) {
			t.Fatalf("%q leaked", secret)
		}
	}
}
