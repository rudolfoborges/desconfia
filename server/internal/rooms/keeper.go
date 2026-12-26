package rooms

import (
	"context"
	"log/slog"
	"time"

	"desconfia/server/internal/game"
)

const (
	saveEvery   = 3 * time.Second // o máximo que se perde se o servidor cair sem avisar
	saveTimeout = 5 * time.Second
)

// Store guarda as salas fora da memória, para uma partida continuar depois que o servidor é trocado.
// Cada sala tem um dono, o último servidor que a pegou, e só ele grava: na troca de versão, dois ficam no ar por um instante.
type Store interface {
	// Save grava a sala. Devolve false quando ela já é de outro servidor.
	Save(ctx context.Context, code string, s game.Saved) (mine bool, err error)
	// Take pega uma sala guardada e passa a ser o dono dela.
	Take(ctx context.Context, code string) (s game.Saved, found bool, err error)
	Delete(ctx context.Context, code string) error
}

// keeper grava os retratos de uma sala, um de cada vez e sempre o mais novo, sem a partida esperar pelo banco.
type keeper struct {
	next chan game.Saved // cabe um: retrato novo toma o lugar do que ainda não foi gravado
	lost chan struct{}   // fecha quando a sala passou para outro servidor
	idle chan struct{}   // fecha quando não há mais nada para gravar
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
				slog.Error("não gravou a sala", "sala", code, "erro", err)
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

// finish espera a última gravação.
func (k *keeper) finish() {
	close(k.next)
	<-k.idle
}
