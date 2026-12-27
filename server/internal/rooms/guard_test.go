package rooms

import (
	"bytes"
	"log/slog"
	"strings"
	"testing"
)

// A failure in the rules of one room must not reach the others, and it goes to the log only once.
func TestAFailureStaysInItsRoom(t *testing.T) {
	var log bytes.Buffer
	broken := &table{log: slog.New(slog.NewTextHandler(&log, nil))}
	for range 20 {
		broken.guard(func() { panic("a regra quebrou") })
	}
	if n := strings.Count(log.String(), "a regra quebrou"); n != 1 {
		t.Fatalf("a falha apareceu %d vezes no log; esperava 1", n)
	}
	ran := false
	if broken.guard(func() { ran = true }); !ran {
		t.Fatal("a sala parou depois da falha")
	}
}
