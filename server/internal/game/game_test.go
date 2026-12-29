package game

import (
	"encoding/json"
	"fmt"
	"math/rand/v2"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

const dt = 1.0 / 15

func newTestGame(t *testing.T, players int) *Game { return startTest(t, players, false) }

// newCalmGame is a match without an impostor, for a test about something else.
func newCalmGame(t *testing.T, players int) *Game { return startTest(t, players, true) }

func startTest(t *testing.T, players int, harmony bool) *Game {
	t.Helper()
	g := New(Default, mansion, rand.New(rand.NewPCG(1, 2)))
	g.harmony = harmony
	for i := range players {
		if _, ok := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16)); !ok {
			t.Fatal("did not get in")
		}
	}
	g.Handle(1, Action{Kind: "start"})
	if g.Phase() != Playing {
		t.Fatal("the match did not start")
	}
	g.Drain()
	return g
}

// put takes the person close to the object without walking.
func put(g *Game, id int, object string) { g.player(id).pos = g.objects[object].pos() }

// hide opens a single hiding place, turns the lights off and puts the person in it.
func hide(g *Game, id int, object string) {
	g.killer.state, g.hides = warning, append(g.hides, object)
	put(g, id, object)
	g.Handle(id, Action{Kind: "use", ID: object})
}

// holdLever leaves one person at the lever and the other at the clock.
func holdLever(g *Game, holder, turner int) {
	put(g, holder, "lever")
	use(g, turner, "clock")
	g.Handle(holder, Action{Kind: "use", ID: "lever"})
}

// solveClock sets the clock with people 1 and 2.
func solveClock(g *Game) {
	holdLever(g, 1, 2)
	for g.hands != g.mystery.hands {
		g.Handle(2, Action{Kind: "turn", Turn: 5})
	}
	g.Handle(2, Action{Kind: "ring"})
}

func symbolCode(g *Game) string {
	code := ""
	for _, s := range g.mystery.symbols {
		code += fmt.Sprint(s)
	}
	return code
}

// truth is the vote that gets everything right.
func truth(g *Game) string {
	code := ""
	for _, n := range g.file.truth {
		code += fmt.Sprint(n)
	}
	return code
}

func has[T any](g *Game, keep func(int, T) bool) bool {
	found := false
	for _, o := range g.Drain() {
		if m, ok := o.Msg.(T); ok && keep(o.To, m) {
			found = true
		}
	}
	return found
}

func event(k string) func(int, Event) bool { return func(_ int, e Event) bool { return e.Kind == k } }

func TestNeedsTwoPlayers(t *testing.T) {
	g := New(Default, mansion, rand.New(rand.NewPCG(1, 2)))
	g.Join("Ana", strings.Repeat("a", 16))
	g.Handle(1, Action{Kind: "start"})
	if g.Phase() != Lobby {
		t.Fatal("started with a single person")
	}
}

func TestRoomLimitAndNames(t *testing.T) {
	g := newTestGame(t, MaxPlayers)
	if _, ok := g.Join("Zé", strings.Repeat("z", 16)); ok {
		t.Fatal("too many people got in")
	}
	if g.players[1].name != "Ana 2" {
		t.Fatalf("repeated name: %q", g.players[1].name)
	}
}

