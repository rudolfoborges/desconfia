package game

// O fantasma: uma pessoa pergunta, e ele responde sim ou não, às vezes ao contrário. Só quem está com o álbum aberto,
// em outro cômodo, vê quando ele mentiu e como era cada falecido.

const (
	puzzleGhost = "fantasma"
	ghostTraits = 6 // perguntas; o texto e o desenho de cada traço ficam no navegador
	ghostCount  = 12
)

type Ghost struct {
	Names  []string
	Traits []int // um bit por pergunta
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
	if !g.solvedNote(p, puzzleGhost) && g.sit(p, kindBall) {
		g.to(p.id, Open{Kind: kindBall, Names: g.toys.Ghost.Names})
	}
}

func (g *Game) useAlbum(p *player) {
	if !g.solvedNote(p, puzzleGhost) && g.sit(p, kindAlbum) {
		g.to(p.id, Open{Kind: kindAlbum, Names: g.toys.Ghost.Names})
		g.to(p.id, Show{Kind: kindAlbum, Nums: g.toys.Ghost.Traits})
	}
}

func (g *Game) ask(p *player, question int) {
	if p.panel != kindBall || g.done.done[puzzleGhost] || question < 0 || question >= ghostTraits {
		return
	}
	reader := g.at(kindAlbum)
	if reader == nil {
		g.note(p, "album-fechado", "")
		return
	}
	t := &g.toys.Ghost
	truth, crossed := t.Traits[t.Who]>>question&1, g.rng.IntN(2)
	answer, voice := truth^crossed, "nao"
	if answer == 1 {
		voice = "sim"
	}
	g.to(p.id, Show{Kind: "resposta", Nums: []int{question, answer}})
	g.to(reader.id, Show{Kind: "humor", Nums: []int{question, crossed}})
	g.all(Event{Kind: "ghost", Who: p.id, ID: voice, Turn: g.rng.IntN(ghostVoices)})
}

const ghostVoices = 3 // falas fantasma-sim-<n> e fantasma-nao-<n>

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
	p.panel = ""
	if reader == nil {
		g.solve(puzzleGhost, p)
		return
	}
	reader.panel = ""
	g.solve(puzzleGhost, p, reader)
}
