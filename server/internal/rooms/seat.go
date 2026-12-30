package rooms

import (
	"context"
	"strings"

	"desconfia/server/internal/game"
)

// Conn is whoever is on the other side, the way the room sees them: network, robot or test.
type Conn interface {
	// Deliver hands over a message from game or from this package, without waiting. It returns false when the person cannot keep up.
	Deliver(msg any) bool
	Close()
}

// Moved says that the person opened the game in another tab or device, and this connection lost its turn.
type Moved struct{}

// Visitor is somebody asking to come in. The token gives the person their place back.
type Visitor struct {
	Name, Token string
	Plays       map[string]int // how many times the device has played each plot
}

func (v Visitor) valid() bool {
	other := func(r rune) bool { return (r < 'a' || r > 'z') && (r < 'A' || r > 'Z') && (r < '0' || r > '9') }
	return len(v.Token) >= 16 && len(v.Token) <= 64 && !strings.ContainsFunc(v.Token, other)
}

// Seat is a person's place in a room, through one connection.
type Seat struct {
	room *room
	conn Conn
}

// Enter puts somebody in the room. ErrRetry asks to try again: the room is closing or changing servers.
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

// Do runs an action. It returns false when the room has closed.
func (s *Seat) Do(ctx context.Context, a game.Action) bool {
	return s.room.post(ctx, func(t *table) { t.act(s, a) })
}

// Leave frees the place. It has to reach the room even after the connection is gone.
func (s *Seat) Leave() {
	s.room.post(context.Background(), func(t *table) { t.drop(s) })
}
