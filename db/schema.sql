-- One row per Google account: the saved game in progress plus per-difficulty stats.
create table if not exists players (
  user_id    text primary key,          -- Google account id (JWT "sub")
  email      text,
  name       text,
  doc        jsonb not null,            -- SaveDoc, see src/lib/game.ts
  updated_at timestamptz not null default now()
);
