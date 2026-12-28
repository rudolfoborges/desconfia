package game

import (
	"fmt"
	"maps"
)

// The identical bedrooms: each one upstairs should be the same as the one below. Some look upstairs, others downstairs,
// and the sign goes on the door of the ones where something is different.

const (
	puzzleTwins = "bedrooms"
	twinRooms   = 6
	twinLooks   = 4 // versions of each ornament; their drawings are in the browser
)

// twinDecor are the ornaments that may change in each bedroom.
var twinDecor = []string{"picture", "lampshade", "quilt", "toilet"}

type Twins struct {
	Odd   map[string]bool // the signs of the different bedrooms
	Signs map[string]bool // the ones hanging
}

func signID(room int) string { return fmt.Sprintf("sign-%d", room) }

// twins draws the ornaments of both levels. at is where an ornament of a bedroom goes, from 1 to 6.
func (d *draw) twins(at func(f, room int, decor string) Object) {
	odd := 2 + d.r.IntN(3)
	different := d.r.Perm(twinRooms)[:odd]
	for room := 1; room <= twinRooms; room++ {
		change := -1
		for _, n := range different {
			if n == room-1 {
				change = d.r.IntN(len(twinDecor))
				d.toys.Twins.Odd[signID(room)] = true
			}
		}
		for i, decor := range twinDecor {
			look := d.r.IntN(twinLooks)
			d.thing(at(1, room, decor), fmt.Sprintf("%s-1-%d-%d", decor, room, look), kindDecor, "o enfeite")
			if i == change {
				look = (look + 1 + d.r.IntN(twinLooks-1)) % twinLooks
			}
			d.thing(at(2, room, decor), fmt.Sprintf("%s-2-%d-%d", decor, room, look), kindDecor, "o enfeite")
		}
	}
}

func (g *Game) hangSign(p *player, id string) {
	if g.solvedNote(p, puzzleTwins) {
		return
	}
	t := &g.toys.Twins
	if t.Signs[id] {
		delete(t.Signs, id)
	} else {
		t.Signs[id] = true
	}
	p.knows[puzzleTwins] = true
	g.done.idle = 0
	g.all(Event{Kind: "sign", Who: p.id, ID: id})
}

func (g *Game) compare(p *player) {
	t := &g.toys.Twins
	switch {
	case g.solvedNote(p, puzzleTwins):
	case len(t.Signs) == 0:
		g.note(p, "buzzer-empty", "")
	case maps.Equal(t.Signs, t.Odd):
		g.solve(puzzleTwins, p)
	default:
		p.mess++
		t.Signs = map[string]bool{}
		g.all(Event{Kind: "alarm", Who: p.id})
	}
}
