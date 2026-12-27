package game

import "math"

// O assassino ouve. Quem ri ou fala alto no esconderijo faz ele largar a rota e ir cheirar de perto.
// Segurando o riso, ele desiste; rindo de novo na frente dele, a pessoa é pega.
// Quem mede o barulho é o navegador, pelo microfone da própria pessoa. Sem microfone, ninguém é ouvido.

const (
	earshot       = 10.0 // metros a pé entre ele e o esconderijo
	sniffing      = 5.0  // segundos farejando
	looking       = 2.5  // o mesmo, quando foi o sino que ele ouviu
	mercy         = 1.5  // o começo deles, para dar tempo de engolir o riso
	sniffsPerPass = 3    // depois disso ele cansa, senão a passagem não acaba
)

// Falas ouvi-<n>, desiste-<n> e riu-<n>, em web/src/lines.json.
const (
	heardLines  = 3
	giveUpLines = 3
	laughLines  = 3
)

// detour é o desvio até um esconderijo: a ida, as fungadas e a volta ao ponto em que ele largou a rota.
type detour struct {
	path   []Vec
	next   int
	nose   int     // em qual ponto do caminho ele para e cheira
	sniff  float64 // quanto falta de fungada
	prey   int     // quem riu no esconderijo; 0 quando foi o sino
	visits int     // quantos desvios já fez nesta passagem
	chased float64 // segundos que já passou atrás do sino nesta passagem
	listen float64 // quanto falta de orelha em pé, depois do primeiro toque do sino
}

func (d detour) active() bool { return len(d.path) > 0 }

// after diz se ele ainda está indo até o barulho, ou farejando em volta, e não na volta para a rota.
func (d detour) after() bool { return d.active() && (d.next <= d.nose || d.sniff > 0) }

// noise é um barulho que alguém fez. Fora de um esconderijo e do lençol, com ele longe ou caído, não acontece nada.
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
	g.note(p, "ouviu", "")
	g.say("ouvi", heardLines)
}

// investigate faz o assassino ir até o barulho, cheirar e voltar ao ponto em que largou a rota.
// far é a distância de cada quadradinho até o barulho. Se ele já estava em um desvio, só muda de direção.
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
	for i := len(back) - 2; i >= 0; i-- { // o último ponto da volta é o próprio barulho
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
	g.say("riu", laughLines)
}

// stepDetour leva o assassino pelo desvio e, na frente do esconderijo, deixa ele farejar.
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
			g.say("desiste", giveUpLines)
		}
		return
	}
	if k.prey == 0 && k.detour.after() {
		k.chased += dt
	}
	step := killerSpeed * dt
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

// walkKiller anda até step metros na direção de goal e devolve o que sobrou, ou zero se ainda não chegou.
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
