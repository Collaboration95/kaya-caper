-- Kaya Caper schema. Everything is prefixed kc_ because the project is shared.
--
-- Security model
--   * Players sign in anonymously (Supabase Auth).
--   * Chips compile to a JSON AST. The server turns it into SQL from a whitelist
--     (columns, operators) and quotes every value with quote_literal: no player text
--     ever reaches EXECUTE unquoted.
--   * The WHERE runs inside kc_run_where, a SECURITY DEFINER function owned by
--     kc_detective: a NOLOGIN role that can only SELECT public.kc_suspects.
--     It cannot read kc_private.culprits, so a clever WHERE can't peek at the answer.
--   * Logging, accusing and the NULL hint run in small postgres-owned functions.

-- ---------- the read-only detective role (created first: policies reference it) ----------
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'kc_detective') then
    create role kc_detective nologin noinherit;
  end if;
end $$;

-- ---------- tables ----------
create table if not exists public.kc_suspects (
  case_id  int  not null,
  id       int  not null,
  name     text not null,
  hat      text not null,
  slippers boolean not null,
  glasses  boolean not null,
  stall    text,               -- NULL on purpose for a few suspects. That's the game.
  shirt    text not null,
  look     jsonb not null default '{}',
  primary key (case_id, id)
);
alter table public.kc_suspects enable row level security;
drop policy if exists "suspects are public" on public.kc_suspects;
create policy "suspects are public" on public.kc_suspects for select to anon, authenticated, kc_detective using (true);

create schema if not exists kc_private;
revoke all on schema kc_private from public, anon, authenticated;
create table if not exists kc_private.culprits (
  case_id    int primary key,
  suspect_id int not null
);
alter table kc_private.culprits enable row level security;

create table if not exists public.kc_players (
  id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 2 and 40),
  created_at timestamptz not null default now()
);
alter table public.kc_players enable row level security;
drop policy if exists "players are public" on public.kc_players;
create policy "players are public" on public.kc_players for select to anon, authenticated using (true);
drop policy if exists "insert own player" on public.kc_players;
create policy "insert own player" on public.kc_players for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "update own player" on public.kc_players;
create policy "update own player" on public.kc_players for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table if not exists public.kc_queries (
  id          bigint generated always as identity primary key,
  case_id     int not null,
  user_id     uuid not null,
  player_name text not null,
  where_sql   text not null,
  rows        int  not null,
  created_at  timestamptz not null default now()
);
create index if not exists kc_queries_recent on public.kc_queries (case_id, created_at desc);
alter table public.kc_queries enable row level security;
drop policy if exists "query feed is public" on public.kc_queries;
create policy "query feed is public" on public.kc_queries for select to anon, authenticated using (true);
-- no insert policy: rows only arrive through kc_query()

