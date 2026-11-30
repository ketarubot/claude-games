-- 규민이 때리기: 대전 기록과 랭킹
-- 브라우저는 익명 로그인한 뒤 아래 함수(RPC)로만 쓰기를 해요. 테이블에 직접 쓰는 권한은 없어요.

-- ---------------------------------------------------------------
-- 테이블
-- ---------------------------------------------------------------
create table public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vs_records (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.players (id) on delete cascade,
  v smallint not null default 1,                -- 클라이언트 기록 형식 버전
  difficulty smallint not null check (difficulty between 1 and 5),
  won boolean not null,
  rounds_won smallint not null check (rounds_won between 0 and 2),
  rounds_lost smallint not null check (rounds_lost between 0 and 2),
  score integer not null check (score >= 0),    -- 서버가 다시 계산한 점수
  hits integer not null check (hits between 0 and 999),
  damage integer not null check (damage between 0 and 2000),
  max_combo integer not null check (max_combo between 0 and 99),
  time_sec integer not null check (time_sec between 1 and 600),
  hp_left integer not null check (hp_left between 0 and 100),
  played_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (player_id, played_at)                 -- 같은 판을 두 번 보내도 한 번만 저장
);
create index vs_records_rank_idx on public.vs_records (difficulty, score desc);
create index vs_records_player_idx on public.vs_records (player_id, created_at desc);

-- ---------------------------------------------------------------
-- 행 수준 보안: 자기 것만 읽고, 쓰기는 함수로만
-- ---------------------------------------------------------------
alter table public.players enable row level security;
alter table public.vs_records enable row level security;

create policy "read own player row" on public.players
  for select to authenticated using (id = (select auth.uid()));
create policy "read own records" on public.vs_records
  for select to authenticated using (player_id = (select auth.uid()));

revoke insert, update, delete, truncate on public.players, public.vs_records from anon, authenticated;

-- ---------------------------------------------------------------
-- 점수 공식 (beat-gyumin/index.html 의 computeVsScore 와 같아야 해요)
-- ---------------------------------------------------------------
create or replace function public.vs_score(
  d int, won boolean, rounds_won int, damage int, max_combo int, time_sec int, hp_left int
) returns integer
language sql immutable
set search_path = ''
as $$
  select round(
    ( damage * 3 + max_combo * 25 + rounds_won * 300
      + case when won then 1000 + greatest(0, 180 - time_sec) * 5 + hp_left * 5 else 0 end
    )::numeric * (array[1, 1.3, 1.7, 2.2, 3]::numeric[])[d]
  )::int;
$$;

