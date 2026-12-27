package game

import "math"

// O caixão: pesado demais para uma pessoa. Duas seguram uma alça cada e andam juntas, sem se afastar,
// sem parede no meio e sem correr, até o lugar dele.

const (
	puzzleLoad = "caixao"

	loadGap    = 3.3 // o máximo entre as duas pessoas
	loadLeash  = 2.8 // quanto quem segura sozinho pode se afastar
	loadArrive = 1.7
	loadRun    = 0.6 // quanto treme por segundo, para cada pessoa correndo; com 1, cai
	loadCalm   = 0.5
)

type Load struct {
	On    bool // a partida tem um
	At    Vec
	Yaw   float64
	Shake float64
	Last  [2]int // as últimas duas pessoas que carregaram juntas
}

func (d *draw) load(at Object, label string) {
	d.toys.Load = Load{On: true, At: at.pos()}
	at.Y = 0.6
	d.thing(at, kindLoad, kindLoad, label)
}

func (g *Game) layLoad() {
	o := g.objects[kindLoad]
	o.F, o.X, o.Z = g.toys.Load.At.F, g.toys.Load.At.X, g.toys.Load.At.Z
	g.objects[kindLoad] = o
}

func (g *Game) haulers() []*player {
	var hands []*player
	for _, p := range g.players {
		if p.load {
			hands = append(hands, p)
		}
	}
	return hands
}

func (g *Game) grab(p *player) {
	hands := g.haulers()
	switch {
	case p.load:
		g.letGo("")
	case g.solvedNote(p, puzzleLoad):
	case p.busy():
		g.note(p, "maos-cheias", "")
	case len(hands) == 2:
		g.note(p, "caixao-cheio", "")
	case len(hands) == 1 && dist(hands[0].pos, p.pos) > loadGap:
		g.note(p, "caixao-longe", "")
	default:
		p.load = true
		g.all(Event{Kind: "grab", Who: p.id, Turn: len(hands) + 1})
		if len(hands) == 0 {
			g.note(p, "caixao-falta-um", "")
		}
	}
}

// letGo larga o caixão onde ele está. why é o que deu errado, ou vazio quando foi por vontade.
func (g *Game) letGo(why string) {
	hands := g.haulers()
	if len(hands) == 0 {
		return
	}
	for _, p := range hands {
		p.load = false
	}
	t := &g.toys.Load
	t.Shake = 0
	if why != "" && len(hands) == 2 {
		for _, p := range hands {
			p.mess++
		}
		g.all(Event{Kind: "thud", Who: hands[0].id, ID: why, F: t.At.F, X: t.At.X, Z: t.At.Z})
	}
}

func (g *Game) haul(dt float64) {
	hands := g.haulers()
	if len(hands) == 0 {
		return
	}
	t := &g.toys.Load
	for _, p := range hands {
		if !p.free() || p.fall {
			g.letGo("tombo")
			return
		}
	}
	a := hands[0]
	if len(hands) == 1 {
		if apart(a.pos, t.At) > loadLeash {
			g.letGo("")
		}
		return
	}
	b := hands[1]
	if apart(a.pos, b.pos) > loadGap || a.pos.F == b.pos.F && g.house.crosses(a.pos, b.pos, Box.wall) {
		g.letGo("longe")
		return
	}
	shake := -loadCalm
	if g.tilting() {
		shake = waveShake
	}
	for _, p := range hands {
		if p.run {
			shake = math.Max(0, shake) + loadRun
		}
	}
	if t.Shake = math.Max(0, t.Shake+shake*dt); t.Shake >= 1 {
		g.letGo("corrida")
		return
	}
	mid := g.house.settle(Vec{(a.pos.X + b.pos.X) / 2, (a.pos.Z + b.pos.Z) / 2, a.pos.F})
	pull := math.Min(1, dt*8) // escorrega até o meio dos dois, em vez de pular
	t.At = Vec{t.At.X + (mid.X-t.At.X)*pull, t.At.Z + (mid.Z-t.At.Z)*pull, mid.F}
	if flat(a.pos, b.pos) > 0.4 {
		t.Yaw = heading(a.pos, b.pos)
	}
	t.Last = [2]int{a.id, b.id}
	stand := g.objects[kindStand]
	if dist(t.At, stand.pos()) <= loadArrive {
		t.At, t.Yaw, t.Shake = stand.pos(), math.Pi/2, 0
		a.load, b.load = false, false
		g.layLoad()
		g.solve(puzzleLoad, a, b)
		return
	}
	g.layLoad()
}

// apart mede dois pontos perto um do outro mesmo quando a escada põe cada um em um andar.
func apart(a, b Vec) float64 {
	if d := a.F - b.F; d > 1 || d < -1 {
		return math.Inf(1)
	}
	return flat(a, b)
}
