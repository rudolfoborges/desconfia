// Package monitor sends to Sentry what goes wrong in the server. The other layers know nothing about it: they write slog.Error, as always.
package monitor

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/getsentry/sentry-go"
)

// quiet is how long the same failure stays out of Sentry after being sent. The free plan has 5,000 errors a month for everything.
const quiet = 10 * time.Minute

// Start turns the log on and, with a DSN, copies every slog.Error to Sentry. Call the function it returns before leaving, to send what is still waiting.
func Start(dsn string) (stop func()) {
	text := slog.NewTextHandler(os.Stderr, nil)
	if dsn == "" {
		slog.SetDefault(slog.New(text))
		return func() {}
	}
	err := sentry.Init(options(dsn))
	slog.SetDefault(slog.New(&handler{Handler: text, sent: &sent{at: map[string]time.Time{}}}))
	if err != nil {
		slog.Warn("no Sentry", "error", err)
	}
	return func() { sentry.Flush(2 * time.Second) }
}

func options(dsn string) sentry.ClientOptions {
	return sentry.ClientOptions{
		Dsn:         dsn,
		ServerName:  "backend", // otherwise it is the name of the machine
		Release:     os.Getenv("RAILWAY_DEPLOYMENT_ID"),
		Environment: os.Getenv("RAILWAY_ENVIRONMENT_NAME"),
	}
}

// Guard reports a route that broke. net/http already keeps the failure inside that request.
func Guard(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			err := recover()
			if err == nil {
				return
			}
			if err != http.ErrAbortHandler {
				slog.Error("a route broke", "route", r.Pattern, "error", err)
			}
			panic(http.ErrAbortHandler)
		}()
		next.ServeHTTP(w, r)
	})
}

// handler writes the log as usual and sends the errors to Sentry.
type handler struct {
	slog.Handler
	attrs []slog.Attr
	sent  *sent
}

func (h *handler) WithAttrs(attrs []slog.Attr) slog.Handler {
	return &handler{h.Handler.WithAttrs(attrs), append(h.attrs[:len(h.attrs):len(h.attrs)], attrs...), h.sent}
}

func (h *handler) WithGroup(name string) slog.Handler {
	return &handler{h.Handler.WithGroup(name), h.attrs, h.sent}
}

func (h *handler) Handle(ctx context.Context, r slog.Record) error {
	if r.Level >= slog.LevelError {
		if e := event(h.attrs, r); h.sent.first(e.Exception[0].Value+e.Tags["room"], r.Time) {
			sentry.CaptureEvent(e)
		}
	}
	return h.Handler.Handle(ctx, r)
}

// event turns a line of the log into an error of Sentry: "error" is the text, "stack" gives way to the real stack, "incident" keeps it apart from the others, and the rest becomes tags. "room" has the same name as in web/src/main.ts, to find both sides of a match.
func event(attrs []slog.Attr, r slog.Record) *sentry.Event {
	e := sentry.NewEvent()
	e.Level = sentry.LevelError
	what, incident := r.Message, false
	add := func(a slog.Attr) bool {
		switch a.Key {
		case "error":
			what = a.Value.String()
		case "stack":
		case "incident":
			incident = true
		default:
			e.Tags[a.Key] = a.Value.String()
		}
		return true
	}
	for _, a := range attrs {
		add(a)
	}
	r.Attrs(add)
	if incident { // each one is news, even when it looks like the last: Sentry only writes about a new issue
		e.Fingerprint = []string{r.Message, e.Tags["room"], what}
	}
	e.Exception = []sentry.Exception{{Type: r.Message, Value: what, Stacktrace: stack()}}
	return e
}

// stack is where the error was written, without the log itself.
func stack() *sentry.Stacktrace {
	s := sentry.NewStacktrace()
	if s == nil {
		return nil
	}
	for i, f := range s.Frames {
		if f.Module == "log/slog" || strings.HasSuffix(f.Module, "internal/monitor") && strings.HasPrefix(f.Function, "(*handler)") {
			s.Frames = s.Frames[:i]
			break
		}
	}
	return s
}

// sent remembers when each failure was last sent.
type sent struct {
	mu sync.Mutex
	at map[string]time.Time
}

func (s *sent) first(what string, now time.Time) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if last, ok := s.at[what]; ok && now.Sub(last) < quiet {
		return false
	}
	for old, last := range s.at {
		if now.Sub(last) >= quiet {
			delete(s.at, old)
		}
	}
	s.at[what] = now
	return true
}
