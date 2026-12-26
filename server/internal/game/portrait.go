package game

import "fmt"

// O retrato falado: só quem segura o medalhão vê o rosto, e outra pessoa monta igual no cavalete, em outro cômodo.
// Quem larga o medalhão troca o rosto, então ninguém faz os dois papéis.

const (
	puzzleFace  = "retrato"
	faceOptions = 5 // variações de cada parte; o desenho delas fica no navegador
)

type Portrait struct {
	Size int   // quantas partes mudam; cresce com o grupo
	Face []int // o rosto da vez, uma variação por parte
}

func (d *draw) portrait() { d.toys.Portrait.Size = chestSize(d.people) }

func (g *Game) useLocket(p *player) {
	if g.solvedNote(p, puzzleFace) || !g.sit(p, kindLocket) {
		return
	}
	face := &g.toys.Portrait.Face
	for len(*face) < g.toys.Portrait.Size {
		*face = append(*face, g.rng.IntN(faceOptions))
	}
	g.to(p.id, Open{Kind: kindLocket})
	g.to(p.id, Show{Kind: kindLocket, Nums: *face})
}

func (g *Game) useEasel(p *player) {
	if !g.solvedNote(p, puzzleFace) {
		g.to(p.id, Open{Kind: kindEasel, Size: g.toys.Portrait.Size})
	}
}

// tryFace recebe um algarismo por parte, na ordem do navegador.
func (g *Game) tryFace(p *player, code string) {
	face := g.toys.Portrait.Face
	if g.done.done[puzzleFace] || !p.free() || !g.near(p, kindEasel) || len(code) != g.toys.Portrait.Size {
		return
	}
	viewer := g.at(kindLocket)
	if viewer == nil || viewer == p {
		g.note(p, "medalhao-fechado", "")
		return
	}
	right := 0
	for i, part := range face {
		if int(code[i])-'0' == part {
			right++
		}
	}
	if right < len(face) {
		g.all(Event{Kind: "boo", Who: p.id, Text: fmt.Sprintf("%d de %d", right, len(face))})
		return
	}
	viewer.panel, g.toys.Portrait.Face = "", nil
	g.solve(puzzleFace, p, viewer)
}
