package game

// The chest in the attic: it opens with the symbols scribbled around the house, in the right order.

const (
	puzzleChest = "chest"
	symbolCount = 8 // the symbols that exist; the drawing of each one is in the browser
)

// chestSize grows with the group, so that there is enough to look for.
func chestSize(people int) int {
	switch {
	case people <= 3:
		return 4
	case people == 4:
		return 5
	}
	return 6
}

func (g *Game) useChest(p *player) {
	switch {
	case g.file.letter:
		g.note(p, "chest-empty", "")
		return
	}
	g.open(p, kindChest, Open{Size: len(g.mystery.symbols)})
}

func (g *Game) trySymbols(p *player, code string) {
	if g.done.done[puzzleChest] || !g.handling(p, kindChest) || len(code) != len(g.mystery.symbols) {
		return
	}
	for i, s := range g.mystery.symbols {
		if int(code[i]-'0') != s {
			g.all(Event{Kind: "sneeze", Who: p.id})
			return
		}
	}
	g.solve(puzzleChest, p)
}
