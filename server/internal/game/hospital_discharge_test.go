package game

import (
	"encoding/json"
	"math"
	"slices"
	"strings"
	"testing"
)

func init() {
	solvers[puzzleRam], solvers[puzzleScrawl], solvers[puzzleShelves], solvers[puzzleSurgery] = breakTheDoor, readTheWalls, findTheFiles, operate
}

// events takes out of the queue what the whole house has just seen of this kind.
func happened(g *Game, kind string) []Event {
	var out []Event
	for _, o := range g.Drain() {
		if e, ok := o.Msg.(Event); ok && e.Kind == kind {
			out = append(out, e)
		}
	}
	return out
}

func clearTheLane(g *Game, id int) {
	for _, c := range g.toys.Ram.Clutter {
		if c.Side == 0 {
			use(g, id, c.ID)
		}
	}
}

// shoveOnce has somebody pushing from behind at this speed until the gurney hits something or this many seconds go by.
func shoveOnce(g *Game, id int, speed, seconds float64) {
	t := &g.toys.Ram
	p := g.player(id)
	p.pos, p.run = Vec{t.X + ramHalf + ramArm + 0.4, ramLane, 0}, speed > 3
	dents, was := t.Dents, t.V
	for clock := 0.0; clock < seconds && t.Dents == dents && (was > -0.5 || t.V < 0); clock += dt {
		was = t.V
		p.pos.X = math.Max(t.X+ramHalf, p.pos.X-speed*dt)
		g.Tick(dt)
	}
}

func breakTheDoor(t *testing.T, g *Game) {
	for range 6 {
		for clock := 0.0; clock < 30 && g.toys.Ram.X < ramStart-0.1; clock += dt {
			for _, p := range g.players {
				if !g.riding(p) {
					p.pos = Vec{20, 6.5, 0}
				}
			}
			g.Tick(dt)
		}
		clearTheLane(g, len(g.players))
		if g.toys.Ram.Rider == 0 {
			use(g, 1, kindRam)
		}
		if shoveOnce(g, 2, 4, 12); g.done.done[puzzleRam] {
			for g.toys.Ram.Diving {
				g.Tick(dt)
			}
			return
		}
	}
	t.Fatalf("a porta aguentou: %+v", g.toys.Ram)
}

func TestRamOpensTheBasement(t *testing.T) {
	for people := 2; people <= 6; people++ {
		g := newPlay(t, hospital, "discharge", people, uint64(people))
		g.killer.timer = 500
		start := g.left
		breakTheDoor(t, g)
		if !g.done.open["door-basement"] || len(happened(g, "door")) != 1 {
			t.Fatal("a porta não abriu com a batida")
		}
		if spent := start - g.left; spent > 60 {
			t.Errorf("%d pessoas levaram %.0f s", people, spent)
		}
		p := g.player(1)
		if p.pos.F != -1 || g.riding(p) || g.house.blocked(p.pos, bodyWidth) {
			t.Errorf("quem estava deitado parou em %v", p.pos)
		}
		if o := g.objects[kindRam]; o.F != -1 {
			t.Errorf("a maca parou em %+v", o)
		}
	}
}

func TestRamNeedsSpeedAndWeight(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 3, 1)
	g.killer.timer = 500
	clearTheLane(g, 3)
	shoveOnce(g, 2, 4, 12)
	if e := happened(g, "ram-weak"); g.toys.Ram.Dents != 0 || len(e) != 1 || e[0].Text != "empty" {
		t.Fatalf("a maca vazia contou: %d, %v", g.toys.Ram.Dents, e)
	}
	g.player(2).pos, g.player(3).pos = Vec{20, 6.5, 0}, Vec{21, 6.5, 0}
	ticks(g, 25)
	if g.toys.Ram.X != ramStart {
		t.Fatalf("a maca não voltou sozinha: %.1f", g.toys.Ram.X)
	}
	clearTheLane(g, 3)
	use(g, 1, kindRam)
	shoveOnce(g, 2, 2.5, 15)
	if e := happened(g, "ram-weak"); g.toys.Ram.Dents != 0 || len(e) != 1 || e[0].Text != "slow" {
		t.Fatalf("andando também contou: %d, %v", g.toys.Ram.Dents, e)
	}
}

