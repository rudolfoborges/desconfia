package game

import "math"

// The hiccups: the X-ray machine does not accept anybody jumping around, and the only cure is a scare. A scare is being out of
// somebody's sight and then right in front of them, all of a sudden. Whoever is seen coming gets the hiccups instead. The same
// place never works twice, so the group has to go around the building frightening a friend.

const (
	puzzleHiccups = "hiccups"

	hiccupFirst = 12.0 // seconds until the first person gets them
	hiccupBored = 60.0 // and after this long with the same person, they go look for somebody else
	hiccupMin   = 3.0
	hiccupMax   = 4.6
	scaresNeed  = 3
	scareGone   = 3.0  // seconds out of sight before a scare
	scareWindow = 1.6  // and this long from being seen to the button
	scareApart  = 5.0  // meters between two scares
	scareSight  = 12.0 // meters
	scareAngle  = 110 * math.Pi / 180
	scareFlops  = 2 // whoever is seen coming this many times does not frighten anybody anymore
)

const (
	kindHiccups  = "hiccups"
	kindScanDesk = "scan-desk"
)

// Hiccups is who has them, and how the others are doing. Seen and Gone are the seconds that each one has been in sight of the
// patient, and was out of it before that.
type Hiccups struct {
	On    bool
	Who   int
	Count int
	Need  int
	Wait  float64
	Next  float64
	Held  float64
	Spots []Vec
	Seen  map[int]float64
	Gone  map[int]float64
	Flops map[int]int
	Crew  map[int]bool
	Cured bool
}

func (d *draw) hiccups() {
	t := &d.toys.Hiccups
	t.On, t.Wait, t.Need = true, hiccupFirst, scaresNeed
	d.thing(slot(0, 7, 1.2, 6.5), kindHiccups, kindHiccups, "o soluço")
}

// patient is who has the hiccups now, or nil.
func (g *Game) patient() *player {
	if t := &g.toys.Hiccups; t.On && !t.Cured && t.Who != 0 {
		return g.player(t.Who)
	}
	return nil
}

// catchHiccups gives them to somebody. Everybody starts from being seen.
func (g *Game) catchHiccups(p *player) {
	t := &g.toys.Hiccups
	t.Who, t.Held, t.Next = p.id, 0, hiccupMin
	clear(t.Seen)
	clear(t.Gone)
	p.knows[puzzleHiccups] = true
	g.layHiccups()
}

// someone draws one of the people who can take part, other than this one.
func (g *Game) someone(but int) *player {
	var able []*player
	for _, p := range g.players {
		if p.free() && p.id != but {
			able = append(able, p)
		}
	}
	if len(able) == 0 {
		return nil
	}
	return able[g.rng.IntN(len(able))]
}

// watched tells if the patient has somebody in sight.
func (g *Game) watched(q, p *player) bool {
	return p.free() && q.free() && p.pos.F == q.pos.F && flat(p.pos, q.pos) <= scareSight &&
		math.Abs(turned(q.yaw, heading(q.pos, p.pos))) <= scareAngle/2 && g.house.sees(q.pos, p.pos)
}

func (g *Game) tickHiccups(dt float64) {
	t := &g.toys.Hiccups
	if !t.On || t.Cured || g.done.done[puzzleHiccups] || g.killer.state != resting {
		return
	}
	q := g.patient()
	if q == nil || !q.connected {
		if t.Wait -= dt; t.Wait <= 0 {
			if p := g.someone(t.Who); p != nil {
				g.catchHiccups(p)
				t.Wait = hiccupFirst
				g.all(Event{Kind: "hic-on", Who: p.id})
			}
		}
		return
	}
	if t.Held += dt; t.Held >= hiccupBored {
		if p := g.someone(q.id); p != nil {
			g.catchHiccups(p)
			g.all(Event{Kind: "hic-jump", Who: p.id, Turn: q.id})
			return
		}
		t.Held = 0
	}
	if t.Next -= dt; t.Next <= 0 && q.free() {
		t.Next = hiccupMin + (hiccupMax-hiccupMin)*g.rng.Float64()
		g.all(Event{Kind: "hic", Who: q.id, Turn: t.Need - t.Count, F: q.pos.F, X: round2(q.pos.X), Z: round2(q.pos.Z)})
		g.tremor(q)
	}
	for _, p := range g.players {
		if p == q {
			continue
		}
		// A glimpse shorter than the window does not spoil the surprise.
		if g.watched(q, p) {
			if t.Seen[p.id] += dt; t.Seen[p.id] > scareWindow {
				t.Gone[p.id] = 0
			}
			continue
		}
		t.Seen[p.id] = 0
		t.Gone[p.id] = math.Min(t.Gone[p.id]+dt, 2*scareGone)
	}
	g.layHiccups()
}

