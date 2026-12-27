package game

import "math"

// What an accident does to somebody's body for a while. Everybody sees it, and it goes away by itself.

const (
	shapeFlat  = "flat" // thin as paper, after being between two shelves
	flatTime   = 10.0
	kindShaped = "shaped"
)

// Shape is the state of a body. Kind is empty for a normal one.
type Shape struct {
	Kind string
	Left float64
}

func (g *Game) reshape(p *player, kind string, left float64) {
	p.shape = Shape{kind, left}
	g.all(Event{Kind: kindShaped, Who: p.id, ID: kind, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
}

func (g *Game) tickShapes(dt float64) {
	for _, p := range g.players {
		if p.shape.Kind == "" {
			continue
		}
		if p.shape.Left = math.Max(0, p.shape.Left-dt); p.shape.Left == 0 {
			p.shape = Shape{}
			g.all(Event{Kind: kindShaped, Who: p.id, F: p.pos.F, X: round2(p.pos.X), Z: round2(p.pos.Z)})
		}
	}
}
