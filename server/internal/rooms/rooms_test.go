package rooms

import (
	"errors"
	"strings"
	"testing"
	"time"

	"desconfia/server/internal/game"
)

// fake is a person without a network: it keeps what it got.
type fake struct {
	got    chan any
	closed chan struct{}
}

func newFake(room int) *fake { return &fake{make(chan any, room), make(chan struct{})} }

func (f *fake) Deliver(msg any) bool {
	select {
	case f.got <- msg:
		return true
	default:
		return false
	}
}

func (f *fake) Close() { close(f.closed) }

func receive[T any](t *testing.T, f *fake) T {
	t.Helper()
	limit := time.After(3 * time.Second)
	for {
		select {
		case m := <-f.got:
			if v, ok := m.(T); ok {
				return v
			}
		case <-limit:
			t.Fatalf("%T did not arrive", *new(T))
		}
	}
}

func visitor(name string) Visitor { return Visitor{Name: name, Token: strings.Repeat(name[:1], 20)} }

func openRoom(t *testing.T) (*Hub, string) {
	t.Helper()
	h := NewHub(game.Default, nil)
	code, err := h.Create("")
	if err != nil {
		t.Fatal(err)
	}
	return h, code
}

func TestOtherTabTakesTheSeat(t *testing.T) {
	h, code := openRoom(t)
	first, second := newFake(100), newFake(100)
	seat, err := h.Enter(t.Context(), code, visitor("Ana"), first)
	if err != nil {
		t.Fatal(err)
	}
	you := receive[game.Welcome](t, first).You
	if _, err := h.Enter(t.Context(), strings.ToLower(code), visitor("Ana"), second); err != nil {
		t.Fatal(err)
	}
	receive[Moved](t, first)
	if got := receive[game.Welcome](t, second).You; got != you {
		t.Fatalf("came back as %d, was %d", got, you)
	}
	// The old tab leaving cannot take down the new one.
	seat.Leave()
	for range 3 {
		if s := receive[game.State](t, second); !s.Players[0].On {
			t.Fatal("the new tab lost its seat")
		}
	}
}

func TestSlowPersonIsDropped(t *testing.T) {
	h, code := openRoom(t)
	slow := newFake(3)
	if _, err := h.Enter(t.Context(), code, visitor("Lia"), slow); err != nil {
		t.Fatal(err)
	}
	select {
	case <-slow.closed:
	case <-time.After(3 * time.Second):
		t.Fatal("whoever cannot keep up should be disconnected")
	}
}

func TestWhoCannotEnter(t *testing.T) {
	h, code := openRoom(t)
	enter := func(code string, v Visitor) error {
		_, err := h.Enter(t.Context(), code, v, newFake(1000))
		return err
	}
	for i := range game.MaxPlayers {
		if err := enter(code, visitor(string(rune('a'+i)))); err != nil {
			t.Fatal(err)
		}
	}
	if err := enter(code, visitor("z")); !errors.Is(err, ErrFull) {
		t.Errorf("full room: %v", err)
	}
	if err := enter("ZZZZZ", visitor("y")); !errors.Is(err, ErrGone) {
		t.Errorf("room that does not exist: %v", err)
	}
	if err := enter(code, Visitor{Name: "x", Token: "curto"}); !errors.Is(err, ErrToken) {
		t.Errorf("token curto: %v", err)
	}
	if _, err := h.Create("lua"); !errors.Is(err, ErrScenario) {
		t.Errorf("scenario that does not exist: %v", err)
	}
}
