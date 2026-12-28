package game

// The ghost: one person asks, and it answers yes or no, sometimes the other way round. Only whoever has the album open,
// in another room, sees when it lied and what each of the deceased looked like.

const (
	puzzleGhost = "ghost"
	ghostTraits = 6 // questions; the text and the drawing of each trait are in the browser
	ghostCount  = 12
)

type Ghost struct {
	Names  []string
	Traits []int // one bit per question
	Who    int
}

func (d *draw) ghosts(names []string) {
	t := &d.toys.Ghost
	order, masks := d.r.Perm(len(names)), d.r.Perm(1<<ghostTraits)
	for i := range ghostCount {
		t.Names, t.Traits = append(t.Names, names[order[i]]), append(t.Traits, masks[i])
	}
	t.Who = d.r.IntN(ghostCount)
}

func (g *Game) useBall(p *player) {
	if !g.solvedNote(p, puzzleGhost) {
		g.open(p, kindBall, Open{Names: g.toys.Ghost.Names})
	}
}

func (g *Game) useAlbum(p *player) {
	if !g.solvedNote(p, puzzleGhost) {
		g.open(p, kindAlbum, Open{Names: g.toys.Ghost.Names})
		g.to(p.id, Show{Kind: kindAlbum, Nums: g.toys.Ghost.Traits})
	}
}

func (g *Game) ask(p *player, question int) {
	if p.panel != kindBall || g.done.done[puzzleGhost] || question < 0 || question >= ghostTraits {
		return
	}
	if g.at(kindAlbum) == nil {
		g.note(p, "album-closed", "")
		return
	}
	t := &g.toys.Ghost
	truth, crossed := t.Traits[t.Who]>>question&1, g.rng.IntN(2)
	answer, voice := truth^crossed, "no"
	if answer == 1 {
		voice = "yes"
	}
	g.show(kindBall, Show{Kind: "answer", Nums: []int{question, answer}})
	g.show(kindAlbum, Show{Kind: "mood", Nums: []int{question, crossed}})
	g.all(Event{Kind: "ghost", Who: p.id, ID: voice, Turn: g.rng.IntN(ghostVoices)})
}

const ghostVoices = 3 // lines ghost-yes-<n> and ghost-no-<n>

func (g *Game) nameGhost(p *player, i int) {
	t := &g.toys.Ghost
	if p.panel != kindBall || g.done.done[puzzleGhost] || i < 0 || i >= len(t.Names) {
		return
	}
	reader := g.at(kindAlbum)
	if i != t.Who {
		p.mess++
		t.Who = (t.Who + 1 + g.rng.IntN(len(t.Names)-1)) % len(t.Names)
		g.all(Event{Kind: "offended", Who: p.id, Text: t.Names[i]})
		return
	}
	if reader == nil {
		g.solve(puzzleGhost, p)
		return
	}
	g.solve(puzzleGhost, p, reader)
}
