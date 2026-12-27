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
	if g.plot.ID != "jantar" {
		t.Fatalf("começou %q", g.plot.ID)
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

// playTune faz a pessoa key repetir no piano o que a pessoa crank escuta.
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
	use(g, 1, "porta-porao")
	use(g, 1, "porta-sotao")
	g.Drain()
}

func TestDinnerIsWinnable(t *testing.T) {
	for seed := range uint64(200) {
		people := 2 + int(seed%5)
		g := newDinner(t, people, seed)

		for _, id := range []string{"porta-porao", "porta-sotao"} {
			if use(g, 1, id); g.done.open[id] {
				t.Fatalf("a %s abriu sem enigma", id)
			}
		}
		// A pessoa 1 lê tudo, e a 2 só ajuda.
		for _, o := range g.finds {
			if o.Kind == kindLetter {
				use(g, 1, o.ID)
			}
		}
		for _, z := range g.progress().Puzzles {
			if z.Found != z.Total || (z.Total > 0) != (z.ID == puzzleSeats || z.ID == puzzleStew) {
				t.Fatalf("semente %d: %s com %d de %d pistas", seed, z.ID, z.Found, z.Total)
			}
		}
		use(g, 1, kindSeats)
		g.Handle(1, Action{Kind: "seats", Code: seatCode(g)})
		use(g, 1, "porta-porao")
		playTune(g, 1, 2)
		use(g, 2, "porta-sotao")
		if len(g.progress().Doors) != 2 {
			t.Fatalf("semente %d: portas abertas: %v", seed, g.progress().Doors)
		}
		use(g, 1, kindTray)
		put(g, 2, kindTable)
		use(g, 1, kindTable)
		for i, id := range g.mystery.recipe {
			if g.file.voting {
				t.Fatal("a sopa acabou antes da hora")
			}
			use(g, 1+i%2, id)
			use(g, 1+i%2, "caldeirao")
		}
		if !g.file.voting {
			t.Fatalf("semente %d: a sopa deveria liberar a resposta", seed)
		}
		if use(g, 2, "caldeirao"); !has(g, func(to int, o Open) bool { return to == 2 && o.Kind == "carta" }) {
			t.Fatal("a carta deveria estar no caldeirão")
		}
		for i := range people {
			g.Handle(1+i, Action{Kind: "vote", Code: truth(g)})
		}
		g.Tick(dt)
		if g.Phase() != Over || !g.result.Won || g.result.Solved != 4 {
			t.Fatalf("semente %d: a resposta certa não salvou a vítima: %+v", seed, g.result)
		}
		for i, want := range []int{450, 450} { // os dois ajudaram em todos: a mesa é a única que só a 1 resolveu
			p := g.player(i + 1)
			if i == 1 {
				want -= 100
			}
			if p.id == g.saboteur {
				want -= 50
			}
			if got := g.score(p, true); got != want {
				t.Fatalf("semente %d: a pessoa %d fez %d pontos, esperava %d", seed, p.id, got, want)
			}
		}
	}
}