func TestRamThrowsWhoeverHitsSomething(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 3, 2)
	g.killer.timer = 500
	use(g, 1, kindRam)
	shoveOnce(g, 2, 4, 12)
	p := g.player(1)
	if e := happened(g, "ram-crash"); len(e) != 1 || e[0].Who != 1 || g.riding(p) || g.toys.Ram.Dents != 0 {
		t.Fatalf("ninguém voou: %v", e)
	}
	if g.house.blocked(p.pos, bodyWidth) {
		t.Errorf("caiu dentro de algo, em %v", p.pos)
	}
}

func TestRiderGoesWithTheGurney(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 3, 3)
	g.killer.timer = 500
	use(g, 1, kindRam)
	p := g.player(1)
	g.Handle(1, Action{Kind: "move", X: 20, Z: 9, Yaw: 1})
	if p.pos.X != ramStart || p.yaw != 1 {
		t.Fatalf("saiu andando deitado: %v", p.pos)
	}
	use(g, 2, kindRam)
	if g.toys.Ram.Rider != 1 {
		t.Fatal("dois na mesma maca")
	}
	g.Handle(1, Action{Kind: "use", ID: kindRam})
	if g.riding(p) || g.house.blocked(p.pos, bodyWidth) {
		t.Fatalf("não conseguiu levantar: %v", p.pos)
	}
	// Everybody gets up when the lights go out, wherever the gurney is.
	for x := ramFace + ramHalf; x <= ramStart; x += 0.5 {
		g.killer.state, g.toys.Ram.X, g.toys.Ram.V = resting, x, 0
		g.layRam()
		use(g, 1, kindRam)
		if !g.riding(p) {
			t.Fatalf("não deitou em %.1f", x)
		}
		g.killer.state, g.killer.timer = warning, 10
		g.Tick(dt)
		if g.riding(p) || g.house.blocked(p.pos, bodyWidth) {
			t.Fatalf("no apagão, ficou em %v", p.pos)
		}
	}
}

// Nobody can hold the gurney from the front, and who tries is run over.
func TestNobodyStopsTheRam(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 3, 4)
	g.killer.timer = 500
	clearTheLane(g, 3)
	use(g, 1, kindRam)
	g.player(3).pos = Vec{ramStart - ramHalf - 2, ramLane, 0}
	shoveOnce(g, 2, 4, 12)
	if g.toys.Ram.Dents != 1 {
		t.Fatalf("seguraram a maca em %.1f", g.toys.Ram.X)
	}
	if e := happened(g, "ram-over"); len(e) != 1 || e[0].Who != 3 {
		t.Errorf("ninguém foi atropelado: %v", e)
	}
}

// readTheWalls has one person at the spot and another one at the pharmacy, with the label that goes with the paint.
func readTheWalls(t *testing.T, g *Game) {
	for range g.toys.Scrawl.Need {
		s := &g.toys.Scrawl
		p := g.player(1)
		p.pos, p.yaw = s.Eye, s.Yaw
		g.Tick(dt)
		if !s.Seen[1] {
			t.Fatal("ninguém viu o desenho do lugar certo")
		}
		picker := g.players[len(g.players)-1].id
		g.Drain()
		use(g, picker, kindBottles)
		labels := show(t, g, kindBottles).Names
		g.Handle(picker, Action{Kind: "bottle", Turn: slices.Index(labels, sketchPath(s.Face))})
	}
}

