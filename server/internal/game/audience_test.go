package game

import (
	"slices"
	"testing"
)

func leave(g *Game, id int) { g.Handle(id, Action{Kind: "leave"}) }

// Quem chega primeiro mexe. Todos os outros assistem, sem limite.
func TestEveryoneCanWatch(t *testing.T) {
	g := newPlay(t, mansion, "sessao", 6, 1)
	use(g, 1, kindBall)
	for id := 2; id <= 5; id++ {
		use(g, id, kindBall)
		if !has(g, func(to int, o Open) bool { return to == id && o.By == 1 && len(o.Names) == ghostCount }) {
			t.Fatalf("%d não abriu a bola para assistir", id)
		}
	}
	use(g, 6, kindAlbum)
	g.Drain()
	g.Handle(3, Action{Kind: "ask", Turn: 1})
	if len(g.Drain()) != 0 {
		t.Fatal("quem assiste fez uma pergunta")
	}
	g.Handle(1, Action{Kind: "ask", Turn: 1})
	var answers, moods []int
	for _, o := range g.Drain() {
		if s, ok := o.Msg.(Show); ok && s.Kind == "resposta" {
			answers = append(answers, o.To)
		} else if ok {
			moods = append(moods, o.To)
		}
	}
	if !slices.Equal(answers, []int{1, 2, 3, 4, 5}) || !slices.Equal(moods, []int{6}) {
		t.Fatalf("a resposta foi para %v, e o álbum falou com %v", answers, moods)
	}
	g.Handle(1, Action{Kind: "accuse-ghost", Turn: g.toys.Ghost.Who})
	for _, p := range g.players {
		if p.panel != "" || p.watch != "" {
			t.Fatalf("%d ficou preso no painel", p.id)
		}
	}
}

func TestAudienceSeesTheDraft(t *testing.T) {
	g := newTestGame(t, 4)
	use(g, 1, kindSafe)
	use(g, 2, kindSafe)
	g.Drain()
	g.Handle(1, Action{Kind: "draft", Code: "12"})
	for _, o := range g.Drain() {
		if d, ok := o.Msg.(Draft); !ok || o.To != 2 || d.Code != "12" {
			t.Fatalf("o rascunho saiu errado: %+v", o)
		}
	}
	use(g, 3, kindSafe)
	if !has(g, func(to int, d Draft) bool { return to == 3 && d.Code == "12" }) {
		t.Fatal("quem chegou depois não viu o que já estava digitado")
	}
	for _, bad := range []string{"<b>oi</b>", "123456789012345678901234567890123456789012"} {
		g.Handle(1, Action{Kind: "draft", Code: bad})
	}
	g.Handle(2, Action{Kind: "draft", Code: "9"})
	g.Handle(4, Action{Kind: "draft", Code: "9"})
	if g.player(1).draft != "12" || len(g.Drain()) != 0 {
		t.Fatal("passou um rascunho que não podia")
	}
}

func TestTurnGoesToTheAudience(t *testing.T) {
	g := newTestGame(t, 4)
	for id := 1; id <= 3; id++ {
		use(g, id, kindSafe)
	}
	g.Handle(1, Action{Kind: "draft", Code: "12"})
	g.Drain()
	leave(g, 1)
	next, told := false, false
	for _, o := range g.Drain() {
		switch m := o.Msg.(type) {
		case Open:
			next = o.To == 2 && m.Next && m.By == 0
		case Audience:
			told = told || o.To == 3 && m.By == 2 && slices.Equal(m.Who, []int{3})
		}
	}
	if !next || !told || g.player(2).panel != kindSafe || g.player(2).draft != "12" || g.player(3).watch != kindSafe {
		t.Fatal("a vez deveria passar para a plateia, com o que já estava digitado")
	}
	g.player(3).pos = g.scenario.spawns[0]
	if g.Tick(dt); g.player(3).watch != "" || !has(g, func(to int, a Audience) bool { return to == 3 && a.By == 0 }) {
		t.Fatal("quem se afasta deveria parar de assistir")
	}
	use(g, 3, kindSafe)
	g.Leave(2)
	if g.player(3).panel != kindSafe {
		t.Fatal("a vez deveria passar quando a pessoa cai")
	}
	use(g, 1, kindSafe)
	put(g, 4, kindBell)
	g.Handle(4, Action{Kind: "gather"})
	for _, p := range g.players {
		if p.panel != "" || p.watch != "" {
			t.Fatal("a reunião deveria tirar todo mundo dos painéis")
		}
	}
}