create table if not exists public.kc_solves (
  id          bigint generated always as identity primary key,
  case_id     int not null,
  user_id     uuid not null,
  player_name text not null,
  won         boolean not null,
  accused     int not null,
  queries     int not null check (queries between 0 and 200),
  ms          int not null check (ms between 0 and 86400000),
  null_bitten boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists kc_solves_board on public.kc_solves (case_id, won, queries, ms);
alter table public.kc_solves enable row level security;
drop policy if exists "solves are public" on public.kc_solves;
create policy "solves are public" on public.kc_solves for select to anon, authenticated using (true);
-- no insert policy: rows only arrive through kc_accuse()

-- ---------- detective grants: SELECT on suspects, nothing else ----------
grant kc_detective to postgres;
grant usage on schema public to kc_detective;
grant select on public.kc_suspects to kc_detective;
-- The sandbox schema holds only the detective-owned runner (an owner needs CREATE on its schema;
-- this keeps kc_detective out of public). It is not exposed through the API.
create schema if not exists kc_sandbox;
revoke all on schema kc_sandbox from public, anon, authenticated;
grant usage, create on schema kc_sandbox to kc_detective;

-- ---------- chips → SQL (whitelist + quote_literal) ----------
create or replace function public.kc_compile(node jsonb, depth int default 0)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  t    text := node->>'t';
  col  text;
  op   text;
  val  jsonb;
  lit  text;
  item jsonb;
  parts text[] := '{}';
begin
  if depth > 8 then raise exception 'query too deep'; end if;
  if t = 'cmp' then
    col := node->>'col';
    op  := node->>'op';
    val := node->'val';
    if col not in ('hat', 'slippers', 'glasses', 'stall', 'shirt') then raise exception 'unknown column %', col; end if;
    if op not in ('=', '<>', 'IS NULL', 'IS NOT NULL', 'IS DISTINCT FROM') then raise exception 'unknown operator %', op; end if;
    if op in ('IS NULL', 'IS NOT NULL') then
      return format('(%I %s)', col, op);
    end if;
    if val is null or jsonb_typeof(val) = 'null' then
      lit := 'NULL';
    elsif col in ('slippers', 'glasses') then
      if jsonb_typeof(val) <> 'boolean' then raise exception '% needs true/false', col; end if;
      lit := val::text;
    else
      if jsonb_typeof(val) <> 'string' or char_length(val #>> '{}') > 32 then raise exception 'bad value for %', col; end if;
      lit := quote_literal(val #>> '{}');
    end if;
    return format('(%I %s %s)', col, op, lit);
  elsif t = 'not' then
    return '(NOT ' || public.kc_compile(node->'e', depth + 1) || ')';
  elsif t in ('and', 'or') then
    if jsonb_array_length(node->'items') not between 1 and 12 then raise exception 'too many terms'; end if;
    for item in select * from jsonb_array_elements(node->'items') loop
      parts := parts || public.kc_compile(item, depth + 1);
    end loop;
    return '(' || array_to_string(parts, case when t = 'and' then ' AND ' else ' OR ' end) || ')';
  end if;
  raise exception 'bad query node';
end $$;

-- Runs a chain of WHEREs (each narrows the last) as kc_detective. Returns survivors and rows after each step.
create or replace function kc_sandbox.kc_run_where(p_case int, p_history jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
set statement_timeout = '500ms'
as $$
declare
  ids   int[];
  after int[] := '{}';
  q     jsonb;
  w     text;
begin
  if jsonb_typeof(p_history) <> 'array' or jsonb_array_length(p_history) > 25 then raise exception 'bad history'; end if;
  select coalesce(array_agg(id order by id), '{}') into ids from public.kc_suspects where case_id = p_case;
  for q in select * from jsonb_array_elements(p_history) loop
    w := public.kc_compile(q);
    execute format('select coalesce(array_agg(id order by id), ''{}'') from public.kc_suspects where case_id = $1 and id = any($2) and %s is true', w)
      into ids using p_case, ids;
    after := after || cardinality(ids);
  end loop;
  return jsonb_build_object('survivors', to_jsonb(ids), 'rows_after', to_jsonb(after));
end $$;
alter function kc_sandbox.kc_run_where(int, jsonb) owner to kc_detective;

-- Player-facing: run the chain; if p_log, put the newest WHERE on the room feed.
create or replace function public.kc_query(p_case int, p_history jsonb, p_log boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  res   jsonb;
  uid   uuid := auth.uid();
  pname text;
  n     int;
begin
  if uid is null then raise exception 'sign in first'; end if;
  res := kc_sandbox.kc_run_where(p_case, p_history);
  n := jsonb_array_length(p_history);
  if p_log and n > 0 then
    select name into pname from public.kc_players where id = uid;
    insert into public.kc_queries (case_id, user_id, player_name, where_sql, rows)
    values (p_case, uid, coalesce(pname, 'Detective ???'), public.kc_compile(p_history -> (n - 1)), (res->'rows_after'->>(n - 1))::int);
  end if;
  return res;
end $$;

-- When a player hits 0 rows: did the culprit slip out through a NULL? Only then is the culprit revealed.
create or replace function public.kc_null_hint(p_case int, p_history jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  cid int;
  q   jsonb;
  i   int := 0;
  r   boolean;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select suspect_id into cid from kc_private.culprits where case_id = p_case;
  for q in select * from jsonb_array_elements(p_history) loop
    execute format('select %s from public.kc_suspects where case_id = $1 and id = $2', public.kc_compile(q)) into r using p_case, cid;
    if r is null then return jsonb_build_object('culprit', cid, 'q', i); end if;
    if r is false then return null; end if;
    i := i + 1;
  end loop;
  return null;
end $$;

-- Accuse: records the attempt on the leaderboard and reveals the answer.
create or replace function public.kc_accuse(p_case int, p_suspect int, p_queries int, p_ms int, p_null_bitten boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid   uuid := auth.uid();
  cid   int;
  pname text;
begin
  if uid is null then raise exception 'sign in first'; end if;
  select suspect_id into cid from kc_private.culprits where case_id = p_case;
  select name into pname from public.kc_players where id = uid;
  insert into public.kc_solves (case_id, user_id, player_name, won, accused, queries, ms, null_bitten)
  values (p_case, uid, coalesce(pname, 'Detective ???'), p_suspect = cid, p_suspect, greatest(0, least(p_queries, 200)), greatest(0, least(p_ms, 86400000)), coalesce(p_null_bitten, false));
  return jsonb_build_object('correct', p_suspect = cid, 'culprit', cid);
end $$;

-- Leaderboard: each player's best winning run.
create or replace view public.kc_leaderboard with (security_invoker = true) as
select distinct on (user_id) case_id, user_id, player_name, queries, ms, null_bitten, created_at
from public.kc_solves
where won
order by user_id, queries, ms;

revoke all on function public.kc_compile(jsonb, int) from public, anon;
revoke all on function kc_sandbox.kc_run_where(int, jsonb) from public, anon, authenticated;
revoke all on function public.kc_query(int, jsonb, boolean) from public, anon;
revoke all on function public.kc_null_hint(int, jsonb) from public, anon;
revoke all on function public.kc_accuse(int, int, int, int, boolean) from public, anon;
grant execute on function public.kc_compile(jsonb, int) to authenticated, kc_detective;
grant execute on function public.kc_query(int, jsonb, boolean) to authenticated;
grant execute on function public.kc_null_hint(int, jsonb) to authenticated;
grant execute on function public.kc_accuse(int, int, int, int, boolean) to authenticated;
grant select on public.kc_leaderboard to anon, authenticated;

-- Realtime: the room feed and the leaderboard stream live.
do $$ begin
  begin alter publication supabase_realtime add table public.kc_queries; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.kc_solves; exception when duplicate_object then null; end;
end $$;
