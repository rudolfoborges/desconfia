package game

import "testing"

func TestNotebookKeepsWhatWasRead(t *testing.T) {
	g := newTestGame(t, 2)
	read := func(id string) {
		put(g, 1, id)
		g.Handle(1, Action{Kind: "use", ID: id})
	}
	first, second := g.finds[0].ID, g.finds[1].ID
	read(first)
	read(kindPoem)
	read(first)
	read(second)
	memos := g.notebook(g.player(1)).Memos
	if len(memos) != 3 || memos[0].ID != first || memos[1].ID != kindPoem || memos[2].ID != second {
		t.Fatalf("queria uma anotação de cada leitura, na ordem: %+v", memos)
	}
	for _, m := range memos {
		if page := g.mystery.pages[m.ID]; m.Text != page.Text || m.Title != page.Title || m.Kind != g.objects[m.ID].Kind || m.Kind == "" {
			t.Errorf("anotou errado: %+v", m)
		}
	}
	// Quem cai e volta reencontra as anotações; partida nova começa em branco.
	g.Leave(1)
	if len(g.notebook(g.player(1)).Memos) != 3 {
		t.Error("perdeu as anotações ao cair")
	}
	g.Join("Ana", "aaaaaaaaaaaaaaaa")
	g.finish(false)
	g.Handle(1, Action{Kind: "start"})
	if g.phase != Playing || len(g.notebook(g.player(1)).Memos) != 0 {
		t.Error("a partida nova devia começar com o caderno em branco")
	}
}
