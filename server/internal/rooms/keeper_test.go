package rooms

import (
	"context"
	"sync"
	"testing"
	"time"

	"desconfia/server/internal/game"
)

// shelf is a make-believe database, shared by two servers.
type shelf struct {
	mu    sync.Mutex
	saved map[string]game.Saved
	owner map[string]string
}

type server struct {
	*shelf
	name string
}

func (s server) Save(_ context.Context, code string, g game.Saved) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if o := s.owner[code]; o != "" && o != s.name {
		return false, nil
	}
	s.saved[code], s.owner[code] = g, s.name
	return true, nil
}

func (s server) Take(_ context.Context, code string) (game.Saved, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	g, ok := s.saved[code]
	if ok {
		s.owner[code] = s.name
	}
	return g, ok, nil
}

// wait waits for the first save of the room, which happens right after it opens.
func (s *shelf) wait(t *testing.T, code string) {
	t.Helper()
	for range 500 {
		s.mu.Lock()
		_, ok := s.saved[code]
		s.mu.Unlock()
		if ok {
			return
		}
		time.Sleep(2 * time.Millisecond)
	}
	t.Fatal("the new room was not saved")
}

func (s server) Delete(_ context.Context, code string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.saved, code)
	return nil
}

func enter(t *testing.T, h *Hub, code, name string) (*Seat, *fake, game.Welcome) {
	t.Helper()
	f := newFake(5000)
	seat, err := h.Enter(t.Context(), code, visitor(name), f)
	if err != nil {
		t.Fatal(err)
	}
	return seat, f, receive[game.Welcome](t, f)
}

func closed(t *testing.T, f *fake) {
	t.Helper()
	select {
	case <-f.closed:
	case <-time.After(6 * time.Second):
		t.Fatal("still connected to the old server")
	}
}

func TestMatchSurvivesANewServer(t *testing.T) {
	s := &shelf{saved: map[string]game.Saved{}, owner: map[string]string{}}
	old, fresh := NewHub(game.Default, server{s, "old"}), NewHub(game.Default, server{s, "new"})
	code, err := old.Create("mansion")
	if err != nil {
		t.Fatal(err)
	}
	ana, anaConn, was := enter(t, old, code, "Ana")
	_, biaConn, _ := enter(t, old, code, "Bia")
	ana.Do(t.Context(), game.Action{Kind: "start"})
	finds := receive[game.Start](t, anaConn).Finds
	time.Sleep(200 * time.Millisecond)

	old.Close(t.Context())
	closed(t, anaConn)
	closed(t, biaConn)
	if _, err := old.Enter(t.Context(), code, visitor("Ana"), newFake(10)); err != ErrRetry {
		t.Fatalf("the server going down should ask to try again: %v", err)
	}

	_, anaConn, is := enter(t, fresh, code, "Ana")
	enter(t, fresh, code, "Bia")
	if is.You != was.You || len(is.Finds) != len(finds) || is.Finds[0] != finds[0] {
		t.Fatal("the match came back different")
	}
	for {
		if st := receive[game.State](t, anaConn); !st.Paused {
			if st.Phase != game.Playing || st.Left >= game.Default.Duration || st.Left < game.Default.Duration-5 {
				t.Fatalf("came back wrong: %+v", st)
			}
			break
		}
	}
}

// During a new release both servers are up for a moment. The last one to take the room keeps it.
func TestOldServerLetsGoOfARoomThatMoved(t *testing.T) {
	s := &shelf{saved: map[string]game.Saved{}, owner: map[string]string{}}
	old, fresh := NewHub(game.Default, server{s, "old"}), NewHub(game.Default, server{s, "new"})
	code, _ := old.Create("mansion")
	_, anaConn, _ := enter(t, old, code, "Ana")
	s.wait(t, code)
	enter(t, fresh, code, "Bia")
	closed(t, anaConn)
	enter(t, fresh, code, "Ana")
}
