-- 규민이 때리기: 어드민 콘솔 (beat-gyumin/admin.html)
-- 관리자는 admins 표에 있는 이메일 로그인 계정뿐이에요. 표에는 브라우저에서 접근할 수 없고,
-- 관리자 추가는 DB에서 직접 해요:  insert into public.admins (user_id) select id from auth.users where email = '...';
-- 모든 관리 함수는 시작할 때 is_admin()을 검사해요.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, true) = false
     and exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.admin_guard()
returns void
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- 통계
-- ---------------------------------------------------------------
create or replace function public.admin_stats()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform public.admin_guard();
  return jsonb_build_object(
    'players', (select count(*) from public.players),
    'records', (select count(*) from public.vs_records),
    'today', (select count(*) from public.vs_records where created_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'),
    'by_difficulty', coalesce((
      select jsonb_agg(jsonb_build_object('d', difficulty, 'games', n, 'players', p, 'wins', w, 'best', b) order by difficulty)
      from (select difficulty, count(*) n, count(distinct player_id) p, count(*) filter (where won) w, max(score) b
            from public.vs_records group by difficulty) t), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'games', n) order by day)
      from (select (created_at at time zone 'Asia/Seoul')::date as day, count(*) n
            from public.vs_records where created_at > now() - interval '14 days' group by 1) t), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------
-- 기록
-- ---------------------------------------------------------------
create or replace function public.admin_list_records(
  p_difficulty int default null, p_player uuid default null, p_limit int default 50, p_offset int default 0
)
returns table (
  id bigint, player_id uuid, nickname text, difficulty smallint, won boolean, rounds_won smallint, rounds_lost smallint,
  score int, hits int, damage int, max_combo int, time_sec int, hp_left int, played_at timestamptz, created_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform public.admin_guard();
  return query
    select r.id, r.player_id, p.nickname, r.difficulty, r.won, r.rounds_won, r.rounds_lost,
           r.score, r.hits, r.damage, r.max_combo, r.time_sec, r.hp_left, r.played_at, r.created_at
    from public.vs_records r join public.players p on p.id = r.player_id
    where (p_difficulty is null or r.difficulty = p_difficulty)
      and (p_player is null or r.player_id = p_player)
    order by r.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create or replace function public.admin_delete_record(p_id bigint)
returns int
language plpgsql security definer
set search_path = ''
as $$
declare n int;
begin
  perform public.admin_guard();
  delete from public.vs_records where id = p_id;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- 난이도 하나(p_difficulty) 또는 전체(null) 기록 삭제. 닉네임은 남아요.
create or replace function public.admin_reset_records(p_difficulty int default null)
returns int
language plpgsql security definer
set search_path = ''
as $$
declare n int;
begin
  perform public.admin_guard();
  delete from public.vs_records where p_difficulty is null or difficulty = p_difficulty;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ---------------------------------------------------------------
-- 플레이어
-- ---------------------------------------------------------------
create or replace function public.admin_list_players()
returns table (
  id uuid, nickname text, created_at timestamptz, updated_at timestamptz, records bigint, best_score int, last_played timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform public.admin_guard();
  return query
    select p.id, p.nickname, p.created_at, p.updated_at, count(r.id), max(r.score), max(r.created_at)
    from public.players p left join public.vs_records r on r.player_id = p.id
    group by p.id
    order by max(r.created_at) desc nulls last, p.created_at desc;
end;
$$;

create or replace function public.admin_set_nickname(p_id uuid, p_nickname text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare nick text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
begin
  perform public.admin_guard();
  if char_length(nick) < 2 or char_length(nick) > 10 then
    raise exception 'nickname must be 2-10 characters' using errcode = 'GV001';
  end if;
  update public.players set nickname = nick, updated_at = now() where id = p_id;
  if not found then raise exception 'no such player' using errcode = 'P0002'; end if;
  return nick;
end;
$$;

-- 플레이어 행과 기록을 지워요(익명 로그인 계정은 남겨서, 다음 등록 때 닉네임을 다시 입력해요).
create or replace function public.admin_delete_player(p_id uuid)
returns int
language plpgsql security definer
set search_path = ''
as $$
declare n int;
begin
  perform public.admin_guard();
  select count(*) into n from public.vs_records where player_id = p_id;
  delete from public.players where id = p_id;
  return n;
end;
$$;

-- ---------------------------------------------------------------
-- 실행 권한: 로그인한 사용자만 호출할 수 있고, 함수 안에서 관리자인지 다시 확인해요
-- ---------------------------------------------------------------
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.admin_guard() from public, anon, authenticated;
revoke execute on function public.admin_stats() from public, anon;
revoke execute on function public.admin_list_records(int, uuid, int, int) from public, anon;
revoke execute on function public.admin_delete_record(bigint) from public, anon;
revoke execute on function public.admin_reset_records(int) from public, anon;
revoke execute on function public.admin_list_players() from public, anon;
revoke execute on function public.admin_set_nickname(uuid, text) from public, anon;
revoke execute on function public.admin_delete_player(uuid) from public, anon;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_list_records(int, uuid, int, int) to authenticated;
grant execute on function public.admin_delete_record(bigint) to authenticated;
grant execute on function public.admin_reset_records(int) to authenticated;
grant execute on function public.admin_list_players() to authenticated;
grant execute on function public.admin_set_nickname(uuid, text) to authenticated;
grant execute on function public.admin_delete_player(uuid) to authenticated;
