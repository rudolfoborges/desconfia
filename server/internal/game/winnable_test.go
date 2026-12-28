package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// Joga todos os enredos de todos os cenários do começo ao fim, só com ações que uma pessoa conseguiria fazer.
// Cada enigma tem um jeito de ser resolvido aqui: enigma novo precisa do dele.

func newPlay(t *testing.T, s Scenario, plot string, people int, seed uint64) *Game {
	t.Helper()
	g := New(Default, s, rand.New(rand.NewPCG(seed, 7)))
	plays := map[string]int{}
	for _, p := range s.Plots {
		if p.ID != plot {
			plays[p.ID] = 1
		}
	}
	for i := range people {
		id, _ := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16))
		g.Remember(id, plays)
	}
	g.Handle(1, Action{Kind: "start"})
	if g.plot.ID != plot {
		t.Fatalf("começou %q, e não %q", g.plot.ID, plot)
	}
	g.Drain()
	return g
}

func ticks(g *Game, seconds float64) {
	for t := 0.0; t < seconds; t += dt {
		g.Tick(dt)
	}
}

// show devolve o último painel deste tipo que alguém recebeu, e confere que não foi para a casa toda.
func show(t *testing.T, g *Game, kind string) Show {
	t.Helper()
	var last *Show
	for _, o := range g.Drain() {
		if s, ok := o.Msg.(Show); ok && s.Kind == kind {
			if o.To == 0 {
				t.Fatalf("o painel %s foi para todo mundo", kind)
			}
			last = &s
		}
	}
	if last == nil {
		t.Fatalf("ninguém recebeu o painel %s", kind)
	}
	return *last
}

func digits(nums []int) string {
	code := ""
	for _, n := range nums {
		code += fmt.Sprint(n)
	}
	return code
}

// carry leva duas pessoas até a carga e dali até o destino, um metro por vez, por onde dá para andar.
func carry(t *testing.T, g *Game) {
	load, stand := kindLoad, g.objects[kindStand].pos()
	use(g, 1, load)
	use(g, 2, load)
	if len(g.haulers()) != 2 {
		t.Fatal("duas pessoas não conseguiram pegar a carga")
	}
	far := g.walks.from(stand)
	at := g.toys.Load.At
	var path []Vec
	for sq, steps := nearest(far, at), 0; far[sq] > 0 && steps < 2000; steps++ {
		for _, n := range g.walks.house.around(sq) {
			if d, ok := far[n]; ok && d < far[sq] {
				sq = n
				break
			}
		}
		path = append(path, sq.pos())
	}
	for i, p := range path {
		g.player(1).pos = p
		g.player(2).pos = path[max(0, i-4)] // um metro atrás
		ticks(g, 3*dt)
		if g.done.done[puzzleLoad] {
			return
		}
		if len(g.haulers()) != 2 {
			t.Fatalf("a carga caiu no caminho, em %v", p)
		}
	}
	t.Fatalf("a carga não chegou: parou em %v, longe de %v", g.toys.Load.At, stand)
}

func nearest(far map[square]float64, p Vec) square {
	best, c := square{}, squareAt(p)
	for sq, d := range far {
		if sq.f == c.f && dist(sq.pos(), p) < 1 && (best == square{} || d < far[best]) {
			best = sq
		}
	}
	return best
}

func readAll(g *Game) {
	for _, o := range slices.Clone(g.finds) {
		if o.Kind == kindLetter || o.Kind == kindBook || o.Kind == kindMark {
			use(g, 1, o.ID)
		}
	}
}

