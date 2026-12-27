package game

import (
	"fmt"
	"slices"
	"strings"
)

// The torn map: its pieces are around the ship, and each one matches its neighbors by the drawing on the edge. A piece
// only shows its edges to who picks it up, and on the table everything lies face down, so the group has to talk the
// order out. Nobody may see enough pieces to do it alone.

const (
	puzzleMap = "map"

	tornHold     = 75.0 // seconds until a gull takes the piece somebody is holding
	tornBorder   = -1   // the end of the map, on the edge
	wrongIslands = 6    // what the wrong map shows, in web/src/lines.json
)

// tornEdges are the drawings that can cross a tear, in the order of web/src/torn.ts.
var tornEdges = []string{"uma caveira", "um coqueiro", "um caranguejo", "uma âncora", "um polvo", "uma garrafa", "um chinelo", "uma barbatana de tubarão", "um coco", "uma arara"}

type TornMap struct {
	Order []int    // where each piece goes: only the server knows
	Edges []int    // the drawing on each tear, from left to right
	Slots []string // what is on the table, face down
	By    []int    // who laid each one
	Seen  map[int][]string
	Held  map[string]float64
	Wrong int
}

// Torn is what a piece shows. Only who holds it gets it.
type Torn struct {
	Title, Text string
	Left, Right int // the index of the drawing, or tornBorder
}

func (d *draw) tornMap(at func() Object) {
	t := &d.toys.Map
	n := 7
	switch {
	case d.people == 2:
		n = 5
	case d.people <= 4:
		n = 6
	}
	t.Order, t.Edges = d.r.Perm(n), d.r.Perm(len(tornEdges))[:n-1]
	t.Slots, t.By = make([]string, n), make([]int, n)
	t.Wrong = d.r.IntN(wrongIslands)
	for i := range n {
		d.thing(at(), tornID(i), kindItem, "um pedaço do mapa")
	}
}

func tornID(i int) string { return fmt.Sprintf("torn-%d", i+1) }

func isTorn(id string) bool { return strings.HasPrefix(id, "torn-") }

// edges are the drawings on the two sides of a piece.
func (t *TornMap) edges(id string) (left, right int) {
	left, right = tornBorder, tornBorder
	for i, at := range t.Order {
		if tornID(i) != id {
			continue
		}
		if at > 0 {
			left = t.Edges[at-1]
		}
		if at < len(t.Edges) {
			right = t.Edges[at]
		}
	}
	return left, right
}

// down are the pieces on the table.
func (t *TornMap) down() []string {
	var ids []string
	for _, id := range t.Slots {
		if id != "" {
			ids = append(ids, id)
		}
	}
	slices.Sort(ids) // everybody gets this list, and the order on the table is for who is there
	return ids
}

func (t *TornMap) laid() int { return len(t.down()) }

// tornShare is how many different pieces one person may see.
func (g *Game) tornShare() int {
	people := max(1, g.Connected())
	return (len(g.toys.Map.Slots)+people-1)/people + 1
}

// mayPeek says if a piece can go to somebody's hand: one already seen, or a new one within the share. When everybody saw
// the same pieces, the share gives way, or nobody could pick up the last ones.
func (g *Game) mayPeek(p *player, id string) bool {
	share := g.tornShare()
	could := func(q *player) bool {
		seen := g.toys.Map.Seen[q.id]
		return slices.Contains(seen, id) || len(seen) < share
	}
	if could(p) || !slices.ContainsFunc(g.players, func(q *player) bool { return q.connected && could(q) }) {
		return true
	}
	g.note(p, "map-enough", "")
	return false
}

func (g *Game) takeTorn(p *player, id string) {
	if !g.mayPeek(p, id) {
		return
	}
	if g.takeItem(p, id); p.item == id {
		g.peek(p, id)
	}
}

// peek shows a piece to who has just picked it up.
func (g *Game) peek(p *player, id string) {
	t := &g.toys.Map
	if !slices.Contains(t.Seen[p.id], id) {
		t.Seen[p.id] = append(t.Seen[p.id], id)
	}
	t.Held[id] = tornHold
	p.knows[puzzleMap] = true
	g.done.idle = 0
	left, right := t.edges(id)
	n := slices.Index(t.Seen[p.id], id)
	page := Torn{Title: fmt.Sprintf("Seu %dº pedaço do mapa", n+1), Text: edgeText(left, right), Left: left, Right: right}
	g.to(p.id, page)
	g.jot(p, Memo{id, "torn", page.Title, page.Text})
}

func edgeText(left, right int) string {
	name := func(edge int) string {
		if edge == tornBorder {
			return "a borda do mapa"
		}
		return tornEdges[edge]
	}
	return fmt.Sprintf("Do lado esquerdo: %s.\n\nDo lado direito: %s.", name(left), name(right))
}

