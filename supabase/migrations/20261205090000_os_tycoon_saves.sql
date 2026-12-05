-- 운영체제 타이쿤: 클라우드 저장
-- 사용자(익명 로그인 포함)마다 저장 한 줄. 브라우저는 아래 함수(RPC)로만 읽고 써요. 테이블에 직접 쓰는 권한은 없어요.
-- 같은 사람이 두 기기·탭에서 동시에 저장하면 서로 덮어쓰지 않도록 rev(저장 횟수)와 writer(탭 식별자)로 충돌을 알려줘요.

create table public.os_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  rev integer not null default 1,
  writer uuid,
  updated_at timestamptz not null default now()
);

alter table public.os_saves enable row level security;
create policy "read own save" on public.os_saves
  for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.os_saves from anon, authenticated;

-- 불러오기: { data, rev, updated_at } 또는 null(저장 없음)
create or replace function public.os_load()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object('data', s.data, 'rev', s.rev, 'updated_at', s.updated_at)
  from public.os_saves s
  where s.user_id = auth.uid();
$$;

-- 저장: 성공이면 { ok: true, rev }, 다른 곳에서 먼저 저장했으면 { ok: false, conflict: true, rev, updated_at }
--  - 같은 탭(writer 동일)의 저장은 항상 받아줘요.
--  - 다른 탭·기기의 저장은 내가 마지막으로 본 rev(p_rev)가 서버와 같을 때만 받아줘요. p_force 면 무조건 덮어써요.
create or replace function public.os_save(p_data jsonb, p_rev integer, p_writer uuid, p_force boolean default false)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur public.os_saves%rowtype;
  new_rev integer;
begin
  if uid is null then
    raise exception 'auth required' using errcode = '42501';
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'bad data' using errcode = '22023';
  end if;
  if pg_column_size(p_data) > 200000 then
    raise exception 'save too large' using errcode = '54000';
  end if;

  select * into cur from public.os_saves where user_id = uid for update;
  if not found then
    insert into public.os_saves (user_id, data, rev, writer) values (uid, p_data, 1, p_writer)
    on conflict (user_id) do nothing;
    if found then
      return jsonb_build_object('ok', true, 'rev', 1);
    end if;
    select * into cur from public.os_saves where user_id = uid for update;
  end if;

  if not p_force and cur.writer is distinct from p_writer and cur.rev <> coalesce(p_rev, -1) then
    return jsonb_build_object('ok', false, 'conflict', true, 'rev', cur.rev, 'updated_at', cur.updated_at);
  end if;

  new_rev := cur.rev + 1;
  update public.os_saves set data = p_data, rev = new_rev, writer = p_writer, updated_at = now() where user_id = uid;
  return jsonb_build_object('ok', true, 'rev', new_rev);
end;
$$;

-- 초기화: 내 저장 삭제
create or replace function public.os_reset()
returns void
language sql security definer
set search_path = ''
as $$
  delete from public.os_saves where user_id = auth.uid();
$$;

revoke execute on function public.os_load() from public, anon;
revoke execute on function public.os_save(jsonb, integer, uuid, boolean) from public, anon;
revoke execute on function public.os_reset() from public, anon;
grant execute on function public.os_load() to authenticated;
grant execute on function public.os_save(jsonb, integer, uuid, boolean) to authenticated;
grant execute on function public.os_reset() to authenticated;
