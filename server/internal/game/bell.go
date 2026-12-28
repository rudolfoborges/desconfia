package game

import "slices"

// O sino: quem acha pode chamar todos ao hall, uma vez por partida. Cada pessoa acusa alguém, e a mais votada
// passa a andar com o sino. A cada passo ele toca, todos sabem onde ela está, e o assassino vai atrás.

const (
	talkTime   = 45.0 // segundos de conversa
	lastWords  = 3.0  // depois que todos votaram, para dar tempo de mudar de ideia
	afterTalk  = 15.0 // o apagão espera pelo menos isso depois da reunião
	chimeReach = 12.0 // metros a pé em que o assassino ouve o sino
	listening  = 2.8  // segundos parado, de orelha em pé, depois do primeiro toque
	reaction   = 1.0  // o começo deles, para a pessoa conseguir congelar
	chaseTime  = 20.0 // segundos atrás do sino em cada passagem; depois ele cansa, senão a luz não volta
)

const bellLines = 3 // falas guizo-<n>, em web/src/lines.json

type meeting struct {
	left  float64
	votes map[int]int // quem acusou → quem foi acusado
}

func (m meeting) active() bool { return m.left > 0 }

// placeBell escolhe um móvel em que nada mais desta partida ficou.
func (g *Game) placeBell() Object {
	free := slices.DeleteFunc(slices.Clone(g.scenario.bells), func(o Object) bool {
		return slices.ContainsFunc(slices.Concat(g.finds, g.plot.Objects), func(f Object) bool { return dist(f.pos(), o.pos()) < 0.4 })
	})
	o := free[g.rng.IntN(len(free))]
	o.ID, o.Kind, o.Label = kindBell, kindBell, "o sino"
	return o
}

// useBell pergunta se a pessoa quer mesmo tocar. Quem desiste deixa o sino no lugar.
func (g *Game) useBell(p *player) {
	if g.killer.state != resting {
		g.note(p, "sino-apagao", "")
		return
	}
	g.to(p.id, Open{Kind: kindBell})
}

// gather leva todo mundo ao hall para a reunião. O sino some do lugar.
func (g *Game) gather(p *player) {
	if !p.free() || !g.near(p, kindBell) {
		return
	}
	if g.killer.state != resting {
		g.note(p, "sino-apagao", "")
		return
	}
	g.finds = slices.DeleteFunc(g.finds, func(o Object) bool { return o.ID == kindBell })
	delete(g.objects, kindBell)
	if g.lever != 0 {
		g.dropLever()
	}
	g.meeting = meeting{left: talkTime, votes: map[int]int{}}
	g.still()
	g.toys.Ram.Rider = 0 // everybody gets up
	g.stopCrossing()
	circle := g.scenario.circle
	for _, q := range g.players {
		q.watch = "" // ninguém herda a vez
	}
	for i, q := range g.players {
		g.leavePanel(q)
		q.tray = tray{}
		q.closet, q.hide, q.run, q.fall, q.budget = "", "", false, false, 0
		q.pos = circle.seat(i, len(g.players))
		q.yaw = heading(q.pos, circle.At)
		g.fix(q)
	}
	g.all(Event{Kind: "meet", Who: p.id, F: circle.At.F, X: circle.At.X, Z: circle.At.Z})
}

// inMeeting trata o que dá para fazer durante a reunião: virar a cabeça, apontar e acusar.
func (g *Game) inMeeting(p *player, a Action) {
	switch a.Kind {
	case "move":
		if finite(a.Yaw) {
			p.yaw = a.Yaw
		}
	case "point":
		g.point(p, a)
	case "accuse":
		if a.Turn != p.id && g.player(a.Turn) != nil {
			g.meeting.votes[p.id] = a.Turn
		}
	}
}

func (g *Game) talk(dt float64) {
	m := &g.meeting
	missing := slices.ContainsFunc(g.players, func(p *player) bool { return p.connected && m.votes[p.id] == 0 })
	if !missing {
		m.left = min(m.left, lastWords)
	}
	if m.left -= dt; m.left <= 0 {
		g.hangBell()
	}
}

// hangBell conta os votos e põe o sino na pessoa mais votada. Com empate, ou sem voto nenhum, ninguém fica com ele.
func (g *Game) hangBell() {
	t := Tally{Votes: []Accusation{}}
	count := map[int]int{}
	for _, p := range g.players {
		accused := g.player(g.meeting.votes[p.id])
		if accused == nil {
			continue
		}
		count[accused.id]++
		p.sharp = accused.id == g.saboteur
		t.Votes = append(t.Votes, Accusation{p.id, accused.id})
	}
	most := 0
	for _, p := range g.players {
		switch n := count[p.id]; {
		case n > most:
			most, t.Who = n, p.id
		case n > 0 && n == most:
			t.Who = 0
		}
	}
	if p := g.player(t.Who); p != nil {
		p.bell = true
	}
	g.meeting = meeting{}
	g.done.idle = 0
	g.killer.timer = max(g.killer.timer, afterTalk)
	g.all(t)
}

// chime é um passo de quem está com o sino. No primeiro que ouve, o assassino para e escuta. Se tocar de novo,
// ele vai atrás e muda de direção a cada passo. Culpado ou inocente, para ele é a mesma coisa.
func (g *Game) chime(p *player) {
	k := &g.killer
	if k.state != walking || k.blind() || k.pos.F != p.pos.F || flat(k.pos, p.pos) > chimeReach || k.chased >= chaseTime {
		return
	}
	following, alert := k.detour.after(), k.listen > 0
	switch {
	case following && k.prey != 0, alert && k.listen > listening-reaction, !following && !alert && k.visits >= sniffsPerPass:
		return
	}
	far := g.walks.from(p.pos)
	if to(far, k.pos) > chimeReach {
		return
	}
	if following || alert {
		g.investigate(far, 0, 0)
		return
	}
	k.visits++
	k.listen = listening
	g.note(p, "sino-ouviu", "")
	g.say("guizo", bellLines)
}
