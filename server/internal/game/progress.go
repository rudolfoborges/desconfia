package game

import (
	"math"
	"slices"
)

// Quais enigmas existem, quais já caíram e quantas pistas o grupo achou de cada um.

const (
	firstHelp = 150 // segundos sem novidade até o mordomo ajudar
	nextHelp  = 120
)

type progress struct {
	done  map[string]bool            // enigmas resolvidos
	open  map[string]bool            // portas abertas
	found map[string]map[string]bool // enigma → objetos com pista que alguém já leu
	idle  float64                    // há quanto tempo ninguém acha nada
	turn  int                        // qual dica é a próxima, quando há mais de uma coisa a fazer
}

func newProgress() progress {
	return progress{done: map[string]bool{}, open: map[string]bool{}, found: map[string]map[string]bool{}}
}

func (g *Game) progress() Progress {
	p := Progress{Doors: []string{}, Pot: slices.Clone(g.stew.pot)}
	for _, z := range g.plot.Puzzles {
		p.Puzzles = append(p.Puzzles, PuzzleState{z.ID, g.done.done[z.ID], g.ready(z), len(g.done.found[z.ID]), g.mystery.clues(z.ID)})
	}
	for _, b := range g.scenario.house.Boxes {
		if b.ID != "" && g.done.open[b.ID] {
			p.Doors = append(p.Doors, b.ID)
		}
	}
	for id, at := range g.stew.strewn {
		p.Strewn = append(p.Strewn, Strewn{id, at.F, round2(at.X), round2(at.Z)})
	}
	return p
}

// ready diz se tudo que o enigma exige já foi resolvido.
func (g *Game) ready(z Puzzle) bool { return g.missing(z.Needs) == "" }

func (g *Game) missing(needs []string) string {
	for _, id := range needs {
		if !g.done.done[id] {
			return id
		}
	}
	return ""
}

func (g *Game) news() {
	g.done.idle = 0
	g.all(g.progress())
}

// readPage entrega uma página a quem leu. A pista conta para o grupo, mas o texto só vai para a pessoa.
func (g *Game) readPage(p *player, id string) bool {
	page, ok := g.mystery.pages[id]
	if !ok {
		return false
	}
	p.pages++
	g.to(p.id, Read{Title: page.Title, Text: page.Text})
	g.jot(p, Memo{id, g.objects[id].Kind, page.Title, page.Text})
	if page.helps == "" {
		return true
	}
	p.knows[page.helps] = true
	if found := g.done.found[page.helps]; page.clue && !found[id] {
		if found == nil {
			found = map[string]bool{}
			g.done.found[page.helps] = found
		}
		found[id] = true
		g.news()
	}
	return true
}

// jot anota no caderno da pessoa o que ela leu, uma vez só.
func (g *Game) jot(p *player, m Memo) {
	if slices.ContainsFunc(p.memos, func(old Memo) bool { return old.ID == m.ID }) {
		return
	}
	p.memos = append(p.memos, m)
	g.to(p.id, g.notebook(p))
}

// solve marca um enigma como resolvido e premia quem agiu e quem tinha achado pista dele.
func (g *Game) solve(id string, actors ...*player) {
	if g.done.done[id] {
		return
	}
	g.done.done[id] = true
	for _, p := range g.players {
		helped := p.knows[id]
		for _, a := range actors {
			helped = helped || a == p
		}
		if helped {
			p.solved++
		}
	}
	if id == g.plot.final() {
		g.file.voting = true
	}
	g.all(Event{Kind: "solved", ID: id, Who: actors[0].id})
	g.news()
	g.tellCase()
}

// answer é a resposta que faltou, para o grupo lamentar no fim.
func (g *Game) answer() string {
	for _, z := range g.plot.Puzzles {
		if !g.done.done[z.ID] && g.mystery.answers[z.ID] != "" {
			return g.mystery.answers[z.ID]
		}
	}
	return ""
}

// help faz o mordomo dar uma dica mais direta quando ninguém acha nada novo há um tempo.
func (g *Game) help(dt float64) {
	if g.done.idle += dt; g.done.idle < firstHelp || g.killer.state != resting {
		return
	}
	g.done.idle = firstHelp - nextHelp
	var tips []string
	if slices.ContainsFunc(g.plot.Clues, g.loose) {
		tips = append(tips, "ajuda-pista")
	}
	for _, z := range g.plot.Puzzles {
		if g.ready(z) && !g.done.done[z.ID] {
			tips = append(tips, helpID(z.ID, len(g.done.found[z.ID]) < g.mystery.clues(z.ID)))
		}
	}
	if g.file.voting {
		tips = append(tips, "ajuda-voto")
	}
	g.all(Event{Kind: "help", ID: tips[g.done.turn%len(tips)]})
	g.done.turn++
}

// helpID é a fala "dica-<id>": uma para quem ainda procura pista, outra para quem já tem todas.
func helpID(puzzle string, searching bool) string {
	if searching {
		return "ajuda-" + puzzle + "-achar"
	}
	return "ajuda-" + puzzle + "-usar"
}

// useDoor abre uma porta se o grupo já tem o que ela pede. A chave é de todos.
func (g *Game) useDoor(p *player, id string) {
	if g.done.open[id] {
		return
	}
	if puzzle := g.missing(g.plot.doors[id]); puzzle != "" {
		g.note(p, id+"-"+puzzle, "")
		return
	}
	g.done.open[id] = true
	g.rebuild()
	g.all(Event{Kind: "door", ID: id, Who: p.id})
	g.news()
}

// rebuild refaz a planta com as portas que já abriram.
func (g *Game) rebuild() {
	g.house = g.scenario.house.without(g.done.open)
	g.walks, g.toHide = newWalks(g.house), map[string]map[square]float64{}
}

// walkTo mede a distância a pé de p até um esconderijo.
func (g *Game) walkTo(hide string, p Vec) float64 {
	far, ok := g.toHide[hide]
	if !ok {
		far = g.walks.from(g.objects[hide].pos())
		g.toHide[hide] = far
	}
	return to(far, p)
}

func round2(v float64) float64 { return math.Round(v*100) / 100 }
