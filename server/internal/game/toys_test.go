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
	g := newPlay(t, mansion, "testamento", 3, 1)
	put(g, 2, kindEasel)
	g.Handle(2, Action{Kind: "face", Code: "0000"})
	if !has(g, note("medalhao-fechado")) {
		t.Fatal("montou o rosto sem ninguém no medalhão")
	}
	use(g, 1, kindLocket)
	face := show(t, g, kindLocket).Nums
	wrong := slices.Clone(face)
	wrong[0] = (wrong[0] + 1) % faceOptions
	g.Handle(2, Action{Kind: "face", Code: digits(wrong)})
	if g.done.done[puzzleFace] || !has(g, func(_ int, e Event) bool { return e.Kind == "boo" && e.Text == "3 de 4" }) {
		t.Fatal("deveria dizer quantas partes estão certas")
	}
	g.Handle(1, Action{Kind: "leave"})
	use(g, 3, kindLocket)
	if again := show(t, g, kindLocket).Nums; slices.Equal(again, face) {
		t.Fatal("largar o medalhão deveria trocar o rosto")
	}
}

func TestLoadFallsWhenRushed(t *testing.T) {
	g := newPlay(t, mansion, "testamento", 3, 1)
	g.solve(puzzleFace, g.players[0])
	use(g, 1, "porta-porao")
	use(g, 1, kindLoad)
	if g.State().Players[0].Load != true || !has(g, note("caixao-falta-um")) {
		t.Fatal("uma pessoa sozinha deveria segurar e esperar")
	}
	use(g, 2, kindLoad)
	g.player(1).run, g.player(2).run = true, true
	at := g.toys.Load.At
	ticks(g, 1.2)
	if len(g.haulers()) != 0 || !has(g, func(_ int, e Event) bool { return e.Kind == "thud" && e.ID == "corrida" }) {
		t.Fatal("correr deveria derrubar")
	}
	if dist(at, g.toys.Load.At) > 1 {
		t.Fatal("a carga deveria ficar onde caiu")
	}
	g.player(1).run, g.player(2).run = false, false
	use(g, 1, kindLoad)
	use(g, 2, kindLoad)
	g.player(1).pos.X += loadGap + 0.2
	g.Tick(dt)
	if len(g.haulers()) != 0 {
		t.Fatal("quem se afasta demais deveria largar")
	}
}

func TestStampsRefuseTheSameHand(t *testing.T) {
	g := newPlay(t, mansion, "testamento", 3, 1)
	order := g.toys.Stamps.Order
	use(g, 1, paperID)
	use(g, 1, order[0])
	if use(g, 1, order[1]); len(g.toys.Stamps.Done) != 1 || !has(g, note("carimbo-conflito")) {
		t.Fatal("a mesma pessoa carimbou duas vezes seguidas")
	}
	g.Handle(1, Action{Kind: "drop"})
	use(g, 2, paperID)
	if use(g, 2, order[2]); len(g.toys.Stamps.Done) != 0 || !has(g, event("denied")) {
		t.Fatal("fora da ordem deveria perder o último carimbo")
	}
	for i, id := range order {
		g.Handle(1+(i+1)%2, Action{Kind: "drop"})
		use(g, 1+i%2, paperID)
		use(g, 1+i%2, id)
	}
	last := 1 + (len(order)-1)%2
	if use(g, last, kindNotary); g.done.done[puzzleStamps] {
		t.Fatal("registrou antes do poodle e do caixão")
	}
	if !slices.Equal(g.progress().Pot, order) {
		t.Fatalf("os carimbos não apareceram para o grupo: %v", g.progress().Pot)
	}
}

func TestCandlesBurnOut(t *testing.T) {
	g := newPlay(t, mansion, "sessao", 2, 1)
	use(g, 1, "vela-1")
	if p := g.progress().Puzzles[0]; p.Found != 1 || p.Total != 4 {
		t.Fatalf("uma vela acesa, e o andamento diz %+v", p)
	}
	ticks(g, g.toys.Candles.Burn+0.2)
	if len(g.toys.Candles.Left) != 0 || !has(g, event("puff")) {
		t.Fatal("a vela deveria acabar")
	}
	use(g, 1, "vela-2")
	g.killer.timer = dt / 2
	ticks(g, 2*dt)
	if len(g.toys.Candles.Left) != 0 {
		t.Fatal("o apagão deveria apagar as velas")
	}
}

func TestGhostChangesAfterAWrongName(t *testing.T) {
	g := newPlay(t, mansion, "sessao", 2, 1)
	use(g, 1, kindBall)
	if g.Handle(1, Action{Kind: "ask", Turn: 0}); !has(g, note("album-fechado")) {
		t.Fatal("respondeu sem ninguém no álbum")
	}
	use(g, 2, kindAlbum)
	was := g.toys.Ghost.Who
	g.Handle(1, Action{Kind: "accuse-ghost", Turn: (was + 1) % ghostCount})
	if g.toys.Ghost.Who == was || g.done.done[puzzleGhost] || !has(g, event("offended")) {
		t.Fatal("o fantasma errado deveria se ofender e dar lugar a outro")
	}
	traits := map[int]bool{}
	for _, n := range g.toys.Ghost.Traits {
		traits[n] = true
	}
	if len(traits) != ghostCount {
		t.Fatal("dois falecidos com as mesmas respostas")
	}
}