// Quem para de mexer não trava o enigma, seja distraído ou sabotador.
func TestIdleSeatCanBeTaken(t *testing.T) {
	g := newTestGame(t, 3)
	use(g, 1, kindSafe)
	use(g, 2, kindSafe)
	if g.Handle(2, Action{Kind: "take"}); g.player(1).panel != kindSafe {
		t.Fatal("tomou a vez de quem estava mexendo")
	}
	ticks(g, idleSeat+1)
	if !has(g, func(to int, a Audience) bool { return to == 2 && a.Idle }) {
		t.Fatal("a plateia não soube que dava para pegar a vez")
	}
	if g.Handle(2, Action{Kind: "take"}); g.player(2).panel != kindSafe || g.player(1).watch != kindSafe {
		t.Fatal("a vez não trocou")
	}
	if !has(g, func(to int, o Open) bool { return to == 1 && o.By == 2 }) {
		t.Fatal("quem perdeu a vez deveria continuar assistindo")
	}

	// Onde a resposta aparece, ler sem mexer é o normal: ninguém perde a vez.
	g = newPlay(t, mansion, "testamento", 3, 1)
	use(g, 1, kindLocket)
	use(g, 2, kindLocket)
	ticks(g, idleSeat+1)
	if g.Handle(2, Action{Kind: "take"}); g.player(1).panel != kindLocket {
		t.Fatal("tomou o medalhão de quem estava descrevendo")
	}
}

// Quem viu a resposta não pode executar, até ela mudar.
func TestPeekingDoesNotSolve(t *testing.T) {
	g := newPlay(t, mansion, "testamento", 3, 1)
	use(g, 1, kindLocket)
	use(g, 2, kindLocket)
	face := show(t, g, kindLocket).Nums
	leave(g, 2)
	use(g, 2, kindEasel)
	if g.player(2).panel != "" || !has(g, note("espiou")) {
		t.Fatal("quem espiou o medalhão abriu o cavalete")
	}
	if g.Handle(2, Action{Kind: "face", Code: digits(face)}); g.done.done[puzzleFace] {
		t.Fatal("quem espiou montou o retrato")
	}
	use(g, 3, kindEasel)
	if use(g, 2, kindEasel); g.player(2).watch != kindEasel {
		t.Fatal("quem espiou ainda pode olhar o cavalete de outra pessoa")
	}
	leave(g, 3)
	if g.player(2).panel != "" || g.player(2).watch != "" {
		t.Fatal("a vez do cavalete não pode cair com quem espiou")
	}
	leave(g, 1)
	use(g, 1, kindLocket)
	if use(g, 2, kindEasel); g.player(2).panel != kindEasel {
		t.Fatal("com outro rosto, quem espiou deveria poder montar")
	}
	g.Drain()
	g.Handle(2, Action{Kind: "face", Code: digits(g.toys.Portrait.Face)})
	if !g.done.done[puzzleFace] {
		t.Fatal("o retrato certo não valeu")
	}
}

func TestPeekingDoesNotDance(t *testing.T) {
	g := newPlay(t, mansion, "sessao", 2, 1)
	use(g, 1, kindSteps)
	use(g, 2, kindSteps)
	leave(g, 2)
	g.Drain()
	dance := func() {
		put(g, 2, kindTile+"-"+digits(g.toys.Dance.Steps[g.toys.Dance.Step:][:1]))
		ticks(g, danceStay+0.3)
	}
	if dance(); g.toys.Dance.Step != 0 || !has(g, note("espiou")) {
		t.Fatal("quem espiou o livro dançou")
	}
	leave(g, 1)
	use(g, 1, kindSteps)
	if dance(); g.toys.Dance.Step != 1 {
		t.Fatal("com outros passos, a dança deveria valer")
	}
}

// O que aparece em um painel só vai para quem mexe e para a plateia dele.
func TestPanelsStayWithTheirAudience(t *testing.T) {
	for _, c := range []struct {
		scenario Scenario
		plot     string
		kinds    []string
	}{
		{mansion, "crime", []string{kindSafe, kindClock}},
		{mansion, "testamento", []string{kindLocket, kindEasel}},
		{mansion, "sessao", []string{kindBall, kindAlbum, kindSteps}},
	} {
		for _, kind := range c.kinds {
			g := newPlay(t, c.scenario, c.plot, 4, 1)
			use(g, 1, kind)
			use(g, 2, kind)
			g.Drain()
			use(g, 1, kind)
			g.Handle(1, Action{Kind: "draft", Code: "12"})
			g.Handle(1, Action{Kind: "leave"})
			for _, o := range g.Drain() {
				switch o.Msg.(type) {
				case Open, Show, Draft, Audience:
					if o.To != 1 && o.To != 2 {
						t.Fatalf("%s: quem não está no painel recebeu %T (para %d)", kind, o.Msg, o.To)
					}
				}
			}
		}
	}
}

// A resposta certa só vale na mão de quem está com a vez.
func TestOnlyTheOperatorAnswers(t *testing.T) {
	g := newTestGame(t, 3)
	use(g, 1, kindSafe)
	use(g, 2, kindSafe)
	put(g, 3, kindSafe)
	for _, id := range []int{2, 3} {
		if g.Handle(id, Action{Kind: "code", Code: g.mystery.code}); g.done.done[puzzleSafe] {
			t.Fatalf("%d abriu o cofre sem estar com a vez", id)
		}
	}
	if g.Handle(1, Action{Kind: "code", Code: g.mystery.code}); !g.done.done[puzzleSafe] {
		t.Fatal("quem estava com a vez não abriu o cofre")
	}
}
