package transport

import (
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

// socket liga um navegador à sala. Cumpre rooms.Conn.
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
		return // Accept já respondeu
	}
	defer conn.CloseNow()
	conn.SetReadLimit(16 << 10) // cabe a descrição de uma chamada de voz

	ctx, cancel := context.WithCancel(req.Context())
	defer cancel()
	s := &socket{conn: conn, send: make(chan any, 256), close: cancel}

	var hi hello
	if data, ok := s.read(ctx); !ok || json.Unmarshal(data, &hi) != nil || hi.T != "hello" {
		conn.Close(websocket.StatusPolicyViolation, "apresentação inválida")
		return
	}
	seat, err := a.hub.Enter(ctx, req.URL.Query().Get("sala"), rooms.Visitor{Name: hi.Name, Token: hi.Token, Plays: hi.Plays}, s)
	switch {
	case errors.Is(err, rooms.ErrGone):
		s.refuse(ctx, `{"t":"gone"}`)
		return
	case errors.Is(err, rooms.ErrFull):
		s.refuse(ctx, `{"t":"full"}`)
		return
	case errors.Is(err, rooms.ErrRetry):
		conn.Close(websocket.StatusTryAgainLater, "tente de novo")
		return
	case err != nil:
		conn.Close(websocket.StatusPolicyViolation, "apresentação inválida")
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
		if action.Kind == "signal" {
			var m signal
			if json.Unmarshal(data, &m) != nil || !seat.Signal(ctx, m.To, m.Data) {
				return
			}
		} else if !seat.Do(ctx, action) {
			return
		}
	}
}

func (s *socket) read(ctx context.Context) ([]byte, bool) {
	_, data, err := s.conn.Read(ctx)
	return data, err == nil
}

// refuse explica por que a pessoa não entrou e espera ela mesma fechar.
func (s *socket) refuse(ctx context.Context, text string) {
	ctx, cancel := context.WithTimeout(ctx, writeTimeout)
	defer cancel()
	if s.conn.Write(ctx, websocket.MessageText, []byte(text)) == nil {
		s.read(ctx)
	}
}

// write envia as mensagens e verifica se a pessoa ainda está lá, porque celular some sem avisar.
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
				slog.Error("mensagem inválida", "erro", err)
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