func TestDanceForgivesAStroll(t *testing.T) {
	g := newPlay(t, mansion, "sessao", 2, 1)
	use(g, 1, kindSteps)
	steps := show(t, g, kindSteps).Nums[1:]
	wrong := fmt.Sprintf("%s-%d", kindTile, (steps[0]+1)%symbolCount)
	put(g, 2, wrong)
	ticks(g, danceStay/2)
	if has(g, event("misstep")) {
		t.Fatal("passar por cima não deveria contar")
	}
	ticks(g, danceStay)
	if !has(g, event("misstep")) || slices.Equal(g.toys.Dance.Steps, steps) {
		t.Fatal("parar no desenho errado deveria trocar a dança")
	}
}

func TestBoardWords(t *testing.T) {
	for _, words := range [][]string{ghostWords, gradeWords} {
		sizes := map[int]int{}
		for _, w := range words {
			sizes[len(w)]++
			for i := range w {
				if w[i] < 'A' || w[i] > 'Z' || i > 0 && w[i] == w[i-1] {
					t.Errorf("%q não dá para escrever com o ponteiro", w)
				}
			}
		}
		for size := 4; size <= 6; size++ {
			if sizes[size] < 4 {
				t.Errorf("só %d palavras de %d letras", sizes[size], size)
			}
		}
	}
	g := newPlay(t, mansion, "sessao", 2, 1)
	if use(g, 1, kindBoard); g.player(1).panel != "" {
		t.Fatal("o tabuleiro abriu antes da hora")
	}
}

func TestRoomServiceMistakes(t *testing.T) {
	g := newPlay(t, hotel, "checkout", 3, 1)
	use(g, 2, kindCounter)
	if !has(g, note("montagem-sem-pedido")) {
		t.Fatal("montou a bandeja sem ninguém no telefone")
	}
	use(g, 1, kindPhone)
	order := show(t, g, kindPhone).Nums
	put(g, 2, kindCounter)
	wrong := slices.Clone(order[1:])
	wrong[0] = (wrong[0] + 1) % dishOptions
	if g.Handle(2, Action{Kind: "dish", Code: digits(wrong)}); g.player(2).holding || !has(g, event("complaint")) {
		t.Fatal("o pedido errado saiu da cozinha")
	}
	g.Handle(2, Action{Kind: "dish", Code: digits(order[1:])})
	other := 101
	if order[0] == other {
		other = 102
	}
	if use(g, 2, fmt.Sprintf("hospede-%d", other)); g.done.done[puzzleOrder] || !g.player(2).holding || !has(g, event("wrong-room")) {
		t.Fatal("entregou no quarto errado")
	}
	g.spill(g.player(2))
	if g.toys.Order.Ready {
		t.Fatal("a bandeja quebrou e o pedido continua pronto")
	}
	put(g, 3, kindCounter)
	if g.Handle(3, Action{Kind: "dish", Code: digits(order[1:])}); !g.player(3).holding {
		t.Fatal("com o telefone na mão, dá para montar de novo o mesmo pedido")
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
				odd["plaquinha-"+strings.Split(key, "-")[1]]++
			}
		}
		if len(looks) != twinRooms*len(twinDecor) || len(odd) != len(g.toys.Twins.Odd) || len(odd) < 2 {
			t.Fatalf("semente %d: diferentes %v, esperava %v", seed, odd, g.toys.Twins.Odd)
		}
		for id, n := range odd {
			if n != 1 || !g.toys.Twins.Odd[id] {
				t.Fatalf("semente %d: %s tem %d diferenças", seed, id, n)
			}
		}
	}
}