// As fofocas deixam uma ordem só, nenhuma sobra, e há de 3 a uma por convidado.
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
				t.Fatalf("%d convidados, semente %d: sobraram %d ordens com %v", n, seed, len(left), list)
			}
			if len(list) < 3 || len(list) > n {
				t.Fatalf("%d fofocas para %d convidados", len(list), n)
			}
			for i, f := range list {
				kinds[f.kind] = true
				if len(agree(all, slices.Delete(slices.Clone(list), i, i+1))) == 1 {
					t.Fatalf("%d convidados, semente %d: %v sobra", n, seed, f)
				}
			}
		}
	}
	for kind, lines := range gossipLines {
		if !kinds[kind] {
			t.Errorf("a fofoca %q nunca sai", kind)
		}
		for _, line := range lines {
			if text := fill4(line, "o bispo", "a sogra"); strings.Contains(text, "%") || !strings.Contains(strings.ToLower(text), "o bispo") {
				t.Errorf("fofoca torta: %s", text)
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
		t.Fatal("a ordem errada deveria acabar em briga")
	}
}

func TestOrchestraNeedsTwoPeople(t *testing.T) {
	g := newDinner(t, 3, 1)
	if dist(g.objects[kindDisc].pos(), g.objects[kindPiano].pos()) <= 4*reach {
		t.Fatal("o disco e o piano estão perto demais")
	}
	use(g, 1, kindDisc)
	for _, o := range g.Drain() {
		if _, ok := o.Msg.(Tune); ok && o.To != 1 {
			t.Fatal("a música foi para quem não gira a manivela")
		}
	}
	if use(g, 2, kindDisc); g.band.crank != 1 || !has(g, func(to int, m Tune) bool { return to == 2 && len(m.Notes) == len(g.band.tune) }) {
		t.Fatal("quem chega depois deveria só ouvir")
	}
	g.Handle(2, Action{Kind: "leave"})
	use(g, 2, kindPiano)
	if g.Handle(2, Action{Kind: "use", ID: kindPiano}); g.player(2).panel != "" || !has(g, note("espiou")) {
		t.Fatal("quem espiou o disco abriu o piano")
	}
	g.Handle(1, Action{Kind: "leave"})
	use(g, 1, kindDisc)
	if g.State().Disc != 1 {
		t.Fatal("ninguém viu o disco girar")
	}

	// Errar no meio não estraga: valem as últimas teclas.
	use(g, 2, kindPiano)
	wrong := slices.Index(g.mystery.keys, (g.band.tune[0]+1)%len(beasts))
	g.Handle(2, Action{Kind: "key", Turn: wrong})
	if !has(g, func(_ int, e Event) bool { return e.Kind == "key" && e.ID == beasts[(g.band.tune[0]+1)%len(beasts)] }) {
		t.Fatal("a casa não ouviu a tecla")
	}
	tune := slices.Clone(g.band.tune)
	for _, n := range tune[:len(tune)-1] {
		g.Handle(2, Action{Kind: "key", Turn: slices.Index(g.mystery.keys, n)})
	}

	// Quem solta a manivela perde a música, mesmo faltando uma tecla.
	use(g, 1, kindPiano)
	g.Tick(dt)
	if g.band.crank != 0 || g.player(1).panel != "" {
		t.Fatal("quem se afasta deveria largar a manivela")
	}
	g.Handle(1, Action{Kind: "key", Turn: slices.Index(g.mystery.keys, tune[len(tune)-1])})
	if g.done.done[puzzleBand] {
		t.Fatal("o piano tocou sem ninguém no disco")
	}
	playTune(g, 3, 2)
	if !g.done.done[puzzleBand] || g.player(3).solved != 1 || g.player(2).solved != 1 || g.player(1).solved != 0 {
		t.Fatal("a dupla deveria tocar a música e ganhar os pontos")
	}
}

// walkTray leva a bandeja em linha reta por alguns metros e diz se chegou inteira.
func walkTray(g *Game, p *player, metres float64, run bool) bool {
	step := 2.5 * dt
	if run {
		step = 4 * dt
	}
	dir := 1.0
	for d := 0.0; d < metres; d += step {
		g.Tick(dt)
		if p.pos.Z > 18 || p.pos.Z < 14.5 { // vai e volta na sala de jantar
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
			t.Fatal("não pegou a bandeja")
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
		t.Fatalf("andar 6 metros deveria só balançar: %.2f", p.sway)
	}
	was := p.sway
	for range 30 {
		g.Tick(dt)
	}
	if p.sway >= was/2 {
		t.Fatalf("parar deveria acalmar as taças: de %.2f para %.2f", was, p.sway)
	}
	if walkTray(g, p, 14, false) {
		t.Fatal("andar 14 metros sem parar e sem ajuda deveria derrubar")
	}
	if crash := has(g, event("crash")); p.broken != 1 || !crash || p.score() != 190 { // 200 dos enigmas que abriram as portas
		t.Fatalf("a louça quebrada não contou: %d vezes, evento %v, %d pontos", p.broken, crash, p.score())
	}
	if g, p = carry(true); !walkTray(g, p, 14, false) {
		t.Fatal("com alguém do lado deveria dar para andar 14 metros")
	}
	if g, p = carry(false); walkTray(g, p, 4, true) {
		t.Fatal("correr deveria derrubar")
	}

	// Quem se esconde, é pego ou cai deixa a bandeja.
	g, p = carry(false)
	g.lock(p)
	if p.holding || p.broken != 1 {
		t.Fatal("foi preso com a bandeja na mão")
	}
	g, p = carry(false)
	g.Leave(1)
	if use(g, 2, kindTray); p.holding || !g.player(2).holding {
		t.Fatal("quem saiu ficou com a única bandeja")
	}
	if use(g, 3, kindTray); g.player(3).holding {
		t.Fatal("duas bandejas ao mesmo tempo")
	}
}

func TestIngredientsTravelOneAtATime(t *testing.T) {
	g := newDinner(t, 3, 1)
	openDoors(g)
	first, second := g.mystery.recipe[0], g.mystery.recipe[1]
	home := g.objects[first].pos()
	use(g, 1, first)
	if g.player(1).item != first || g.State().Players[0].Item != first {
		t.Fatal("não pegou o ingrediente")
	}
	if _, still := g.objects[first]; still {
		t.Fatal("o ingrediente ficou em dois lugares")
	}
	use(g, 1, second)
	if at := g.objects[first]; g.player(1).item != second || dist(at.pos(), g.player(1).pos) > 0.1 {
		t.Fatalf("trocar deveria largar o primeiro ali: %+v", at)
	}
	if n := len(g.progress().Strewn); n != 1 {
		t.Fatalf("%d ingredientes fora do lugar", n)
	}

	// A sopa só começa com a orquestra e o brinde prontos.
	use(g, 1, "caldeirao")
	if len(g.stew.pot) != 0 || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "sopa-cedo" }) {
		t.Fatal("cozinhou antes da hora")
	}
	g.solve(puzzleToast, g.players[0])
	g.Drain()

	// O errado volta para o lugar, e quem jogou prova a sopa.
	use(g, 1, "caldeirao")
	if len(g.stew.pot) != 0 || g.player(1).item != "" || g.player(1).taste == "" || !has(g, event("burp")) {
		t.Fatal("o caldeirão deveria cuspir o ingrediente errado")
	}
	if _, back := g.objects[second]; !back || g.player(1).burps != 1 {
		t.Fatal("o ingrediente errado sumiu")
	}

	// Ao ir embora, o assassino arruma a casa.
	g.killer.state = walking
	g.endPass()
	if at := g.objects[first].pos(); at != home || len(g.stew.strewn) != 0 || !has(g, event("tidy")) {
		t.Fatalf("o ingrediente deveria voltar para %v, e está em %v", home, at)
	}

	// Quem é pego deixa o ingrediente no caminho.
	use(g, 2, first)
	g.lock(g.player(2))
	if _, there := g.objects[first]; g.player(2).item != "" || !there {
		t.Fatal("foi preso com o ingrediente na mão")
	}
	use(g, 1, first)
	use(g, 1, "caldeirao")
	if !slices.Equal(g.progress().Pot, []string{first}) || !has(g, event("plop")) {
		t.Fatal("o ingrediente certo deveria ficar no caldeirão")
	}
	g.setHouse()
	if _, there := g.objects[first]; there {
		t.Fatal("o que está na sopa voltou para a casa")
	}
}