var solvers = map[string]func(*testing.T, *Game){
	puzzleClock: func(t *testing.T, g *Game) { solveClock(g) },
	puzzleSafe: func(t *testing.T, g *Game) {
		use(g, 1, kindSafe)
		g.Handle(1, Action{Kind: "code", Code: g.mystery.code})
	},
	puzzleWires: func(t *testing.T, g *Game) {
		who := 1
		for _, o := range g.plot.Objects {
			if o.Kind == kindPanel {
				use(g, who, o.ID)
				who++
			}
		}
		for !g.done.done[puzzleWires] {
			g.Handle(1+g.wires.step%2, Action{Kind: "pull", Turn: g.wires.order[g.wires.step]})
		}
	},
	puzzleChest: func(t *testing.T, g *Game) {
		use(g, 1, kindChest)
		g.Handle(1, Action{Kind: "symbols", Code: symbolCode(g)})
	},
	puzzleSeats: func(t *testing.T, g *Game) {
		use(g, 1, kindSeats)
		g.Handle(1, Action{Kind: "seats", Code: seatCode(g)})
	},
	puzzleBand: func(t *testing.T, g *Game) { playTune(g, 1, 2) },
	puzzleToast: func(t *testing.T, g *Game) {
		use(g, 1, kindTray)
		put(g, 2, kindTable)
		use(g, 1, kindTable)
	},
	puzzleStew: func(t *testing.T, g *Game) {
		for i, id := range g.mystery.recipe {
			use(g, 1+i%2, id)
			use(g, 1+i%2, "caldeirao")
		}
	},
	puzzleFace: func(t *testing.T, g *Game) {
		use(g, 1, kindLocket)
		face := show(t, g, kindLocket).Nums
		use(g, 2, kindEasel)
		g.Handle(2, Action{Kind: "face", Code: digits(face)})
	},
	puzzlePet: func(t *testing.T, g *Game) {
		pet := &g.toys.Pet
		for try := 0; try < 4 && pet.Stuck <= 0; try++ {
			next := pet.Stops[(pet.At+1)%len(pet.Stops)]
			g.player(2).pos = Vec{next.X + 1, next.Z, next.F}
			if g.house.crosses(g.player(2).pos, next, Box.wall) {
				g.player(2).pos = Vec{next.X - 1, next.Z, next.F}
			}
			g.player(1).pos = Vec{pet.Pos.X + 0.5, pet.Pos.Z, pet.Pos.F}
			for i := 0; i < 300 && pet.Stuck <= 0; i++ {
				g.Tick(dt)
				g.player(1).pos.F = 1 // quem espantou some de perto
			}
		}
		if pet.Stuck <= 0 {
			t.Fatal("o bicho não ficou encurralado")
		}
		use(g, 2, kindPet)
	},
	puzzleLoad: carry,
	puzzleStamps: func(t *testing.T, g *Game) {
		for i, id := range g.toys.Stamps.Order {
			use(g, 1+i%2, paperID)
			use(g, 1+i%2, id)
			g.Handle(1+i%2, Action{Kind: "drop"})
		}
		use(g, 1, paperID)
		use(g, 1, kindNotary)
	},
	puzzleCandles: func(t *testing.T, g *Game) {
		for i, o := range slices.DeleteFunc(slices.Clone(g.finds), func(o Object) bool { return o.Kind != kindCandle }) {
			use(g, 1+i%2, o.ID)
		}
	},
	puzzleGhost: func(t *testing.T, g *Game) {
		use(g, 1, kindBall)
		use(g, 2, kindAlbum)
		traits := show(t, g, kindAlbum).Nums
		who := 0
		for q := range ghostTraits {
			g.Handle(1, Action{Kind: "ask", Turn: q})
			var answer, crossed int
			for _, o := range g.Drain() {
				if s, ok := o.Msg.(Show); ok && s.Kind == "resposta" {
					answer = s.Nums[1]
				} else if ok && s.Kind == "humor" {
					crossed = s.Nums[1]
				}
			}
			who |= (answer ^ crossed) << q
		}
		g.Handle(1, Action{Kind: "accuse-ghost", Turn: slices.Index(traits, who)})
	},
	puzzleDance: func(t *testing.T, g *Game) {
		use(g, 1, kindSteps)
		steps := show(t, g, kindSteps).Nums[1:]
		for _, n := range steps {
			put(g, 2, kindTile+"-"+fmt.Sprint(n))
			ticks(g, danceStay+0.1)
			g.player(2).pos.X += 40 // sai de cima entre um passo e outro
			g.Tick(dt)
		}
	},
	puzzleBoard: func(t *testing.T, g *Game) {
		for _, p := range g.players {
			use(g, p.id, kindBoard)
		}
		b := &g.toys.Board
		for _, letter := range b.Word {
			n := float64(letter - 'A')
			goal := Push{math64mod(n, boardCols) + 0.5, float64(int(n)/int(boardCols)) + 0.5}
			typed := b.Typed
			for i := 0; i < 400 && b.Typed == typed && !g.done.done[puzzleBoard]; i++ {
				dx, dz := goal.X-b.X, goal.Z-b.Z
				if dx*dx+dz*dz < 0.02 {
					dx, dz = 0, 0
				}
				for _, p := range g.players {
					g.Handle(p.id, Action{Kind: "push", X: dx * 3, Z: dz * 3})
				}
				g.Tick(dt)
			}
		}
	},
	puzzleOrder: func(t *testing.T, g *Game) {
		use(g, 1, kindPhone)
		order := show(t, g, kindPhone).Nums
		use(g, 2, kindCounter)
		g.Handle(2, Action{Kind: "dish", Code: digits(order[1:])})
		use(g, 2, fmt.Sprintf("hospede-%d", order[0]))
	},
	puzzleTwins: func(t *testing.T, g *Game) {
		for id := range g.toys.Twins.Odd {
			use(g, 1, id)
		}
		use(g, 2, kindBuzzer)
	},
	puzzleSocks: func(t *testing.T, g *Game) {
		in := g.toys.Socks.In
		for a := range in {
			for b := range in {
				if a != b && in[a] == in[b] && !g.toys.Socks.Paired[a] && !g.toys.Socks.Paired[b] {
					use(g, 1, a)
					use(g, 2, b)
					g.Handle(1, Action{Kind: "pair"})
				}
			}
		}
	},
	puzzleBoiler: func(t *testing.T, g *Game) {
		b := g.toys.Boiler
		var ids []string
		for id := range b.Weights {
			ids = append(ids, id)
		}
		use(g, 1, kindBoiler)
		var right []string
		for set := range 1 << len(ids) {
			total, open := 0, []string(nil)
			for i, id := range ids {
				if set>>i&1 == 1 {
					total, open = total+b.Weights[id], append(open, id)
				}
			}
			if total == b.Target {
				if right != nil {
					t.Fatal("duas combinações dão a mesma pressão")
				}
				right = open
			}
		}
		for _, id := range right {
			use(g, 2, id)
		}
		ticks(g, boilerHold+0.2)
	},
	puzzleWake: func(t *testing.T, g *Game) {
		use(g, 1, kindKeys)
		for !g.done.done[puzzleWake] {
			use(g, 2, fmt.Sprintf("hospede-%d", show(t, g, kindKeys).Nums[0]))
		}
	},
	puzzlePhoto: func(t *testing.T, g *Game) {
		use(g, 1, kindCamera)
		for !g.done.done[puzzlePhoto] {
			pose := show(t, g, kindCamera).Nums[2:]
			for i := 0; i < len(pose); i += 2 {
				p := g.player(2 + i/2)
				put(g, p.id, fmt.Sprintf("posicao-%d", pose[i]))
				p.yaw = heading(p.pos, g.objects[kindCamera].pos()) + []float64{0, 3.14, 1.57, -1.57}[pose[i+1]]
			}
			g.Handle(1, Action{Kind: "snap"})
		}
	},
	puzzleRescue: saveTheDolls,
	puzzleMelon: func(t *testing.T, g *Game) {
		for i, p := range g.players {
			p.pos = Vec{13.2 + 0.6*float64(i), 4, 0}
		}
		rollTheMelon(g, 0.4, 300)
		for _, p := range g.players {
			p.fall = false
		}
	},
	puzzleLeak: dryTheHull,
	puzzleHelm: sailThrough,
	puzzleBill: func(t *testing.T, g *Game) {
		use(g, 1, kindTill)
		g.Handle(1, Action{Kind: "code", Code: g.mystery.code})
	},
}

