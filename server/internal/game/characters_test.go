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
			t.Fatal("não entrou")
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
		t.Fatalf("%d personagens para %d pessoas", len(Characters), MaxPlayers)
	}
	drawn := map[string]bool{}
	for seed := range uint64(60) {
		g := waitingRoom(t, seed)
		used := map[string]bool{}
		for _, p := range g.State().Players {
			if !slices.Contains(Characters, p.Character) || used[p.Character] {
				t.Fatalf("semente %d: personagem %q inválido ou repetido", seed, p.Character)
			}
			used[p.Character], drawn[p.Character] = true, true
		}
	}
	if len(drawn) != len(Characters) {
		t.Fatalf("o sorteio só dá %d dos %d personagens", len(drawn), len(Characters))
	}
}

func TestFirstToChooseKeepsTheCharacter(t *testing.T) {
	g := waitingRoom(t, 1) // cheia: todo personagem já é de alguém
	mine, theirs := characterOf(g, 1), characterOf(g, 2)

	g.Handle(1, Action{Kind: "character", ID: theirs})
	if characterOf(g, 1) != theirs || characterOf(g, 2) != mine {
		t.Fatal("deveria trocar com quem só recebeu no sorteio")
	}
	g.Handle(2, Action{Kind: "character", ID: theirs})
	g.Handle(2, Action{Kind: "character", ID: "mordomo"})
	if characterOf(g, 1) != theirs || characterOf(g, 2) != mine {
		t.Fatal("trocou por um personagem já escolhido ou que não existe")
	}

	g.Handle(1, Action{Kind: "start"})
	g.Handle(1, Action{Kind: "character", ID: characterOf(g, 3)})
	if characterOf(g, 1) != theirs {
		t.Fatal("trocou de personagem no meio da partida")
	}
	g.Leave(1)
	g.Join("Ana", strings.Repeat("a", 16))
	if characterOf(g, 1) != theirs || !g.player(1).chose {
		t.Fatal("perdeu o personagem ao cair e voltar")
	}
}
