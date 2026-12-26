package game

import "slices"

// A resposta final: cada pessoa marca quem, onde e como, e vale a maioria. Só há uma chance.

type vote struct {
	voting bool          // a arca abriu, e o grupo já pode responder
	marks  map[int][]int // pessoa → a opção marcada em cada pergunta
	tied   []string      // perguntas que empataram na última contagem
	said   []int         // o que o grupo respondeu
}

// castVote guarda a resposta de uma pessoa, um algarismo por pergunta. Dá para mudar até o último votar.
func (g *Game) castVote(p *player, code string) {
	if !g.file.voting || len(code) != len(g.scenario.Questions) {
		return
	}
	marks := make([]int, len(code))
	for i, q := range g.scenario.Questions {
		marks[i] = int(code[i]) - '0'
		if marks[i] < 0 || marks[i] >= len(q.Options) {
			return
		}
	}
	g.file.marks[p.id] = marks
	g.done.idle = 0
	g.tellCase()
}

// countVotes conta quando todos votaram. Espera um pouco por quem acabou de cair.
func (g *Game) countVotes() {
	f := &g.file
	if !f.voting {
		return
	}
	var ballots [][]int
	for _, p := range g.players {
		switch {
		case !p.connected && p.gone >= idleTimeout:
		case f.marks[p.id] == nil:
			return
		default:
			ballots = append(ballots, f.marks[p.id])
		}
	}
	f.tied, f.said = nil, nil
	for i, q := range g.scenario.Questions {
		tally := make([]int, len(q.Options))
		for _, b := range ballots {
			tally[b[i]]++
		}
		most := slices.Max(tally)
		first := slices.Index(tally, most)
		if slices.Contains(tally[first+1:], most) {
			f.tied = append(f.tied, q.ID)
		}
		f.said = append(f.said, first)
	}
	if len(f.tied) > 0 {
		f.marks, f.said = map[int][]int{}, nil
		g.all(Event{Kind: "tie"})
		g.tellCase()
		return
	}
	for _, p := range g.players {
		p.right = slices.Equal(f.marks[p.id], f.truth)
	}
	g.finish(slices.Equal(f.said, f.truth))
}

// verdicts conta o crime de verdade ao lado do que o grupo respondeu.
func (g *Game) verdicts() []Verdict {
	var out []Verdict
	for i, q := range g.scenario.Questions {
		v := Verdict{Label: q.Label, Truth: q.Options[g.file.truth[i]]}
		if g.file.said != nil {
			v.Said = q.Options[g.file.said[i]]
		}
		out = append(out, v)
	}
	return out
}
