// Package rooms has the use cases: open a room, come in, act, leave and make time pass.
// It knows no network and no database: it talks to each person through Conn and keeps the rooms through Store.
package rooms

import (
	"context"
	crand "crypto/rand"
	"errors"
	"log/slog"
	"math/rand/v2"
	"strings"
	"sync"

	"desconfia/server/internal/game"
)

const (
	maxRooms = 200
	alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ" // without I, L and O, which are confusing when somebody dictates the code
	codeSize = 5
)

var (
	ErrBusy     = errors.New("the server is full")
	ErrScenario = errors.New("unknown scenario")
	ErrGone     = errors.New("the room no longer exists")
	ErrFull     = errors.New("the room is full")
	ErrToken    = errors.New("invalid token")
	ErrRetry    = errors.New("the room is changing servers, try again")
)

type Hub struct {
	cfg   game.Config
	store Store // nil keeps them in memory only

	mu      sync.Mutex
	rooms   map[string]*room
	closing bool
}

func NewHub(cfg game.Config, store Store) *Hub {
	return &Hub{cfg: cfg, store: store, rooms: map[string]*room{}}
}

// Create opens a room and returns its code. Without a scenario, the group picks one inside.
func (h *Hub) Create(scenario string) (string, error) {
	s, ok := game.FindScenario(scenario)
	if !ok && scenario != "" {
		return "", ErrScenario
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closing || len(h.rooms) >= maxRooms {
		return "", ErrBusy
	}
	code := newCode()
	for h.rooms[code] != nil {
		code = newCode()
	}
	h.open(code, game.New(h.cfg, s, newRand()))
	return code, nil
}

// open sets the room going. The caller holds h.mu.
func (h *Hub) open(code string, g *game.Game) *room {
	r := newRoom(code)
	h.rooms[code] = r
	go func() {
		r.run(g, h.store)
		h.mu.Lock()
		delete(h.rooms, code)
		h.mu.Unlock()
		close(r.done)
	}()
	return r
}

// find looks for the room in memory or, after a change of server, in the Store.
func (h *Hub) find(ctx context.Context, code string) (*room, error) {
	code = strings.ToUpper(code)
	if r, closing := h.known(code); r != nil || closing {
		return r, nil
	}
	if h.store == nil || !validCode(code) {
		return nil, ErrGone
	}
	saved, found, err := h.store.Take(ctx, code)
	if err != nil {
		slog.Error("could not read the room", "room", code, "error", err)
		return nil, ErrRetry
	}
	if !found {
		return nil, ErrGone
	}
	g, err := game.Restore(h.cfg, saved, newRand())
	if err != nil {
		slog.Warn("the saved room is no longer valid", "room", code, "error", err)
		return nil, ErrGone
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	if r := h.rooms[code]; r != nil || h.closing {
		return r, nil // somebody else arrived at the same time and has already brought the room
	}
	slog.Info("room resumed", "room", code, "matches", g.Round())
	return h.open(code, g), nil
}

func (h *Hub) known(code string) (r *room, closing bool) {
	h.mu.Lock()
	defer h.mu.Unlock()
	return h.rooms[code], h.closing
}

// Close saves every room and lets go of the people, who come back by themselves through the new server.
func (h *Hub) Close(ctx context.Context) {
	h.mu.Lock()
	h.closing = true
	var open []*room
	for _, r := range h.rooms {
		open = append(open, r)
		close(r.stop)
	}
	h.mu.Unlock()
	for _, r := range open {
		select {
		case <-r.done:
		case <-ctx.Done():
			return
		}
	}
}

func newCode() string {
	raw := make([]byte, codeSize)
	crand.Read(raw)
	for i, b := range raw {
		raw[i] = alphabet[int(b)%len(alphabet)]
	}
	return string(raw)
}

func validCode(code string) bool { return len(code) == codeSize && strings.Trim(code, alphabet) == "" }

func newRand() *rand.Rand { return rand.New(rand.NewPCG(seed(), seed())) }
