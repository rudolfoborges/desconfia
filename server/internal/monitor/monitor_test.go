package monitor

import (
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/getsentry/sentry-go"
)

// listen keeps what would go to Sentry, and nothing leaves the machine.
func listen(t *testing.T) *[]*sentry.Event {
	t.Helper()
	var events []*sentry.Event
	o := options("https://key@localhost.invalid/1")
	o.Transport = &sentry.MockTransport{}
	o.BeforeSend = func(e *sentry.Event, _ *sentry.EventHint) *sentry.Event {
		events = append(events, e)
		return nil
	}
	if err := sentry.Init(o); err != nil {
		t.Fatal(err)
	}
	before := slog.Default()
	slog.SetDefault(slog.New(&handler{Handler: slog.NewTextHandler(io.Discard, nil), sent: &sent{at: map[string]time.Time{}}}))
	t.Cleanup(func() { slog.SetDefault(before) })
	return &events
}

func last(e *sentry.Event) sentry.Frame {
	f := e.Exception[0].Stacktrace.Frames
	return f[len(f)-1]
}

func TestOnlyErrorsGoToSentry(t *testing.T) {
	events := listen(t)
	slog.Info("room resumed", "room", "ABCDE")
	slog.Warn("the saved room is no longer valid", "room", "ABCDE")
	if len(*events) != 0 {
		t.Fatalf("%d events, and none of them was an error", len(*events))
	}
	slog.With("room", "ABCDE").Error("could not save the room", "error", errors.New("no database"))
	if len(*events) != 1 {
		t.Fatalf("%d events, want 1", len(*events))
	}
	e := (*events)[0]
	if x := e.Exception[0]; x.Type != "could not save the room" || x.Value != "no database" || e.Tags["room"] != "ABCDE" {
		t.Errorf("event %q: %q, room %q", x.Type, x.Value, e.Tags["room"])
	}
	if f := last(e); f.Function != "TestOnlyErrorsGoToSentry" {
		t.Errorf("the stack ends in %s, and not where the error was written", f.Function)
	}
	if e.ServerName != "backend" {
		t.Errorf("the name of the machine went along: %q", e.ServerName)
	}
}

func TestSameFailureWaits(t *testing.T) {
	events := listen(t)
	for range 50 {
		slog.Error("could not save the room", "room", "ABCDE", "error", "no database")
	}
	slog.Error("could not save the room", "room", "FGHIJ", "error", "no database")
	if len(*events) != 2 {
		t.Errorf("%d events, want one per room", len(*events))
	}
	s, now := &sent{at: map[string]time.Time{}}, time.Now()
	if !s.first("a", now) || s.first("a", now.Add(quiet-1)) || !s.first("a", now.Add(quiet)) {
		t.Error("the same failure must be sent again after the wait")
	}
}

func TestEachIncidentIsAnIssue(t *testing.T) {
	events := listen(t)
	log := slog.With("room", "ABCDE")
	log.Error("a player was reported", "incident", true, "error", "player 2: insult")
	log.Error("a player was reported", "incident", true, "error", "player 3: insult")
	if len(*events) != 2 {
		t.Fatalf("%d events, want 2", len(*events))
	}
	if a, b := strings.Join((*events)[0].Fingerprint, "|"), strings.Join((*events)[1].Fingerprint, "|"); a == b || !strings.Contains(a, "ABCDE") {
		t.Errorf("the two would be the same issue: %q and %q", a, b)
	}
}

func explode(m map[string]int) { m["x"] = 1 }

func TestGuardReportsARouteThatBroke(t *testing.T) {
	events := listen(t)
	mux := http.NewServeMux()
	mux.HandleFunc("GET /broken/{code}", func(http.ResponseWriter, *http.Request) { explode(nil) })
	func() {
		defer func() {
			if err := recover(); err != http.ErrAbortHandler {
				t.Errorf("got %v, and net/http would write the failure again", err)
			}
		}()
		Guard(mux).ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", "/broken/secret?token=secret", nil))
	}()
	if len(*events) != 1 {
		t.Fatalf("%d events, want 1", len(*events))
	}
	e := (*events)[0]
	if f := last(e); f.Function != "explode" {
		t.Errorf("the stack ends in %s, and not where it broke", f.Function)
	}
	if route := e.Tags["route"]; route != "GET /broken/{code}" || strings.Contains(route, "secret") {
		t.Errorf("route %q", route)
	}
}