func TestFullMatchIsWinnable(t *testing.T) {
	for seed := range uint64(200) {
		g := New(Default, mansion, rand.New(rand.NewPCG(seed, 7)))
		people := 2 + int(seed%5)
		for i := range people {
			g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16))
		}
		g.Handle(1, Action{Kind: "start"})

		// Person 1 finds everything there is to read, and person 2 only helps.
		outside, cellar := 0, 0
		for _, o := range g.finds {
			put(g, 1, o.ID)
			g.Handle(1, Action{Kind: "use", ID: o.ID})
			page := g.mystery.pages[o.ID]
			if page.helps == puzzleSafe && (o.X < 12 || o.Z > 10) {
				outside++
			}
			if page.helps == puzzleChest && o.F == -1 {
				cellar++
			}
		}
		if outside != 1 || cellar != 1 {
			t.Fatalf("seed %d: %d books with a number outside the library, %d scribbles in the cellar", seed, outside, cellar)
		}
		for _, z := range g.progress().Puzzles {
			if want := map[string]int{puzzleClock: 2, puzzleSafe: 4, puzzleChest: chestSize(people)}[z.ID]; z.Found != want || z.Total != want {
				t.Fatalf("seed %d: %s with %d of %d clues, want %d", seed, z.ID, z.Found, z.Total, want)
			}
		}

		use := func(id int, object string) {
			put(g, id, object)
			g.Handle(id, Action{Kind: "use", ID: object})
		}
		use(1, "door-cellar")
		if g.done.open["door-cellar"] {
			t.Fatal("the cellar opened without the key")
		}
		solveClock(g)
		use(1, "door-cellar")
		use(2, "door-attic")
		if !g.done.open["door-cellar"] || g.done.open["door-attic"] {
			t.Fatal("only the cellar should open with the right time")
		}
		use(1, "safe")
		g.Handle(1, Action{Kind: "code", Code: g.mystery.code})
		use(1, "panel-wine-cellar")
		use(2, "panel-boiler")
		for !g.done.done[puzzleWires] {
			g.Handle(1+g.wires.step%2, Action{Kind: "pull", Turn: g.wires.order[g.wires.step]})
		}
		use(2, "door-attic")
		if !g.done.open["door-attic"] {
			t.Fatal("the attic should open with the key and the lights")
		}
		use(1, "chest")
		g.Handle(1, Action{Kind: "symbols", Code: symbolCode(g)})
		if g.Phase() != Playing || !g.file.voting {
			t.Fatalf("seed %d: the chest should release the answer", seed)
		}
		for i := range people {
			g.Handle(1+i, Action{Kind: "vote", Code: truth(g)})
		}
		want := func(id, points int) int {
			if id == g.saboteur {
				return points - 50 // getting the crime right does not count for them
			}
			return points
		}
		g.Tick(dt)
		if g.Phase() != Over || !g.result.Won || g.result.Solved != 4 {
			t.Fatalf("seed %d: the right answer did not save the victim: %+v", seed, g.result)
		}
		if r := g.ranking(true); r[0].Score != want(1, 450) || g.score(g.player(2), true) != want(2, 250) {
			t.Fatalf("wrong points: %+v", r)
		}
	}
}

func TestClockNeedsTwoPeople(t *testing.T) {
	g := newTestGame(t, 2)
	use(g, 1, "clock")
	g.Handle(1, Action{Kind: "turn", Turn: 60})
	if g.hands != 0 {
		t.Fatal("turned with nobody at the lever")
	}
	if dist(g.objects["clock"].pos(), g.objects["lever"].pos()) <= 2*reach {
		t.Fatal("a single person reaches the clock and the lever")
	}
	holdLever(g, 2, 1)
	g.Handle(1, Action{Kind: "turn", Turn: 60})
	if g.hands != 60 {
		t.Fatal("did not turn with somebody at the lever")
	}
	g.Handle(2, Action{Kind: "release"})
	if g.hands != 0 {
		t.Fatal("letting go of the lever should let go of the hands")
	}
}

func TestWrongHourWakesCuckoo(t *testing.T) {
	g := newTestGame(t, 2)
	holdLever(g, 2, 1)
	g.hands = (g.mystery.hands + 5) % 720
	g.Handle(1, Action{Kind: "ring"})
	if g.Phase() != Playing || g.lever != 0 || !has(g, event("cuckoo")) {
		t.Fatal("the cuckoo should scream and let go of the lever")
	}
	if g.player(1).open() != -20 {
		t.Fatal("whoever got it wrong should lose points")
	}
}

