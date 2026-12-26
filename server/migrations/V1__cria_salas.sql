-- As salas abertas. A partida inteira fica em um retrato só, porque ninguém consulta pedaços dela.
create table salas (
    codigo     text primary key,
    dono       text        not null, -- o servidor que está com a sala; só ele grava
    partida    jsonb       not null, -- game.Saved, com os segredos da partida
    criada_em  timestamptz not null default now(),
    gravada_em timestamptz not null default now()
);

create index salas_gravada_em on salas (gravada_em);
