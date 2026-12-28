package game

import "fmt"

// The police sketch: only whoever holds the locket sees the face, and somebody else builds the same one on the easel, in another
// room. Letting go of the locket changes the face, so nobody can do both.

const (
	puzzleFace  = "portrait"
	faceOptions = 5 // versions of each part; their drawings are in the browser
)

type Portrait struct {
	Size int   // how many parts change; it grows with the group
	Face []int // the current face, one version per part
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

// tryFace gets one digit per part, in the browser's order.
func (g *Game) tryFace(p *player, code string) {
	face := g.toys.Portrait.Face
	if g.done.done[puzzleFace] || !g.handling(p, kindEasel) || len(code) != g.toys.Portrait.Size {
		return
	}
	viewer := g.at(kindLocket)
	if viewer == nil || viewer == p {
		g.note(p, "locket-closed", "")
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
