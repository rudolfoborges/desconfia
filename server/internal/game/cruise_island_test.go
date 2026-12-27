package game

import (
	"maps"
	"math"
	"math/bits"
	"slices"
	"strings"
	"testing"
)

// layTheMap shares the pieces, puts the order together from what each one saw and lays them face down.
func layTheMap(t *testing.T, g *Game) {
	n := len(g.toys.Map.Slots)
	left, right, holder := map[string]int{}, map[string]int{}, map[string]int{}
	who := func(i int) int { return holder[tornID(i)] }
	for i := range n {
		g.Drain()
		id := tornID(i)
		for k := range g.players { // whoever has already seen enough asks somebody else
			holder[id] = g.players[(i+k)%len(g.players)].id
			if use(g, holder[id], id); g.player(holder[id]).item == id {
				break
			}
		}
		for _, o := range g.Drain() {
			if torn, ok := o.Msg.(Torn); ok {
				if o.To != holder[id] {
					t.Fatalf("o pedaço de %d apareceu para %d", holder[id], o.To)
				}
				left[id], right[id] = torn.Left, torn.Right
			}
		}
		if _, seen := left[id]; !seen {
			t.Fatalf("ninguém consegue pegar %s", id)
		}
	}
	order := []string{}
	for edge := tornBorder; len(order) < n; {
		for i := range n {
			if id := tornID(i); left[id] == edge && !slices.Contains(order, id) {
				order, edge = append(order, id), right[id]
				break
			}
		}
	}
	for i := range n {
		id := tornID(i)
		if g.player(who(i)).item != id {
			use(g, who(i), id)
		}
		use(g, who(i), kindMapTable)
		g.Handle(who(i), Action{Kind: "lay", Turn: slices.Index(order, id)})
	}
}

// march moves somebody in a straight line, where there is nothing in the way.
func march(p *player, to Vec, speed float64) bool {
	d := flat(p.pos, to)
	if step := speed * dt; d > step {
		p.pos.X += (to.X - p.pos.X) / d * step
		p.pos.Z += (to.Z - p.pos.Z) / d * step
		return false
	}
	p.pos.X, p.pos.Z = to.X, to.Z
	return true
}

func cellMiddle(i int) Vec {
	w, d := (sandPit.X2-sandPit.X1)/sandCols, (sandPit.Z2-sandPit.Z1)/sandRows
	return Vec{sandPit.X1 + (float64(i%sandCols)+0.5)*w, sandPit.Z1 + (float64(i/sandCols)+0.5)*d, 2}
}

// stepOnTheSign has one person on the springboard and the others walking to the cells that this one calls out.
func stepOnTheSign(t *testing.T, g *Game) {
	use(g, 1, kindSpringboard)
	look := show(t, g, kindSpringboard).Nums
	going := map[int]int{}
	for _, p := range g.players[1:] {
		p.pos, going[p.id] = Vec{17.2, 5 + 0.5*float64(p.id), 2}, -1
	}
	for clock := 0.0; clock < 200 && !g.done.done[puzzleSand]; clock += dt {
		for _, o := range g.Drain() {
			if s, ok := o.Msg.(Show); ok && s.Kind == kindSpringboard {
				look = s.Nums
			}
		}
		cells := look[5:]
		for _, p := range g.players[1:] {
			if at := going[p.id]; at >= 0 && cells[at] == 3 {
				going[p.id] = -1
			}
			if going[p.id] < 0 {
				for i, c := range cells {
					if c == 1 && !slices.Contains(slices.Collect(maps.Values(going)), i) {
						going[p.id] = i
						break
					}
				}
			}
			if going[p.id] < 0 {
				march(p, Vec{17.3, p.pos.Z, 2}, 2.5)
				continue
			}
			march(p, cellMiddle(going[p.id]), 2.5)
		}
		g.Tick(dt)
	}
}

