package game

import "fmt"

// The socks: each machine hides one, and only whoever opens its door sees which. A pair takes two people with machines
// open at the same time, and somebody to say that it is a pair. If wrong, the machine spits water and the ones left swap places.

const (
	puzzleSocks = "socks"
	sockKinds   = 6
)

type Socks struct {
	In     map[string]int // the sock of each machine
	Paired map[string]bool
}

func washerID(n int) string { return fmt.Sprintf("washer-%d", n) }

// socks spreads the pairs over all the machines of the plot.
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
		g.note(p, "washer-broken", "")
		return
	}
	if t.Paired[id] {
		g.note(p, "washer-empty", "")
		return
	}
	g.open(p, id, Open{})
	g.to(p.id, Show{Kind: kindWasher, Nums: []int{t.In[id]}})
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
		g.note(p, "sock-alone", "")
		return
	}
	if match == nil {
		p.mess++
		for _, o := range append(others, p) {
			g.release(o.panel)
		}
		g.shuffleSocks()
		g.all(Event{Kind: "splash", Who: p.id})
		return
	}
	t.Paired[p.panel], t.Paired[match.panel] = true, true
	g.release(p.panel)
	g.release(match.panel)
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
