package game

import "math"

// State é o retrato da partida que todos recebem várias vezes por segundo. Nada aqui pode ser segredo.
type State struct {
	Phase   Phase
	Left    float64
	Total   float64
	Paused  bool
	Dark    bool
	Coming  float64  // segundos até o assassino entrar; 0 fora da contagem
	Hides   []string // esconderijos que valem neste apagão
	Lever   int
	Hands   int
	Disc    int // quem gira o gramofone, 0 se ninguém
	Host    int // who picks the place and starts the match, 0 during one
	Players []PlayerState
	Peels   []PeelState   // cascas de banana no chão
	Killer  *KillerState  // nil quando ele não está na casa
	Meeting *MeetingState // nil fora da reunião do sino
	Sea     *SeaState     // nil while the sea is calm
	Things  []ThingState  // as peças dos enigmas que se mexem ou mudam de cara
}

type PlayerState struct {
	ID        int
	Name      string
	Character string
	Chose     bool // o personagem já tem dono
	On        bool
	F         int
	X, Z      float64
	Yaw       float64
	Run       bool
	Fall      bool
	Hide      string
	Closet    string
	Peel      bool   // com uma casca de banana na mão
	Soup      string // o efeito da sopa, ou vazio
	Bell      bool   // anda com o sino
	Item      string // o ingrediente que leva, ou vazio
	Tray      bool   // leva a bandeja
	Sway      float64
	Load      bool   // segura o caixão
	Score     int    // only what everybody can see; the rest waits for the end
	Crown     bool   // won the last match
	Sheet     bool   // goes around under the ghost sheet
	Ill       string // the disease this person has, or empty
	Reading   bool   // still at the ranking, while the others may be in the lobby
	Shape     string // what an accident did to this body, or empty
	Build     string // a sign for the head, the height and the girth, or empty: what the vials did
	Gown      bool   // wears the gown of the hospital, since the last wardrobe
}

// MeetingState diz quanto falta da reunião e quem já votou, sem dizer em quem.
type MeetingState struct {
	Left  float64
	Voted []int
}

// PeelState é uma casca no chão. Who é quem largou: cada pessoa tem uma só.
type PeelState struct {
	Who, F int
	X, Z   float64
}

type KillerState struct {
	F     int
	X, Z  float64
	Yaw   float64
	Fall  bool
	Blind bool // caído ou ocupado com quem acabou de pegar: não enxerga ninguém
	Sniff bool // farejando um esconderijo
	Sick  bool // running to a bucket, or bent over it
	Crown bool // nobody deserved it in the last match
	Ill   string
}

func (g *Game) State() State {
	s := State{
		Phase: g.phase, Left: round2(g.left), Total: g.cfg.Duration, Paused: g.paused(),
		Dark: g.phase == Playing && g.killer.state != resting, Lever: g.lever, Hands: g.hands, Disc: g.band.crank,
		Hides: []string{}, Players: make([]PlayerState, 0, len(g.players)), Peels: make([]PeelState, 0, len(g.peels)),
	}
	for _, p := range g.players {
		s.Players = append(s.Players, PlayerState{p.id, p.name, p.character, p.chose, p.connected, p.pos.F, round2(p.pos.X), round2(p.pos.Z),
			round2(p.yaw), p.run, p.fall, p.hide, p.closet, p.peel, p.taste, p.bell, p.item, p.holding, round2(p.sway), p.load, p.open(), g.crowned(p), g.covered(p), p.ail.Kind, g.phase == Over && !p.gathered, p.shape.Kind, p.build.text(), p.gown})
	}
	for _, c := range g.peels {
		s.Peels = append(s.Peels, PeelState{c.Owner, c.At.F, round2(c.At.X), round2(c.At.Z)})
	}
	if g.phase != Playing {
		s.Host = g.host
	}
	if g.phase == Playing {
		s.Things, s.Sea = g.things(), g.sea()
	}
	if s.Dark {
		s.Hides = append(s.Hides, g.hides...)
	}
	if g.phase == Playing && g.killer.state == warning {
		s.Coming = math.Max(0.01, round2(g.killer.timer)) // zero quer dizer que não há contagem
	}
	if g.phase == Playing && g.killer.state == walking {
		k := g.killer
		s.Killer = &KillerState{k.pos.F, round2(k.pos.X), round2(k.pos.Z), round2(k.yaw), k.fall > 0, k.blind(), k.sniff > 0 || k.sea.Left > 0 || g.sheet.Lean && k.gloat > 0, k.sea.sick(), g.crowns.Killer, k.ail.Kind}
	}
	if g.phase == Playing && g.meeting.active() {
		m := MeetingState{Left: round2(g.meeting.left), Voted: []int{}}
		for _, p := range g.players {
			if g.meeting.votes[p.id] != 0 {
				m.Voted = append(m.Voted, p.id)
			}
		}
		s.Meeting = &m
	}
	return s
}
