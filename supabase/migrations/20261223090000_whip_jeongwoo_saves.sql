-- 이정우 문명 타이쿤: 클라우드 저장
-- 계정(익명 로그인 포함)마다 저장 한 줄. 알파판과 정식판이 주소가 달라도 같은 테이블을 쓴다.
-- 브라우저는 아래 함수(RPC)로만 읽고 쓴다. 테이블에 직접 쓰는 권한은 없다.
-- 두 기기가 서로 덮어쓰지 않도록 rev(저장 횟수)와 writer(기기 식별자)로 충돌을 알려 준다.

create table public.wj_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  rev integer not null default 1,
  writer uuid,
  updated_at timestamptz not null default now()
);

alter table public.wj_saves enable row level security;
create policy "read own save" on public.wj_saves
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.wj_saves from anon;
revoke insert, update, delete, truncate on public.wj_saves from authenticated;

-- 불러오기: { data, rev, writer, updated_at } 또는 null(저장 없음)
create or replace function public.wj_load()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object('data', s.data, 'rev', s.rev, 'writer', s.writer, 'updated_at', s.updated_at)
  from public.wj_saves s
  where s.user_id = auth.uid();
$$;

-- 저장: 성공이면 { ok: true, rev }, 다른 기기가 먼저 저장했으면 { ok: false, conflict: true, rev }
--  - 같은 기기(writer 동일)의 저장은 항상 받는다.
--  - 다른 기기의 저장은 마지막으로 본 rev(p_rev)가 서버와 같을 때만 받는다. p_force 면 덮어쓴다.
create or replace function public.wj_save(p_data jsonb, p_rev integer, p_writer uuid, p_force boolean default false)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur public.wj_saves%rowtype;
begin
  if uid is null then
    raise exception 'auth required' using errcode = '42501';
  end if;
  if p_writer is null or p_data is null or jsonb_typeof(p_data) <> 'object' or jsonb_typeof(p_data -> 'workers') is distinct from 'array' then
    raise exception 'bad data' using errcode = '22023';
  end if;
  if pg_column_size(p_data) > 200000 then
    raise exception 'save too large' using errcode = '54000';
  end if;

  insert into public.wj_saves (user_id, data, rev, writer) values (uid, p_data, 1, p_writer)
  on conflict (user_id) do nothing;
  if found then
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;

  select * into cur from public.wj_saves where user_id = uid for update;
  if not found then
    raise exception 'save was just reset' using errcode = '40001';
  end if;
  if not coalesce(p_force, false) and cur.writer is distinct from p_writer and cur.rev <> coalesce(p_rev, -1) then
    return jsonb_build_object('ok', false, 'conflict', true, 'rev', cur.rev);
  end if;

  update public.wj_saves set data = p_data, rev = cur.rev + 1, writer = p_writer, updated_at = now() where user_id = uid;
  return jsonb_build_object('ok', true, 'rev', cur.rev + 1);
end;
$$;

-- 초기화: 내 저장 삭제
create or replace function public.wj_reset()
returns void
language sql security definer
set search_path = ''
as $$
  delete from public.wj_saves where user_id = auth.uid();
$$;

revoke execute on function public.wj_load() from public, anon;
revoke execute on function public.wj_save(jsonb, integer, uuid, boolean) from public, anon;
revoke execute on function public.wj_reset() from public, anon;
grant execute on function public.wj_load() to authenticated;
grant execute on function public.wj_save(jsonb, integer, uuid, boolean) to authenticated;
grant execute on function public.wj_reset() to authenticated;
