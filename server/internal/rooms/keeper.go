package rooms

import (
	"context"
	"log/slog"
	"time"

	"desconfia/server/internal/game"
)

const (
	saveEvery   = 3 * time.Second // the most that is lost if the server goes down without warning
	saveTimeout = 5 * time.Second
)

// Store keeps the rooms outside memory, so that a match goes on after the server is replaced.
// Each room has one owner, the last server that took it, and only that one saves: during a new release, two are up for a moment.
type Store interface {
	// Save returns false when the room already belongs to another server.
	Save(ctx context.Context, code string, s game.Saved) (mine bool, err error)
	// Take gets a saved room and becomes its owner.
	Take(ctx context.Context, code string) (s game.Saved, found bool, err error)
	Delete(ctx context.Context, code string) error
}

// keeper saves the pictures of a room, one at a time and always the newest, without the match waiting for the database.
type keeper struct {
	next chan game.Saved // holds one: a new picture replaces the one that was not saved yet
	lost chan struct{}   // closes when the room went to another server
	idle chan struct{}   // closes when there is nothing else to save
}

func keep(store Store, code string) *keeper {
	k := &keeper{next: make(chan game.Saved, 1), lost: make(chan struct{}), idle: make(chan struct{})}
	go func() {
		defer close(k.idle)
		for s := range k.next {
			ctx, cancel := context.WithTimeout(context.Background(), saveTimeout)
			mine, err := store.Save(ctx, code, s)
			cancel()
			if err != nil {
				slog.Error("could not save the room", "room", code, "error", err)
			} else if !mine {
				close(k.lost)
				return
			}
		}
	}()
	return k
}

func (k *keeper) put(s game.Saved) {
	select {
	case <-k.next:
	default:
	}
	k.next <- s
}

// finish waits for the last save.
func (k *keeper) finish() {
	close(k.next)
	<-k.idle
}
