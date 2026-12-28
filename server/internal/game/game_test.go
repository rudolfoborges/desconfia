package game

import (
	"encoding/json"
	"fmt"
	"maps"
	"math/rand/v2"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
)

const dt = 1.0 / 15

func newTestGame(t *testing.T, players int) *Game {
	t.Helper()
	g := New(Default, mansion, rand.New(rand.NewPCG(1, 2)))
	for i := range players {
		if _, ok := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16)); !ok {
			t.Fatal("não entrou")
		}
	}
	g.Handle(1, Action{Kind: "start"})
	if g.Phase() != Playing {
		t.Fatal("partida não começou")
	}
	g.Drain()
	return g
}

// put leva a pessoa para perto do objeto sem andar.
func put(g *Game, id int, object string) { g.player(id).pos = g.objects[object].pos() }

// hide abre só um esconderijo, apaga as luzes e põe a pessoa nele.
func hide(g *Game, id int, object string) {
	g.killer.state, g.hides = warning, append(g.hides, object)
	put(g, id, object)
	g.Handle(id, Action{Kind: "use", ID: object})
}

// holdLever deixa uma pessoa na alavanca e a outra no relógio.
func holdLever(g *Game, holder, turner int) {
	put(g, holder, "alavanca")
	use(g, turner, "relogio")
	g.Handle(holder, Action{Kind: "use", ID: "alavanca"})
}

// solveClock acerta o relógio com as pessoas 1 e 2.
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

// truth é o voto que acerta tudo.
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
		t.Fatal("começou com uma pessoa só")
	}
}

func TestRoomLimitAndNames(t *testing.T) {
	g := newTestGame(t, MaxPlayers)
	if _, ok := g.Join("Zé", strings.Repeat("z", 16)); ok {
		t.Fatal("entrou gente demais")
	}
	if g.players[1].name != "Ana 2" {
		t.Fatalf("nome repetido: %q", g.players[1].name)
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

		// A pessoa 1 acha tudo que há para ler, e a 2 só ajuda.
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
			t.Fatalf("semente %d: %d livros com número fora da biblioteca, %d rabiscos no porão", seed, outside, cellar)
		}
		for _, z := range g.progress().Puzzles {
			if want := map[string]int{puzzleClock: 2, puzzleSafe: 4, puzzleChest: chestSize(people)}[z.ID]; z.Found != want || z.Total != want {
				t.Fatalf("semente %d: %s com %d de %d pistas, esperava %d", seed, z.ID, z.Found, z.Total, want)
			}
		}

		use := func(id int, object string) {
			put(g, id, object)
			g.Handle(id, Action{Kind: "use", ID: object})
		}
		use(1, "porta-porao")
		if g.done.open["porta-porao"] {
			t.Fatal("o porão abriu sem a chave")
		}
		solveClock(g)
		use(1, "porta-porao")
		use(2, "porta-sotao")
		if !g.done.open["porta-porao"] || g.done.open["porta-sotao"] {
			t.Fatal("só o porão deveria abrir com o relógio certo")
		}
		use(1, "cofre")
		g.Handle(1, Action{Kind: "code", Code: g.mystery.code})
		use(1, "quadro-adega")
		use(2, "quadro-caldeira")
		for !g.done.done[puzzleWires] {
			g.Handle(1+g.wires.step%2, Action{Kind: "pull", Turn: g.wires.order[g.wires.step]})
		}
		use(2, "porta-sotao")
		if !g.done.open["porta-sotao"] {
			t.Fatal("o sótão deveria abrir com a chave e a luz")
		}
		use(1, "arca")
		g.Handle(1, Action{Kind: "symbols", Code: symbolCode(g)})
		if g.Phase() != Playing || !g.file.voting {
			t.Fatalf("semente %d: a arca deveria liberar a resposta", seed)
		}
		for i := range people {
			g.Handle(1+i, Action{Kind: "vote", Code: truth(g)})
		}
		want := func(id, points int) int {
			if id == g.saboteur {
				return points - 50 // acertar o crime não conta para ele
			}
			return points
		}
		g.Tick(dt)
		if g.Phase() != Over || !g.result.Won || g.result.Solved != 4 {
			t.Fatalf("semente %d: a resposta certa não salvou a vítima: %+v", seed, g.result)
		}
		if r := g.ranking(true); r[0].Score != want(1, 450) || g.score(g.player(2), true) != want(2, 250) {
			t.Fatalf("pontos errados: %+v", r)
		}
	}
}

