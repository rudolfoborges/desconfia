package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func waitingRoom(t *testing.T, seed uint64) *Game {
	t.Helper()
	g := New(Default, mansion, rand.New(rand.NewPCG(seed, 3)))
	for i := range MaxPlayers {
		if _, ok := g.Join("Ana", strings.Repeat(string(rune('a'+i)), 16)); !ok {
			t.Fatal("did not get in")
		}
	}
	return g
}

func characterOf(g *Game, id int) string {
	for _, p := range g.State().Players {
		if p.ID == id {
			return p.Character
		}
	}
	return ""
}

func TestEveryoneArrivesWithTheirOwnCharacter(t *testing.T) {
	if len(Characters) < MaxPlayers {
		t.Fatalf("%d characters for %d people", len(Characters), MaxPlayers)
	}
	drawn := map[string]bool{}
	for seed := range uint64(60) {
		g := waitingRoom(t, seed)
		used := map[string]bool{}
		for _, p := range g.State().Players {
			if !slices.Contains(Characters, p.Character) || used[p.Character] {
				t.Fatalf("seed %d: character %q is invalid or repeated", seed, p.Character)
			}
			used[p.Character], drawn[p.Character] = true, true
		}
	}
	if len(drawn) != len(Characters) {
		t.Fatalf("the draw only gives %d of the %d characters", len(drawn), len(Characters))
	}
}

func TestFirstToChooseKeepsTheCharacter(t *testing.T) {
	g := waitingRoom(t, 1) // full: every character already belongs to somebody
	mine, theirs := characterOf(g, 1), characterOf(g, 2)

	g.Handle(1, Action{Kind: "character", ID: theirs})
	if characterOf(g, 1) != theirs || characterOf(g, 2) != mine {
		t.Fatal("should swap with whoever only got it in the draw")
	}
	g.Handle(2, Action{Kind: "character", ID: theirs})
	g.Handle(2, Action{Kind: "character", ID: "butler"})
	if characterOf(g, 1) != theirs || characterOf(g, 2) != mine {
		t.Fatal("swapped for a character already chosen or that does not exist")
	}

	g.Handle(1, Action{Kind: "start"})
	g.Handle(1, Action{Kind: "character", ID: characterOf(g, 3)})
	if characterOf(g, 1) != theirs {
		t.Fatal("changed character in the middle of the match")
	}
	g.Leave(1)
	g.Join("Ana", strings.Repeat("a", 16))
	if characterOf(g, 1) != theirs || !g.player(1).chose {
		t.Fatal("lost the character after dropping out and coming back")
	}
}
