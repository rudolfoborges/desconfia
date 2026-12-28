package rooms

import "context"

// The voice goes straight from one browser to the other. The room only delivers the messages that connect both ends, unread.

// Signal is a message from From to whoever gets it.
type Signal struct {
	From int
	Data string
}

// Signal sends a message to another person in the same room. It returns false when the room has closed.
func (s *Seat) Signal(ctx context.Context, to int, data string) bool {
	return s.room.post(ctx, func(t *table) {
		from, ok := t.seats[s]
		if other := t.person[to]; ok && other != nil && other != s {
			t.deliver(other, Signal{from, data})
		}
	})
}
