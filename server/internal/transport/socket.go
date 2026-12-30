package transport

import (
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/coder/websocket"

	"desconfia/server/internal/rooms"
)

const writeTimeout = 5 * time.Second

// socket connects a browser to the room. It implements rooms.Conn.
type socket struct {
	conn  *websocket.Conn
	send  chan any
	close context.CancelFunc
}

func (s *socket) Deliver(msg any) bool {
	select {
	case s.send <- msg:
		return true
	default:
		return false
	}
}

func (s *socket) Close() { s.close() }

func (a *api) connect(w http.ResponseWriter, req *http.Request) {
	conn, err := websocket.Accept(w, req, &websocket.AcceptOptions{OriginPatterns: a.Origins})
	if err != nil {
		return // Accept has already answered
	}
	defer conn.CloseNow()
	conn.SetReadLimit(16 << 10) // fits the description of a voice call

	ctx, cancel := context.WithCancel(req.Context())
	defer cancel()
	s := &socket{conn: conn, send: make(chan any, 256), close: cancel}

	var hi hello
	if data, ok := s.read(ctx); !ok || json.Unmarshal(data, &hi) != nil || hi.T != "hello" {
		conn.Close(websocket.StatusPolicyViolation, "invalid greeting")
		return
	}
	query := req.URL.Query()
	code := cmp.Or(query.Get("room"), query.Get("sala")) // the second one comes from pages opened before the change of names
	seat, err := a.hub.Enter(ctx, code, rooms.Visitor{Name: hi.Name, Token: hi.Token, Plays: current(hi.Plays)}, s)
	switch {
	case errors.Is(err, rooms.ErrGone):
		s.refuse(ctx, `{"t":"gone"}`)
		return
	case errors.Is(err, rooms.ErrFull):
		s.refuse(ctx, `{"t":"full"}`)
		return
	case errors.Is(err, rooms.ErrRetry):
		conn.Close(websocket.StatusTryAgainLater, "try again")
		return
	case err != nil:
		conn.Close(websocket.StatusPolicyViolation, "invalid greeting")
		return
	}
	defer seat.Leave()
	go s.write(ctx)
	for {
		data, ok := s.read(ctx)
		if !ok {
			return
		}
		action, err := decode(data)
		if err != nil {
			return
		}
		open := true
		switch action.Kind {
		case "signal":
			var m signal
			open = json.Unmarshal(data, &m) == nil && seat.Signal(ctx, m.To, m.Data)
		case "report":
			var m report
			open = json.Unmarshal(data, &m) == nil && seat.Report(ctx, m.Who, m.Reason)
		default:
			open = seat.Do(ctx, action)
		}
		if !open {
			return
		}
	}
}

func (s *socket) read(ctx context.Context) ([]byte, bool) {
	_, data, err := s.conn.Read(ctx)
	return data, err == nil
}

// refuse explains why the person did not get in and waits for them to close.
func (s *socket) refuse(ctx context.Context, text string) {
	ctx, cancel := context.WithTimeout(ctx, writeTimeout)
	defer cancel()
	if s.conn.Write(ctx, websocket.MessageText, []byte(text)) == nil {
		s.read(ctx)
	}
}

// write sends the messages and checks that the person is still there, because phones vanish without warning.
func (s *socket) write(ctx context.Context) {
	defer s.close()
	ping := time.NewTicker(5 * time.Second)
	defer ping.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case msg := <-s.send:
			data, err := encode(msg)
			if err != nil {
				slog.Error("invalid message", "error", err)
				continue
			}
			if s.within(ctx, func(ctx context.Context) error { return s.conn.Write(ctx, websocket.MessageText, data) }) != nil {
				return
			}
		case <-ping.C:
			if s.within(ctx, s.conn.Ping) != nil {
				return
			}
		}
	}
}

func (s *socket) within(ctx context.Context, do func(context.Context) error) error {
	ctx, cancel := context.WithTimeout(ctx, writeTimeout)
	defer cancel()
	return do(ctx)
}
