package game

// As mensagens que a partida manda. O formato em que elas viajam fica na borda, em transport.

// Out é uma mensagem para uma pessoa, ou para todas quando To é 0.
type Out struct {
	To  int
	Msg any
}

// Welcome é tudo que alguém precisa para desenhar a casa ao entrar.
type Welcome struct {
	You      int
	Max      int
	Phase    Phase // where this person is; in the lobby there may be no house yet
	Scenario Scenario
	Plot     Plot
	House    House
	Finds    []Object
	At       Vec
	Progress Progress
	End      *End // só para quem ainda não leu o ranking
}

// Start abre uma partida. Finds são os livros, papéis e o mais que foi sorteado.
type Start struct {
	Round    int
	Scenario string // the group may have moved to another house
	House    House
	Plot     Plot
	Finds    []Object
}

// Progress é o andamento dos enigmas, que todos veem.
type Progress struct {
	Puzzles []PuzzleState
	Doors   []string // as que já abriram
	Pot     []string // o que já está na sopa
	Strewn  []Strewn // os ingredientes que largaram fora do lugar
}

type Strewn struct {
	ID   string
	F    int
	X, Z float64
}

type PuzzleState struct {
	ID    string
	Done  bool
	Open  bool // dá para resolver agora
	Found int  // pistas que alguém já leu
	Total int
}

// Notebook é o caderno de uma pessoa: o que se sabe de cada pista e como anda a votação.
type Notebook struct {
	Clues  []ClueState
	Voting bool     // já dá para responder
	Letter bool     // a carta da arca já foi usada
	Voted  []int    // quem já votou, sem dizer em quê
	Tied   []string // perguntas que empataram na última contagem
	Mine   []int    // o voto desta pessoa
	Memos  []Memo   // o que esta pessoa já leu pela casa, na ordem
}

// Memo é uma anotação que se faz sozinha: tudo que a pessoa lê fica no caderno dela, e só no dela.
// Kind é o tipo do objeto. Se ajuda ou não em um enigma, ela que descubra.
type Memo struct{ ID, Kind, Title, Text string }

type ClueState struct {
	ID    string
	Out   bool   // já apareceu na casa
	Owner int    // quem pegou; 0 se ninguém
	Open  bool   // todos podem ler
	Text  string // vazio para quem não pode ler
	Lie   string // só o sabotador recebe, nas pistas que pegou
}

// Fix devolve a pessoa ao último lugar válido.
type Fix struct{ At Vec }

// Read é a página que só quem leu recebe. Lie é o que o sabotador pode dizer no lugar.
type Read struct{ Title, Text, Lie string }

// Role é o papel secreto de uma pessoa. Só chega quando há sabotador na partida.
type Role struct{ Saboteur bool }

// Tally é o fim da reunião: quem ficou com o sino, ou 0, e quem acusou quem.
type Tally struct {
	Who   int
	Votes []Accusation
}

type Accusation struct{ From, To int }

// Open abre o painel de um enigma. Size é quantas casas a resposta tem, e Names, as opções que mudam por partida.
// By é quem está mexendo, quando a pessoa só assiste. Next diz que a vez passou da plateia para ela.
type Open struct {
	Kind  string
	Size  int
	Names []string
	By    int
	Next  bool
}

// Tune é a música do disco, que só vai para quem gira a manivela.
type Tune struct{ Notes []string }

// Wires é o que um quadro de luz mostra. Key é a chave que o outro quadro precisa puxar, ou -1.
type Wires struct {
	Step  int
	Total int
	Alone bool
	Yours bool
	Key   int
}

// Note é um aviso curto só para quem agiu. O texto e a voz são a fala "dica-<id>" de web/src/lines.json.
type Note struct{ ID, Who string }

// Event é algo que a casa inteira vê ou ouve.
type Event struct {
	Kind    string
	Who     int
	ID      string
	Text    string
	F       int
	X, Y, Z float64
	Turn    int
}

// Verdict põe a verdade ao lado da resposta do grupo. Said fica vazio quando ninguém respondeu a tempo.
type Verdict struct{ Label, Truth, Said string }

type End struct {
	Won      bool
	Left     float64
	Solved   int
	Total    int
	Answer   string // de um enigma que ficou por resolver
	Crime    []Verdict
	Ranking  []Rank
	Saboteur int  // 0 se não havia
	King     bool // the killer took the crown
}

func (g *Game) to(id int, msg any) { g.out = append(g.out, Out{id, msg}) }
func (g *Game) all(msg any)        { g.to(0, msg) }

func (g *Game) note(p *player, id, who string) { g.to(p.id, Note{id, who}) }
func (g *Game) fix(p *player)                  { g.to(p.id, Fix{p.pos}) }

// Drain entrega o que a partida tem a dizer desde a última chamada.
func (g *Game) Drain() []Out {
	out := g.out
	g.out = nil
	return out
}

func (g *Game) welcome(p *player) {
	// The page starts from nothing, so it needs to be told again.
	delete(g.toys.Scent.Level, p.id)
	delete(g.toys.Magnet.Told, p.id)
	w := Welcome{You: p.id, Max: MaxPlayers, Phase: g.phaseOf(p), Scenario: g.scenario, Plot: g.plot, House: g.scenario.house, Finds: g.finds, At: p.pos, Progress: g.progress()}
	if w.Phase == Over {
		w.End = &g.result
	}
	g.to(p.id, w)
	if g.phase == Playing {
		g.tellRole(p)
		g.tellSheet(p)
		if n := g.toys.Queue.Held[p.id]; n > 0 {
			g.to(p.id, Ticket{n})
		}
		g.to(p.id, g.notebook(p))
		if g.toys.Scrawl.On {
			g.to(p.id, g.painted())
		}
	}
}