func TestClockNeedsTwoPeople(t *testing.T) {
	g := newTestGame(t, 2)
	use(g, 1, "relogio")
	g.Handle(1, Action{Kind: "turn", Turn: 60})
	if g.hands != 0 {
		t.Fatal("girou sem ninguém na alavanca")
	}
	if dist(g.objects["relogio"].pos(), g.objects["alavanca"].pos()) <= 2*reach {
		t.Fatal("uma pessoa sozinha alcança o relógio e a alavanca")
	}
	holdLever(g, 2, 1)
	g.Handle(1, Action{Kind: "turn", Turn: 60})
	if g.hands != 60 {
		t.Fatal("não girou com a alavanca segura")
	}
	g.Handle(2, Action{Kind: "release"})
	if g.hands != 0 {
		t.Fatal("soltar a alavanca deveria soltar os ponteiros")
	}
}

func TestWrongHourWakesCuckoo(t *testing.T) {
	g := newTestGame(t, 2)
	holdLever(g, 2, 1)
	g.hands = (g.mystery.hands + 5) % 720
	g.Handle(1, Action{Kind: "ring"})
	if g.Phase() != Playing || g.lever != 0 || !has(g, event("cuckoo")) {
		t.Fatal("o cuco deveria gritar e soltar a alavanca")
	}
	if g.player(1).open() != -20 {
		t.Fatal("quem errou deveria perder pontos")
	}
}

func TestWiresNeedTwoPeopleTalking(t *testing.T) {
	g := newTestGame(t, 2)
	if dist(g.objects["quadro-adega"].pos(), g.objects["quadro-caldeira"].pos()) <= 4*reach {
		t.Fatal("os quadros estão perto demais")
	}
	put(g, 1, "quadro-adega")
	g.Handle(1, Action{Kind: "use", ID: "quadro-adega"})
	g.Handle(1, Action{Kind: "pull", Turn: g.wires.order[0]})
	if g.wires.step != 0 {
		t.Fatal("uma pessoa sozinha puxou uma chave")
	}
	put(g, 2, "quadro-caldeira")
	g.Handle(2, Action{Kind: "use", ID: "quadro-caldeira"})

	// Só quem está no outro quadro sabe a chave da vez.
	views := map[int]Wires{}
	for _, o := range g.Drain() {
		if w, ok := o.Msg.(Wires); ok {
			if o.To == 0 {
				t.Fatal("a chave foi para a casa toda")
			}
			views[o.To] = w
		}
	}
	if v := views[1]; !v.Yours || v.Key != -1 || v.Alone {
		t.Fatalf("quem vai puxar não pode saber a chave: %+v", v)
	}
	if v := views[2]; v.Yours || v.Key != g.wires.order[0] {
		t.Fatalf("o outro quadro deveria mostrar a chave: %+v", v)
	}

	g.Handle(1, Action{Kind: "pull", Turn: g.wires.order[0]})
	g.Handle(2, Action{Kind: "pull", Turn: (g.wires.order[1] + 1) % wireKeys})
	if g.wires.step != 0 || !has(g, event("shock")) || g.player(2).shocks != 1 {
		t.Fatal("chave errada deveria dar choque e recomeçar")
	}
	g.Handle(1, Action{Kind: "pull", Turn: g.wires.order[0]})
	use(g, 2, "arca")
	g.Tick(dt)
	if g.wires.step != 0 || g.wires.at != [2]int{1, 0} {
		t.Fatal("quem se afasta deveria largar o quadro")
	}
}

func TestWrongSymbolsSneeze(t *testing.T) {
	g := newTestGame(t, 2)
	use(g, 1, "arca")
	code := []byte(symbolCode(g))
	code[0], code[1] = code[1], code[0]
	g.Handle(1, Action{Kind: "symbols", Code: string(code)})
	if g.Phase() != Playing || !has(g, event("sneeze")) {
		t.Fatal("a ordem errada deveria só fazer a arca espirrar")
	}
	for _, bad := range []string{"", "9999", "ação", "01234567890"} {
		g.Handle(1, Action{Kind: "symbols", Code: bad})
	}
	if g.Phase() != Playing {
		t.Fatal("abriu com uma resposta sem sentido")
	}
}

