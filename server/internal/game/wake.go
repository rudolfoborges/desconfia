package game

import (
	"math"
	"slices"
)

// O despertar: só quem está no quadro de chaves vê qual padrinho precisa acordar agora. Os outros correm para bater
// na porta certa antes de ele virar para o lado e dormir de novo.

const (
	puzzleWake = "despertar"
	wakePace   = 2.6 // metros por segundo que o tempo de cada chamada espera de quem corre
	wakeExtra  = 7.0 // segundos para ouvir, entender e sair do lugar
)

type Wake struct {
	Room  string // a porta da vez, ou vazio
	Left  float64
	Count int
	Need  int
}

func (d *draw) wake() { d.toys.Wake.Need = 3 + d.people/2 }

func (g *Game) useKeys(p *player) {
	if !g.solvedNote(p, puzzleWake) && g.sit(p, kindKeys) {
		g.to(p.id, Open{Kind: kindKeys})
		if g.toys.Wake.Room == "" {
			g.nextCall()
		}
		g.showCall()
	}
}

func (g *Game) nextCall() {
	t := &g.toys.Wake
	var doors []Object
	for _, o := range g.house.Objects {
		if o.Kind == kindGuest && o.ID != t.Room {
			doors = append(doors, o)
		}
	}
	door := pick(g.rng, doors)
	far, best := g.walks.from(door.pos()), math.Inf(1)
	for _, p := range g.players {
		if p.free() && p.panel != kindKeys {
			best = math.Min(best, to(far, p.pos))
		}
	}
	if math.IsInf(best, 1) {
		best = 40
	}
	t.Room, t.Left = door.ID, wakeExtra+best/wakePace
}

func (g *Game) showCall() {
	t := &g.toys.Wake
	if p := g.at(kindKeys); p != nil {
		g.to(p.id, Show{Kind: kindKeys, Nums: []int{roomNumber(t.Room), int(math.Ceil(t.Left)), t.Count, t.Need}})
	}
}

func (g *Game) waitCall(dt float64) {
	t := &g.toys.Wake
	if t.Room == "" || g.done.done[puzzleWake] {
		return
	}
	if t.Left -= dt; t.Left > 0 {
		return
	}
	t.Count = max(0, t.Count-1)
	g.all(Event{Kind: "snore", ID: t.Room})
	g.nextCall()
	g.showCall()
	g.all(g.progress())
}

func (g *Game) wakeUp(p *player, id string) {
	t := &g.toys.Wake
	switch {
	case g.at(kindKeys) == nil:
		g.all(Event{Kind: "knock", Who: p.id, ID: id})
		g.note(p, "despertar-sem-quadro", "")
		return
	case id != t.Room:
		p.mess++
		g.all(Event{Kind: "wrong-room", Who: p.id, ID: id})
		return
	}
	t.Count++
	p.knows[puzzleWake] = true
	g.all(Event{Kind: "awake", Who: p.id, ID: id})
	if t.Count < t.Need {
		g.nextCall()
		g.showCall()
		g.news()
		return
	}
	reader := g.at(kindKeys)
	reader.panel = ""
	t.Room = ""
	actors := []*player{p}
	if !slices.Contains(actors, reader) {
		actors = append(actors, reader)
	}
	g.solve(puzzleWake, actors...)
}