func math64mod(n, m float64) float64 { return n - m*float64(int(n/m)) }

func TestEveryPlotIsWinnable(t *testing.T) {
	eachPlot(t, func(t *testing.T, s Scenario, p Plot) {
		for seed := range uint64(40) {
			people := 2 + int(seed%5)
			g := newPlay(t, s, p.ID, people, seed)
			for door := range p.doors {
				if use(g, 1, door); g.done.open[door] {
					t.Fatalf("a %s abriu sem enigma", door)
				}
			}
			readAll(g)
			for _, z := range p.Puzzles {
				g.killer.timer = 500 // sem apagão no meio da conta
				state := g.progress().Puzzles[slices.IndexFunc(p.Puzzles, func(o Puzzle) bool { return o.ID == z.ID })]
				if !state.Open {
					t.Fatalf("semente %d: %s ainda está fechado", seed, z.ID)
				}
				if counted := z.Clues != ""; counted != (state.Total > 0) {
					t.Fatalf("semente %d: %s conta %q e tem %d pistas", seed, z.ID, z.Clues, state.Total)
				}
				g.Drain()
				solvers[z.ID](t, g)
				if !g.done.done[z.ID] {
					t.Fatalf("semente %d, %d pessoas: %s não foi resolvido", seed, people, z.ID)
				}
				for _, person := range g.players {
					if person.panel != "" && z.ID != puzzleClock && z.ID != puzzleWires {
						t.Fatalf("%s: %d ficou preso no painel %s", z.ID, person.id, person.panel)
					}
				}
				for door := range p.doors {
					use(g, 1, door)
				}
			}
			doors := slices.DeleteFunc(g.progress().Doors, func(id string) bool { return isNightDoor(id) && !slices.Contains(p.cleared, id) })
			if len(doors) != len(p.doors)+len(p.cleared) || !g.file.voting {
				t.Fatalf("semente %d: portas %v, resposta %v", seed, g.progress().Doors, g.file.voting)
			}
			g.Drain()
			if use(g, 2, p.Letter); !has(g, func(to int, o Open) bool { return to == 2 && o.Kind == "carta" }) {
				t.Fatalf("a carta deveria estar em %s", p.Letter)
			}
			for i := range people {
				g.Handle(1+i, Action{Kind: "vote", Code: truth(g)})
			}
			g.Tick(dt)
			if g.Phase() != Over || !g.result.Won || g.result.Solved != len(p.Puzzles) {
				t.Fatalf("semente %d: a resposta certa não salvou a vítima: %+v", seed, g.result)
			}
		}
	})
}
