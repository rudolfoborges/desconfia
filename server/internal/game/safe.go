package game

// O cofre da biblioteca: abre com o código espalhado pelos livros.

const puzzleSafe = "cofre"

func (g *Game) useSafe(p *player) {
	if g.done.done[puzzleSafe] {
		g.readPage(p, kindSafe)
		return
	}
	g.to(p.id, Open{Kind: kindSafe, Size: len(g.mystery.code)})
}

func (g *Game) tryCode(p *player, code string) {
	if !g.plot.has(puzzleSafe) || g.done.done[puzzleSafe] || !p.free() || !g.near(p, kindSafe) || len(code) != len(g.mystery.code) {
		return
	}
	if code != g.mystery.code {
		g.all(Event{Kind: "buzz", Who: p.id})
		return
	}
	g.solve(puzzleSafe, p)
	g.readPage(p, kindSafe)
}
