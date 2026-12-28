package game

import (
	"strings"
	"unicode"
)

type player struct {
	id        int
	name      string
	character string
	chose     bool // escolheu o personagem, em vez de só receber no sorteio
	token     string
	connected bool
	gone      float64

	pos       Vec
	yaw       float64
	run, fall bool
	budget    float64 // quanto ainda pode andar sem parecer teletransporte

	hide       string
	back       Vec
	closet     string
	lockedPass int
	grace      float64         // segundos em que o assassino ainda não a percebe
	loose      bool            // estava solta quando ele entrou
	hidNow     bool            // se escondeu nesta passagem
	panel      string          // o painel em que está mexendo
	watch      string          // o painel a que está assistindo
	draft      string          // o que já escolheu no painel, sem confirmar
	still      float64         // segundos sem mexer no painel
	peeked     []string        // os painéis de resposta a que assistiu
	knows      map[string]bool // enigmas dos quais já leu alguma pista
	memos      []Memo          // o que já leu, para reler no caderno
	peel       bool            // está com uma casca de banana na mão
	bell       bool            // ficou com o sino
	item       string          // o que está levando de um lugar para outro, como um ingrediente
	load       bool            // segura uma das alças do caixão
	plays      map[string]int  // quantas vezes o aparelho dela já jogou cada enredo; nil em página antiga
	ail        Illness         // what this person has caught, where something is going around
	gathered   bool            // is done with the ranking and waits in the lobby
	shape      Shape           // what an accident did to this body, for a while
	build      Build           // what the vials did to it, until the opposite one
	gown       bool            // left the wardrobe of the hospital in one of its gowns
	tray
	soup
	stats
}

func (p *player) free() bool { return p.connected && p.hide == "" && p.closet == "" }

func (g *Game) Connected() int {
	n := 0
	for _, p := range g.players {
		if p.connected {
			n++
		}
	}
	return n
}

func (g *Game) player(id int) *player {
	for _, p := range g.players {
		if p.id == id {
			return p
		}
	}
	return nil
}

// Join coloca alguém na sala. Um token conhecido devolve a pessoa ao mesmo lugar.
func (g *Game) Join(name, token string) (id int, ok bool) {
	for _, p := range g.players {
		if token != "" && p.token == token {
			p.connected, p.gone = true, 0
			g.welcome(p)
			return p.id, true
		}
	}
	if len(g.players) >= MaxPlayers && !g.evict(seatTimeout) {
		return 0, false
	}
	g.nextID++
	p := &player{id: g.nextID, name: g.uniqueName(cleanName(name)), character: g.drawCharacter(), token: token, connected: true, knows: map[string]bool{}, gathered: g.phase != Playing}
	p.pos = g.freeSpawn()
	if g.nextID == 1 {
		g.creator = token // the link only exists after this person is in
	}
	g.players = append(g.players, p)
	g.findHost()
	g.welcome(p)
	return p.id, true
}

func (g *Game) Leave(id int) {
	if p := g.player(id); p != nil {
		p.connected, p.gone = false, 0
		if g.lever == id {
			g.dropLever()
		}
		g.leavePanel(p)
		p.tray = tray{}
		if p.load {
			g.letGo("tombo")
		}
		if g.riding(p) {
			g.getOff()
		}
		if g.phase == Playing {
			g.quitCrossing(p)
			g.dropItem(p)
		}
		g.tellVenues()
	}
}

func (g *Game) evict(after float64) bool {
	for i, p := range g.players {
		wait := after
		if g.phase != Playing && g.creator != "" && p.token == g.creator {
			wait = max(after, seatTimeout)
		}
		if !p.connected && p.gone >= wait {
			g.players = append(g.players[:i], g.players[i+1:]...)
			return true
		}
	}
	return false
}

func (g *Game) uniqueName(name string) string {
	taken := func(n string) bool {
		for _, p := range g.players {
			if p.name == n {
				return true
			}
		}
		return false
	}
	for _, suffix := range []string{"", " 2", " 3", " 4", " 5", " 6"} {
		if !taken(name + suffix) {
			return name + suffix
		}
	}
	return name
}

func (g *Game) freeSpawn() Vec {
	for _, s := range g.scenario.spawns {
		used := false
		for _, p := range g.players {
			used = used || dist(p.pos, s) < 0.5
		}
		if !used {
			return s
		}
	}
	if len(g.scenario.spawns) == 0 {
		return Vec{} // nobody picked a place yet
	}
	return g.scenario.spawns[0]
}

func cleanName(s string) string {
	s = strings.Map(func(r rune) rune {
		if unicode.IsControl(r) && !unicode.IsSpace(r) {
			return -1 // o banco não aceita, e ninguém veria
		}
		return r
	}, s)
	s = strings.Join(strings.Fields(s), " ")
	if r := []rune(s); len(r) > 14 {
		s = strings.TrimSpace(string(r[:14]))
	}
	if s == "" {
		return "Visita"
	}
	return s
}
