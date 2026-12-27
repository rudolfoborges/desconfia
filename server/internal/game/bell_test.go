package game

import (
	"math"
	"slices"
	"testing"
)

// meet junta quatro pessoas ou mais na reunião do sino.
func meet(t *testing.T, people int) *Game {
	t.Helper()
	g := newTestGame(t, people)
	put(g, 1, kindBell)
	g.Handle(1, Action{Kind: "use", ID: kindBell})
	if !has(g, func(to int, o Open) bool { return to == 1 && o.Kind == kindBell }) || g.meeting.active() {
		t.Fatal("achar o sino deveria só perguntar")
	}
	g.Handle(1, Action{Kind: "gather"})
	if !g.meeting.active() {
		t.Fatal("a reunião não começou")
	}
	return g
}

func accuse(g *Game, votes map[int]int) {
	for from, to := range votes {
		g.Handle(from, Action{Kind: "accuse", Turn: to})
	}
}

func TestBellPlaces(t *testing.T) {
	g, seen := newTestGame(t, 4), map[Vec]bool{}
	for range 80 {
		bell := g.objects[kindBell]
		seen[bell.pos()] = true
		for _, o := range g.finds {
			if o.ID != kindBell && o.pos() == bell.pos() {
				t.Fatalf("o sino caiu em cima de %s", o.ID)
			}
		}
		g.finish(false)
		g.telling = 0
		g.Handle(1, Action{Kind: "again"})
	}
	if len(seen) < 6 {
		t.Fatalf("o sino só apareceu em %d lugares", len(seen))
	}
}

// Na roda, cada um cabe no seu lugar, vê o meio e não encosta em ninguém.
func TestCircleFitsEveryone(t *testing.T) {
	eachScenario(t, func(t *testing.T, s Scenario) {
		for people := MinPlayers; people <= MaxPlayers; people++ {
			for i := range people {
				at, next := s.circle.seat(i, people), s.circle.seat(i+1, people)
				if s.house.blocked(at, bodyWidth) || !s.house.sees(at, s.circle.At) || flat(at, next) < 1.2 {
					t.Errorf("%d pessoas: o lugar %d não serve: %v", people, i, at)
				}
			}
		}
	})
}

func TestMeetingBringsEveryone(t *testing.T) {
	g := newTestGame(t, 5)
	g.player(2).closet = "armario-5"
	g.player(3).pos = Vec{12, 12, 2}
	put(g, 1, kindBell)
	left := g.left
	g.Handle(1, Action{Kind: "gather"})
	for _, p := range g.players {
		if flat(p.pos, g.scenario.circle.At) > 2 || p.pos.F != 0 || !p.free() {
			t.Errorf("%d não foi para o hall: %v", p.id, p.pos)
		}
	}
	if _, ok := g.objects[kindBell]; ok || slices.ContainsFunc(g.finds, func(o Object) bool { return o.ID == kindBell }) {
		t.Fatal("o sino toca uma vez só")
	}
	at, timer := g.player(2).pos, g.killer.timer
	for range 30 {
		g.Tick(dt)
		g.Handle(2, Action{Kind: "move", X: at.X + 0.1, Z: at.Z, Yaw: 1})
	}
	if g.player(2).pos != at || g.player(2).yaw != 1 {
		t.Fatal("na reunião só dá para virar a cabeça")
	}
	if g.left != left || g.killer.timer != timer {
		t.Fatal("o relógio e o assassino deveriam esperar")
	}
}

func TestMostVotedGetsTheBell(t *testing.T) {
	g := meet(t, 5)
	accuse(g, map[int]int{1: 3, 2: 3, 4: 1, 5: 4})
	g.Handle(5, Action{Kind: "accuse", Turn: 5}) // em si mesmo não vale
	if s := g.State().Meeting; s == nil || len(s.Voted) != 4 {
		t.Fatalf("a tela deveria mostrar quem já votou: %+v", s)
	}
	g.Drain()
	runUntil(t, g, talkTime+1, func() bool { return !g.meeting.active() })
	var tally Tally
	for _, o := range g.Drain() {
		if m, ok := o.Msg.(Tally); ok {
			tally = m
		}
	}
	if tally.Who != 3 || len(tally.Votes) != 4 {
		t.Fatalf("contagem errada: %+v", tally)
	}
	for _, p := range g.players {
		if p.bell != (p.id == 3) {
			t.Errorf("%d com sino: %v", p.id, p.bell)
		}
	}
	if g.killer.timer < afterTalk || g.State().Meeting != nil {
		t.Fatal("a partida não voltou direito")
	}
}

func TestMeetingEndsWhenAllVoted(t *testing.T) {
	g := meet(t, 4)
	accuse(g, map[int]int{1: 2, 2: 1, 3: 1, 4: 2})
	runUntil(t, g, lastWords+0.2, func() bool { return !g.meeting.active() })
	for _, p := range g.players {
		if p.bell {
			t.Fatal("com empate, ninguém fica com o sino")
		}
	}
}

