-- Hijab Live Multiplayer Schema
create table if not exists hijab_groups (
  id uuid primary key default gen_random_uuid(),
  session_code text not null,
  name text not null,
  color text not null default '#a78bfa',
  created_at timestamptz not null default now()
);

create table if not exists hijab_players (
  id uuid primary key default gen_random_uuid(),
  session_code text not null,
  name text not null,
  name_key text not null,
  avatar jsonb not null default '{}'::jsonb,
  token text,
  group_id uuid references hijab_groups(id) on delete set null,
  score bigint not null default 0,
  connected boolean not null default true,
  joined_at timestamptz not null default now(),
  unique(session_code, name_key)
);

create table if not exists hijab_sessions (
  code text primary key,
  status text not null default 'lobby' check (status in ('lobby','question','reveal','leaderboard','finished')),
  question_index integer not null default 0,
  question_started_at timestamptz,
  question_ends_at timestamptz,
  timer_ms integer not null default 60000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists hijab_answers (
  id uuid primary key default gen_random_uuid(),
  session_code text not null,
  question_index integer not null,
  player_id uuid references hijab_players(id) on delete cascade,
  answer text not null,
  correct boolean not null,
  answered_ms integer not null,
  points integer not null,
  created_at timestamptz not null default now(),
  unique(session_code, question_index, player_id)
);

create index if not exists hijab_players_session_idx on hijab_players(session_code);
alter table hijab_players add column if not exists token text;

create index if not exists hijab_answers_session_question_idx on hijab_answers(session_code, question_index);

grant usage on schema public to anon, authenticated, service_role;
grant all on hijab_groups, hijab_players, hijab_sessions, hijab_answers to service_role;
grant select on hijab_groups, hijab_players, hijab_sessions, hijab_answers to anon, authenticated;

alter table hijab_groups enable row level security;
alter table hijab_players enable row level security;
alter table hijab_sessions enable row level security;
alter table hijab_answers enable row level security;

-- The worker uses SUPABASE_SECRET_KEY, so this project can keep RLS enabled
-- and grant access only through the server-side Worker/API.
create policy "worker_all_groups" on hijab_groups for all using (true) with check (true);
create policy "worker_all_players" on hijab_players for all using (true) with check (true);
create policy "worker_all_sessions" on hijab_sessions for all using (true) with check (true);
create policy "worker_all_answers" on hijab_answers for all using (true) with check (true);
