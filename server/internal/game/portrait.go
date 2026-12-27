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
	if g.solvedNote(p, puzzleFace) {
		return
	}
	g.open(p, kindLocket, Open{})
	face := &g.toys.Portrait.Face
	for len(*face) < g.toys.Portrait.Size {
		*face = append(*face, g.rng.IntN(faceOptions))
	}
	g.show(kindLocket, Show{Kind: kindLocket, Nums: *face})
}

func (g *Game) useEasel(p *player) {
	if g.solvedNote(p, puzzleFace) || g.vacant(p, kindEasel) && g.spoiled(p, kindLocket) {
		return
	}
	g.open(p, kindEasel, Open{Size: g.toys.Portrait.Size})
}

// tryFace recebe um algarismo por parte, na ordem do navegador.
func (g *Game) tryFace(p *player, code string) {
	face := g.toys.Portrait.Face
	if g.done.done[puzzleFace] || !g.handling(p, kindEasel) || len(code) != g.toys.Portrait.Size {
		return
	}
	viewer := g.at(kindLocket)
	if viewer == nil || viewer == p {
		g.note(p, "medalhao-fechado", "")
		return
	}
	if g.spoiled(p, kindLocket) {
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
	g.toys.Portrait.Face = nil
	g.solve(puzzleFace, p, viewer)
}
