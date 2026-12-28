package game

// The safe in the library: it opens with the code spread among the books.

const puzzleSafe = "safe"

func (g *Game) useSafe(p *player) {
	if g.done.done[puzzleSafe] {
		g.readPage(p, kindSafe)
		return
	}
	g.open(p, kindSafe, Open{Size: len(g.mystery.code)})
}

func (g *Game) tryCode(p *player, code string) {
	if !g.plot.has(puzzleSafe) || g.done.done[puzzleSafe] || !g.handling(p, kindSafe) || len(code) != len(g.mystery.code) {
		return
	}
	if code != g.mystery.code {
		g.all(Event{Kind: "buzz", Who: p.id})
		return
	}
	g.solve(puzzleSafe, p)
	g.readPage(p, kindSafe)
}
