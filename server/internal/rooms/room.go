package rooms

import (
	"context"
	crand "crypto/rand"
	"encoding/binary"
	"fmt"
	"log/slog"
	"runtime/debug"
	"time"

	"desconfia/server/internal/game"
)

const (
	tickRate     = 15
	emptyTimeout = 10 * time.Minute
)

// room is the way in: everything that arrives becomes a request in the queue, and a single goroutine touches the match.
type room struct {
	code string
	asks chan func(*table)
	stop chan struct{} // the server is going down
	done chan struct{}
}

func newRoom(code string) *room {
	return &room{code: code, asks: make(chan func(*table), 64), stop: make(chan struct{}), done: make(chan struct{})}
}

// post hands a request to the room, or gives up if it has closed.
func (r *room) post(ctx context.Context, ask func(*table)) bool {
	select {
	case r.asks <- ask:
		return true
	case <-r.done:
		return false
	case <-ctx.Done():
		return false
	}
}

// run moves the match until the room is empty, the server goes down or the room goes to another server.
func (r *room) run(g *game.Game, store Store) {
	t := &table{
		game:    g,
		phase:   g.Phase(),
		seats:   map[*Seat]int{},
		person:  map[int]*Seat{},
		log:     slog.With("room", r.code),
		started: time.Now(), // a match that came from the database counts from here
	}
	t.log.Info("room opened")
	defer func() { t.log.Info("room closed", "matches", t.game.Round()) }()
	defer t.empty() // last: whoever comes back has to find the room already saved

	k := &keeper{}
	if store != nil {
		k = keep(store, r.code)
		k.put(g.Save()) // the new room already survives a change of server
	}
	savedAt, changed := time.Now(), false

	ticker := time.NewTicker(time.Second / tickRate)
	defer ticker.Stop()
	last, emptySince := time.Now(), time.Now()
	for {
		select {
		case ask := <-r.asks:
			t.guard(func() { ask(t) })
			t.flush()
			changed = true
		case now := <-ticker.C:
			// If the computer sleeps, the match does not jump: the step is limited.
			t.tick(min(now.Sub(last).Seconds(), 0.25))
			last = now
			if len(t.seats) > 0 {
				emptySince = now
			} else if now.Sub(emptySince) > emptyTimeout {
				if store != nil {
					k.finish()
					r.forget(store)
				}
				return
			}
			if store != nil && now.Sub(savedAt) >= saveEvery && (changed || t.game.Running()) {
				k.put(t.game.Save())
				savedAt, changed = now, false
			}
		case <-r.stop:
			if store != nil {
				k.put(t.game.Save())
				k.finish()
			}
			return
		case <-k.lost:
			t.log.Info("the room went to another server")
			return
		}
		t.logPhase()
	}
}

func (r *room) forget(store Store) {
	ctx, cancel := context.WithTimeout(context.Background(), saveTimeout)
	defer cancel()
	if err := store.Delete(ctx, r.code); err != nil {
		slog.Error("could not delete the room", "room", r.code, "error", err)
	}
}

// table is the match and the people sitting at it. Only the room's goroutine touches it.
type table struct {
	game   *game.Game
	seats  map[*Seat]int
	person map[int]*Seat
	log    *slog.Logger

	phase   game.Phase
	started time.Time
	broken  map[string]bool // failures already in the log
	reports map[[2]int]bool // who has already reported whom
}

// guard keeps a failure of the rules inside this room. All the rooms live in the same program, and one would take the others down.
func (t *table) guard(play func()) {
	defer func() {
		err := recover()
		if err == nil {
			return
		}
		if what := fmt.Sprint(err); !t.broken[what] {
			if t.broken == nil {
				t.broken = map[string]bool{}
			}
			t.broken[what] = true
			t.log.Error("a rule failed", "error", what, "stack", string(debug.Stack()))
		}
	}()
	play()
}

func (t *table) join(s *Seat, v Visitor) error {
	id, ok := t.game.Join(v.Name, v.Token)
	if !ok {
		return ErrFull
	}
	t.game.Remember(id, v.Plays)
	if old := t.person[id]; old != nil {
		delete(t.seats, old)
		old.conn.Deliver(Moved{})
	}
	t.seats[s], t.person[id] = id, s
	return nil
}

func (t *table) act(s *Seat, a game.Action) {
	if id, ok := t.seats[s]; ok {
		t.game.Handle(id, a)
	}
}

func (t *table) drop(s *Seat) {
	id, ok := t.seats[s]
	if !ok {
		return
	}
	delete(t.seats, s)
	s.conn.Close()
	if t.person[id] == s {
		delete(t.person, id)
		t.game.Leave(id)
	}
}

// empty disconnects everybody. Each browser tries again by itself.
func (t *table) empty() {
	for s := range t.seats {
		s.conn.Close()
	}
}

func (t *table) tick(dt float64) {
	t.guard(func() { t.game.Tick(dt) })
	t.flush()
	state := t.game.State()
	for s := range t.seats {
		t.deliver(s, state)
	}
}

// deliver never waits: whoever cannot keep up is disconnected and comes back through the same link.
func (t *table) deliver(s *Seat, msg any) {
	if !s.conn.Deliver(msg) {
		t.drop(s)
	}
}

func (t *table) flush() {
	for _, o := range t.game.Drain() {
		if o.To == 0 {
			for s := range t.seats {
				t.deliver(s, o.Msg)
			}
		} else if s := t.person[o.To]; s != nil {
			t.deliver(s, o.Msg)
		}
	}
}

// logPhase records each match, because "did they ask for another one?" is what the prototype has to answer.
func (t *table) logPhase() {
	p := t.game.Phase()
	if p == t.phase {
		return
	}
	t.phase = p
	switch p {
	case game.Playing:
		t.started = time.Now()
		t.log.Info("match started", "match", t.game.Round(), "players", len(t.seats))
	case game.Over:
		t.log.Info("match ended", "match", t.game.Round(), "saved", t.game.State().Left > 0, "duration", time.Since(t.started).Round(time.Second))
	}
}

func seed() uint64 {
	var b [8]byte
	crand.Read(b[:])
	return binary.BigEndian.Uint64(b[:])
}