// aroundPipes is a way between two points of the engine room that touches neither furniture nor pipes.
func aroundPipes(g *Game, from, to Vec) []Vec {
	type spot [2]int
	at := func(s spot) Vec { return Vec{float64(s[0]) / 5, float64(s[1]) / 5, -1} }
	start, goal := spot{int(math.Round(from.X * 5)), int(math.Round(from.Z * 5))}, to
	came := map[spot]spot{start: start}
	for queue := []spot{start}; len(queue) > 0; queue = queue[1:] {
		s := queue[0]
		if dist(at(s), goal) <= 0.9 {
			var way []Vec
			for ; s != start; s = came[s] {
				way = append(way, at(s))
			}
			slices.Reverse(way)
			return way
		}
		for _, n := range []spot{{s[0] + 1, s[1]}, {s[0] - 1, s[1]}, {s[0], s[1] + 1}, {s[0], s[1] - 1}} {
			if _, been := came[n]; been || g.house.blocked(at(n), bodyRadius) {
				continue
			}
			if _, far := g.nearestPipe(at(n)); far < pipeTouch+0.15 {
				continue
			}
			came[n] = s
			queue = append(queue, n)
		}
	}
	return nil
}

// carryTheParts takes one part at a time through the pipes.
func carryTheParts(t *testing.T, g *Game) {
	use(g, 1, kindCompass)
	p := g.player(2)
	for _, s := range spareParts {
		if _, ok := g.objects[s.id]; !ok {
			continue
		}
		use(g, 2, s.id)
		p.pos = Vec{17.6, 4, -1}
		for _, at := range aroundPipes(g, p.pos, g.objects[kindMotor].pos()) {
			for !march(p, at, 2.5) {
				g.Tick(dt)
			}
		}
		if p.item != s.id {
			t.Fatalf("a peça caiu no caminho, em %v", p.pos)
		}
		if g.Handle(2, Action{Kind: "use", ID: kindMotor}); p.item != "" {
			t.Fatalf("a peça não entrou no motor, com a pessoa em %v", p.pos)
		}
	}
}

// deckLanes are where each runner goes from one side to the other in a straight line.
var deckLanes = []float64{9, 8.6, 17.1, 22.6, 9.4, 17.1}

// rockTheShip has the others run to the side that the person on the bridge calls out, a moment later.
func rockTheShip(t *testing.T, g *Game) {
	use(g, 1, kindTide)
	for i, p := range g.players[1:] {
		p.pos = Vec{deckLanes[i], 6, 2}
		if deckLanes[i] == 9 || deckLanes[i] == 8.6 {
			p.pos.Z = 8
		}
	}
	side, heard := 0, 0.0
	for clock := 0.0; clock < 200 && !g.done.done[puzzleRefloat]; clock += dt {
		for _, o := range g.Drain() {
			if s, ok := o.Msg.(Show); ok && s.Kind == kindTide && s.Nums[2] != 0 && s.Nums[2] != side {
				side, heard = s.Nums[2], clock+0.8
			}
		}
		for _, p := range g.players[1:] {
			if side != 0 && clock >= heard {
				march(p, Vec{p.pos.X, 6 + 4*float64(side), 2}, 4)
			}
		}
		g.Tick(dt)
	}
}

func init() {
	solvers[puzzleMap], solvers[puzzleSand], solvers[puzzleMagnet], solvers[puzzleRefloat] = layTheMap, stepOnTheSign, carryTheParts, rockTheShip
}

func TestNobodySeesTheWholeMap(t *testing.T) {
	for people := MinPlayers; people <= MaxPlayers; people++ {
		g := aboard(t, "island", people, uint64(people))
		n := len(g.toys.Map.Slots)
		for i := range n {
			use(g, 1, tornID(i))
		}
		seen := g.toys.Map.Seen[1]
		if len(seen) != g.tornShare() || len(seen) >= n || !has(g, note("map-enough")) {
			t.Errorf("com %d pessoas, uma viu %d de %d pedaços", people, len(seen), n)
		}
		if g.tornShare()*people < n+people/2 {
			t.Errorf("com %d pessoas, faltam olhos para %d pedaços", people, n)
		}
		if use(g, 1, seen[0]); g.player(1).item != seen[0] {
			t.Error("um pedaço que a pessoa já viu deveria voltar para a mão dela")
		}
		if len(g.player(1).memos) != len(seen) {
			t.Errorf("o caderno tem %d anotações para %d pedaços", len(g.player(1).memos), len(seen))
		}
	}
}