func TestNothingWorksThroughWalls(t *testing.T) {
	g := newTestGame(t, 2)
	p := g.player(1)
	p.pos = Vec{15.8, 19, 0} // na frente da porta do porão, que está fechada
	if !g.near(p, "porta-porao") {
		t.Fatal("deveria alcançar a porta")
	}
	p.pos = Vec{14.6, 10.8, 0} // no corredor, do outro lado da parede do quadro
	if g.near(p, "quadro") {
		t.Fatal("leu o quadro através da parede")
	}
	p.pos = Vec{5.1, 1, 1} // no andar de cima, bem em cima do relógio
	if g.near(p, "relogio") {
		t.Fatal("mexeu no relógio de outro andar")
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
			t.Fatalf("saiu de %v e parou em %v, não em %v", from, p.pos, to)
		}
	}
	climb(Vec{6.7, 1, 0}, Vec{12.6, 1, 1})
	climb(Vec{12.6, 1, 1}, Vec{6.7, 1, 0})

	// A porta trancada segura quem tenta passar.
	p.pos, p.budget = Vec{16.4, 19, 0}, 3
	g.Handle(1, Action{Kind: "move", X: 17.5, Z: 19})
	if p.pos.X != 16.4 {
		t.Fatal("atravessou a porta do porão")
	}
	g.done.open = map[string]bool{"porta-porao": true, "porta-sotao": true}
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
				t.Fatalf("papel errado para %d: %+v", o.To, r)
			}
		}
	}
	if g.saboteur == 0 || told != 4 {
		t.Fatalf("sabotador %d, %d papéis entregues", g.saboteur, told)
	}
	var sent strings.Builder
	solveClock(g)
	for range 3000 {
		g.Tick(dt)
		for _, o := range g.Drain() {
			if _, ok := o.Msg.(Role); ok {
				continue // já conferido acima
			}
			b, _ := json.Marshal(o.Msg)
			sent.Write(b)
		}
		b, _ := json.Marshal(g.State())
		sent.Write(b)
	}
	if strings.Contains(sent.String(), `"Saboteur":true`) {
		t.Fatal("o papel do sabotador saiu na mensagem errada")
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
		inside := strings.Trim(string(b), `"`) // com as aspas e as quebras de linha como saem na mensagem
		if strings.Contains(sent.String(), `"`+inside) || strings.Contains(sent.String(), inside+" ") {
			t.Fatalf("vazou %q", secret)
		}
	}
	// O conteúdo de um livro só vai para quem leu.
	id := g.finds[0].ID
	put(g, 2, id)
	g.Handle(2, Action{Kind: "use", ID: id})
	for _, o := range g.Drain() {
		if _, ok := o.Msg.(Read); ok && o.To != 2 {
			t.Fatal("a página foi para outra pessoa")
		}
		if n, ok := o.Msg.(Notebook); ok && o.To != 2 && len(n.Memos) > 0 {
			t.Fatal("a anotação foi para outra pessoa")
		}
	}
	if n := g.notebook(g.player(1)); len(n.Memos) > 0 {
		t.Fatal("a anotação foi para o caderno de outra pessoa")
	}
}

func TestMoveRejectsWallsAndTeleport(t *testing.T) {
	g := newTestGame(t, 2)
	p := g.player(1)
	p.pos, p.budget = Vec{11.4, 3.2, 0}, 3
	g.Handle(1, Action{Kind: "move", X: 12.6, Z: 3.2})
	if p.pos.X != 11.4 {
		t.Fatal("atravessou a parede")
	}
	p.pos, p.budget = Vec{6, 7.6, 0}, 0.3
	g.Handle(1, Action{Kind: "move", X: 6, Z: 9.4})
	if p.pos.Z != 7.6 {
		t.Fatal("teletransportou")
	}
	g.Handle(1, Action{Kind: "move", X: 6, Z: 7.8})
	if p.pos.Z != 7.8 {
		t.Fatal("recusou um passo normal")
	}
}

// eachScenario confere a mesma regra em todos os cenários, para um novo já nascer jogável.
func eachScenario(t *testing.T, check func(*testing.T, Scenario)) {
	for _, s := range Scenarios {
		t.Run(s.ID, func(t *testing.T) { check(t, s) })
	}
}