// seenFrom turns a corner of a piece of paint back into a point of the drawing.
func seenFrom(eye Vec, yaw float64, at []float64) point2 {
	x, y, z := at[0]-eye.X, at[1]-scrawlEye, at[2]-eye.Z
	sin, cos := math.Sin(yaw), math.Cos(yaw)
	deep := (-x*sin - z*cos) * scrawlSize
	return point2{(x*cos - z*sin) / deep, y / deep}
}

func TestScrawlSpots(t *testing.T) {
	h := hospital.house
	for _, s := range scrawlSpots {
		eye := Vec{s.X, s.Z, scrawlFloor}
		if h.blocked(eye, bodyWidth) || slices.ContainsFunc(h.Stairs, func(st Stair) bool { return st.holds(eye) }) {
			t.Errorf("ninguém fica parado em %v", eye)
		}
		for head := range faceParts[0] {
			for part := range 4 {
				face := []int{head, part, part, part}
				lines := strokes(face)
				pieces, lost := h.project(eye, s.Yaw, lines)
				whole, there := 0.0, 0.0
				for _, line := range lines {
					for i := 1; i < len(line); i++ {
						whole += math.Hypot(line[i][0]-line[i-1][0], line[i][1]-line[i-1][1])
					}
				}
				for _, p := range pieces {
					a, b := seenFrom(eye, s.Yaw, p[0:3]), seenFrom(eye, s.Yaw, p[3:6])
					there += math.Hypot(a[0]-b[0], a[1]-b[1])
				}
				if lost > 0 || there < 0.88*whole {
					t.Errorf("de %v, o rosto %v só tem %.0f%% dos riscos, e %d caem em móveis", eye, face, 100*there/whole, lost)
				}
			}
		}
	}
}

// From the spot, the paint falls exactly on the drawing. From two meters away, it does not.
func TestPaintOnlyMakesSenseFromTheSpot(t *testing.T) {
	h, face := hospital.house, []int{1, 1, 0, 1}
	inside := func(eye Vec, yaw float64, pieces [][12]float64) float64 {
		hits := 0
		for _, p := range pieces {
			a, b := seenFrom(eye, yaw, p[0:3]), seenFrom(eye, yaw, p[6:9])
			for _, line := range strokes(face) {
				if (cavity{way: line}).off((a[0]+b[0])/2, (a[1]+b[1])/2) < scrawlPen {
					hits++
					break
				}
			}
		}
		return float64(hits) / float64(len(pieces))
	}
	for _, s := range scrawlSpots {
		eye := Vec{s.X, s.Z, scrawlFloor}
		pieces, _ := h.project(eye, s.Yaw, strokes(face))
		if got := inside(eye, s.Yaw, pieces); got < 0.98 {
			t.Errorf("de %v, só %.0f%% da tinta cai no desenho", eye, 100*got)
		}
		for _, side := range []float64{-2, 2} {
			beside := Vec{eye.X + side*math.Cos(s.Yaw), eye.Z - side*math.Sin(s.Yaw), scrawlFloor}
			if got := inside(beside, s.Yaw, pieces); got > 0.6 {
				t.Errorf("a 2 m de %v, %.0f%% da tinta ainda cai no desenho", eye, 100*got)
			}
		}
	}
}

func TestBottlesAreAlikeButNotTheSame(t *testing.T) {
	for seed := range uint64(60) {
		g := newPlay(t, hospital, "discharge", 2+int(seed%5), seed)
		s := g.toys.Scrawl
		if len(s.Bottles) != scrawlBottles {
			t.Fatalf("%d frascos", len(s.Bottles))
		}
		for i, b := range s.Bottles {
			wrong := 0
			for k := range b {
				if b[k] != s.Face[k] {
					wrong++
				}
			}
			if wrong > 2 {
				t.Errorf("um frasco parece pouco com a receita: %v e %v", b, s.Face)
			}
			for _, other := range s.Bottles[:i] {
				if sketchPath(b) == sketchPath(other) {
					t.Errorf("dois frascos iguais: %v", b)
				}
			}
		}
	}
}