func TestWiresNeedTwoPeopleTalking(t *testing.T) {
	g := newTestGame(t, 2)
	if dist(g.objects["panel-wine-cellar"].pos(), g.objects["panel-boiler"].pos()) <= 4*reach {
		t.Fatal("the fuse boxes are too close")
	}
	put(g, 1, "panel-wine-cellar")
	g.Handle(1, Action{Kind: "use", ID: "panel-wine-cellar"})
	g.Handle(1, Action{Kind: "pull", Turn: g.wires.order[0]})
	if g.wires.step != 0 {
		t.Fatal("a single person pulled a switch")
	}
	put(g, 2, "panel-boiler")
	g.Handle(2, Action{Kind: "use", ID: "panel-boiler"})

	// Only whoever is at the other box knows the current switch.
	views := map[int]Wires{}
	for _, o := range g.Drain() {
		if w, ok := o.Msg.(Wires); ok {
			if o.To == 0 {
				t.Fatal("the switch went to the whole house")
			}
			views[o.To] = w
		}
	}
	if v := views[1]; !v.Yours || v.Key != -1 || v.Alone {
		t.Fatalf("whoever will pull cannot know the switch: %+v", v)
	}
	if v := views[2]; v.Yours || v.Key != g.wires.order[0] {
		t.Fatalf("the other fuse box should show the switch: %+v", v)
	}

	g.Handle(1, Action{Kind: "pull", Turn: g.wires.order[0]})
	g.Handle(2, Action{Kind: "pull", Turn: (g.wires.order[1] + 1) % wireKeys})
	if g.wires.step != 0 || !has(g, event("shock")) || g.player(2).shocks != 1 {
		t.Fatal("a wrong switch should give a shock and start again")
	}
	g.Handle(1, Action{Kind: "pull", Turn: g.wires.order[0]})
	use(g, 2, "chest")
	g.Tick(dt)
	if g.wires.step != 0 || g.wires.at != [2]int{1, 0} {
		t.Fatal("whoever walks away should let go of the fuse box")
	}
}

func TestWrongSymbolsSneeze(t *testing.T) {
	g := newTestGame(t, 2)
	use(g, 1, "chest")
	code := []byte(symbolCode(g))
	code[0], code[1] = code[1], code[0]
	g.Handle(1, Action{Kind: "symbols", Code: string(code)})
	if g.Phase() != Playing || !has(g, event("sneeze")) {
		t.Fatal("the wrong order should only make the chest sneeze")
	}
	for _, bad := range []string{"", "9999", "ação", "01234567890"} {
		g.Handle(1, Action{Kind: "symbols", Code: bad})
	}
	if g.Phase() != Playing {
		t.Fatal("opened with an answer that makes no sense")
	}
}

func TestNothingWorksThroughWalls(t *testing.T) {
	g := newTestGame(t, 2)
	p := g.player(1)
	p.pos = Vec{15.8, 19, 0} // in front of the cellar door, which is closed
	if !g.near(p, "door-cellar") {
		t.Fatal("should reach the door")
	}
	p.pos = Vec{14.6, 10.8, 0} // in the corridor, on the other side of the wall from the box
	if g.near(p, "picture") {
		t.Fatal("read the fuse box through the wall")
	}
	p.pos = Vec{5.1, 1, 1} // upstairs, right above the clock
	if g.near(p, "clock") {
		t.Fatal("touched the clock from another level")
	}
}

func TestStairsLeadToTheOtherFloor(t *testing.T) {
	g := newTestGame(t, 2)
	p := g.player(1)
	climb := func(from, to Vec) {
		p.pos = from
		for i := 1; i <= 60; i++ {
			p.budget = 3
			k := float64(i) / 60
			g.Handle(1, Action{Kind: "move", X: from.X + (to.X-from.X)*k, Z: from.Z + (to.Z-from.Z)*k})
		}
		if p.pos != to {
			t.Fatalf("left %v and stopped at %v, not at %v", from, p.pos, to)
		}
	}
	climb(Vec{6.7, 1, 0}, Vec{12.6, 1, 1})
	climb(Vec{12.6, 1, 1}, Vec{6.7, 1, 0})

	// The locked door stops whoever tries to go through.
	p.pos, p.budget = Vec{16.4, 19, 0}, 3
	g.Handle(1, Action{Kind: "move", X: 17.5, Z: 19})
	if p.pos.X != 16.4 {
		t.Fatal("went through the cellar door")
	}
	g.done.open = map[string]bool{"door-cellar": true, "door-attic": true}
	g.rebuild()
	climb(Vec{16.4, 19, 0}, Vec{22.4, 19, -1})
	climb(Vec{16.8, 1, 1}, Vec{22.6, 1, 2})
}