func TestSocksPunishAWrongPair(t *testing.T) {
	g := newPlay(t, hotel, "checkout", 3, 1)
	g.solve(puzzleOrder, g.players[0])
	use(g, 1, "porta-servico")
	in := g.toys.Socks.In
	count := map[int]int{}
	for _, kind := range in {
		count[kind]++
	}
	for kind, n := range count {
		if n%2 != 0 {
			t.Fatalf("sobrou uma meia do tipo %d", kind)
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
	if !has(g, note("meia-sozinha")) {
		t.Fatal("fez par sozinho")
	}
	use(g, 2, other)
	if g.Handle(1, Action{Kind: "pair"}); g.player(1).panel != "" || len(g.toys.Socks.Paired) != 0 || !has(g, event("splash")) {
		t.Fatal("o par errado deveria espirrar água")
	}
}

func TestBoilerWhistles(t *testing.T) {
	g := newPlay(t, hotel, "checkout", 4, 1)
	if use(g, 1, "aquecedor-1"); len(g.toys.Boiler.Open) != 0 {
		t.Fatal("aqueceu antes da hora")
	}
	for _, z := range []string{puzzleOrder, puzzleTwins, puzzleSocks} {
		g.solve(z, g.players[0])
	}
	g.Drain()
	for id := range g.toys.Boiler.Weights {
		use(g, 2, id)
	}
	if !has(g, event("whistle")) {
		t.Fatal("abrir tudo deveria passar do limite")
	}
}

func TestSleepersGoBackToBed(t *testing.T) {
	g := newPlay(t, hotel, "casamento", 2, 1)
	g.killer.timer = 900
	use(g, 1, kindKeys)
	room := show(t, g, kindKeys).Nums[0]
	other := 101
	if room == other {
		other = 102
	}
	if use(g, 2, fmt.Sprintf("hospede-%d", other)); !has(g, event("wrong-room")) {
		t.Fatal("acordou a pessoa errada e ninguém reclamou")
	}
	ticks(g, g.toys.Wake.Left+0.2)
	if !has(g, event("snore")) || roomNumber(g.toys.Wake.Room) == room {
		t.Fatal("quem não foi acordado a tempo deveria dormir de novo")
	}
}

func TestPhotoNeedsThePose(t *testing.T) {
	g := newPlay(t, hotel, "neve", 4, 1)
	use(g, 1, kindCamera)
	if pose := show(t, g, kindCamera).Nums; len(pose) != 2+2*3 {
		t.Fatalf("quatro pessoas dão três na foto, e a pose foi %v", pose)
	}
	g.Handle(1, Action{Kind: "snap"})
	if g.toys.Photo.Shot != 0 || !has(g, func(_ int, e Event) bool { return e.Kind == "blurry" && e.Text == "0 de 3" }) {
		t.Fatal("a foto vazia valeu")
	}
}

// strike põe na pose só as primeiras pessoas da foto e bate.
func strike(g *Game, people int) {
	pose := slices.Clone(g.toys.Photo.Pose)
	for i := range people {
		p := g.player(2 + i)
		put(g, p.id, fmt.Sprintf("posicao-%d", pose[2*i]))
		p.yaw = heading(p.pos, g.objects[kindCamera].pos()) + []float64{0, math.Pi, math.Pi / 2, -math.Pi / 2}[pose[2*i+1]]
	}
	g.Handle(1, Action{Kind: "snap"})
}

func TestSaboteurCannotBlockThePhoto(t *testing.T) {
	g := newPlay(t, hotel, "neve", 4, 1)
	use(g, 1, kindCamera)
	if strike(g, 1); g.toys.Photo.Shot != 0 {
		t.Fatal("a foto valeu com duas pessoas fora da pose")
	}
	if strike(g, 2); g.toys.Photo.Shot != 1 {
		t.Fatal("uma pessoa só travou a foto")
	}

	g = newPlay(t, hotel, "neve", 3, 1)
	use(g, 1, kindCamera)
	if strike(g, 1); g.toys.Photo.Shot != 0 {
		t.Fatal("sem sabotador, a foto precisa de todos")
	}
}

func TestBillAddsUp(t *testing.T) {
	for seed := range uint64(60) {
		g := newPlay(t, hotel, "inspetor", 2+int(seed%5), seed)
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
					t.Fatalf("semente %d: %q não está na tabela", seed, part)
				}
				total += n * prices[name]
			}
		}
		if fmt.Sprint(total) != g.mystery.code {
			t.Fatalf("semente %d: os recibos somam %d, e o código é %s", seed, total, g.mystery.code)
		}
	}
}

// O que só uma pessoa pode ver nunca vai para a casa toda, em nenhum enredo.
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
						t.Fatalf("painel mandado para todos: %+v", o.Msg)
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
		if g.toys.Order.Room != "" { // a porta é pública; o que não pode sair é qual delas pediu
			secrets = slices.DeleteFunc(secrets, func(s string) bool { return s == g.toys.Order.Room })
		}
		for _, secret := range secrets {
			b, _ := json.Marshal(secret)
			if inside := strings.Trim(string(b), `"`); inside != "" && strings.Contains(sent.String(), inside) {
				t.Fatalf("vazou %q", secret)
			}
		}
		for _, field := range []string{"Weights", "Traits", "Pose", "Dish", "Odd"} {
			if strings.Contains(sent.String(), `"`+field+`"`) {
				t.Fatalf("vazou o campo %s", field)
			}
		}
	})
}

// Cada enredo volta do banco no meio da partida e ainda dá para terminar.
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
				t.Fatalf("%s não foi resolvido depois de voltar do banco", z.ID)
			}
			for door := range p.doors {
				use(g, 1, door)
			}
		}
	})
}