// Dos ingredientes certos, um está no porão e outro no sótão, e o lugar não entrega quais valem.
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
			t.Fatalf("semente %d: %v, certos por andar %v, errados %v", seed, ids, good, bad)
		}
	}
}

func TestBusyHands(t *testing.T) {
	g := newDinner(t, 2, 1)
	openDoors(g)
	item := g.mystery.recipe[0]
	busy := func(to int, n Note) bool { return to == 1 && n.ID == "maos-cheias" }
	use(g, 1, "fruteira-jantar")
	if use(g, 1, item); g.player(1).item != "" || !has(g, busy) {
		t.Fatal("pegou o ingrediente com a casca na mão")
	}
	g.Handle(1, Action{Kind: "drop"})
	use(g, 1, item)
	if use(g, 1, "fruteira-jantar"); g.player(1).peel || !has(g, busy) {
		t.Fatal("pegou a banana com o ingrediente na mão")
	}
	if use(g, 1, kindTray); g.player(1).holding || !has(g, busy) {
		t.Fatal("pegou a bandeja com o ingrediente na mão")
	}
	g.Handle(1, Action{Kind: "drop"})
	if g.player(1).item != "" {
		t.Fatal("não largou")
	}
	use(g, 1, kindTray)
	if use(g, 1, kindPiano); !has(g, busy) {
		t.Fatal("tocou piano segurando a bandeja")
	}
}

func TestDinnerSurvivesTheDatabase(t *testing.T) {
	g := newDinner(t, 2, 1)
	openDoors(g)
	g.solve(puzzleToast, g.players[0])
	first, second := g.mystery.recipe[0], g.mystery.recipe[1]
	use(g, 1, first)
	use(g, 1, "caldeirao")
	use(g, 2, second)
	r, err := Restore(g.cfg, g.Save(), rand.New(rand.NewPCG(9, 9)))
	if err != nil {
		t.Fatal(err)
	}
	// Ninguém está ligado logo depois de voltar, então o que estava na mão cai aos pés da pessoa.
	_, pot := r.objects[first]
	if at := r.objects[second]; r.plot.ID != "jantar" || pot || at.pos() != g.player(2).pos {
		t.Fatalf("o jantar voltou diferente do banco: %+v", at)
	}
}

func TestDinnerKeepsItsSecrets(t *testing.T) {
	g := newDinner(t, 4, 3)
	var sent strings.Builder
	spread := func() {
		for _, o := range g.Drain() {
			switch o.Msg.(type) {
			case Role, Tune:
				continue // conferidos à parte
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
			t.Fatalf("vazou %q", secret)
		}
	}
}
