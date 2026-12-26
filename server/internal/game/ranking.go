package game

import "sort"

// Rank é a linha de uma pessoa no fim da partida.
type Rank struct {
	ID        int
	Name      string
	Character string
	Score     int
	Title     string
}

// stats é o que cada pessoa fez na partida. Só aparece no fim, porque entregaria o sabotador.
type stats struct {
	solved, freed, hid, escaped, caught, cuckoo int
	pages, falls, bangs, shocks                 int
	tricks, toppled                             int // tombos que as cascas dela causaram, e quantos foram do assassino
	giggles, sips                               int // vezes em que o assassino a ouviu, e goles de sopa
	broken, burps                               int // bandejas que derrubou, e ingredientes que o caldeirão cuspiu
	mess                                        int // trapalhadas nos outros enigmas
	walked                                      float64
	right                                       bool // votou na resposta certa
	sharp                                       bool // acusou o sabotador na reunião
}

func (s stats) score() int {
	total := 100*s.solved + 50*s.freed + 20*s.hid + 10*s.escaped - 30*s.caught - 20*s.cuckoo - 10*s.broken + 20*s.toppled
	if s.right {
		total += 50
	}
	if s.sharp {
		total += 50
	}
	return total
}

// score soma o que depende do papel. O sabotador não ganha por saber a resposta: ganha se a vítima não for salva.
func (g *Game) score(p *player, won bool) int {
	s := p.stats
	if p.id != g.saboteur {
		if p.bell {
			return s.score() + 20
		}
		return s.score()
	}
	s.right = false
	if won {
		return s.score()
	}
	return s.score() + 150
}

var titles = []struct {
	name string
	of   func(*player) float64
}{
	{"Faro fino", func(p *player) float64 { return yes(p.sharp) }},
	{"Gatinho da casa", func(p *player) float64 { return yes(p.bell) }},
	{"Residente do armário", func(p *player) float64 { return float64(p.caught) }},
	{"Confidente do cuco", func(p *player) float64 { return float64(p.cuckoo) }},
	{"Chave-mestra", func(p *player) float64 { return float64(p.freed) }},
	{"Dono da quitanda", func(p *player) float64 { return float64(p.tricks) }},
	{"Riso solto", func(p *player) float64 { return float64(p.giggles) }},
	{"Para-raios da casa", func(p *player) float64 { return float64(p.shocks) }},
	{"Inimigo da louça", func(p *player) float64 { return float64(p.broken) }},
	{"Chef cuspido", func(p *player) float64 { return float64(p.burps) }},
	{"Mestre da trapalhada", func(p *player) float64 { return float64(p.mess) }},
	{"Crítico gastronômico", func(p *player) float64 { return float64(p.sips) }},
	{"Baterista de porta", func(p *player) float64 { return float64(p.bangs) }},
	{"Dois pés esquerdos", func(p *player) float64 { return float64(p.falls) }},
	{"Rato de biblioteca", func(p *player) float64 { return float64(p.pages) }},
	{"Especialista em sumir", func(p *player) float64 { return float64(p.hid) }},
	{"Assombração em fuga", func(p *player) float64 { return float64(p.escaped) }},
	{"Maratonista do corredor", func(p *player) float64 { return p.walked }},
}

func yes(b bool) float64 {
	if b {
		return 1
	}
	return 0
}

func (g *Game) ranking(won bool) []Rank {
	given := map[int]string{}
	if g.saboteur != 0 {
		given[g.saboteur] = "Cúmplice do ano"
		if won {
			given[g.saboteur] = "Cúmplice de meia-tigela"
		}
	}
	for _, t := range titles {
		var best *player
		for _, p := range g.players {
			if given[p.id] == "" && t.of(p) > 0 && (best == nil || t.of(p) > t.of(best)) {
				best = p
			}
		}
		if best != nil {
			given[best.id] = t.name
		}
	}
	ranks := make([]Rank, 0, len(g.players))
	for _, p := range g.players {
		title := given[p.id]
		if title == "" {
			title = "Enfeite da casa"
		}
		ranks = append(ranks, Rank{p.id, p.name, p.character, g.score(p, won), title})
	}
	sort.SliceStable(ranks, func(i, j int) bool { return ranks[i].Score > ranks[j].Score })
	return ranks
}