func TestSecretsStayOnTheServer(t *testing.T) {
	g := New(Default, mansion, rand.New(rand.NewPCG(3, 4)))
	g.Join("Ana", strings.Repeat("a", 16))
	g.Join("Bia", strings.Repeat("b", 16))
	g.Join("Caio", strings.Repeat("c", 16))
	g.Join("Duda", strings.Repeat("d", 16))
	g.Handle(1, Action{Kind: "start"})
	told := 0
	for _, o := range g.out {
		if r, ok := o.Msg.(Role); ok {
			if told++; o.To == 0 || r.Saboteur != (o.To == g.saboteur) {
				t.Fatalf("wrong role for %d: %+v", o.To, r)
			}
		}
	}
	if g.saboteur == 0 || told != 4 {
		t.Fatalf("saboteur %d, %d roles handed out", g.saboteur, told)
	}
	var sent strings.Builder
	solveClock(g)
	for range 3000 {
		g.Tick(dt)
		for _, o := range g.Drain() {
			if _, ok := o.Msg.(Role); ok {
				continue // already checked above
			}
			if _, ok := o.Msg.(Task); ok && o.To != g.saboteur {
				t.Fatalf("the errand of the saboteur went to %d", o.To)
			}
			b, _ := json.Marshal(o.Msg)
			sent.Write(b)
		}
		b, _ := json.Marshal(g.State())
		sent.Write(b)
	}
	if strings.Contains(sent.String(), `"Saboteur":true`) {
		t.Fatal("the saboteur's role went out in the wrong message")
	}
	secrets := []string{g.mystery.code, spokenTime(g.mystery.hands), symbolCode(g), g.mystery.answers[puzzleChest]}
	for id, p := range g.file.pages {
		secrets = append(secrets, p.Text, g.file.lies[id])
	}
	for _, p := range g.mystery.pages {
		secrets = append(secrets, p.Title, p.Text)
	}
	for _, secret := range append(secrets, strings.Repeat("a", 16), strings.Repeat("b", 16)) {
		b, _ := json.Marshal(secret)
		inside := strings.Trim(string(b), `"`) // with the quotes and the line breaks as they are in the message
		if strings.Contains(sent.String(), `"`+inside) || strings.Contains(sent.String(), inside+" ") {
			t.Fatalf("%q leaked", secret)
		}
	}
	// The contents of a book only go to its reader.
	id := g.finds[0].ID
	put(g, 2, id)
	g.Handle(2, Action{Kind: "use", ID: id})
	for _, o := range g.Drain() {
		if _, ok := o.Msg.(Read); ok && o.To != 2 {
			t.Fatal("the page went to somebody else")
		}
		if n, ok := o.Msg.(Notebook); ok && o.To != 2 && len(n.Memos) > 0 {
			t.Fatal("the note went to somebody else")
		}
	}
	if n := g.notebook(g.player(1)); len(n.Memos) > 0 {
		t.Fatal("the note went to somebody else's notebook")
	}
}

func TestMoveRejectsWallsAndTeleport(t *testing.T) {
	g := newTestGame(t, 2)
	p := g.player(1)
	p.pos, p.budget = Vec{11.4, 3.2, 0}, 3
	g.Handle(1, Action{Kind: "move", X: 12.6, Z: 3.2})
	if p.pos.X != 11.4 {
		t.Fatal("went through the wall")
	}
	p.pos, p.budget = Vec{6, 7.6, 0}, 0.3
	g.Handle(1, Action{Kind: "move", X: 6, Z: 9.4})
	if p.pos.Z != 7.6 {
		t.Fatal("teleported")
	}
	g.Handle(1, Action{Kind: "move", X: 6, Z: 7.8})
	if p.pos.Z != 7.8 {
		t.Fatal("refused a normal step")
	}
}