func TestWrongMapFliesAway(t *testing.T) {
	g := aboard(t, "island", 4, 9)
	m := &g.toys.Map
	n := len(m.Slots)
	lay := func(shift int) {
		for i := range n {
			who := 1 + i%4
			use(g, who, tornID(i))
			use(g, who, kindMapTable)
			g.Handle(who, Action{Kind: "lay", Turn: (m.Order[i] + shift) % n})
		}
	}
	use(g, 1, tornID(0))
	use(g, 1, kindMapTable)
	g.Handle(1, Action{Kind: "lay", Turn: 2})
	if m.laid() != 1 || g.player(1).item != "" || g.objects[tornID(0)].ID != "" || !slices.Contains(g.progress().Pot, tornID(0)) {
		t.Fatalf("o pedaço deveria estar na mesa: %+v", m)
	}
	g.setHouse() // as after a restart
	if g.objects[tornID(0)].ID != "" {
		t.Fatal("o pedaço da mesa voltou para o chão")
	}
	g.Handle(1, Action{Kind: "lay", Turn: 2})
	if m.laid() != 0 || g.player(1).item != tornID(0) || g.player(1).panel != "" {
		t.Fatal("dava para pegar o pedaço de volta")
	}
	g.dropItem(g.player(1))
	g.Drain()
	lay(1)
	if h := events(g); h["wrong-map"] != 1 || m.laid() != 0 || g.done.done[puzzleMap] {
		t.Fatalf("o mapa errado deveria voar da mesa: %v", h)
	}
	places := map[Vec]bool{}
	for i := range n {
		at := g.objects[tornID(i)].pos()
		if places[at] || at.F != 0 || flat(at, g.objects[kindMapTable].pos()) > 12 {
			t.Errorf("o pedaço %d caiu em %v", i, at)
		}
		places[at] = true
	}
	if lay(0); !g.done.done[puzzleMap] {
		t.Fatal("o mapa certo não valeu")
	}
}

func TestGullTakesFromWhoHoardsPieces(t *testing.T) {
	g := aboard(t, "island", 2, 4)
	g.killer.timer = 1000
	use(g, 1, tornID(0))
	ticks(g, tornHold-1)
	if g.player(1).item == "" {
		t.Fatal("a gaivota veio cedo demais")
	}
	g.Drain()
	if ticks(g, 2); g.player(1).item != "" || events(g)["gull"] != 1 || g.objects[tornID(0)].F != 0 {
		t.Fatal("a gaivota deveria levar o pedaço e largar no salão")
	}
}

func onTheSand(t *testing.T, people int) (*Game, *Sand) {
	g := aboard(t, "island", people, 3)
	g.killer.timer = 1000
	use(g, 1, kindSpringboard)
	return g, &g.toys.Sand
}

func TestWhoStopsSinks(t *testing.T) {
	g, s := onTheSand(t, 3)
	p := g.player(2)
	p.pos = Vec{17.4, 5.1, 2}
	for !march(p, Vec{11, 5.1, 2}, 2.5) {
		g.Tick(dt)
	}
	if s.Marks != 0 {
		t.Fatal("quem passa sem parar não deixa marca")
	}
	stop := func(cell int) {
		p.pos = cellMiddle(cell)
		ticks(g, sandSink+0.2)
	}
	if stop(8); s.Marks != 1<<8 {
		t.Fatalf("a marca ficou em %b", s.Marks)
	}
	if ticks(g, 5); s.Marks != 1<<8 {
		t.Fatal("ficar parado não pode apagar a própria marca")
	}
	stop(9)
	if stop(8); s.Marks != 1<<9 {
		t.Fatalf("parar de novo deveria alisar: %b", s.Marks)
	}
	g.Handle(1, Action{Kind: "leave"})
	if stop(3); s.Marks != 1<<9 {
		t.Fatal("sem ninguém no trampolim, o avião nem passa")
	}
}

