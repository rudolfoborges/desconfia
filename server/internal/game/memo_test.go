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
		t.Fatalf("wanted one note per reading, in order: %+v", memos)
	}
	for _, m := range memos {
		if page := g.mystery.pages[m.ID]; m.Text != page.Text || m.Title != page.Title || m.Kind != g.objects[m.ID].Kind || m.Kind == "" {
			t.Errorf("wrote down the wrong thing: %+v", m)
		}
	}
	// Whoever drops out and comes back finds their notes; a new match starts blank.
	g.Leave(1)
	if len(g.notebook(g.player(1)).Memos) != 3 {
		t.Error("lost the notes after dropping out")
	}
	g.Join("Ana", "aaaaaaaaaaaaaaaa")
	g.finish(false)
	g.Handle(1, Action{Kind: "start"})
	if g.phase != Playing || len(g.notebook(g.player(1)).Memos) != 0 {
		t.Error("the new match should start with a blank notebook")
	}
}
