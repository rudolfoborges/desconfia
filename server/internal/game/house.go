package game

import "math"

// Vec é um ponto no piso da casa, em metros. F é o andar: 0 é o térreo e -1 é o porão.
type Vec struct {
	X float64
	Z float64
	F int
}

// flat mede só na planta, sem contar o andar.
func flat(a, b Vec) float64 { return math.Hypot(a.X-b.X, a.Z-b.Z) }

// dist mede a distância entre dois pontos. Outro andar fica sempre longe demais.
func dist(a, b Vec) float64 { return flat(a, b) + 100*math.Abs(float64(a.F-b.F)) }

// Floor é o piso de um andar.
type Floor struct {
	F    int
	Name string
	X1   float64
	Z1   float64
	X2   float64
	Z2   float64
}

// Box é uma parede, uma porta ou um móvel. Y é a altura da base; quando Y > 0 dá para passar por baixo.
type Box struct {
	Kind string
	ID   string // só as portas, que podem abrir, e o que algum enredo tira do lugar
	F    int
	X1   float64
	Z1   float64
	X2   float64
	Z2   float64
	Y    float64
	H    float64
}

func (b Box) solid() bool { return b.Y == 0 }

// tall diz se a caixa tampa a visão do assassino.
func (b Box) tall() bool { return b.solid() && b.H >= 1.5 }

// wall diz se a caixa separa dois cômodos.
func (b Box) wall() bool {
	return b.solid() && (b.Kind == kindWall || b.Kind == kindDoor || b.Kind == kindGate || b.Kind == kindAirlockDoor || b.Kind == kindNightDoor)
}

// Stair liga o andar F ao de cima. O retângulo é o vão, e a subida vai na direção de DX e DZ.
// Quem está na primeira metade conta como no andar de baixo; na segunda, no de cima.
type Stair struct {
	F  int
	X1 float64
	Z1 float64
	X2 float64
	Z2 float64
	DX int
	DZ int
}

func (s Stair) holds(p Vec) bool {
	return (p.F == s.F || p.F == s.F+1) && p.X > s.X1 && p.X < s.X2 && p.Z > s.Z1 && p.Z < s.Z2
}

// climbed vai de 0, no pé da escada, a 1, no topo.
func (s Stair) climbed(p Vec) float64 {
	switch {
	case s.DX > 0:
		return (p.X - s.X1) / (s.X2 - s.X1)
	case s.DX < 0:
		return (s.X2 - p.X) / (s.X2 - s.X1)
	case s.DZ > 0:
		return (p.Z - s.Z1) / (s.Z2 - s.Z1)
	}
	return (s.Z2 - p.Z) / (s.Z2 - s.Z1)
}

// Object é algo com que dá para interagir.
type Object struct {
	ID    string
	Kind  string
	Label string
	F     int
	X     float64
	Y     float64 // altura a partir do piso do andar
	Z     float64
}

func (o Object) pos() Vec { return Vec{o.X, o.Z, o.F} }

// House é a planta que o servidor valida e o navegador desenha.
type House struct {
	Floors  []Floor
	Stairs  []Stair
	Boxes   []Box
	Objects []Object
}

const (
	kindWall = "parede"
	kindDoor = "porta"

	kindBook   = "livro"
	kindLetter = "carta"
	kindMark   = "marca"
	kindClue   = "pista"
	kindPoem   = "quadro"
	kindSafe   = "cofre"
	kindLever  = "alavanca"
	kindClock  = "relogio"
	kindPanel  = "disjuntor"
	kindChest  = "arca"
	kindHide   = "esconderijo"
	kindCloset = "armario"
	kindFruit  = "fruteira"
	kindSoup   = "caldeirao"
	kindBell   = "sino"

	// Do Jantar do general. O objeto que é único tem o ID igual ao tipo.
	kindSeats = "lugares"
	kindDisc  = "gramofone"
	kindPiano = "piano"
	kindTray  = "bandeja"
	kindTable = "mesa-posta"
	kindItem  = "ingrediente"
)

// settle acerta o andar de quem está em uma escada.
func (h House) settle(p Vec) Vec {
	for _, s := range h.Stairs {
		if s.holds(p) {
			p.F = s.F
			if s.climbed(p) >= 0.5 {
				p.F++
			}
			return p
		}
	}
	return p
}

// levels são os andares de onde se vê alguém: na escada, o de baixo e o de cima.
func (h House) levels(p Vec) []int {
	for _, s := range h.Stairs {
		if s.holds(p) {
			return []int{s.F, s.F + 1}
		}
	}
	return []int{p.F}
}

// sees diz se nada alto tampa a visão entre dois pontos.
func (h House) sees(a, b Vec) bool {
	for _, f := range h.levels(a) {
		for _, g := range h.levels(b) {
			if f == g && !h.crosses(Vec{a.X, a.Z, f}, Vec{b.X, b.Z, f}, Box.tall) {
				return true
			}
		}
	}
	return false
}

// blocked diz se um círculo de raio r em p encosta em algum sólido ou sai do piso.
func (h House) blocked(p Vec, r float64) bool {
	inside := false
	for _, f := range h.Floors {
		inside = inside || f.F == p.F && p.X >= f.X1 && p.Z >= f.Z1 && p.X <= f.X2 && p.Z <= f.Z2
	}
	if !inside {
		return true
	}
	for _, b := range h.Boxes {
		if b.F != p.F || !b.solid() {
			continue
		}
		nx := math.Max(b.X1, math.Min(p.X, b.X2))
		nz := math.Max(b.Z1, math.Min(p.Z, b.Z2))
		if math.Hypot(p.X-nx, p.Z-nz) < r {
			return true
		}
	}
	return false
}

// crosses diz se o segmento a-b passa por dentro de alguma caixa aceita por keep.
func (h House) crosses(a, b Vec, keep func(Box) bool) bool {
	for _, box := range h.Boxes {
		if (box.F == a.F || box.F == b.F) && keep(box) && segmentHits(a, b, box) {
			return true
		}
	}
	return false
}

func segmentHits(a, b Vec, box Box) bool {
	_, hits := segmentEnters(a, b, box)
	return hits
}

// segmentEnters diz também em que parte do segmento ele entra na caixa, de 0 a 1.
func segmentEnters(a, b Vec, box Box) (float64, bool) {
	t0, t1 := 0.0, 1.0
	clip := func(start, delta, lo, hi float64) bool {
		if math.Abs(delta) < 1e-9 {
			return start > lo && start < hi
		}
		u, v := (lo-start)/delta, (hi-start)/delta
		if u > v {
			u, v = v, u
		}
		t0, t1 = math.Max(t0, u), math.Min(t1, v)
		return t0 < t1
	}
	hits := clip(a.X, b.X-a.X, box.X1, box.X2) && clip(a.Z, b.Z-a.Z, box.Z1, box.Z2)
	return t0, hits
}

// without devolve a mesma casa sem as portas que já abriram.
func (h House) without(open map[string]bool) House {
	boxes := make([]Box, 0, len(h.Boxes))
	for _, b := range h.Boxes {
		if b.ID == "" || !open[b.ID] {
			boxes = append(boxes, b)
		}
	}
	h.Boxes = boxes
	return h
}