// eachScenario checks the same rule in every scenario, so that a new one is born playable.
func eachScenario(t *testing.T, check func(*testing.T, Scenario)) {
	for _, s := range Scenarios {
		t.Run(s.ID, func(t *testing.T) { check(t, s) })
	}
}

func TestScenarioChoice(t *testing.T) {
	for _, id := range []string{"", "lua"} {
		if _, ok := FindScenario(id); ok {
			t.Errorf("found scenario %q, which does not exist", id)
		}
	}
	seen := map[string]bool{}
	for _, s := range Scenarios {
		if s.ID == "" || s.Name == "" || seen[s.ID] {
			t.Errorf("bad identification: %q, %q", s.ID, s.Name)
		}
		seen[s.ID] = true
	}
}

func runUntil(t *testing.T, g *Game, limit float64, done func() bool) {
	t.Helper()
	for s := 0.0; s < limit; s += dt {
		if done() {
			return
		}
		g.Tick(dt)
	}
	t.Fatalf("did not happen in %.0f s", limit)
}

func TestFriendOpensCloset(t *testing.T) {
	g := newTestGame(t, 2)
	ana, bia := g.player(1), g.player(2)
	g.lock(ana)
	bia.pos = g.objects[ana.closet].pos()
	g.Handle(2, Action{Kind: "use", ID: ana.closet})
	if ana.closet != "" || bia.open() != 50 || ana.open() != -30 {
		t.Fatal("letting go did not work")
	}
}

func TestAllLockedOpensAndCostsTime(t *testing.T) {
	g := newTestGame(t, 2)
	runUntil(t, g, 150, func() bool { return g.killer.state == walking })
	before := g.left
	for range 45 { // he catches one, celebrates and catches the other
		for _, p := range g.players {
			if p.closet == "" {
				p.pos = g.killer.pos
			}
		}
		g.Tick(dt)
		if g.killer.state != walking {
			break
		}
	}
	if g.Phase() != Playing || g.player(1).closet != "" || g.player(2).closet != "" {
		t.Fatal("the closets should open at once")
	}
	if lost := before - g.left; lost < 119 || lost > 124 {
		t.Fatalf("the clock lost %.1f s", lost)
	}
}

func TestMidnightLoses(t *testing.T) {
	g := newTestGame(t, 2)
	answer := g.mystery.answers[puzzleClock]
	runUntil(t, g, Default.Duration+1, func() bool { return g.Phase() == Over })
	if !has(g, func(_ int, e End) bool { return !e.Won && e.Solved == 0 && e.Total == 4 && e.Answer == answer }) {
		t.Fatal("midnight should mean defeat")
	}
}

func TestReconnectAndPause(t *testing.T) {
	g := newTestGame(t, 2)
	bia := g.player(2)
	bia.pos = Vec{8, 6, 0}
	g.Leave(2)
	left := g.left
	for range 100 {
		g.Tick(dt)
	}
	if g.left != left || !g.State().Paused {
		t.Fatal("the clock should stop with a single person")
	}
	id, ok := g.Join("outro nome", strings.Repeat("b", 16))
	if !ok || id != 2 || bia.pos != (Vec{8, 6, 0}) || bia.name != "Ana 2" {
		t.Fatal("did not come back to the same place")
	}
	g.Tick(dt)
	if g.left == left {
		t.Fatal("the clock should move again")
	}
}

func TestPlayAgainResets(t *testing.T) {
	g := newTestGame(t, 2)
	code := g.mystery.code + symbolCode(g)
	g.player(1).caught = 3
	g.finish(false)
	replay(g)
	if g.Phase() != Playing || g.Round() != 2 || g.player(1).caught != 0 || g.left != Default.Duration {
		t.Fatal("the new match did not start clean")
	}
	if code == g.mystery.code+symbolCode(g) {
		t.Fatal("the mystery was repeated")
	}
}

