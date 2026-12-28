package game

// The cellar lights: two fuse boxes far from each other. Each one shows the switch that the other has to pull,
// so both sides have to talk.

const (
	puzzleWires = "light"
	wireKeys    = 4 // switches on each box
	wireSteps   = 6
)

type wires struct {
	at    [2]int // who is at each box
	order []int  // the switch of each step; the steps alternate between the boxes
	step  int
}

func (g *Game) shuffleWires() {
	w := &g.wires
	w.step, w.order = 0, make([]int, wireSteps)
	for i := range w.order {
		w.order[i] = g.rng.IntN(wireKeys)
	}
}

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
	if g.done.done[puzzleWires] {
		g.note(p, "light-on", "")
		return
	}
	g.open(p, id, Open{})
	g.wires.at[side] = g.at(id).id
	g.showWires()
}

// showWires tells each box only what it may know.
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
		g.show(g.player(id).panel, v)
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
	w.at = [2]int{}
	g.solve(puzzleWires, p, other)
}

// clean clears what depended on the person being at the panel. Without both fuse boxes, the sequence starts again.
func (g *Game) clean(p *player, id string) {
	if id == kindDisc {
		g.stopDisc()
		return
	}
	side := g.panelOf(id)
	if side < 0 {
		g.leaveToy(g.objects[id].Kind, p.id)
		return
	}
	if g.wires.at[side] == p.id {
		g.wires.at[side] = 0
	}
	g.shuffleWires()
	g.showWires()
}