func TestPlaneMisreads(t *testing.T) {
	g, s := onTheSand(t, 4)
	target := sandSigns[s.Sign].cells()
	var wrong []int
	for i := range sandCols * sandRows {
		if target>>i&1 == 0 {
			wrong = append(wrong, i)
		}
	}
	mark := func(who, cell int) {
		g.player(who).pos = cellMiddle(cell)
		ticks(g, sandSink+0.2)
		g.player(who).pos = Vec{17.5, 9, 2}
		g.Tick(dt)
	}
	mark(2, wrong[0])
	mark(3, wrong[1])
	mark(3, wrong[2])
	g.Drain()
	if mark(2, wrong[3]); s.Marks != 0 {
		t.Fatalf("a areia deveria ficar lisa: %b", s.Marks)
	}
	if h := events(g); h["misread"] != 1 || s.Crab != 2 && s.Crab != 3 {
		t.Fatalf("o avião deveria ler outra coisa: %v, %+v", h, s)
	}
	crab := s.Crab
	ticks(g, sandGrace)
	if mark(crab, wrong[0]); s.Marks != 0 {
		t.Fatal("com o caranguejo no pé, ninguém marca")
	}
	if mark(5-crab, wrong[0]); s.Marks == 0 {
		t.Fatal("os outros continuam marcando")
	}
	if ticks(g, crabHold); s.Crab != 0 {
		t.Fatal("o caranguejo não largou")
	}
	// One mark out of place does not get in the way of the right drawing.
	for i := range sandCols * sandRows {
		if target>>i&1 == 1 {
			mark(2, i)
		}
	}
	if !g.done.done[puzzleSand] {
		t.Fatal("o desenho estava pronto, com uma marca a mais")
	}
}

func TestSignsFitTheGroup(t *testing.T) {
	seen, count := map[int]bool{}, map[int]int{}
	for i, s := range sandSigns {
		for _, row := range s.rows {
			if len(row) != sandCols || strings.Trim(row, "#.") != "" {
				t.Fatalf("o desenho %d tem uma linha errada: %q", i, row)
			}
		}
		n := bits.OnesCount(uint(s.cells()))
		if low := []int{7, 8, 11}[s.size]; n < low || n > low+2 {
			t.Errorf("o desenho %d tem %d marcas para o grupo %d", i, n, s.size)
		}
		if seen[s.cells()] {
			t.Errorf("o desenho %d se repete", i)
		}
		seen[s.cells()] = true
		count[s.size]++
	}
	if count[0] != 4 || count[1] != 4 || count[2] != 4 {
		t.Errorf("os desenhos por tamanho são %v", count)
	}
}

func spins(g *Game) map[int]int {
	out := map[int]int{}
	for _, o := range g.Drain() {
		if s, ok := o.Msg.(Spin); ok {
			out[o.To] = s.Turn
		}
	}
	return out
}

func TestDirectionsTurnOnlyByTheEngine(t *testing.T) {
	g := aboard(t, "island", 3, 3)
	g.killer.timer = 1000
	m := &g.toys.Magnet
	g.player(1).pos, g.player(2).pos, g.player(3).pos = Vec{18, 4, -1}, Vec{15, 4, -1}, Vec{15, 4, 0}
	if ticks(g, 1); len(spins(g)) != 0 {
		t.Fatal("o ímã só vale depois do mapa")
	}
	after(g, puzzleMagnet)
	ticks(g, 0.2)
	if got := spins(g); len(got) != 1 || got[2] != m.Turn || m.Turn < 1 || m.Turn > 3 {
		t.Fatalf("só quem está na casa de máquinas fica trocado: %v", got)
	}
	for range 20 {
		was, next := m.Turn, m.Next
		g.flip()
		if m.Turn == was || m.Turn != next || m.Next == m.Turn || m.Next < 1 || m.Next > 3 {
			t.Fatalf("de %d foi para %d, com %d anunciado", was, m.Turn, next)
		}
	}
	g.Drain()
	g.killer.timer = 0.1
	ticks(g, 0.5)
	if got := spins(g); got[2] != 0 {
		t.Fatal("no apagão, todo mundo corre direito")
	}
}