func TestSpokenTime(t *testing.T) {
	for hands, want := range map[int]string{
		65: "era uma e cinco", 440: "eram sete e vinte", 460: "faltavam vinte para as oito",
		55: "faltavam cinco para a uma", 180: "eram três em ponto", 715: "faltavam cinco para as doze", 630: "eram dez e meia",
	} {
		if got := spokenTime(hands); got != want {
			t.Errorf("%d: %q, want %q", hands, got, want)
		}
	}
}

func TestEveryLineHasText(t *testing.T) {
	raw, err := os.ReadFile("../../../web/src/lines.json")
	if err != nil {
		t.Fatal(err)
	}
	var lines map[string]struct{ Text, Voice string }
	if err := json.Unmarshal(raw, &lines); err != nil {
		t.Fatal(err)
	}
	for kind, count := range map[string]int{"mumble": mutterLines, "tumble": tripLines, "found": caughtLines,
		"peel": peelLines, "heard": heardLines, "gives-up": giveUpLines, "laughed": laughLines, "jingle": bellLines, "seasick": seasickLines, "sheet": sheetLines, "majesty": majestyLines, "king": kingLines,
		"hint-wrong-island": wrongIslands, "pilot": planeReads, "hint-errand-failed": errandLines, "hint-impostor-right": rightLines,
		"hint-impostor-wrong": wrongLines, "hint-impostor-left": leftLines, "hint-impostor-few": fewLines} {
		for i := range count + 1 {
			_, ok := lines[fmt.Sprintf("%s-%d", kind, i)]
			if ok != (i < count) {
				t.Errorf("%s: the server counts %d lines, lines.json disagrees at %d", kind, count, i)
			}
		}
	}
	need := func(where, id string) {
		if l := lines["hint-"+id]; l.Text == "" || l.Voice == "" {
			t.Errorf("%s: hint %q is not in lines.json", where, id)
		}
	}
	eachPlot(t, func(t *testing.T, scenario Scenario, s Plot) {
		for _, r := range scenario.routes {
			need(s.ID, "entered-"+r.ID)
		}
		for id, needs := range s.doors {
			for _, puzzle := range needs {
				need(s.ID, id+"-"+puzzle)
			}
		}
		for _, z := range s.Puzzles {
			need(s.ID, helpID(z.ID, false))
			if z.Clues != "" {
				need(s.ID, helpID(z.ID, true))
			}
			need(s.ID, "solved-"+z.ID)
		}
	})
	for _, taste := range soups {
		need("soup.go", "soup-"+taste)
	}
	// Every hint of the server and of the browser needs a text and a voice.
	ids := map[string]string{"*.go": `g\.note\(\w+, "([^"]+)",`, "../../../web/src/main.ts": `hint\('([^']+)'`}
	for file, pattern := range ids {
		paths, _ := filepath.Glob(file)
		var code []byte
		for _, path := range paths {
			b, err := os.ReadFile(path)
			if err != nil {
				t.Fatal(err)
			}
			code = append(code, b...)
		}
		found := regexp.MustCompile(pattern).FindAllStringSubmatch(string(code), -1)
		if len(found) < 5 {
			t.Errorf("%s: only found %d hints", file, len(found))
		}
		for _, m := range found {
			need(file, m[1])
		}
	}
}

func TestCountdownBeforeTheKiller(t *testing.T) {
	g := newTestGame(t, 2)
	if g.State().Coming != 0 {
		t.Fatal("the countdown started before the blackout")
	}
	last, seen := g.cfg.Warning+dt, 0
	for g.State().Killer == nil {
		g.Tick(dt)
		s := g.State()
		if s.Dark != (s.Coming > 0 || s.Killer != nil) || s.Coming > last {
			t.Fatalf("countdown at %v, after %v, with darkness %v", s.Coming, last, s.Dark)
		}
		if s.Coming > 0 {
			last = s.Coming
			seen++
		}
	}
	if want := int(g.cfg.Warning / dt); seen < want-2 || g.State().Coming != 0 {
		t.Fatalf("the countdown lasted %d steps instead of %d", seen, want)
	}
}
