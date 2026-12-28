-- Everything in English, as in the rest of the code. V1 stays as it ran, because Flyway checks its content.
alter table salas rename to rooms;
alter table rooms rename column codigo to code;
alter table rooms rename column dono to owner;
alter table rooms rename column partida to state;
alter table rooms rename column criada_em to created_at;
alter table rooms rename column gravada_em to saved_at;

comment on table rooms is 'The open rooms. The whole match is in a single picture, because nobody queries pieces of it.';
comment on column rooms.owner is 'The server that has the room; only it writes here.';
comment on column rooms.state is 'game.Saved, with the secrets of the match.';

alter index salas_gravada_em rename to rooms_saved_at;
alter table rooms rename constraint salas_pkey to rooms_pkey;
alter table rooms rename constraint salas_codigo_not_null to rooms_code_not_null;
alter table rooms rename constraint salas_dono_not_null to rooms_owner_not_null;
alter table rooms rename constraint salas_partida_not_null to rooms_state_not_null;
alter table rooms rename constraint salas_criada_em_not_null to rooms_created_at_not_null;
alter table rooms rename constraint salas_gravada_em_not_null to rooms_saved_at_not_null;

-- The server of the previous version keeps writing with the old names until the new one takes over.
-- Postgres passes everything on to rooms. The view can go in the next migration.
create view salas as
    select code as codigo, owner as dono, state as partida, created_at as criada_em, saved_at as gravada_em from rooms;
