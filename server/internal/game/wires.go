package game

// A luz do porão: dois quadros longe um do outro. Cada um mostra a chave que o outro precisa puxar,
// então os dois lados têm que falar.

const (
	puzzleWires = "luz"
	wireKeys    = 4 // chaves em cada quadro
	wireSteps   = 6
)

type wires struct {
	at    [2]int // quem está em cada quadro
	order []int  // a chave de cada passo; os passos alternam de quadro
	step  int
}

func (g *Game) shuffleWires() {
	w := &g.wires
	w.step, w.order = 0, make([]int, wireSteps)
	for i := range w.order {
		w.order[i] = g.rng.IntN(wireKeys)
	}
}

// panelOf diz qual quadro o objeto é.
func (g *Game) panelOf(id string) int {
	side := 0
	for _, o := range g.plot.Objects {
		if o.Kind != kindPanel {
			continue
		}
		if o.ID == id {
			return side
		}
		side++
	}
	return -1
}

func (g *Game) usePanel(p *player, id string) {
	side := g.panelOf(id)
	switch w := &g.wires; {
	case g.done.done[puzzleWires]:
		g.note(p, "luz-ligada", "")
	case w.at[side] != 0 && w.at[side] != p.id:
		g.note(p, "quadro-ocupado", g.player(w.at[side]).name)
	default:
		w.at[side], p.panel = p.id, id
		g.to(p.id, Open{Kind: kindPanel})
		g.showWires()
	}
}

// showWires conta a cada quadro só o que ele pode saber.
func (g *Game) showWires() {
	w := &g.wires
	for side, id := range w.at {
		if id == 0 {
			continue
		}
		v := Wires{Step: w.step, Total: wireSteps, Alone: w.at[1-side] == 0, Yours: w.step%2 == side, Key: -1}
		if !v.Alone && !v.Yours {
			v.Key = w.order[w.step]
		}
		g.to(id, v)
	}
}

func (g *Game) pull(p *player, key int) {
	w := &g.wires
	side := g.panelOf(p.panel)
	if side < 0 || w.at[side] != p.id || !p.free() || w.at[1-side] == 0 {
		return
	}
	if w.step%2 != side || key != w.order[w.step] {
		p.shocks++
		g.shuffleWires()
		g.all(Event{Kind: "shock", Who: p.id})
		g.showWires()
		return
	}
	w.step++
	g.all(Event{Kind: "switch", Who: p.id})
	if w.step < wireSteps {
		g.showWires()
		return
	}
	other := g.player(w.at[1-side])
	p.panel, other.panel, w.at = "", "", [2]int{}
	g.solve(puzzleWires, p, other)
}

// leavePanel tira a pessoa do quadro ou do gramofone. Sem os dois quadros, a sequência recomeça.
func (g *Game) leavePanel(p *player) {
	if p.panel == "" {
		return
	}
	if p.panel == kindDisc {
		p.panel = ""
		g.stopDisc()
		return
	}
	side := g.panelOf(p.panel)
	if side < 0 {
		kind := g.objects[p.panel].Kind
		p.panel = ""
		g.leaveToy(kind, p.id)
		return
	}
	if g.wires.at[side] == p.id {
		g.wires.at[side] = 0
	}
	p.panel = ""
	g.shuffleWires()
	g.showWires()
}