func TestWrongBottleMakesIll(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 3, 5)
	s := &g.toys.Scrawl
	use(g, 2, kindBottles)
	g.Handle(3, Action{Kind: "bottle", Turn: 0}) // not at the shelf
	wrong := slices.IndexFunc(s.Bottles, func(b []int) bool { return !slices.Equal(b, s.Face) })
	eye := s.Eye
	g.Handle(2, Action{Kind: "bottle", Turn: wrong})
	if !g.player(2).ail.ill() || s.Round != 0 || s.Eye != eye {
		t.Fatalf("o remédio errado não fez nada: %+v", g.player(2).ail)
	}
}

func TestFootprintsHelpWhoIsLost(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 2, 6)
	g.killer.timer = 500
	if len(g.scrawlThings()) != 0 {
		t.Fatal("as pegadas entregam o lugar desde o começo")
	}
	ticks(g, scrawlHelp+1)
	if list := g.scrawlThings(); len(list) != 1 || list[0].X != round2(g.toys.Scrawl.Eye.X) {
		t.Fatalf("as pegadas não apareceram: %v", list)
	}
}

// openAisle turns the crank until this aisle is open.
func openAisle(t *testing.T, g *Game, id, aisle int) {
	for range 20 {
		s := g.toys.Shelves
		if s.Aisle == aisle && s.Slide == 0 {
			return
		}
		way := 1
		if aisle < s.Aisle {
			way = -1
		}
		g.Handle(id, Action{Kind: "crank", Turn: way})
		ticks(g, shelfSlide+dt)
	}
	t.Fatalf("o corredor %d não abriu", aisle)
}

func findTheFiles(t *testing.T, g *Game) {
	s := &g.toys.Shelves
	use(g, 1, kindCrank)
	for range s.Need {
		names := show(t, g, kindCrank).Names
		id := g.finds[slices.IndexFunc(g.finds, func(o Object) bool { return o.Kind == kindFolder && strings.HasSuffix(o.Label, " de "+names[0]) })].ID
		for _, p := range g.players[1:] {
			p.pos = Vec{12, 7, -1} // out of the aisle that closes
		}
		openAisle(t, g, 1, folderAisle(id))
		who := 2 + s.Got%(len(g.players)-1)
		p, area := g.player(who), aisleArea(s.Aisle)
		if p.pos = (Vec{area.middle().X, g.objects[id].Z, -1}); g.house.blocked(p.pos, bodyWidth) {
			t.Fatalf("o corredor %d está tampado em %v", s.Aisle, p.pos)
		}
		g.Handle(who, Action{Kind: "use", ID: id})
	}
}

func TestShelvesLeaveOneAisle(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 3, 7)
	g.killer.timer = 500
	g.done.done[puzzleRam] = true
	use(g, 1, kindCrank)
	for _, aisle := range []int{1, 2, 3, 4, 5, 1} {
		openAisle(t, g, 1, aisle)
		for a := 1; a <= aisles; a++ {
			middle := aisleArea(a).middle()
			for z := trackNorth + 0.1; z < trackSouth; z += 0.2 {
				if free := !g.house.blocked(Vec{middle.X, z, -1}, bodyWidth); free != (a == aisle) {
					t.Fatalf("com o %d aberto, o corredor %d está livre: %v", aisle, a, free)
				}
			}
		}
		if n := len(slices.DeleteFunc(g.progress().Doors, func(id string) bool { return !isTrack(id) })); n != trackCount-2 {
			t.Fatalf("%d estantes fora do lugar", n)
		}
	}
}

