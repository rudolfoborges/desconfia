package game

import (
	"slices"
	"strconv"
	"strings"
)

// Room service: only whoever holds the telephone hears the order and the room. Somebody else sets the tray in the kitchen,
// and it wobbles all the way to the right door. If they hang up before it is set, the guest changes their mind.

const (
	puzzleOrder = "service"
	dishOptions = 5 // options for each part of the order; the drawings are in the browser
)

type Order struct {
	Room   string // the ID of the door that ordered
	Dish   []int
	Ready  bool // the tray has been set
	Caller int  // who answered the telephone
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
	n, _ := strconv.Atoi(strings.TrimPrefix(door, "lodger-"))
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
		g.note(p, "hands-full", "")
	case g.at(kindPhone) == nil:
		g.note(p, "plating-no-order", "")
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
		g.note(p, "plating-no-order", "")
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
	for _, other := range g.players { // there is only one tray in the hotel
		other.tray = tray{}
	}
	t.Ready = true
	g.release(kindCounter)
	p.tray = tray{holding: true}
	g.all(Event{Kind: "tray", Who: p.id})
	g.note(p, "tray-bedroom", "")
}

// knock knocks on a bedroom door: to deliver the order or to wake somebody up.
func (g *Game) knock(p *player, id string) {
	t := &g.toys.Order
	switch {
	case g.plot.has(puzzleWake) && !g.done.done[puzzleWake]:
		g.wakeUp(p, id)
	case !p.holding || !t.Ready:
		g.all(Event{Kind: "knock", Who: p.id, ID: id})
		g.note(p, "lodger-sleeps", "")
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

// remake undoes the order when the tray breaks: whoever is on the telephone can repeat it.
func (g *Game) remake() {
	if t := &g.toys.Order; t.Ready {
		t.Ready = false
		if g.at(kindPhone) == nil {
			t.Dish = nil
			g.redrawn(kindPhone)
		}
	}
}
