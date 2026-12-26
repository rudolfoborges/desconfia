package game

import (
	"math"
	"strconv"
	"strings"
)

// A foto: só quem está na câmera vê a pose que o folheto pede, com quem fica em qual marca e virado para onde.
// Os outros obedecem, e o clique confere.

const (
	puzzlePhoto = "foto"
	photoReach  = 0.65
	photoAngle  = 50 * math.Pi / 180
	photoTurns  = 4 // de frente, de costas, de perfil para um lado e para o outro
)

type Photo struct {
	Pose []int // pares de marca e lado, um por pessoa na foto
	Shot int
	Need int
}

func (d *draw) photo() { d.toys.Photo.Need = 3 }

func (g *Game) useCamera(p *player) {
	if g.solvedNote(p, puzzlePhoto) || !g.sit(p, kindCamera) {
		return
	}
	// Quem posa pode ter mudado de número desde a última vez.
	if t := &g.toys.Photo; len(t.Pose) != 2*g.models() {
		g.drawPose()
	}
	g.to(p.id, Open{Kind: kindCamera})
	g.showPose(p)
}

// models é quanta gente cabe na foto: todos menos quem fotografa, até quatro.
func (g *Game) models() int { return max(1, min(4, g.Connected()-1)) }

func (g *Game) marks() []Object {
	var list []Object
	for _, o := range g.plot.Objects {
		if o.Kind == kindMark2 {
			list = append(list, o)
		}
	}
	return list
}

func (g *Game) drawPose() {
	t := &g.toys.Photo
	was := t.Pose
	for {
		t.Pose = nil
		for _, mark := range g.rng.Perm(len(g.marks()))[:g.models()] {
			t.Pose = append(t.Pose, mark+1, g.rng.IntN(photoTurns))
		}
		if len(was) != len(t.Pose) || was[0] != t.Pose[0] || was[1] != t.Pose[1] {
			return
		}
	}
}

func (g *Game) showPose(p *player) {
	t := &g.toys.Photo
	g.to(p.id, Show{Kind: kindCamera, Nums: append([]int{t.Shot, t.Need}, t.Pose...)})
}

func (g *Game) snap(p *player) {
	t := &g.toys.Photo
	if p.panel != kindCamera || g.done.done[puzzlePhoto] {
		return
	}
	if len(t.Pose) != 2*g.models() {
		g.drawPose()
		g.showPose(p)
		return
	}
	camera := g.objects[kindCamera].pos()
	var posed []*player
	for _, m := range g.marks() {
		n, _ := strconv.Atoi(strings.TrimPrefix(m.ID, kindMark2+"-"))
		for i := 0; i < len(t.Pose); i += 2 {
			if t.Pose[i] != n {
				continue
			}
			want := heading(m.pos(), camera) + []float64{0, math.Pi, math.Pi / 2, -math.Pi / 2}[t.Pose[i+1]]
			for _, o := range g.players {
				if o != p && o.free() && !o.fall && dist(o.pos, m.pos()) <= photoReach && math.Abs(turned(o.yaw, want)) <= photoAngle {
					posed = append(posed, o)
					break
				}
			}
		}
	}
	// Com sabotador, a foto vale com uma pessoa fora da pose: sozinho, ele travaria a partida só ficando de costas.
	spare := 0
	if g.saboteur != 0 {
		spare = 1
	}
	if len(posed)+spare < len(t.Pose)/2 {
		p.mess++
		g.all(Event{Kind: "blurry", Who: p.id, Text: strconv.Itoa(len(posed)) + " de " + strconv.Itoa(len(t.Pose)/2)})
		return
	}
	t.Shot++
	for _, o := range posed {
		o.knows[puzzlePhoto] = true
	}
	g.all(Event{Kind: "snap", Who: p.id, Turn: t.Shot})
	if t.Shot < t.Need {
		g.drawPose()
		g.showPose(p)
		g.news()
		return
	}
	p.panel = ""
	g.solve(puzzlePhoto, append(posed, p)...)
}
