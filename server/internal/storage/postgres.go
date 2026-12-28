// Package storage keeps the rooms in Postgres. Flyway creates the tables, from server/migrations.
package storage

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"desconfia/server/internal/game"
	"desconfia/server/internal/legacy"
)

// Rooms implements rooms.Store.
type Rooms struct {
	pool  *pgxpool.Pool
	owner string // which server this is
}

// Open connects to the database and deletes the rooms that nobody came back to in the last day.
func Open(ctx context.Context, url, owner string) (*Rooms, error) {
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		return nil, err
	}
	if _, err := pool.Exec(ctx, `delete from rooms where saved_at < now() - interval '1 day'`); err != nil {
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
		insert into rooms (code, owner, state) values ($1, $2, $3)
		on conflict (code) do update set state = excluded.state, saved_at = now() where rooms.owner = excluded.owner`,
		code, r.owner, data)
	return done.RowsAffected() == 1, err
}

func (r *Rooms) Take(ctx context.Context, code string) (s game.Saved, found bool, err error) {
	var data []byte
	err = r.pool.QueryRow(ctx, `update rooms set owner = $2 where code = $1 returning state`, code, r.owner).Scan(&data)
	if errors.Is(err, pgx.ErrNoRows) {
		return s, false, nil
	}
	if err != nil {
		return s, false, err
	}
	if data, err = legacy.Save(data); err != nil {
		return s, false, err
	}
	return s, true, json.Unmarshal(data, &s)
}

func (r *Rooms) Delete(ctx context.Context, code string) error {
	_, err := r.pool.Exec(ctx, `delete from rooms where code = $1 and owner = $2`, code, r.owner)
	return err
}
