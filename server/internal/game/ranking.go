package game

import "sort"

// Rank is a person's row at the end of the match.
type Rank struct {
	ID        int
	Name      string
	Character string
	Score     int
	Title     string
	Kept      []Kept // what nobody knew until now; Score already counts it
	Crown     bool   // won, and plays the next match with the crown
	Crowns    int    // how many this person has won in the room
}

// Kept are points that stayed secret during the match. ID says why, and the page has the words.
type Kept struct {
	ID     string
	Points int
}

// stats is what each person did in the match. During the game, only what open counts gets out.
type stats struct {
	solved, freed, hid, escaped, caught, cuckoo int
	informed                                    int // puzzles this person only read a clue of
	pages, falls, bangs, shocks                 int
	tricks, toppled                             int // falls that their peels caused, and how many were the killer's
	giggles, sips                               int // times the killer heard them, and sips of soup
	broken, burps                               int // trays they dropped, and ingredients that the cauldron spat out
	mess                                        int // blunders in the other puzzles
	spread                                      int // diseases passed on
	walked                                      float64
	right                                       bool // voted for the right answer
	sharp                                       bool // accused the saboteur at the meeting
}

// open are the points for what everybody can see, so they show up during the match. The same deed is worth the same
// for the innocent and for the saboteur.
func (s stats) open() int {
	return 100*s.solved + 50*s.freed + 20*s.hid + 10*s.escaped - 30*s.caught - 20*s.cuckoo - 10*s.broken + 20*s.toppled
}

// kept are the points that wait for the end, because they would give away the saboteur or who lied about what they read.
// The saboteur does not score for knowing the answer: they score if the victim is not saved.
func (g *Game) kept(p *player, won bool) []Kept {
	guilty := p.id == g.saboteur
	var out []Kept
	for _, k := range []struct {
		Kept
		due bool
	}{
		{Kept{"informed", 100 * p.informed}, p.informed > 0},
		{Kept{"right", 50}, p.right && !guilty},
		{Kept{"sharp", 50}, p.sharp},
		{Kept{"bell", 20}, p.bell && !guilty && p.id != g.fallen},
		{Kept{"saboteur", 150}, guilty && !won},
	} {
		if k.due {
			out = append(out, k.Kept)
		}
	}
	return out
}

// tellTime is how long the page takes to tell the secret points, one kind at a time (web/src/ranking.ts). Nobody starts
// another match before that, or the saboteur would erase the end with one button. The last three kinds come together,
// because any of them gives the saboteur away.
func tellTime(e End) float64 {
	steps := map[string]bool{}
	for _, r := range e.Ranking {
		for _, k := range r.Kept {
			if k.ID == "sharp" || k.ID == "bell" {
				k.ID = "saboteur"
			}
			steps[k.ID] = true
		}
	}
	if len(steps) == 0 && e.Saboteur == 0 && e.Fallen == 0 {
		return 0
	}
	return 2.4 + 1.7*float64(len(steps))
}

func (g *Game) score(p *player, won bool) int {
	total := p.open()
	for _, k := range g.kept(p, won) {
		total += k.Points
	}
	return total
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
	{"Posto de contágio", func(p *player) float64 { return float64(p.spread) }},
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
		given[g.saboteur] = "Impostor do ano"
		if won {
			given[g.saboteur] = "Impostor de meia-tigela"
		}
	}
	if p := g.player(g.fallen); p != nil && p.bell {
		given[p.id] = "Impostor aposentado"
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
		ranks = append(ranks, Rank{ID: p.id, Name: p.name, Character: p.character, Score: g.score(p, won), Title: title, Kept: g.kept(p, won)})
	}
	sort.SliceStable(ranks, func(i, j int) bool { return ranks[i].Score > ranks[j].Score })
	g.handCrown(ranks, won)
	return ranks
}
