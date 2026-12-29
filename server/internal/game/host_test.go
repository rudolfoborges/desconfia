package game

import (
	"math/rand/v2"
	"strings"
	"testing"
)

func hallWith(t *testing.T, names ...string) *Game {
	t.Helper()
	g := New(Default, mansion, rand.New(rand.NewPCG(1, 2)))
	for _, n := range names {
		if _, ok := g.Join(n, tokenOf(n)); !ok {
			t.Fatal("did not get in")
		}
	}
	return g
}

func tokenOf(name string) string { return strings.Repeat(name[:1], 16) }

func pass(g *Game, seconds int) {
	for range seconds {
		g.Tick(1)
	}
}

func TestOnlyWhoCreatedTheRoomStarts(t *testing.T) {
	g := hallWith(t, "Ana", "Bia", "Caio")
	g.harmony = true // with an impostor, the end takes longer to tell
	if g.Handle(2, Action{Kind: "start"}); g.Phase() != Lobby {
		t.Fatal("a guest started the match")
	}
	if g.State().Host != 1 {
		t.Fatalf("host %d", g.State().Host)
	}
	if g.Handle(1, Action{Kind: "start"}); g.Phase() != Playing {
		t.Fatal("the host could not start")
	}
	g.finish(false)
	if g.Tick(1); g.State().Host != 1 {
		t.Fatalf("host %d after the first match", g.State().Host)
	}
	for _, kind := range []string{"start", "again"} { // "again" is what an old page sends
		if g.Handle(3, Action{Kind: kind}); g.Phase() == Playing {
			t.Fatalf("a guest started the second match with %q", kind)
		}
	}
	if g.Handle(1, Action{Kind: "start"}); g.Phase() != Playing {
		t.Fatal("the host could not start the second match")
	}
}

// The phone drops the connection while its owner sends the link in another app.
func TestTheHostGoesOutToInvite(t *testing.T) {
	g := hallWith(t, "Ana", "Bia", "Caio")
	g.pickCharacter(g.player(1), "chef")
	g.Leave(1)
	pass(g, seatTimeout-1)
	if g.Handle(2, Action{Kind: "start"}); g.Phase() != Lobby || g.State().Host != 1 {
		t.Fatal("somebody took the place of the host, who was only inviting people")
	}
	if id, _ := g.Join("Ana", tokenOf("Ana")); id != 1 || g.player(1).character != "chef" {
		t.Fatalf("came back as %d", id)
	}
	if g.Handle(1, Action{Kind: "start"}); g.Phase() != Playing {
		t.Fatal("the host came back and could not start")
	}
}

func TestTheRoomDoesNotGetStuckWithoutTheHost(t *testing.T) {
	picked := map[int]bool{}
	for seed := range uint64(40) {
		g := hallWith(t, "Ana", "Bia", "Caio", "Duda")
		g.rng = rand.New(rand.NewPCG(seed, 9))
		g.Leave(1)
		pass(g, seatTimeout+1)
		host := g.State().Host
		if host < 2 {
			t.Fatalf("host %d with the creator gone", host)
		}
		picked[host] = true
		pass(g, 30)
		if g.State().Host != host {
			t.Fatal("the place jumps from one person to another")
		}
		g.Leave(host) // whoever got it by chance keeps nothing after leaving
		if g.Tick(1); g.State().Host == host || g.State().Host == 0 {
			t.Fatalf("host %d after %d left", g.State().Host, host)
		}
		id, _ := g.Join("Ana", tokenOf("Ana"))
		if g.State().Host != id {
			t.Fatal("whoever created the room came back and is not the host")
		}
		if g.Handle(id, Action{Kind: "start"}); g.Phase() != Playing {
			t.Fatal("could not start")
		}
	}
	if len(picked) != 3 {
		t.Fatalf("always the same people: %v", picked)
	}
}

// A room saved before this rule has no creator written: the first of the list is the one.
func TestOldRoomsGetAHost(t *testing.T) {
	g := hallWith(t, "Ana", "Bia")
	s := g.Save()
	s.Creator, s.Host = "", 0
	r, err := load(g.cfg, s, g.rng)
	if err != nil {
		t.Fatal(err)
	}
	if r.Tick(1); r.State().Host != 1 {
		t.Fatalf("host %d", r.State().Host)
	}
}