func TestScenarioChoice(t *testing.T) {
	for _, id := range []string{"", "lua"} {
		if _, ok := FindScenario(id); ok {
			t.Errorf("achou o cenário %q, que não existe", id)
		}
	}
	seen := map[string]bool{}
	for _, s := range Scenarios {
		if s.ID == "" || s.Name == "" || seen[s.ID] {
			t.Errorf("identificação ruim: %q, %q", s.ID, s.Name)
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
	t.Fatalf("não aconteceu em %.0f s", limit)
}

func TestFriendOpensCloset(t *testing.T) {
	g := newTestGame(t, 2)
	ana, bia := g.player(1), g.player(2)
	g.lock(ana)
	bia.pos = g.objects[ana.closet].pos()
	g.Handle(2, Action{Kind: "use", ID: ana.closet})
	if ana.closet != "" || bia.open() != 50 || ana.open() != -30 {
		t.Fatal("soltar não funcionou")
	}
}

func TestAllLockedOpensAndCostsTime(t *testing.T) {
	g := newTestGame(t, 2)
	runUntil(t, g, 150, func() bool { return g.killer.state == walking })
	before := g.left
	for range 45 { // ele pega um, comemora e pega o outro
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
		t.Fatal("os armários deveriam abrir na hora")
	}
	if lost := before - g.left; lost < 119 || lost > 124 {
		t.Fatalf("relógio perdeu %.1f s", lost)
	}
}

func TestMidnightLoses(t *testing.T) {
	g := newTestGame(t, 2)
	answer := g.mystery.answers[puzzleClock]
	runUntil(t, g, Default.Duration+1, func() bool { return g.Phase() == Over })
	if !has(g, func(_ int, e End) bool { return !e.Won && e.Solved == 0 && e.Total == 4 && e.Answer == answer }) {
		t.Fatal("meia-noite deveria perder")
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
		t.Fatal("o relógio deveria parar com uma pessoa só")
	}
	id, ok := g.Join("outro nome", strings.Repeat("b", 16))
	if !ok || id != 2 || bia.pos != (Vec{8, 6, 0}) || bia.name != "Ana 2" {
		t.Fatal("não voltou ao mesmo lugar")
	}
	g.Tick(dt)
	if g.left == left {
		t.Fatal("o relógio deveria voltar a andar")
	}
}

func TestPlayAgainResets(t *testing.T) {
	g := newTestGame(t, 2)
	code := g.mystery.code + symbolCode(g)
	g.player(1).caught = 3
	g.finish(false)
	replay(g)
	if g.Phase() != Playing || g.Round() != 2 || g.player(1).caught != 0 || g.left != Default.Duration {
		t.Fatal("a partida nova não começou limpa")
	}
	if code == g.mystery.code+symbolCode(g) {
		t.Fatal("o mistério se repetiu")
	}
}

func TestSpokenTime(t *testing.T) {
	for hands, want := range map[int]string{
		65: "era uma e cinco", 440: "eram sete e vinte", 460: "faltavam vinte para as oito",
		55: "faltavam cinco para a uma", 180: "eram três em ponto", 715: "faltavam cinco para as doze", 630: "eram dez e meia",
	} {
		if got := spokenTime(hands); got != want {
			t.Errorf("%d: %q, esperava %q", hands, got, want)
		}
	}
}

// gameIDs does what web/src/wire.ts does with each id: inside the game, all of them are in English.
func gameIDs(t *testing.T) func(string) string {
	raw, err := os.ReadFile("../../../web/src/wire-words.json")
	if err != nil {
		t.Fatal(err)
	}
	var words map[string]string
	if err := json.Unmarshal(raw, &words); err != nil {
		t.Fatal(err)
	}
	known := slices.SortedFunc(maps.Keys(words), func(a, b string) int { return len(b) - len(a) })
	each := regexp.MustCompile(`\b(` + strings.Join(known, "|") + `)\b`)
	return func(id string) string {
		return each.ReplaceAllStringFunc(id, func(word string) string { return words[word] })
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
	inEnglish := gameIDs(t)
	for kind, count := range map[string]int{"resmungo": mutterLines, "tombo": tripLines, "achei": caughtLines,
		"casca": peelLines, "ouvi": heardLines, "desiste": giveUpLines, "riu": laughLines, "guizo": bellLines, "seasick": seasickLines, "sheet": sheetLines, "majesty": majestyLines, "king": kingLines,
		"dica-wrong-island": wrongIslands, "pilot": planeReads} {
		for i := range count + 1 {
			_, ok := lines[inEnglish(fmt.Sprintf("%s-%d", kind, i))]
			if ok != (i < count) {
				t.Errorf("%s: o servidor conta %d falas, lines.json discorda na %d", kind, count, i)
			}
		}
	}
	need := func(where, id string) {
		if l := lines[inEnglish("dica-"+id)]; l.Text == "" || l.Voice == "" {
			t.Errorf("%s: a dica %q não está em lines.json", where, id)
		}
	}
	eachPlot(t, func(t *testing.T, scenario Scenario, s Plot) {
		for _, r := range scenario.routes {
			need(s.ID, "entrou-"+r.ID)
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
			need(s.ID, "resolvido-"+z.ID)
		}
	})
	for _, taste := range soups {
		need("soup.go", "sopa-"+taste)
	}
	// Toda dica do servidor e do navegador precisa de texto e voz.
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
			t.Errorf("%s: só achei %d dicas", file, len(found))
		}
		for _, m := range found {
			need(file, m[1])
		}
	}
}

func TestCountdownBeforeTheKiller(t *testing.T) {
	g := newTestGame(t, 2)
	if g.State().Coming != 0 {
		t.Fatal("a contagem começou antes do apagão")
	}
	last, seen := g.cfg.Warning+dt, 0
	for g.State().Killer == nil {
		g.Tick(dt)
		s := g.State()
		if s.Dark != (s.Coming > 0 || s.Killer != nil) || s.Coming > last {
			t.Fatalf("contagem em %v, depois de %v, com escuro %v", s.Coming, last, s.Dark)
		}
		if s.Coming > 0 {
			last = s.Coming
			seen++
		}
	}
	if want := int(g.cfg.Warning / dt); seen < want-2 || g.State().Coming != 0 {
		t.Fatalf("a contagem durou %d passos em vez de %d", seen, want)
	}
}