// A page that opens again walks straight until somebody says otherwise.
func TestDirectionsAreToldAgainAfterAReload(t *testing.T) {
	g := aboard(t, "island", 3, 3)
	g.killer.timer = 1000
	after(g, puzzleMagnet)
	p := g.player(2)
	p.pos = Vec{15, 4, -1}
	ticks(g, 0.2)
	g.Drain()
	if _, ok := g.Join(p.name, p.token); !ok { // the new page got here before the old one was missed
		t.Fatal("a pessoa não conseguiu voltar")
	}
	ticks(g, 0.2)
	if got := spins(g); got[2] != g.toys.Magnet.Turn || got[2] == 0 {
		t.Fatalf("quem recarregou a página precisa saber que está trocado: %v", got)
	}
}

func TestPipesKnockThePartOut(t *testing.T) {
	g := aboard(t, "island", 2, 3)
	g.killer.timer = 1000
	after(g, puzzleMagnet)
	m := &g.toys.Magnet
	var part string
	for _, s := range spareParts {
		if g.objects[s.id].ID != "" {
			part = s.id
		}
	}
	p := g.player(2)
	pipe := g.objects["pipe-2"].pos()
	p.pos = pipe
	g.Drain()
	if ticks(g, 0.2); events(g)["zap"] != 0 {
		t.Fatal("sem peça na mão, o cano não faz nada")
	}
	use(g, 2, part)
	p.pos = Vec{pipe.X + 1.2, pipe.Z, -1}
	g.Tick(dt)
	was := m.Turn
	p.pos.X = pipe.X + 0.4
	g.Tick(dt)
	if h := events(g); h["zap"] != 1 || p.item != "" || m.Turn == was || p.mess != 1 {
		t.Fatalf("encostou no cano, e aconteceu %v com %q na mão", h, p.item)
	}
	g.Handle(2, Action{Kind: "use", ID: part})
	if ticks(g, 0.3); p.item != part {
		t.Fatal("dava para pegar a peça de volta sem outro choque")
	}
}

func TestThereIsAWayThroughThePipes(t *testing.T) {
	g := aboard(t, "island", 2, 3)
	after(g, puzzleRefloat)
	g.done.open["door-engine"] = true
	g.rebuild()
	for _, from := range []Vec{{17.6, 4, -1}, {17.6, 10.4, -1}} {
		way := aroundPipes(g, from, g.objects[kindMotor].pos())
		if len(way) == 0 {
			t.Errorf("de %v não dá para chegar ao motor sem encostar em um cano", from)
		}
		if metres := float64(len(way)) / 5; metres > 22 {
			t.Errorf("de %v, são %.0f metros até o motor", from, metres)
		}
	}
	for _, o := range g.plot.Objects {
		if o.Kind == kindPipe && g.house.blocked(o.pos(), 0.2) {
			t.Errorf("o %s está dentro de um móvel", o.ID)
		}
	}
}

func TestShipOnlyMovesTogether(t *testing.T) {
	for _, c := range []struct {
		why     string
		places  []float64 // z of the other people, or -1 for another floor
		traitor bool
		ok      bool
	}{
		{"todos no lugar", []float64{10, 10, 10}, false, true},
		{"uma pessoa no meio", []float64{10, 10, 6}, false, false},
		{"uma pessoa no meio, com sabotador", []float64{10, 10, 6}, true, true},
		{"duas no meio, com sabotador", []float64{10, 6, 6}, true, false},
		{"uma pessoa ficou lá embaixo", []float64{10, 10, -1}, false, true},
		{"só uma correu", []float64{10, -1, -1}, false, false},
		{"ninguém correu", []float64{-1, -1, -1}, true, false},
	} {
		g := aboard(t, "island", 4, 3)
		g.killer.timer, g.saboteur = 1000, 0
		if c.traitor {
			g.saboteur = 4
		}
		after(g, puzzleRefloat)
		use(g, 1, kindTide)
		for i, z := range c.places {
			p := g.player(2 + i)
			if p.pos = (Vec{9, z, 2}); z < 0 {
				p.pos = Vec{14, 4, 0}
			}
		}
		r := &g.toys.Refloat
		r.Count, r.Side, r.Left = 2, 1, dt/2
		g.Drain()
		g.Tick(dt)
		h := events(g)
		if ok := h["heave"] == 1 && r.Count == 3; ok != c.ok || !ok && (h["aground"] != 1 || r.Count != 0) {
			t.Errorf("%s: aconteceu %v, com %d na conta", c.why, h, r.Count)
		}
	}
}