func TestSilentMeeting(t *testing.T) {
	g := meet(t, 4)
	g.Drain()
	runUntil(t, g, talkTime+1, func() bool { return !g.meeting.active() })
	if !has(g, func(_ int, v Tally) bool { return v.Who == 0 && len(v.Votes) == 0 }) {
		t.Fatal("sem voto nenhum, ninguém fica com o sino")
	}
}

func TestNoMeetingInTheDark(t *testing.T) {
	g := newTestGame(t, 4)
	put(g, 1, kindBell)
	g.killer.state = warning
	for _, a := range []Action{{Kind: "use", ID: kindBell}, {Kind: "gather"}} {
		if g.Handle(1, a); !has(g, func(_ int, n Note) bool { return n.ID == "sino-apagao" }) || g.meeting.active() {
			t.Fatalf("%s no apagão deveria só dar um aviso", a.Kind)
		}
	}
}

func TestChimeNeedsTheBell(t *testing.T) {
	for _, bell := range []bool{false, true} {
		g, p := chase(t)
		p.bell = bell
		if step(g, p, 1); (g.killer.listen > 0) != bell {
			t.Fatalf("com sino %v, ele parou para escutar: %v", bell, !bell)
		}
	}
	g, p := chase(t)
	g.killer.visits = sniffsPerPass
	if step(g, p, 1); g.killer.listen > 0 {
		t.Fatal("ele também se cansa do sino")
	}
}

// chase põe a pessoa do sino andando sem parar por um corredor, com o assassino por perto, e devolve quem ela é.
func chase(t *testing.T) (*Game, *player) {
	t.Helper()
	g := hunted(t, "sofa")
	p, k := g.player(1), &g.killer
	p.hide, p.pos, p.bell, p.walked = "", Vec{10, 11.5, 0}, true, 0.5
	k.pos, k.yaw, k.trip = Vec{2, 11.5, 0}, math.Pi/2, 0 // de costas para ela
	return g, p
}

func step(g *Game, p *player, x float64) {
	p.budget = 3
	g.Handle(p.id, Action{Kind: "move", X: p.pos.X + x, Z: p.pos.Z})
}

func TestKillerFollowsTheBell(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	home := k.pos
	step(g, p, 1)
	if k.listen == 0 || k.detour.active() || !has(g, func(to int, n Note) bool { return to == 1 && n.ID == "sino-ouviu" }) {
		t.Fatal("no primeiro toque, ele para e escuta, e a pessoa fica sabendo")
	}
	if step(g, p, 0.5); k.detour.active() {
		t.Fatal("ela precisa de um instante para congelar")
	}
	p.pos.X = 11
	k.listen = 1
	step(g, p, 1)
	first := k.path[k.nose]
	for range 2 {
		step(g, p, 1)
	}
	if flat(k.path[k.nose], p.pos) > 0.7 || flat(first, p.pos) < 1.5 {
		t.Fatalf("ele deveria mudar de direção a cada passo: vai para %v, e ela está em %v", k.path[k.nose], p.pos)
	}
	if k.visits != 1 || k.path[len(k.path)-1] != home {
		t.Fatalf("é uma perseguição só (%d), e ele volta para %v, não para %v", k.visits, home, k.path[len(k.path)-1])
	}
	runUntil(t, g, 10, func() bool { return p.closet != "" }) // parada no corredor, ela é vista
	if !has(g, event("caught")) {
		t.Fatal("quem está com o sino também é preso")
	}
}

func TestHidingSilencesTheBell(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	home, pass := k.pos, k.pass
	step(g, p, 1)
	k.listen = 1
	step(g, p, 1)
	p.back, p.hide, p.pos = p.pos, "bau", g.objects["bau"].pos()
	runUntil(t, g, 30, func() bool { return !k.detour.active() })
	if p.closet != "" || flat(k.pos, home) > 1 || k.pass != pass {
		t.Fatalf("escondida, ela escapa (armário %q), e ele volta para a rota (%v)", p.closet, k.pos)
	}
}

func TestFreezingFoolsTheKiller(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	step(g, p, 1)
	runUntil(t, g, listening+1, func() bool { return k.listen <= 0 })
	if k.detour.active() || p.closet != "" {
		t.Fatal("quem congela quando ele escuta não é seguido")
	}
}

func TestKillerGetsTiredOfTheBell(t *testing.T) {
	g, p := chase(t)
	k := &g.killer
	for i := range int(chaseTime+30) * 10 { // ela vai e volta sem parar, e ele nunca a vê
		p.grace = 1
		step(g, p, []float64{0.5, -0.5}[i/4%2])
		g.Tick(0.1)
		if !k.detour.active() && k.chased > 0 {
			break
		}
	}
	if k.detour.active() || k.chased < chaseTime-1 {
		t.Fatalf("depois de %v segundos ele deveria voltar para a rota", k.chased)
	}
}

func TestInnocentWithTheBellIsConsoled(t *testing.T) {
	g := newTestGame(t, 4)
	for _, p := range g.players {
		p.bell = true
		if want := map[bool]int{true: 0, false: 20}[p.id == g.saboteur]; g.score(p, true) != want {
			t.Errorf("%d fez %d pontos, quero %d", p.id, g.score(p, true), want)
		}
	}
}
