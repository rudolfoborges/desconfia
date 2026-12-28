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
		broken.guard(func() { panic("the rule broke") })
	}
	if n := strings.Count(log.String(), "the rule broke"); n != 1 {
		t.Fatalf("the failure showed up %d times in the log; want 1", n)
	}
	ran := false
	if broken.guard(func() { ran = true }); !ran {
		t.Fatal("the room stopped after the failure")
	}
}
