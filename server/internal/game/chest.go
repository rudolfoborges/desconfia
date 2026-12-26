package game

// A arca do sótão: abre com os símbolos rabiscados pela casa, na ordem certa.

const (
	puzzleChest = "arca"
	symbolCount = 8 // os símbolos que existem; o desenho de cada um fica no navegador
)

// chestSize cresce com o grupo, para sobrar o que procurar.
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
		g.note(p, "arca-vazia", "")
		return
	case g.done.done[puzzleChest]:
		g.to(p.id, Open{Kind: "carta"})
		return
	}
	g.to(p.id, Open{Kind: kindChest, Size: len(g.mystery.symbols)})
}

func (g *Game) trySymbols(p *player, code string) {
	if g.done.done[puzzleChest] || !p.free() || !g.near(p, kindChest) || len(code) != len(g.mystery.symbols) {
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
