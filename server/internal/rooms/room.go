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

// room é a porta de entrada: tudo que chega vira um pedido na fila, e uma goroutine só mexe na partida.
type room struct {
	code string
	asks chan func(*table)
	stop chan struct{} // o servidor vai sair do ar
	done chan struct{}
}

func newRoom(code string) *room {
	return &room{code: code, asks: make(chan func(*table), 64), stop: make(chan struct{}), done: make(chan struct{})}
}

// post entrega um pedido à sala, ou desiste se ela já fechou.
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

// run faz a partida andar até a sala ficar vazia, o servidor sair do ar ou a sala passar para outro servidor.
func (r *room) run(g *game.Game, store Store) {
	t := &table{
		game:    g,
		phase:   g.Phase(),
		seats:   map[*Seat]int{},
		person:  map[int]*Seat{},
		log:     slog.With("sala", r.code),
		started: time.Now(), // uma partida que veio do banco conta a partir daqui
	}
	t.log.Info("sala aberta")
	defer func() { t.log.Info("sala encerrada", "partidas", t.game.Round()) }()
	defer t.empty() // por último: quem volta já precisa achar a sala gravada

	k := &keeper{}
	if store != nil {
		k = keep(store, r.code)
		k.put(g.Save()) // a sala nova já sobrevive a uma troca de servidor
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
			// Se o computador dormir, a partida não pula: o passo é limitado.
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
			t.log.Info("a sala passou para outro servidor")
			return
		}
		t.logPhase()
	}
}

func (r *room) forget(store Store) {
	ctx, cancel := context.WithTimeout(context.Background(), saveTimeout)
	defer cancel()
	if err := store.Delete(ctx, r.code); err != nil {
		slog.Error("não apagou a sala", "sala", r.code, "erro", err)
	}
}

// table é a partida e quem está sentado nela. Só a goroutine da sala toca aqui.
type table struct {
	game   *game.Game
	seats  map[*Seat]int
	person map[int]*Seat
	log    *slog.Logger

	phase   game.Phase
	started time.Time
	broken  map[string]bool // failures already in the log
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
			t.log.Error("uma regra falhou", "erro", what, "pilha", string(debug.Stack()))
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

// empty desliga todo mundo. O navegador de cada um tenta de novo sozinho.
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

// deliver nunca espera: quem não acompanha é desconectado e volta pelo mesmo link.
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

// logPhase registra cada partida, porque "pediu mais uma?" é a pergunta do protótipo.
func (t *table) logPhase() {
	p := t.game.Phase()
	if p == t.phase {
		return
	}
	t.phase = p
	switch p {
	case game.Playing:
		t.started = time.Now()
		t.log.Info("partida começou", "partida", t.game.Round(), "jogadores", len(t.seats))
	case game.Over:
		t.log.Info("partida acabou", "partida", t.game.Round(), "salvou", t.game.State().Left > 0, "duracao", time.Since(t.started).Round(time.Second))
	}
}

func seed() uint64 {
	var b [8]byte
	crand.Read(b[:])
	return binary.BigEndian.Uint64(b[:])
}
