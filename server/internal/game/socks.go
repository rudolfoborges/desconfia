package game

import "fmt"

// As meias: cada máquina esconde uma, e só quem abre a porta vê qual. Um par precisa de duas pessoas com máquinas
// abertas ao mesmo tempo, e de alguém dizer que é par. Errou, a máquina cospe água e as que sobraram trocam de lugar.

const (
	puzzleSocks = "meias"
	sockKinds   = 6
)

type Socks struct {
	In     map[string]int // a meia de cada máquina
	Paired map[string]bool
}

func washerID(n int) string { return fmt.Sprintf("lavadora-%d", n) }

// socks distribui os pares por todas as máquinas do enredo.
func (d *draw) socks(machines int) {
	kinds, order := d.r.Perm(sockKinds), d.r.Perm(machines)
	for i, m := range order {
		d.toys.Socks.In[washerID(m+1)] = kinds[i/2%sockKinds]
	}
}

func (g *Game) useWasher(p *player, id string) {
	t := &g.toys.Socks
	if g.solvedNote(p, puzzleSocks) {
		return
	}
	if _, works := t.In[id]; !works {
		g.note(p, "lavadora-quebrada", "")
		return
	}
	if t.Paired[id] {
		g.note(p, "lavadora-vazia", "")
		return
	}
	if g.sit(p, id) {
		g.to(p.id, Open{Kind: kindWasher})
		g.to(p.id, Show{Kind: kindWasher, Nums: []int{t.In[id]}})
	}
}

func (g *Game) pair(p *player) {
	t := &g.toys.Socks
	if _, ok := t.In[p.panel]; !ok || g.done.done[puzzleSocks] {
		return
	}
	var others []*player
	var match *player
	for _, o := range g.players {
		if _, ok := t.In[o.panel]; !ok || o == p {
			continue
		}
		others = append(others, o)
		if t.In[o.panel] == t.In[p.panel] {
			match = o
		}
	}
	if len(others) == 0 {
		g.note(p, "meia-sozinha", "")
		return
	}
	if match == nil {
		p.mess++
		p.panel = ""
		for _, o := range others {
			o.panel = ""
		}
		g.shuffleSocks()
		g.all(Event{Kind: "splash", Who: p.id})
		return
	}
	t.Paired[p.panel], t.Paired[match.panel] = true, true
	p.panel, match.panel = "", ""
	p.knows[puzzleSocks], match.knows[puzzleSocks] = true, true
	g.all(Event{Kind: "pair", Who: p.id, Text: match.name})
	g.news()
	if len(t.Paired) == len(t.In) {
		g.solve(puzzleSocks, p, match)
	}
}

func (g *Game) shuffleSocks() {
	t := &g.toys.Socks
	var ids []string
	for n := 1; n <= len(t.In); n++ {
		if id := washerID(n); !t.Paired[id] {
			ids = append(ids, id)
		}
	}
	g.rng.Shuffle(len(ids), func(i, j int) { t.In[ids[i]], t.In[ids[j]] = t.In[ids[j]], t.In[ids[i]] })
}
