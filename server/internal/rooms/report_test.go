package rooms

import (
	"bytes"
	"context"
	"log/slog"
	"strings"
	"testing"
)

// A report reaches the log once for each pair, without the nickname, and only the person who sent it knows.
func TestReportReachesTheLog(t *testing.T) {
	var log bytes.Buffer
	before := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&log, nil)))
	defer slog.SetDefault(before)

	h, code := openRoom(t)
	ana, bia := newFake(500), newFake(500)
	from, err := h.Enter(context.Background(), code, visitor("Ana"), ana)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := h.Enter(context.Background(), code, visitor("Bia"), bia); err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	from.Report(ctx, 1, "insult")  // herself
	from.Report(ctx, 9, "insult")  // nobody
	from.Report(ctx, 2, "shouted") // not a reason of the game
	from.Report(ctx, 2, "insult")
	if got := receive[Reported](t, ana); got.Who != 2 {
		t.Fatalf("the answer is about %d; want 2", got.Who)
	}
	from.Report(ctx, 2, "hate")
	receive[Reported](t, ana)

	text := log.String()
	if n := strings.Count(text, "a player was reported"); n != 1 {
		t.Fatalf("%d reports in the log; want 1:\n%s", n, text)
	}
	for _, want := range []string{"room=" + code, "player=2", "reason=insult"} {
		if !strings.Contains(text, want) {
			t.Errorf("the report has no %s:\n%s", want, text)
		}
	}
	if strings.Contains(text, "Bia") || strings.Contains(text, "Ana") {
		t.Errorf("the report has a nickname:\n%s", text)
	}
	for len(bia.got) > 0 {
		if m, ok := (<-bia.got).(Reported); ok {
			t.Fatalf("the reported person got %+v", m)
		}
	}
}
