package game

import "slices"

// The final answer: each person marks who, where and how, and the majority counts. There is only one chance.

type vote struct {
	voting bool          // the chest is open, and the group can answer
	marks  map[int][]int // person → the option marked in each question
	tied   []string      // questions that tied in the last count
	said   []int         // what the group answered
}

// castVote keeps a person's answer, one digit per question. It can change until the last person votes.
func (g *Game) castVote(p *player, code string) {
	if !g.file.voting || len(code) != len(g.plot.Questions) {
		return
	}
	marks := make([]int, len(code))
	for i, q := range g.plot.Questions {
		marks[i] = int(code[i]) - '0'
		if marks[i] < 0 || marks[i] >= len(q.Options) {
			return
		}
	}
	g.file.marks[p.id] = marks
	g.done.idle = 0
	g.tellCase()
}

// countVotes counts when everybody has voted. It waits a little for whoever has just dropped out.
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
	for i, q := range g.plot.Questions {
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

// verdicts puts the real crime next to what the group answered.
func (g *Game) verdicts() []Verdict {
	var out []Verdict
	for i, q := range g.plot.Questions {
		v := Verdict{Label: q.Label, Truth: q.Options[g.file.truth[i]]}
		if g.file.said != nil {
			v.Said = q.Options[g.file.said[i]]
		}
		out = append(out, v)
	}
	return out
}
