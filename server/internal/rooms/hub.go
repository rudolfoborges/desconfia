// Package rooms são os casos de uso: abrir sala, entrar, agir, sair e fazer o tempo passar.
// Não conhece rede nem banco: fala com cada pessoa pela interface Conn e guarda as salas pela interface Store.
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
	alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ" // sem I, L e O, que confundem quem dita o código
	codeSize = 5
)

var (
	ErrBusy     = errors.New("servidor lotado")
	ErrScenario = errors.New("cenário desconhecido")
	ErrGone     = errors.New("a sala não existe mais")
	ErrFull     = errors.New("a sala está cheia")
	ErrToken    = errors.New("token inválido")
	ErrRetry    = errors.New("a sala está mudando de servidor, tente de novo")
)

// Hub guarda as salas abertas.
type Hub struct {
	cfg   game.Config
	store Store // nil guarda só na memória

	mu      sync.Mutex
	rooms   map[string]*room
	closing bool
}

func NewHub(cfg game.Config, store Store) *Hub {
	return &Hub{cfg: cfg, store: store, rooms: map[string]*room{}}
}

// Create abre uma sala e devolve o código dela. Sem cenário, o grupo escolhe lá dentro.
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

// open põe a sala para andar. Quem chama segura h.mu.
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

// find acha a sala na memória ou, depois de uma troca de servidor, na Store.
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
		slog.Error("não leu a sala", "sala", code, "erro", err)
		return nil, ErrRetry
	}
	if !found {
		return nil, ErrGone
	}
	g, err := game.Restore(h.cfg, saved, newRand())
	if err != nil {
		slog.Warn("sala guardada não serve mais", "sala", code, "erro", err)
		return nil, ErrGone
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	if r := h.rooms[code]; r != nil || h.closing {
		return r, nil // outra pessoa chegou junto e já trouxe a sala
	}
	slog.Info("sala retomada", "sala", code, "partidas", g.Round())
	return h.open(code, g), nil
}

func (h *Hub) known(code string) (r *room, closing bool) {
	h.mu.Lock()
	defer h.mu.Unlock()
	return h.rooms[code], h.closing
}

// Close grava todas as salas e solta as pessoas, que voltam sozinhas pelo servidor novo.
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