func (g *Game) useMapTable(p *player) {
	if g.solvedNote(p, puzzleMap) {
		return
	}
	p.panel = kindMapTable
	g.to(p.id, Open{Kind: kindMapTable})
	g.showMap()
}

func (g *Game) showMap() {
	t := &g.toys.Map
	names := make([]string, len(t.Slots))
	for i, by := range t.By {
		if t.Slots[i] == "" {
			continue
		}
		names[i] = "Alguém"
		if p := g.player(by); p != nil {
			names[i] = p.name
		}
	}
	g.show(kindMapTable, Show{Kind: kindMapTable, Names: names})
}

// layPiece puts the piece in hand on an empty place of the table, or picks up the one that is there.
func (g *Game) layPiece(p *player, slot int) {
	t := &g.toys.Map
	if !g.handling(p, kindMapTable) || slot < 0 || slot >= len(t.Slots) || g.done.done[puzzleMap] {
		return
	}
	there := t.Slots[slot]
	switch {
	case isTorn(p.item) && there == "":
		t.Slots[slot], t.By[slot] = p.item, p.id
		delete(t.Held, p.item)
		p.item = ""
		g.all(Event{Kind: "lay", Who: p.id, ID: kindMapTable, Turn: t.laid()})
		if t.laid() == len(t.Slots) {
			g.turnMap(p)
			return
		}
	case p.item == "" && there != "":
		if p.holding || p.peel || p.load || !g.mayPeek(p, there) {
			return
		}
		t.Slots[slot], t.By[slot] = "", 0
		p.item = there
		g.all(Event{Kind: "take", Who: p.id, ID: there})
		g.leavePanel(p)
		g.peek(p, there)
	default:
		g.note(p, "map-hand", "")
		return
	}
	g.showMap()
	g.news()
}

// turnMap turns the finished map over. A wrong one shows some other island, and the wind takes the pieces.
func (g *Game) turnMap(p *player) {
	t := &g.toys.Map
	var actors []*player
	right := true
	for slot, id := range t.Slots {
		by := g.player(t.By[slot])
		if t.Order[tornIndex(id)] != slot {
			right = false
			if by != nil {
				by.mess++
			}
		}
		if by != nil {
			actors = append(actors, by)
		}
	}
	if right {
		g.solve(puzzleMap, append(actors, p)...)
		return
	}
	t.Wrong = (t.Wrong + 1) % wrongIslands
	at := deal(g.rng, tornFalls)
	for slot, id := range t.Slots {
		g.scatter(id, at().pos())
		t.Slots[slot], t.By[slot] = "", 0
	}
	table := g.objects[kindMapTable]
	g.all(Event{Kind: "wrong-map", Who: p.id, F: table.F, X: table.X, Z: table.Z, Turn: t.Wrong})
	g.showMap()
	g.news()
}

func tornIndex(id string) int {
	n := 0
	fmt.Sscanf(id, "torn-%d", &n)
	return n - 1
}

// scatter leaves a piece somewhere on the floor.
func (g *Game) scatter(id string, at Vec) {
	delete(g.toys.Map.Held, id)
	g.stew.strewn[id] = at
	g.lay(id)
}

// tickMap sends the gull after who holds a piece for too long.
func (g *Game) tickMap(dt float64) {
	t := &g.toys.Map
	if len(t.Slots) == 0 || g.done.done[puzzleMap] || g.killer.state != resting {
		return
	}
	for _, p := range g.players {
		id := p.item
		if !isTorn(id) {
			continue
		}
		if t.Held[id] -= dt; t.Held[id] > 0 {
			continue
		}
		p.item = ""
		g.scatter(id, pick(g.rng, tornFalls).pos())
		g.note(p, "map-gull", "")
		g.all(Event{Kind: "gull", Who: p.id, ID: id, F: p.pos.F, X: p.pos.X, Z: p.pos.Z})
		g.all(g.progress())
	}
}

// mapThings shows which places of the table are taken, one bit for each.
func (g *Game) mapThings() []ThingState {
	n := 0
	for i, id := range g.toys.Map.Slots {
		if id != "" {
			n |= 1 << i
		}
	}
	if n == 0 {
		return nil
	}
	at := g.objects[kindMapTable]
	return []ThingState{{ID: kindMapTable, F: at.F, X: at.X, Z: at.Z, N: n}}
}

// layMap keeps what is on the table out of the floor, after the house is put together again.
func (g *Game) layMap() {
	for _, id := range g.toys.Map.Slots {
		delete(g.objects, id)
	}
}