// layHiccups keeps what the others aim at on top of the patient.
func (g *Game) layHiccups() {
	o, ok := g.objects[kindHiccups]
	if q := g.patient(); ok && q != nil {
		o.F, o.X, o.Z = q.pos.F, q.pos.X, q.pos.Z
		g.objects[kindHiccups] = o
	}
}

// used tells if somebody has already been scared around here.
func (t *Hiccups) used(at Vec) bool {
	for _, v := range t.Spots {
		if dist(v, at) < scareApart {
			return true
		}
	}
	return false
}

func (g *Game) scare(p *player) {
	t := &g.toys.Hiccups
	q := g.patient()
	switch {
	case g.solvedNote(p, puzzleHiccups):
		return
	case q == nil || !q.free() || g.killer.state != resting:
		return
	case p == q:
		g.note(p, "hiccups-self", "")
		return
	case t.Flops[p.id] >= scareFlops && g.Connected() > 2:
		g.note(p, "hiccups-tired", q.name)
		return
	case t.Seen[p.id] == 0:
		g.note(p, "hiccups-behind", q.name)
		return
	case t.used(q.pos):
		g.note(p, "hiccups-here", q.name)
		return
	}
	g.done.idle = 0
	p.knows[puzzleHiccups] = true
	at := Event{Who: q.id, Turn: p.id, F: q.pos.F, X: round2(q.pos.X), Z: round2(q.pos.Z)}
	if t.Gone[p.id] < scareGone || t.Seen[p.id] > scareWindow {
		t.Flops[p.id]++
		p.mess++
		if t.Count > 0 {
			t.Count--
			t.Spots = t.Spots[:len(t.Spots)-1]
		}
		g.catchHiccups(p)
		at.Kind, at.Who, at.Turn = "hic-caught", p.id, q.id
		g.all(at)
		g.news()
		return
	}
	t.Count++
	t.Spots = append(t.Spots, q.pos)
	t.Crew[p.id], t.Crew[q.id] = true, true
	t.Held = 0
	clear(t.Seen)
	clear(t.Gone)
	at.Kind, at.ID = "hic-scared", "more"
	if t.Count >= t.Need {
		t.Cured, t.Who, at.ID = true, 0, "cured"
	}
	g.all(at)
	g.news()
}

// useScanDesk takes the picture. With somebody jumping, it comes out blurred.
func (g *Game) useScanDesk(p *player) {
	t := &g.toys.Hiccups
	if g.solvedNote(p, puzzleHiccups) {
		return
	}
	p.knows[puzzleHiccups] = true
	if !t.Cured {
		who := ""
		if q := g.patient(); q != nil {
			who = q.name
		}
		if who == "" {
			g.note(p, "scan-early", "")
			return
		}
		g.note(p, "scan-blur", who)
		return
	}
	g.solve(puzzleHiccups, g.team(p, t.Crew)...)
}

func (g *Game) hiccupThings() []ThingState {
	if g.toys.Hiccups.Cured {
		o := g.objects[kindScanDesk]
		return []ThingState{{ID: kindScanDesk, F: o.F, X: o.X, Z: o.Z, N: 1}}
	}
	q := g.patient()
	if q == nil || g.done.done[puzzleHiccups] {
		return nil
	}
	return []ThingState{{ID: kindHiccups, F: q.pos.F, X: round2(q.pos.X), Z: round2(q.pos.Z), Yaw: float64(g.toys.Hiccups.Count), N: q.id}}
}
