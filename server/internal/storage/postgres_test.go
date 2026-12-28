package storage

import (
	"math/rand/v2"
	"os"
	"reflect"
	"strings"
	"testing"

	"desconfia/server/internal/game"
)

// Needs the database of docker-compose.yml; without TEST_DATABASE_URL, it is skipped.
func open(t *testing.T, owner string) *Rooms {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("no TEST_DATABASE_URL")
	}
	r, err := Open(t.Context(), url, owner)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(r.Close)
	return r
}

func TestRoomGoesToTheDatabaseAndBack(t *testing.T) {
	old, fresh := open(t, "old"), open(t, "new")
	const code = "test-there-and-back"
	fresh.Take(t.Context(), code) // left over from a test that stopped halfway
	fresh.Delete(t.Context(), code)

	s, _ := game.FindScenario("mansion")
	g := game.New(game.Default, s, rand.New(rand.NewPCG(1, 2)))
	g.Join("Ana \x00d'Água", strings.Repeat("a", 16))
	g.Join("Bia", strings.Repeat("b", 16))
	g.Handle(1, game.Action{Kind: "start"})
	for range 2000 {
		g.Tick(1.0 / 15)
	}
	want := g.Save()
	if mine, err := old.Save(t.Context(), code, want); err != nil || !mine {
		t.Fatal(mine, err)
	}
	got, found, err := fresh.Take(t.Context(), code)
	if err != nil || !found {
		t.Fatal(found, err)
	}
	a, err := game.Restore(game.Default, want, rand.New(rand.NewPCG(5, 6)))
	if err != nil {
		t.Fatal(err)
	}
	b, err := game.Restore(game.Default, got, rand.New(rand.NewPCG(5, 6)))
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(a.Save(), b.Save()) {
		t.Fatal("the match changed in the database")
	}
	if mine, err := old.Save(t.Context(), code, want); err != nil || mine {
		t.Fatal("the old server saved a room that was no longer its own", err)
	}
	if err := fresh.Delete(t.Context(), code); err != nil {
		t.Fatal(err)
	}
	if _, found, _ := fresh.Take(t.Context(), code); found {
		t.Fatal("did not delete it")
	}
}
