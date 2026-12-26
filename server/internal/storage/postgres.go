// Package storage guarda as salas em um Postgres. As tabelas são criadas pelo Flyway, em server/migrations.
package storage

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"desconfia/server/internal/game"
)

// Rooms cumpre rooms.Store.
type Rooms struct {
	pool  *pgxpool.Pool
	owner string // quem é este servidor
}

// Open liga no banco e apaga as salas que ninguém procurou no último dia.
func Open(ctx context.Context, url, owner string) (*Rooms, error) {
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		return nil, err
	}
	if _, err := pool.Exec(ctx, `delete from salas where gravada_em < now() - interval '1 day'`); err != nil {
		pool.Close()
		return nil, err
	}
	return &Rooms{pool, owner}, nil
}

func (r *Rooms) Close() { r.pool.Close() }

func (r *Rooms) Save(ctx context.Context, code string, s game.Saved) (bool, error) {
	data, err := json.Marshal(s)
	if err != nil {
		return false, err
	}
	done, err := r.pool.Exec(ctx, `
		insert into salas (codigo, dono, partida) values ($1, $2, $3)
		on conflict (codigo) do update set partida = excluded.partida, gravada_em = now() where salas.dono = excluded.dono`,
		code, r.owner, data)
	return done.RowsAffected() == 1, err
}

func (r *Rooms) Take(ctx context.Context, code string) (s game.Saved, found bool, err error) {
	var data []byte
	err = r.pool.QueryRow(ctx, `update salas set dono = $2 where codigo = $1 returning partida`, code, r.owner).Scan(&data)
	if errors.Is(err, pgx.ErrNoRows) {
		return s, false, nil
	}
	if err != nil {
		return s, false, err
	}
	return s, true, json.Unmarshal(data, &s)
}

func (r *Rooms) Delete(ctx context.Context, code string) error {
	_, err := r.pool.Exec(ctx, `delete from salas where codigo = $1 and dono = $2`, code, r.owner)
	return err
}
