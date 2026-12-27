package game

import (
	"math"
	"testing"
)

// atSea starts a match on the ship with the sea calm and the killer far away.
func atSea(t *testing.T, people int, seed uint64) *Game {
	t.Helper()
	g := newPlay(t, cruise, cruise.Plots[0].ID, people, seed)
	g.killer.timer = 500
	return g
}

// tilt puts the ship on the slope right now, to one side.
func tilt(g *Game, side float64) { g.wave.Phase, g.wave.Left, g.wave.Side = tilting, waveTilt, side }

func TestOnlyShipsHaveWaves(t *testing.T) {
	g := newTestGame(t, 2)
	for range int(600 / dt) {
		if g.Tick(dt); g.State().Sea != nil {
			t.Fatal("a mansão balançou")
		}
	}
}

// The whistle always comes before, for the same time, and the floor goes back to level.
func TestWaveWarnsBefore(t *testing.T) {
	g := atSea(t, 2, 1)
	g.killer.timer = 1e6
	var calmFor, warned, tilted float64
	waves, sides := 0, map[float64]bool{}
	for range int(1500 / dt) {
		g.Tick(dt)
		switch s := g.State().Sea; {
		case s == nil:
			if tilted > 0 {
				if math.Abs(warned-waveWarning) > 0.11 || math.Abs(tilted-waveTilt) > 0.11 {
					t.Fatalf("avisou por %.2f s e inclinou por %.2f s", warned, tilted)
				}
				waves++
				calmFor, warned, tilted = 0, 0, 0
			}
			calmFor += dt
		case !s.Tilting:
			if warned == 0 && waves > 0 && (calmFor < waveEvery-1 || calmFor > 2*waveEvery+1) {
				t.Fatalf("a onda voltou depois de %.0f s", calmFor)
			}
			warned += dt
		default:
			sides[s.Side] = true
			tilted += dt
		}
	}
	if waves < 10 || len(sides) != 2 {
		t.Fatalf("%d ondas, lados %v", waves, sides)
	}
}

// No wave during the countdown, at most one per visit, and the killer always ends his visit without crossing a wall.
func TestWaveNeverDecidesTheMatch(t *testing.T) {
	buckets, visits := 0, 0
	for seed := range uint64(12) {
		g := atSea(t, 2, seed)
		g.cfg.Duration, g.left = 1e6, 1e6
		g.killer.timer = 20
		for _, id := range []string{"door-engine", "door-bridge"} {
			g.done.open[id] = true
		}
		g.rebuild()
		waves, pass := 0, 0
		was := calm
		for range int(1500 / dt) {
			for _, p := range g.players { // far from everything, so that every visit goes to the end
				p.pos, p.grace = Vec{5, 6, 2}, 99
			}
			before := g.killer
			g.Tick(dt)
			k := g.killer
			if k.pass != pass {
				pass, waves = k.pass, 0
				visits++
			}
			if k.state == warning && g.wave.Phase != calm {
				t.Fatalf("semente %d: onda na contagem do apagão", seed)
			}
			if k.state == walking {
				if was == calm && g.wave.Phase == rising {
					waves++
				}
				if waves > 1 {
					t.Fatalf("semente %d: %d ondas na mesma passagem", seed, waves)
				}
				if g.house.blocked(k.pos, 0.2) {
					t.Fatalf("semente %d: o assassino foi parar dentro de algo em %v, %+v", seed, k.pos, k.sea)
				}
				if before.state == walking && flat(before.pos, k.pos) > seasickSpeed*dt+0.01 {
					t.Fatalf("semente %d: ele pulou de %v para %v", seed, before.pos, k.pos)
				}
			}
			if has(g, event("bucket")) {
				buckets++
			}
			was = g.wave.Phase
		}
	}
	if buckets < 5 || buckets > visits/2 {
		t.Fatalf("ele chegou ao balde %d vezes em %d passagens", buckets, visits)
	}
}

