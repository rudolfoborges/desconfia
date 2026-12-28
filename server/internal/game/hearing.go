package game

import "math"

// The killer can hear. Whoever laughs or speaks up in a hiding place makes him leave his route and come sniffing.
// Hold the laugh and he gives up; laugh again in front of him and the person is caught.
// The person's own browser measures the noise, with their microphone. Without a microphone, nobody is heard.

const (
	earshot       = 10.0 // metres on foot between him and the hiding place
	sniffing      = 5.0  // seconds sniffing
	looking       = 2.5  // the same, when it was the bell that he heard
	mercy         = 1.5  // the start of them, so that there is time to swallow the laugh
	sniffsPerPass = 3    // after that he is tired, or the pass would never end
)

// Lines heard-<n>, gives-up-<n> and laughed-<n>, in web/src/lines.json.
const (
	heardLines  = 3
	giveUpLines = 3
	laughLines  = 3
)

// detour is the way to a hiding place: going, sniffing and coming back to where he left the route.
type detour struct {
	path   []Vec
	next   int
	nose   int     // the point of the path where he stops to sniff
	sniff  float64 // how much sniffing is left
	prey   int     // who laughed in the hiding place; 0 when it was the bell
	visits int     // how many detours he has made in this pass
	chased float64 // seconds he has spent chasing the bell in this pass
	listen float64 // how long he will still listen, after the first ring of the bell
}

func (d detour) active() bool { return len(d.path) > 0 }

// after says whether he is still going to the noise, or sniffing around it, and not on the way back to the route.
func (d detour) after() bool { return d.active() && (d.next <= d.nose || d.sniff > 0) }

// noise is a noise that somebody made. Outside a hiding place and the sheet, or with him far away or down, nothing happens.
func (g *Game) noise(p *player) {
	k := &g.killer
	covered := g.covered(p) && p.free()
	if k.state != walking || k.blind() || p.hide == "" && !covered {
		return
	}
	if d := &k.detour; d.active() {
		if d.prey == p.id && d.sniff > 0 && d.sniff < sniffing-mercy && (!covered || k.pos.F == p.pos.F && flat(k.pos, p.pos) <= sheetReach) {
			g.pullOut(p)
		}
		return
	}
	if k.visits >= sniffsPerPass {
		return
	}
	if covered && flat(p.pos, k.pos) > earshot {
		return // walking is never shorter than this, and the whole house takes long to walk
	}
	away, short := 0.0, 0.0
	var far map[square]float64
	if covered {
		far, short = g.walks.from(p.pos), sheetGap
		away = to(far, k.pos)
	} else {
		away = g.walkTo(p.hide, k.pos)
		far = g.toHide[p.hide]
	}
	if away > earshot || !g.investigate(far, p.id, short) {
		return
	}
	k.visits++
	p.giggles++
	g.all(Event{Kind: "heard", Who: p.id, ID: p.hide})
	g.note(p, "heard-it", "")
	g.say("heard", heardLines)
}

// investigate sends the killer to the noise, to sniff it and come back to where he left the route.
// far is the distance from each square to the noise. If he was already on a detour, he only changes direction.
// With short, he stops that many meters before it.
func (g *Game) investigate(far map[square]float64, prey int, short float64) bool {
	k := &g.killer
	home := k.pos
	if k.detour.active() {
		home = k.path[len(k.path)-1]
	}
	path, back := g.walks.path(far, k.pos), g.walks.path(far, home)
	if len(path) == 0 || len(back) == 0 {
		return false
	}
	if short > 0 {
		path, back = stopShort(k.pos, path, short), stopShort(home, back, short)
	}
	nose := len(path) - 1
	for i := len(back) - 2; i >= 0; i-- { // the last point of the way back is the noise itself
		path = append(path, back[i])
	}
	k.detour = detour{path: append(path, home), nose: nose, prey: prey, visits: k.visits, chased: k.chased}
	return true
}

func (g *Game) pullOut(p *player) {
	k := &g.killer
	k.sniff, k.prey, k.gloat = 0, 0, gloating
	g.all(Event{Kind: "laughed", Who: p.id, ID: p.hide})
	p.hide = ""
	g.lock(p)
	g.say("laughed", laughLines)
}

// stepDetour takes the killer along the detour and, in front of the hiding place, lets him sniff.
func (g *Game) stepDetour(dt float64) {
	k := &g.killer
	if k.sniff > 0 {
		if p := g.player(k.prey); p != nil && p.hide != "" {
			k.turn(heading(k.pos, g.objects[p.hide].pos()), dt)
		} else if p != nil && g.covered(p) {
			k.turn(heading(k.pos, p.pos), dt)
		}
		if k.sniff -= dt; k.sniff <= 0 {
			k.sniff, k.prey = 0, 0
			g.say("gives-up", giveUpLines)
		}
		return
	}
	if k.prey == 0 && k.detour.after() {
		k.chased += dt
	}
	step := k.speed() * dt
	for step > 0 {
		if step = g.walkKiller(k.path[k.detour.next], step, dt); step == 0 {
			return
		}
		at := k.detour.next
		k.detour.next++
		if k.detour.next == len(k.path) {
			k.detour = detour{visits: k.visits, chased: k.chased}
			return
		}
		if at == k.nose {
			if k.sniff = sniffing; k.prey == 0 {
				k.sniff = looking
			}
			g.all(Event{Kind: "sniff", Who: k.prey})
			return
		}
	}
}

// walkKiller walks up to step metres towards goal and returns what is left of them, or zero if he has not arrived.
func (g *Game) walkKiller(goal Vec, step, dt float64) float64 {
	k := &g.killer
	d := flat(k.pos, goal)
	if d <= step {
		k.pos = goal
		return math.Max(step-d, 1e-9)
	}
	k.turn(heading(k.pos, goal), dt)
	k.pos.X += (goal.X - k.pos.X) / d * step
	k.pos.Z += (goal.Z - k.pos.Z) / d * step
	k.pos = g.house.settle(k.pos)
	return 0
}

func (k *killer) turn(to, dt float64) {
	k.yaw += math.Max(-killerTurn*dt, math.Min(killerTurn*dt, turned(k.yaw, to)))
}