func TestClosingAisleFlattens(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 3, 8)
	g.killer.timer = 500
	g.done.done[puzzleRam] = true
	use(g, 1, kindCrank)
	p := g.player(2)
	middle := aisleArea(aisleFirst).middle()
	p.pos = Vec{middle.X + 0.5, 3, -1} // the next aisle also covers this spot: the shelf still goes through it
	g.Handle(1, Action{Kind: "crank", Turn: 1})
	ticks(g, shelfSlide+dt)
	if p.shape.Kind != shapeFlat || g.house.blocked(p.pos, bodyWidth) {
		t.Fatalf("saiu inteiro: %+v em %v", p.shape, p.pos)
	}
	if s := g.State(); s.Players[1].Shape != shapeFlat {
		t.Error("ninguém vê quem ficou achatado")
	}
	area := aisleArea(g.toys.Shelves.Aisle)
	want := g.toys.Shelves.Want[0]
	openAisle(t, g, 1, folderAisle(want))
	area = aisleArea(folderAisle(want))
	p.pos = Vec{area.middle().X, 3, -1}
	if g.Handle(2, Action{Kind: "use", ID: want}); g.toys.Shelves.Got != 0 {
		t.Error("achatado como papel, ainda pegou a ficha")
	}
	ticks(g, flatTime)
	if p.shape.Kind != "" {
		t.Error("nunca mais voltou ao normal")
	}
	if g.Handle(2, Action{Kind: "use", ID: want}); g.toys.Shelves.Got != 1 {
		t.Error("não conseguiu pegar a ficha depois")
	}
}

func TestFilesAreOnlyInTheOpenAisle(t *testing.T) {
	for seed := range uint64(30) {
		g := newPlay(t, hospital, "discharge", 2+int(seed%5), seed)
		g.killer.timer = 500
		g.done.done[puzzleRam] = true
		use(g, 1, kindCrank)
		s := &g.toys.Shelves
		if len(s.Want) != min(2, g.Connected()-1) {
			t.Fatalf("%d fichas pedidas para %d pessoas", len(s.Want), g.Connected())
		}
		if len(s.Want) == 2 && folderAisle(s.Want[0]) == folderAisle(s.Want[1]) {
			t.Error("as duas fichas estão no mesmo corredor")
		}
		for _, id := range s.Want {
			if folderAisle(id) == s.Aisle {
				t.Error("pediram uma ficha do corredor que já estava aberto")
			}
			p := g.player(2)
			p.pos = Vec{g.objects[id].X, trackSouth + 0.4, -1}
			if g.Handle(2, Action{Kind: "use", ID: id}); s.Got != 0 {
				t.Error("pegou a ficha com o corredor fechado")
			}
		}
		// A wrong name makes a cloud of dust.
		for _, o := range g.finds {
			if o.Kind == kindFolder && folderAisle(o.ID) == s.Aisle {
				p := g.player(2)
				p.pos, p.ail = Vec{aisleArea(s.Aisle).middle().X, o.Z, -1}, Illness{}
				if g.Handle(2, Action{Kind: "use", ID: o.ID}); p.ail.Kind != illSneeze || s.Got != 0 {
					t.Error("a ficha errada passou")
				}
				break
			}
		}
	}
}

// along takes the tweezers through some points in small steps, like a hand would.
func along(g *Game, id int, points []point2) {
	for _, to := range points {
		s := &g.toys.Surgery
		at := s.At
		for range 200 {
			d := math.Hypot(to[0]-s.X, to[1]-s.Y)
			if d < 0.01 || s.At != at || s.Buzz > 0 {
				break
			}
			step := math.Min(1, 1.5/d)
			g.Handle(id, Action{Kind: "tweezers", X: s.X + (to[0]-s.X)*step, Y: s.Y + (to[1]-s.Y)*step})
		}
	}
}

func operate(t *testing.T, g *Game) {
	use(g, 1, "surgery-lamp-0")
	use(g, 1, kindDummy)
	for _, i := range g.toys.Surgery.List {
		way := slices.Clone(cavities[i].way)
		ticks(g, restTime+dt)
		along(g, 1, way)
		if !g.toys.Surgery.Held {
			t.Fatalf("a pinça não pegou %s", cavities[i].id)
		}
		slices.Reverse(way)
		along(g, 1, way)
	}
}