func TestSeasickKillerSeesNobody(t *testing.T) {
	g := atSea(t, 2, 3)
	k := &g.killer
	k.state, k.route, k.pos, k.next, k.trip, k.yaw = walking, cruise.routes[0], Vec{18.4, 4.2, 0}, 3, 99, math.Pi/2
	ana := g.player(1)
	ana.pos = Vec{16.4, 4.2, 0}
	if !g.seekBucket() || !g.State().Killer.Sick || !g.State().Killer.Blind {
		t.Fatal("deveria correr para o balde, sem enxergar ninguém")
	}
	arrived := false
	for range int(20 / dt) {
		if k.state != walking {
			break
		}
		g.Tick(dt)
		arrived = arrived || has(g, event("bucket"))
		if ana.closet != "" {
			t.Fatal("prendeu alguém enquanto passava mal")
		}
	}
	if !arrived || k.state != resting || k.sea.busy() {
		t.Fatalf("depois do balde, ele desiste da noite: chegou %v, %+v", arrived, k)
	}
}

// Every floor has a bucket, in a free spot he can reach from his routes.
func TestBucketsAreWithinReach(t *testing.T) {
	h := opened(cruise)
	far := newWalks(h).from(cruise.spawns[0])
	floors := map[int]bool{}
	for _, o := range cruise.house.Objects {
		if o.Kind != kindBucket {
			continue
		}
		b := o.pos()
		floors[b.F] = true
		if h.blocked(b, bodyWidth) || math.IsInf(to(far, b), 1) {
			t.Errorf("o balde em %v está preso", b)
		}
	}
	if len(floors) != len(cruise.house.Floors) {
		t.Errorf("baldes só nos andares %v", floors)
	}
}

func TestWaveMovesPeels(t *testing.T) {
	g := atSea(t, 2, 4)
	g.peels = []Peel{{Owner: 1, At: Vec{11.5, 4, 0}}, {Owner: 2, At: Vec{11.5, 8, 2}}} // open floor, and by the pool
	tilt(g, 1)
	ticks(g, waveTilt)
	if moved := g.peels[0].At.Z - 4; moved < 2 || moved > 3 {
		t.Errorf("a casca andou %.2f m", moved)
	}
	tilt(g, -1)
	ticks(g, waveTilt)
	for _, c := range g.peels {
		if g.house.blocked(c.At, bodyRadius-0.02) {
			t.Errorf("a casca entrou em um móvel: %v", c.At)
		}
	}
}

func TestWaveShakesWhatIsCarried(t *testing.T) {
	g := atSea(t, 2, 5)
	ana, bia := g.player(1), g.player(2)
	ana.holding, ana.pos, bia.pos = true, Vec{13, 4, 0}, Vec{20, 9, 2}
	tilt(g, 1)
	ticks(g, waveTilt-0.1)
	alone := ana.sway
	if !ana.holding || alone < 0.3 || alone > 0.6 {
		t.Fatalf("parada, a bandeja balançou %.2f", alone)
	}
	ana.sway, bia.pos = 0, Vec{13.6, 4, 0}
	tilt(g, 1)
	ticks(g, waveTilt-0.1)
	if ana.sway > alone*0.6 {
		t.Errorf("com ajuda, balançou %.2f; sozinha, %.2f", ana.sway, alone)
	}
	ana.sway = 0.9
	tilt(g, 1)
	if ticks(g, waveTilt); ana.holding {
		t.Error("quem já vinha balançando deveria derrubar tudo")
	}
}

// Running along the slope is faster than any run on level ground, and the server has to accept it.
func TestSlopeSpeedIsAccepted(t *testing.T) {
	g := atSea(t, 2, 6)
	p := g.player(1)
	p.pos, p.budget = Vec{11.5, 2.4, 0}, 0
	tilt(g, 1)
	for range int(0.6 / dt) {
		g.Tick(dt)
		g.Handle(1, Action{Kind: "move", X: p.pos.X, Z: p.pos.Z + (4+waveDrift)*dt, Run: true})
	}
	if want := 2.4 + 0.6*(4+waveDrift); math.Abs(p.pos.Z-want) > 0.01 {
		t.Errorf("parou em %.2f, e deveria estar em %.2f", p.pos.Z, want)
	}
}

func TestMeetingCalmsTheSea(t *testing.T) {
	g := atSea(t, 4, 7)
	tilt(g, 1)
	put(g, 1, kindBell)
	if g.Handle(1, Action{Kind: "gather"}); !g.meeting.active() || g.State().Sea != nil {
		t.Fatalf("reunião %v, mar %+v", g.meeting.active(), g.State().Sea)
	}
}
