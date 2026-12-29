package game

import (
	"encoding/json"
	"fmt"
	"math"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func note(id string) func(int, Note) bool { return func(_ int, n Note) bool { return n.ID == id } }

func TestPortraitNeedsTwoPeople(t *testing.T) {
	g := newPlay(t, mansion, "will", 3, 1)
	use(g, 2, kindEasel)
	g.Handle(2, Action{Kind: "face", Code: "0000"})
	if !has(g, note("locket-closed")) {
		t.Fatal("built the face with nobody at the locket")
	}
	use(g, 1, kindLocket)
	face := show(t, g, kindLocket).Nums
	wrong := slices.Clone(face)
	wrong[0] = (wrong[0] + 1) % faceOptions
	g.Handle(2, Action{Kind: "face", Code: digits(wrong)})
	if g.done.done[puzzleFace] || !has(g, func(_ int, e Event) bool { return e.Kind == "boo" && e.Text == "3 de 4" }) {
		t.Fatal("should say how many parts are right")
	}
	g.Handle(1, Action{Kind: "leave"})
	use(g, 3, kindLocket)
	if again := show(t, g, kindLocket).Nums; slices.Equal(again, face) {
		t.Fatal("letting go of the locket should change the face")
	}
}

func TestLoadFallsWhenRushed(t *testing.T) {
	g := newPlay(t, mansion, "will", 3, 1)
	g.solve(puzzleFace, g.players[0])
	use(g, 1, "door-cellar")
	use(g, 1, kindLoad)
	if g.State().Players[0].Load != true || !has(g, note("coffin-missing-one")) {
		t.Fatal("a single person should hold it and wait")
	}
	use(g, 2, kindLoad)
	g.player(1).run, g.player(2).run = true, true
	at := g.toys.Load.At
	ticks(g, 1.2)
	if len(g.haulers()) != 0 || !has(g, func(_ int, e Event) bool { return e.Kind == "thud" && e.ID == "rush" }) {
		t.Fatal("running should drop it")
	}
	if dist(at, g.toys.Load.At) > 1 {
		t.Fatal("the load should stay where it fell")
	}
	g.player(1).run, g.player(2).run = false, false
	use(g, 1, kindLoad)
	use(g, 2, kindLoad)
	g.player(1).pos.X += loadGap + 0.2
	g.Tick(dt)
	if len(g.haulers()) != 0 {
		t.Fatal("whoever walks too far away should let go")
	}
}

func TestStampsRefuseTheSameHand(t *testing.T) {
	g := newPlay(t, mansion, "will", 3, 1)
	order := g.toys.Stamps.Order
	use(g, 1, paperID)
	use(g, 1, order[0])
	if use(g, 1, order[1]); len(g.toys.Stamps.Done) != 1 || !has(g, note("stamp-conflict")) {
		t.Fatal("the same person stamped twice in a row")
	}
	g.Handle(1, Action{Kind: "drop"})
	use(g, 2, paperID)
	if use(g, 2, order[2]); len(g.toys.Stamps.Done) != 0 || !has(g, event("denied")) {
		t.Fatal("out of order should lose the last stamp")
	}
	for i, id := range order {
		g.Handle(1+(i+1)%2, Action{Kind: "drop"})
		use(g, 1+i%2, paperID)
		use(g, 1+i%2, id)
	}
	last := 1 + (len(order)-1)%2
	if use(g, last, kindNotary); g.done.done[puzzleStamps] {
		t.Fatal("registered before the poodle and the coffin")
	}
	if !slices.Equal(g.progress().Pot, order) {
		t.Fatalf("the stamps did not show up for the group: %v", g.progress().Pot)
	}
}

func TestCandlesBurnOut(t *testing.T) {
	g := newPlay(t, mansion, "seance", 2, 1)
	use(g, 1, "candle-1")
	if p := g.progress().Puzzles[0]; p.Found != 1 || p.Total != 4 {
		t.Fatalf("one candle lit, and the progress says %+v", p)
	}
	ticks(g, g.toys.Candles.Burn+0.2)
	if len(g.toys.Candles.Left) != 0 || !has(g, event("puff")) {
		t.Fatal("the candle should burn out")
	}
	use(g, 1, "candle-2")
	g.killer.timer = dt / 2
	ticks(g, 2*dt)
	if len(g.toys.Candles.Left) != 0 {
		t.Fatal("the blackout should put the candles out")
	}
}

func TestGhostChangesAfterAWrongName(t *testing.T) {
	g := newPlay(t, mansion, "seance", 2, 1)
	use(g, 1, kindBall)
	if g.Handle(1, Action{Kind: "ask", Turn: 0}); !has(g, note("album-closed")) {
		t.Fatal("answered with nobody at the album")
	}
	use(g, 2, kindAlbum)
	was := g.toys.Ghost.Who
	g.Handle(1, Action{Kind: "accuse-ghost", Turn: (was + 1) % ghostCount})
	if g.toys.Ghost.Who == was || g.done.done[puzzleGhost] || !has(g, event("offended")) {
		t.Fatal("the wrong ghost should be offended and give way to another")
	}
	traits := map[int]bool{}
	for _, n := range g.toys.Ghost.Traits {
		traits[n] = true
	}
	if len(traits) != ghostCount {
		t.Fatal("two of the deceased with the same answers")
	}
}

func TestDanceForgivesAStroll(t *testing.T) {
	g := newPlay(t, mansion, "seance", 2, 1)
	use(g, 1, kindSteps)
	steps := show(t, g, kindSteps).Nums[1:]
	wrong := fmt.Sprintf("%s-%d", kindTile, (steps[0]+1)%symbolCount)
	put(g, 2, wrong)
	ticks(g, danceStay/2)
	if has(g, event("misstep")) {
		t.Fatal("walking over it should not count")
	}
	ticks(g, danceStay)
	if !has(g, event("misstep")) || slices.Equal(g.toys.Dance.Steps, steps) {
		t.Fatal("stopping on the wrong drawing should change the dance")
	}
}

func TestBoardWords(t *testing.T) {
	for _, words := range [][]string{ghostWords, gradeWords} {
		sizes := map[int]int{}
		for _, w := range words {
			sizes[len(w)]++
			for i := range w {
				if w[i] < 'A' || w[i] > 'Z' || i > 0 && w[i] == w[i-1] {
					t.Errorf("%q cannot be written with the pointer", w)
				}
			}
		}
		for size := 4; size <= 6; size++ {
			if sizes[size] < 4 {
				t.Errorf("only %d words of %d letters", sizes[size], size)
			}
		}
	}
	g := newPlay(t, mansion, "seance", 2, 1)
	if use(g, 1, kindBoard); g.player(1).panel != "" {
		t.Fatal("the board opened too early")
	}
}

func TestRoomServiceMistakes(t *testing.T) {
	g := newPlay(t, hotel, "checkout", 3, 1)
	use(g, 2, kindCounter)
	if !has(g, note("plating-no-order")) {
		t.Fatal("set the tray with nobody on the telephone")
	}
	use(g, 1, kindPhone)
	order := show(t, g, kindPhone).Nums
	use(g, 2, kindCounter)
	wrong := slices.Clone(order[1:])
	wrong[0] = (wrong[0] + 1) % dishOptions
	if g.Handle(2, Action{Kind: "dish", Code: digits(wrong)}); g.player(2).holding || !has(g, event("complaint")) {
		t.Fatal("the wrong order left the kitchen")
	}
	g.Handle(2, Action{Kind: "dish", Code: digits(order[1:])})
	other := 101
	if order[0] == other {
		other = 102
	}
	if use(g, 2, fmt.Sprintf("lodger-%d", other)); g.done.done[puzzleOrder] || !g.player(2).holding || !has(g, event("wrong-room")) {
		t.Fatal("delivered to the wrong room")
	}
	g.spill(g.player(2))
	if g.toys.Order.Ready {
		t.Fatal("the tray broke and the order is still ready")
	}
	use(g, 3, kindCounter)
	if g.Handle(3, Action{Kind: "dish", Code: digits(order[1:])}); !g.player(3).holding {
		t.Fatal("with the telephone in hand, the same order can be set again")
	}
}

func TestTwinRoomsDifferByOneThing(t *testing.T) {
	for seed := range uint64(60) {
		g := newPlay(t, hotel, "checkout", 2, seed)
		looks := map[string][2]string{}
		for _, o := range g.finds {
			if o.Kind != kindDecor {
				continue
			}
			part := strings.Split(o.ID, "-")
			key, two := part[0]+"-"+part[2], looks[part[0]+"-"+part[2]]
			two[o.F-1] = part[3]
			looks[key] = two
		}
		odd := map[string]int{}
		for key, two := range looks {
			if two[0] != two[1] {
				odd["sign-"+strings.Split(key, "-")[1]]++
			}
		}
		if len(looks) != twinRooms*len(twinDecor) || len(odd) != len(g.toys.Twins.Odd) || len(odd) < 2 {
			t.Fatalf("seed %d: different ones %v, want %v", seed, odd, g.toys.Twins.Odd)
		}
		for id, n := range odd {
			if n != 1 || !g.toys.Twins.Odd[id] {
				t.Fatalf("seed %d: %s has %d differences", seed, id, n)
			}
		}
	}
}

func TestSocksPunishAWrongPair(t *testing.T) {
	g := newPlay(t, hotel, "checkout", 3, 1)
	g.solve(puzzleOrder, g.players[0])
	use(g, 1, "door-service")
	in := g.toys.Socks.In
	count := map[int]int{}
	for _, kind := range in {
		count[kind]++
	}
	for kind, n := range count {
		if n%2 != 0 {
			t.Fatalf("one sock of kind %d was left over", kind)
		}
	}
	var other string
	for id := range in {
		if in[id] != in[washerID(1)] {
			other = id
		}
	}
	use(g, 1, washerID(1))
	g.Handle(1, Action{Kind: "pair"})
	if !has(g, note("sock-alone")) {
		t.Fatal("fez par sozinho")
	}
	use(g, 2, other)
	if g.Handle(1, Action{Kind: "pair"}); g.player(1).panel != "" || len(g.toys.Socks.Paired) != 0 || !has(g, event("splash")) {
		t.Fatal("the wrong pair should spray water")
	}
}

func TestBoilerWhistles(t *testing.T) {
	g := newPlay(t, hotel, "checkout", 4, 1)
	if use(g, 1, "heater-1"); len(g.toys.Boiler.Open) != 0 {
		t.Fatal("heated up too early")
	}
	for _, z := range []string{puzzleOrder, puzzleTwins, puzzleSocks} {
		g.solve(z, g.players[0])
	}
	g.Drain()
	for id := range g.toys.Boiler.Weights {
		use(g, 2, id)
	}
	if !has(g, event("whistle")) {
		t.Fatal("opening everything should go over the limit")
	}
}

func TestSleepersGoBackToBed(t *testing.T) {
	g := newPlay(t, hotel, "wedding", 2, 1)
	g.killer.timer = 900
	use(g, 1, kindKeys)
	room := show(t, g, kindKeys).Nums[0]
	other := 101
	if room == other {
		other = 102
	}
	if use(g, 2, fmt.Sprintf("lodger-%d", other)); !has(g, event("wrong-room")) {
		t.Fatal("woke the wrong person up and nobody complained")
	}
	ticks(g, g.toys.Wake.Left+0.2)
	if !has(g, event("snore")) || roomNumber(g.toys.Wake.Room) == room {
		t.Fatal("whoever was not woken up in time should go back to sleep")
	}
}

func TestPhotoNeedsThePose(t *testing.T) {
	g := newPlay(t, hotel, "snow", 4, 1)
	use(g, 1, kindCamera)
	if pose := show(t, g, kindCamera).Nums; len(pose) != 2+2*3 {
		t.Fatalf("four people make three in the photo, and the pose was %v", pose)
	}
	g.Handle(1, Action{Kind: "snap"})
	if g.toys.Photo.Shot != 0 || !has(g, func(_ int, e Event) bool { return e.Kind == "blurry" && e.Text == "0 de 3" }) {
		t.Fatal("the empty photo counted")
	}
}

// strike poses only the first people of the photo and takes it.
func strike(g *Game, people int) {
	pose := slices.Clone(g.toys.Photo.Pose)
	for i := range people {
		p := g.player(2 + i)
		put(g, p.id, fmt.Sprintf("pose-%d", pose[2*i]))
		p.yaw = heading(p.pos, g.objects[kindCamera].pos()) + []float64{0, math.Pi, math.Pi / 2, -math.Pi / 2}[pose[2*i+1]]
	}
	g.Handle(1, Action{Kind: "snap"})
}

func TestSaboteurCannotBlockThePhoto(t *testing.T) {
	g := newPlay(t, hotel, "snow", 4, 1)
	use(g, 1, kindCamera)
	if strike(g, 1); g.toys.Photo.Shot != 0 {
		t.Fatal("the photo counted with two people out of the pose")
	}
	if strike(g, 2); g.toys.Photo.Shot != 1 {
		t.Fatal("a single person blocked the photo")
	}

	g = newPlay(t, hotel, "snow", 3, 1)
	g.saboteur = 0
	use(g, 1, kindCamera)
	if strike(g, 1); g.toys.Photo.Shot != 0 {
		t.Fatal("without a saboteur, the photo needs everybody")
	}
}

func TestBillAddsUp(t *testing.T) {
	for seed := range uint64(60) {
		g := newPlay(t, hotel, "inspector", 2+int(seed%5), seed)
		prices, total := map[string]int{}, 0
		var receipts []string
		for _, p := range g.mystery.pages {
			if p.Title == "Tabela de preços" {
				for _, line := range strings.Split(p.Text, "\n") {
					if name, price, ok := strings.Cut(line, ": R$ "); ok {
						n := 0
						fmt.Sscan(price, &n)
						prices[strings.ToLower(name)] = n
					}
				}
			} else if p.helps == puzzleBill {
				receipts = append(receipts, p.Text)
			}
		}
		for _, text := range receipts {
			list, _, _ := strings.Cut(strings.TrimPrefix(text, "Consumi "), ".\n")
			for _, part := range strings.Split(list, " e ") {
				n, name := 0, ""
				number, rest, _ := strings.Cut(part, " ")
				fmt.Sscan(number, &n)
				for _, item := range minibar {
					if rest == item.one || rest == item.many {
						name = strings.ToLower(item.one)
					}
				}
				if prices[name] == 0 {
					t.Fatalf("seed %d: %q is not on the list", seed, part)
				}
				total += n * prices[name]
			}
		}
		if fmt.Sprint(total) != g.mystery.code {
			t.Fatalf("seed %d: the receipts add up to %d, and the code is %s", seed, total, g.mystery.code)
		}
	}
}

// What only one person may see never goes to the whole house, in any plot.
func TestEveryPlotKeepsItsSecrets(t *testing.T) {
	eachPlot(t, func(t *testing.T, s Scenario, p Plot) {
		g := newPlay(t, s, p.ID, 4, 3)
		var sent strings.Builder
		b, _ := json.Marshal([]any{g.finds, g.plot, g.progress()})
		sent.Write(b)
		for i, id := range []string{kindLocket, kindBall, kindAlbum, kindSteps, kindPhone, kindKeys, kindCamera} {
			if _, ok := g.objects[id]; ok {
				use(g, 1+i%4, id)
			}
		}
		for range 600 {
			g.Tick(dt)
			for _, o := range g.Drain() {
				switch o.Msg.(type) {
				case Show, Tune, Wires:
					if o.To == 0 {
						t.Fatalf("panel sent to everybody: %+v", o.Msg)
					}
					continue
				case Role:
					continue
				}
				b, _ := json.Marshal(o.Msg)
				sent.Write(b)
			}
			b, _ := json.Marshal(g.State())
			sent.Write(b)
		}
		secrets := []string{g.toys.Board.Word, strings.Join(g.toys.Stamps.Order, `","`), g.toys.Order.Room}
		for _, a := range g.mystery.answers {
			secrets = append(secrets, a)
		}
		for _, p := range g.mystery.pages {
			secrets = append(secrets, p.Text)
		}
		for id, p := range g.file.pages {
			secrets = append(secrets, p.Text, g.file.lies[id])
		}
		if g.toys.Order.Room != "" { // the door is public; what cannot get out is which one ordered
			secrets = slices.DeleteFunc(secrets, func(s string) bool { return s == g.toys.Order.Room })
		}
		for _, secret := range secrets {
			b, _ := json.Marshal(secret)
			if inside := strings.Trim(string(b), `"`); inside != "" && strings.Contains(sent.String(), inside) {
				t.Fatalf("%q leaked", secret)
			}
		}
		for _, field := range []string{"Weights", "Traits", "Pose", "Dish", "Odd"} {
			if strings.Contains(sent.String(), `"`+field+`"`) {
				t.Fatalf("field %s leaked", field)
			}
		}
	})
}

// Each plot comes back from the database in the middle of a match and can still be finished.
func TestEveryPlotSurvivesTheDatabase(t *testing.T) {
	eachPlot(t, func(t *testing.T, s Scenario, p Plot) {
		g := newPlay(t, s, p.ID, 3, 5)
		for _, z := range p.Puzzles {
			g.killer.timer = 500
			raw, err := json.Marshal(g.Save())
			if err != nil {
				t.Fatal(err)
			}
			var saved Saved
			if err := json.Unmarshal(raw, &saved); err != nil {
				t.Fatal(err)
			}
			if g, err = Restore(g.cfg, saved, rand.New(rand.NewPCG(9, 9))); err != nil {
				t.Fatal(err)
			}
			for i := range 3 {
				g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16))
			}
			g.Drain()
			solvers[z.ID](t, g)
			if !g.done.done[z.ID] {
				t.Fatalf("%s was not solved after coming back from the database", z.ID)
			}
			for door := range p.doors {
				use(g, 1, door)
			}
		}
	})
}
