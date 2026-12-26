package rooms

import (
	"context"
	"strings"

	"desconfia/server/internal/game"
)

// Conn é quem está do outro lado, do jeito que a sala enxerga: rede, robô ou teste.
type Conn interface {
	// Deliver entrega uma mensagem de game, ou Moved, sem esperar. Devolve false quando a pessoa não acompanha.
	Deliver(msg any) bool
	// Close encerra a ligação.
	Close()
}

// Moved avisa que a pessoa abriu o jogo em outra aba ou aparelho, e esta ligação perdeu a vez.
type Moved struct{}

// Visitor é quem pede para entrar. O token devolve a pessoa ao mesmo lugar.
type Visitor struct {
	Name, Token string
	Plays       map[string]int // quantas vezes o aparelho já jogou cada enredo
}

func (v Visitor) valid() bool {
	other := func(r rune) bool { return (r < 'a' || r > 'z') && (r < 'A' || r > 'Z') && (r < '0' || r > '9') }
	return len(v.Token) >= 16 && len(v.Token) <= 64 && !strings.ContainsFunc(v.Token, other)
}

// Seat é o lugar de uma pessoa em uma sala, por uma ligação.
type Seat struct {
	room *room
	conn Conn
}

// Enter põe alguém na sala. ErrRetry pede para tentar de novo: a sala está fechando ou mudando de servidor.
func (h *Hub) Enter(ctx context.Context, code string, v Visitor, conn Conn) (*Seat, error) {
	if !v.valid() {
		return nil, ErrToken
	}
	r, err := h.find(ctx, code)
	if err != nil {
		return nil, err
	}
	if r == nil {
		return nil, ErrRetry
	}
	s := &Seat{room: r, conn: conn}
	answer := make(chan error, 1)
	if !r.post(ctx, func(t *table) { answer <- t.join(s, v) }) {
		return nil, ErrRetry
	}
	select {
	case err := <-answer:
		if err != nil {
			return nil, err
		}
		return s, nil
	case <-r.done:
		return nil, ErrRetry
	}
}

// Do executa uma ação. Devolve false quando a sala já fechou.
func (s *Seat) Do(ctx context.Context, a game.Action) bool {
	return s.room.post(ctx, func(t *table) { t.act(s, a) })
}

// Leave libera o lugar. Precisa chegar à sala mesmo depois que a ligação caiu.
func (s *Seat) Leave() {
	s.room.post(context.Background(), func(t *table) { t.drop(s) })
}
