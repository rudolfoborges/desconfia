package rooms

import "context"

// A voz vai direto de um navegador para o outro. A sala só entrega os recados que ligam as duas pontas, sem ler.

// Signal é um recado de From para quem recebe.
type Signal struct {
	From int
	Data string
}

// Signal manda um recado para outra pessoa da mesma sala. Devolve false quando a sala já fechou.
func (s *Seat) Signal(ctx context.Context, to int, data string) bool {
	return s.room.post(ctx, func(t *table) {
		from, ok := t.seats[s]
		if other := t.person[to]; ok && other != nil && other != s {
			t.deliver(other, Signal{from, data})
		}
	})
}
