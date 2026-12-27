package game

import (
	"slices"
	"strconv"
	"strings"
)

// O serviço de quarto: só quem segura o telefone ouve o pedido e o quarto. Outra pessoa monta a bandeja na cozinha,
// e ela balança até a porta certa. Se o telefone desliga antes de montar, o hóspede muda de ideia.

const (
	puzzleOrder = "servico"
	dishOptions = 5 // opções de cada parte do pedido; os desenhos ficam no navegador
)

type Order struct {
	Room   string // o ID da porta que pediu
	Dish   []int
	Ready  bool // a bandeja já foi montada
	Caller int  // quem atendeu
}

func dishSize(people int) int { return min(4, 1+people) }

func (g *Game) usePhone(p *player) {
	t := &g.toys.Order
	if g.solvedNote(p, puzzleOrder) {
		return
	}
	g.open(p, kindPhone, Open{})
	if len(t.Dish) == 0 {
		var doors []string
		for _, o := range g.house.Objects {
			if o.Kind == kindGuest && o.F == 1 && o.ID != t.Room {
				doors = append(doors, o.ID)
			}
		}
		t.Room = pick(g.rng, doors)
		for range dishSize(len(g.players)) {
			t.Dish = append(t.Dish, g.rng.IntN(dishOptions))
		}
	}
	t.Caller = g.at(kindPhone).id
	g.show(kindPhone, Show{Kind: kindPhone, Nums: append([]int{roomNumber(t.Room)}, t.Dish...)})
}

func roomNumber(door string) int {
	n, _ := strconv.Atoi(strings.TrimPrefix(door, "hospede-"))
	return n
}

func (g *Game) hangUp() {
	if t := &g.toys.Order; !t.Ready {
		t.Dish = nil
		g.redrawn(kindPhone)
	}
}

func (g *Game) useCounter(p *player) {
	switch {
	case g.solvedNote(p, puzzleOrder):
	case p.busy():
		g.note(p, "maos-cheias", "")
	case g.at(kindPhone) == nil:
		g.note(p, "montagem-sem-pedido", "")
	case g.vacant(p, kindCounter) && g.spoiled(p, kindPhone):
	default:
		g.open(p, kindCounter, Open{Size: dishSize(len(g.players))})
	}
}

func (g *Game) assemble(p *player, code string) {
	t := &g.toys.Order
	if g.done.done[puzzleOrder] || !g.handling(p, kindCounter) || p.busy() || len(code) != dishSize(len(g.players)) {
		return
	}
	caller := g.at(kindPhone)
	if caller == nil || caller == p || len(t.Dish) != len(code) {
		g.note(p, "montagem-sem-pedido", "")
		return
	}
	if g.spoiled(p, kindPhone) {
		return
	}
	for i, n := range t.Dish {
		if int(code[i])-'0' != n {
			p.mess++
			g.all(Event{Kind: "complaint", Who: p.id})
			return
		}
	}
	for _, other := range g.players { // só há uma bandeja no hotel
		other.tray = tray{}
	}
	t.Ready = true
	g.release(kindCounter)
	p.tray = tray{holding: true}
	g.all(Event{Kind: "tray", Who: p.id})
	g.note(p, "bandeja-quarto", "")
}

// knock bate na porta de um quarto: para entregar o pedido ou para acordar alguém.
func (g *Game) knock(p *player, id string) {
	t := &g.toys.Order
	switch {
	case g.plot.has(puzzleWake) && !g.done.done[puzzleWake]:
		g.wakeUp(p, id)
	case !p.holding || !t.Ready:
		g.all(Event{Kind: "knock", Who: p.id, ID: id})
		g.note(p, "hospede-dorme", "")
	case id != t.Room:
		p.mess++
		g.all(Event{Kind: "wrong-room", Who: p.id, ID: id})
	default:
		p.tray = tray{}
		actors := []*player{p}
		for _, other := range []*player{g.player(t.Caller), g.helper(p)} {
			if other != nil && !slices.Contains(actors, other) {
				actors = append(actors, other)
			}
		}
		g.solve(puzzleOrder, actors...)
	}
}

// remake desfaz o pedido quando a bandeja quebra: quem está no telefone pode repetir.
func (g *Game) remake() {
	if t := &g.toys.Order; t.Ready {
		t.Ready = false
		if g.at(kindPhone) == nil {
			t.Dish = nil
			g.redrawn(kindPhone)
		}
	}
}