func TestCavitiesFitTheDummy(t *testing.T) {
	for _, c := range cavities {
		for i, p := range c.way {
			if m := c.wide / 2; p[0] < m || p[0] > bodyLong-m || p[1] < 0 || p[1] > bodyWide {
				t.Errorf("%s sai do boneco no ponto %d", c.id, i)
			}
		}
		if start, end := c.way[0], c.way[len(c.way)-1]; math.Hypot(start[0]-end[0], start[1]-end[1]) < 12 {
			t.Errorf("%s fica colado no corte", c.id)
		}
	}
}

func surgeryReady(t *testing.T, people int, seed uint64) *Game {
	g := newPlay(t, hospital, "discharge", people, seed)
	g.killer.timer, g.outbreak.Left = 500, 500
	g.done.done[puzzleScrawl], g.done.done[puzzleShelves] = true, true
	use(g, 1, kindDummy)
	return g
}

// When an object comes out, the hand is still moving, and what it does then is not a touch in the next one.
func TestTheHandRestsBetweenObjects(t *testing.T) {
	g := surgeryReady(t, 3, 9)
	s := &g.toys.Surgery
	way := slices.Clone(s.now().way)
	along(g, 1, way)
	slices.Reverse(way)
	along(g, 1, way)
	if s.At != 1 {
		t.Fatalf("saíram %d objetos", s.At)
	}
	g.Drain()
	g.Handle(1, Action{Kind: "tweezers", X: 50, Y: 25})
	g.tremor(g.player(2))
	if len(happened(g, "jolt")) > 0 || s.X != s.now().way[0][0] {
		t.Error("a mão que ainda estava saindo encostou no caminho seguinte")
	}
	ticks(g, restTime+dt)
	along(g, 1, s.now().way)
	if !s.Held {
		t.Error("depois do respiro, a pinça não andou")
	}
}

func TestTouchingTheSideStartsAgain(t *testing.T) {
	g := surgeryReady(t, 3, 9)
	s := &g.toys.Surgery
	c := s.now()
	along(g, 1, c.way)
	if !s.Held {
		t.Fatal("a pinça não chegou")
	}
	g.Drain()
	g.Handle(1, Action{Kind: "tweezers", X: c.way[0][0], Y: c.way[0][1]}) // straight through the dummy
	if e := happened(g, "jolt"); len(e) != 1 || s.Held || s.At != 0 || s.X != c.way[0][0] {
		t.Fatalf("atravessou o boneco: %v %+v", e, s)
	}
	g.Handle(1, Action{Kind: "tweezers", X: c.way[1][0], Y: c.way[1][1]})
	if s.X != c.way[0][0] {
		t.Error("mexeu enquanto ele gritava")
	}
	g.Handle(2, Action{Kind: "tweezers", X: c.way[1][0], Y: c.way[1][1]})
	if ticks(g, buzzTime+dt); s.X != c.way[0][0] {
		t.Error("quem não opera mexeu na pinça")
	}
}

func TestLampsLightWhereTheyPoint(t *testing.T) {
	g := surgeryReady(t, 3, 10)
	s := &g.toys.Surgery
	for i := range lampCount {
		s.Lit = [lampCount]float64{}
		use(g, 2, lampName(i))
		if ticks(g, 2*dt); s.lit() != 1<<i {
			t.Fatalf("o foco %d acendeu %03b", i, s.lit())
		}
		g.Handle(2, Action{Kind: "release"})
		if ticks(g, lampWarm-0.5); s.lit() != 1<<i {
			t.Error("o foco apagou na hora")
		}
		if ticks(g, 1); s.lit() != 0 {
			t.Error("o foco ficou aceso sozinho")
		}
	}
}