-- ---------------------------------------------------------------
-- 닉네임 등록/변경
-- ---------------------------------------------------------------
create or replace function public.set_nickname(p_nickname text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  nick text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if char_length(nick) < 2 or char_length(nick) > 10 then
    raise exception 'nickname must be 2-10 characters' using errcode = 'GV001';
  end if;
  insert into public.players (id, nickname) values (uid, nick)
  on conflict (id) do update set nickname = excluded.nickname, updated_at = now();
  return nick;
end;
$$;

-- ---------------------------------------------------------------
-- 대전 기록 제출: 검사 → 점수 재계산 → 저장 → 내 순위 반환
-- p 는 클라이언트 기록 그대로: { v, difficulty, won, rounds:[이긴판,진판], hits, damage, maxCombo, timeSec, hpLeft, at }
-- ---------------------------------------------------------------
create or replace function public.submit_vs_record(p jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  d int := (p ->> 'difficulty')::int;
  w boolean := (p ->> 'won')::boolean;
  rw int := (p -> 'rounds' ->> 0)::int;
  rl int := (p -> 'rounds' ->> 1)::int;
  h int := (p ->> 'hits')::int;
  dmg int := (p ->> 'damage')::int;
  mc int := (p ->> 'maxCombo')::int;
  ts int := (p ->> 'timeSec')::int;
  hp int := (p ->> 'hpLeft')::int;
  played timestamptz := (p ->> 'at')::timestamptz;
  sc int;
  best int;
  my_rank bigint;
  total bigint;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from public.players where id = uid) then
    raise exception 'nickname required' using errcode = 'GN001';
  end if;

  -- 말이 되는 기록인지 검사 (조작 방지: 완벽하진 않지만 터무니없는 값은 거름)
  if d is null or d not between 1 and 5 or w is null or rw is null or rl is null
     or h is null or dmg is null or mc is null or ts is null or hp is null or played is null then
    raise exception 'missing fields' using errcode = 'GV001';
  end if;
  if (w and not (rw = 2 and rl <= 1)) or (not w and not (rl = 2 and rw <= 1)) then
    raise exception 'inconsistent rounds' using errcode = 'GV001';
  end if;
  if dmg > h * 24 or mc > h or hp not between 0 and 100 or ts < 4 * (rw + rl) or ts > 600 then
    raise exception 'implausible stats' using errcode = 'GV001';
  end if;
  if played > now() + interval '5 minutes' or played < now() - interval '7 days' then
    raise exception 'bad timestamp' using errcode = 'GV001';
  end if;
  if (select count(*) from public.vs_records where player_id = uid and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too many submissions' using errcode = 'GR001';
  end if;

  sc := public.vs_score(d, w, rw, dmg, mc, ts, hp);

  insert into public.vs_records
    (player_id, v, difficulty, won, rounds_won, rounds_lost, score, hits, damage, max_combo, time_sec, hp_left, played_at)
  values
    (uid, coalesce((p ->> 'v')::int, 1), d, w, rw, rl, sc, h, dmg, mc, ts, hp, played)
  on conflict (player_id, played_at) do nothing;

  select max(score) into best from public.vs_records where player_id = uid and difficulty = d;
  select count(*) into my_rank from (
    select max(score) as s from public.vs_records where difficulty = d group by player_id
  ) t where t.s > best;
  select count(distinct player_id) into total from public.vs_records where difficulty = d;

  return jsonb_build_object('score', sc, 'best', best, 'rank', my_rank + 1, 'total', total);
end;
$$;

-- ---------------------------------------------------------------
-- 랭킹: 난이도별, 사람당 최고 기록 1개
-- ---------------------------------------------------------------
create or replace function public.get_leaderboard(p_difficulty int, p_limit int default 10)
returns table (
  rank bigint, nickname text, score int, won boolean, max_combo int, time_sec int, played_at timestamptz, is_me boolean
)
language sql stable security definer
set search_path = ''
as $$
  with best as (
    select distinct on (r.player_id) r.player_id, r.score, r.won, r.max_combo, r.time_sec, r.played_at
    from public.vs_records r
    where r.difficulty = p_difficulty
    order by r.player_id, r.score desc, r.played_at asc
  )
  select rank() over (order by b.score desc), p.nickname, b.score, b.won, b.max_combo, b.time_sec, b.played_at,
         b.player_id = auth.uid()
  from best b
  join public.players p on p.id = b.player_id
  order by b.score desc, b.played_at asc
  limit least(greatest(coalesce(p_limit, 10), 1), 50);
$$;

create or replace function public.get_my_rank(p_difficulty int)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  with best as (
    select player_id, max(score) as s from public.vs_records where difficulty = p_difficulty group by player_id
  ), mine as (
    select s from best where player_id = auth.uid()
  )
  select case
    when (select s from mine) is null then jsonb_build_object('total', (select count(*) from best))
    else jsonb_build_object(
      'best', (select s from mine),
      'rank', 1 + (select count(*) from best where s > (select s from mine)),
      'total', (select count(*) from best))
  end;
$$;

-- ---------------------------------------------------------------
-- 실행 권한
-- ---------------------------------------------------------------
revoke execute on function public.vs_score(int, boolean, int, int, int, int, int) from public, anon, authenticated;
revoke execute on function public.set_nickname(text) from public, anon;
revoke execute on function public.submit_vs_record(jsonb) from public, anon;
revoke execute on function public.get_leaderboard(int, int) from public;
revoke execute on function public.get_my_rank(int) from public;

grant execute on function public.set_nickname(text) to authenticated;
grant execute on function public.submit_vs_record(jsonb) to authenticated;
grant execute on function public.get_leaderboard(int, int) to anon, authenticated;
grant execute on function public.get_my_rank(int) to authenticated;