func TestTideWaitsForSomebodyOnTheBridge(t *testing.T) {
	g := aboard(t, "island", 3, 3)
	g.killer.timer = 1000
	after(g, puzzleRefloat)
	g.Drain()
	if ticks(g, 10); events(g)["aground"] != 0 {
		t.Fatal("a maré andou sem ninguém na ponte")
	}
	use(g, 1, kindTide)
	ticks(g, surgeRest+0.2)
	if s := show(t, g, kindTide); s.Nums[2] == 0 || s.Nums[3] < 45 {
		t.Fatalf("a maré deveria puxar para um lado: %v", s.Nums)
	}
}

// The order of the map and the drawing for the plane only reach who is entitled to them.
func TestIslandKeepsItsSecrets(t *testing.T) {
	g := aboard(t, "island", 4, 5)
	use(g, 1, kindSpringboard)
	use(g, 2, tornID(3))
	use(g, 2, kindMapTable)
	g.Handle(2, Action{Kind: "lay", Turn: 1})
	ticks(g, 5)
	for _, o := range g.Drain() {
		switch m := o.Msg.(type) {
		case Torn:
			if o.To != 2 {
				t.Errorf("o pedaço foi para %d", o.To)
			}
		case Show:
			if m.Kind == kindSpringboard && o.To != 1 || m.Kind == kindMapTable && o.To != 2 {
				t.Errorf("o painel %s foi para %d", m.Kind, o.To)
			}
		}
	}
	for _, o := range g.things() {
		if o.ID == kindSand && o.N != 0 {
			t.Errorf("a areia já veio desenhada: %b", o.N)
		}
	}
}

// Two people who show each other every piece see the same ones, and the last pieces still have to be picked up.
func TestSwappingPiecesLeavesNoneBehind(t *testing.T) {
	for people := 2; people <= 6; people++ {
		g := aboard(t, "island", people, 3)
		for i := range g.toys.Map.Slots {
			for _, p := range g.players {
				if use(g, p.id, tornID(i)); p.item == tornID(i) {
					g.dropItem(p)
				}
			}
			if !slices.ContainsFunc(g.players, func(p *player) bool { return slices.Contains(g.toys.Map.Seen[p.id], tornID(i)) }) {
				t.Fatalf("com %d pessoas, ninguém conseguiu pegar %s", people, tornID(i))
			}
		}
		if g.toys.Map.Seen[1] = nil; !g.mayPeek(g.player(1), tornID(0)) {
			t.Fatal("quem não viu nada pode pegar")
		}
		solvers[puzzleMap](t, g)
		if !g.done.done[puzzleMap] {
			t.Fatalf("com %d pessoas, o mapa ficou sem saída", people)
		}
	}
}

func TestBlackoutDoesNotCostTheSurges(t *testing.T) {
	g := aboard(t, "island", 3, 3)
	after(g, puzzleRefloat)
	use(g, 1, kindTide)
	r := &g.toys.Refloat
	r.Count, r.Side, r.Last, r.Left = 4, 1, 1, 2
	g.player(2).pos, g.player(3).pos = Vec{9, 6, 2}, Vec{9, 6, 2}
	g.killer.timer = dt / 2
	for g.Tick(dt); g.killer.state != resting; g.Tick(dt) {
		for _, p := range g.players {
			p.grace = 9
		}
	}
	g.killer.timer = 1e6
	if ticks(g, surgeSettle-0.2); r.Count != 4 || r.Side != 0 {
		t.Fatalf("a luz voltou com %d seguidos e o lado %d", r.Count, r.Side)
	}
	if ticks(g, 0.5); r.Side == 0 && g.at(kindTide) != nil {
		t.Fatal("depois do descanso, a maré volta")
	}
}