func TestNoiseShakesTheHand(t *testing.T) {
	shaken := 0
	for seed := range uint64(40) {
		g := surgeryReady(t, 4, seed)
		s := &g.toys.Surgery
		x, y := s.X, s.Y
		g.player(2).pos = Vec{5, 11, 2}
		g.Handle(2, Action{Kind: "noise"})
		if s.X != x || s.Y != y {
			t.Fatal("alguém longe fez a mão tremer")
		}
		put(g, 2, kindDummy)
		g.Drain()
		g.Handle(2, Action{Kind: "noise"})
		g.Handle(2, Action{Kind: "noise"})
		if e := happened(g, "tremor"); len(e) != 1 || e[0].Turn != 2 || e[0].Who != 1 {
			t.Fatalf("a mão tremeu %d vezes", len(e))
		}
		if s.X != x || s.Y != y {
			shaken++
		}
		for range 60 { // the saboteur cannot shake it forever
			ticks(g, 1)
			g.Handle(2, Action{Kind: "noise"})
		}
		if s.Shook[2] > 25 {
			t.Fatalf("a mesma pessoa fez a mão tremer %d vezes em um minuto", s.Shook[2])
		}
	}
	if shaken < 20 {
		t.Errorf("a mão só saiu do lugar em %d de 40", shaken)
	}
}

func TestSurgeryWaitsForTheOthers(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 2, 11)
	use(g, 1, kindDummy)
	use(g, 2, "surgery-lamp-1")
	if g.player(1).panel != "" || len(g.toys.Surgery.Hands) != 0 {
		t.Error("deu para operar antes da hora")
	}
}

// Whoever waits beside the gurney, as close as the browser lets them, does not push it.
func TestStandingBesideTheGurneyDoesNotPush(t *testing.T) {
	for _, side := range []float64{0.68, -0.68} {
		for _, along := range []float64{-1.2, -0.5, 0, 0.5, 1.2} {
			g := newPlay(t, hospital, "discharge", 3, 5)
			g.killer.timer = 500
			g.toys.Ram.X = 22
			g.player(2).pos = Vec{22 + along, ramLane + side, 0}
			if to, from, _ := g.lean(); to != 0 || from != 0 {
				t.Errorf("parado ao lado, em %v e %v, empurrou: %v %v", along, side, to, from)
			}
		}
	}
}

// What only one person may know does not reach the others: where the prescription comes together, which bottle is the right
// one, the files that are wanted and the way of the tweezers.
func TestDischargeKeepsItsSecrets(t *testing.T) {
	g := newPlay(t, hospital, "discharge", 4, 11)
	g.killer.timer, g.outbreak.Left = 500, 500
	use(g, 1, kindBottles)
	g.done.done[puzzleRam] = true
	use(g, 2, kindCrank)
	check := func() {
		t.Helper()
		public, _ := json.Marshal([]any{g.State(), g.progress(), g.plot})
		for _, o := range g.Drain() {
			if s, ok := o.Msg.(Show); ok {
				if p := g.player(o.To); p == nil || p.panel != s.Kind {
					t.Fatalf("%s foi para %d, que não está no painel", s.Kind, o.To)
				}
				continue
			}
			b, _ := json.Marshal(o.Msg)
			public = append(public, b...)
		}
		for _, field := range []string{"Eye", "Face", "Bottles", "Want", "Used", "List", "way"} {
			if strings.Contains(string(public), `"`+field+`"`) {
				t.Fatalf("vazou o campo %s", field)
			}
		}
	}
	at := func() bool {
		return slices.ContainsFunc(g.State().Things, func(s ThingState) bool { return s.ID == footprintsID })
	}
	for range int(scrawlHelp/dt) - 5 {
		g.Tick(dt)
		check()
		if at() {
			t.Fatal("as pegadas apareceram antes da hora")
		}
	}
	ticks(g, 1)
	if !at() {
		t.Error("as pegadas não apareceram")
	}
	g.done.done[puzzleScrawl], g.done.done[puzzleShelves] = true, true
	use(g, 3, kindDummy)
	ticks(g, 1)
	check()
}
