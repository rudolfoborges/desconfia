package game

import "math"

// The tower of glasses: each glass swings over the tower until somebody lets it go. A bad moment bends the tower, and
// the next person, never the same one, can bend it back from the other side. The ship has its own opinion.

const (
	puzzleGlasses = "glasses"

	glassSwing  = 1.7   // radians per second, with an empty table
	glassHurry  = 0.13  // more for each glass
	glassMiss   = 0.85  // farther than this, it does not even touch the tower
	glassBend   = 0.5   // how much of the distance turns into lean
	glassWait   = 0.9   // seconds until the next glass hangs
	glassSag    = 0.035 // per second, a crooked tower gets worse with people around it
	glassSea    = 0.11  // per second, for the wave on a full tower
	glassNear   = 3.5
	glassMemory = 0.5 // how old the picture on somebody's screen can be
)

type Glasses struct {
	Need  int
	Up    int     // glasses standing
	Lean  float64 // from -1 to 1, where it falls
	Phase float64 // of the swing
	Wait  float64
	Last  int // who dropped the last one
}

func (d *draw) glasses() { d.toys.Glasses.Need = 5 + (d.people+1)/2 }

func (t Glasses) pace() float64 { return glassSwing + glassHurry*float64(t.Up) }

// swung is where the glass was for somebody whose screen is a bit behind. What nobody could have seen does not count.
func (t Glasses) swung(shown float64) float64 {
	for late := 0.0; late <= glassMemory; late += 0.02 {
		if at := math.Sin(t.Phase - late*t.pace()); math.Abs(at-shown) < 0.06 {
			return at
		}
	}
	return math.Sin(t.Phase)
}

// stack lets go of the glass. shown is where the person saw it.
func (g *Game) stack(p *player, shown float64) {
	t := &g.toys.Glasses
	if !p.free() || !g.near(p, kindTower) || g.solvedNote(p, puzzleGlasses) || t.Need == 0 {
		return
	}
	if p.busy() {
		g.note(p, "maos-cheias", "")
		return
	}
	if t.Last == p.id && g.Connected() > 1 {
		g.note(p, "glasses-turn", "")
		return
	}
	if t.Wait > 0 {
		return
	}
	at := t.swung(shown)
	t.Wait, t.Last = glassWait, p.id
	p.knows[puzzleGlasses] = true
	g.done.idle = 0
	if math.Abs(at) > glassMiss {
		p.mess++
		g.all(Event{Kind: "shatter", Who: p.id, ID: kindTower, X: round2(at)})
		return
	}
	t.Up++
	t.Lean += at * glassBend
	g.all(Event{Kind: "glass", Who: p.id, ID: kindTower, X: round2(at), Turn: t.Up})
	switch {
	case math.Abs(t.Lean) >= 1:
		p.mess++
		g.collapse(p.id)
	case t.Up >= t.Need:
		g.solve(puzzleGlasses, g.around(kindTower, glassNear, p)...)
	default:
		g.all(g.progress())
	}
}

func (g *Game) collapse(by int) {
	t := &g.toys.Glasses
	t.Up, t.Lean, t.Wait, t.Last = 0, 0, 2.5, 0
	g.all(Event{Kind: "collapse", Who: by, ID: kindTower})
	g.all(g.progress())
}

// around is who acted plus everybody close enough to have helped.
func (g *Game) around(id string, reach float64, actor *player) []*player {
	list := []*player{actor}
	for _, p := range g.players {
		if p != actor && p.free() && dist(p.pos, g.objects[id].pos()) <= reach {
			list = append(list, p)
		}
	}
	return list
}

func (g *Game) tickGlasses(dt float64) {
	t := &g.toys.Glasses
	if t.Need == 0 || g.done.done[puzzleGlasses] {
		return
	}
	t.Phase = math.Mod(t.Phase+t.pace()*dt, 2*math.Pi)
	t.Wait = math.Max(0, t.Wait-dt)
	if t.Up == 0 || g.killer.state != resting {
		return
	}
	tall := float64(t.Up) / float64(t.Need)
	if g.tilting() {
		t.Lean += g.wave.Side * glassSea * tall * dt
	}
	for _, p := range g.players {
		if p.free() && dist(p.pos, g.objects[kindTower].pos()) <= glassNear {
			t.Lean += t.Lean * glassSag * dt
			break
		}
	}
	if math.Abs(t.Lean) >= 1 {
		g.collapse(0)
	}
}

// glassThings sends the tower and, apart, whose turn it is not.
func (g *Game) glassThings() []ThingState {
	t := &g.toys.Glasses
	if t.Need == 0 {
		return nil
	}
	if g.done.done[puzzleGlasses] {
		return []ThingState{{ID: kindTower, X: round2(t.Lean), N: t.Need}}
	}
	tower := ThingState{ID: kindTower, X: round2(t.Lean), Z: round2(t.Phase), N: t.Up}
	if t.Wait > 0 {
		tower.Yaw = 1 // nothing hangs yet
	}
	return []ThingState{tower, {ID: "glass-last", N: t.Last}}
}
