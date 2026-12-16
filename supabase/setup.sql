-- =====================================================================
-- Yêu ơi – cài đặt Supabase (chạy 1 lần trong SQL Editor → Run)
-- Chạy lại nhiều lần vẫn an toàn.
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- Bảng ----------
create table if not exists public.couples(
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  start_date date,
  bg text,
  created_at timestamptz not null default now()
);

create table if not exists public.members(
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  user_id uuid not null,
  name text not null default '',
  birthday date,
  gender text not null default 'nam' check (gender in ('nam','nu')),
  avatar text,
  updated_at timestamptz not null default now(),
  primary key (couple_id, slot)
);
create unique index if not exists members_user_uq on public.members(user_id);

-- Mã khôi phục: không ai đọc trực tiếp được, chỉ qua hàm my_recovery()
create table if not exists public.member_secrets(
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null,
  recovery text not null,
  primary key (couple_id, slot)
);

create table if not exists public.moods(
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  date date not null,
  mood text not null check (char_length(mood) <= 60),
  at bigint not null default (extract(epoch from now())*1000)::bigint,
  primary key (couple_id, slot, date)
);

create table if not exists public.memories(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  date date not null,
  title text not null check (char_length(title) <= 120),
  note text not null default '' check (char_length(note) <= 600),
  photos text[] not null default '{}' check (coalesce(array_length(photos,1),0) <= 5),
  slot text,
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists memories_couple_idx on public.memories(couple_id);

create table if not exists public.notes(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  text text not null check (char_length(text) <= 400),
  slot text,
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists notes_couple_idx on public.notes(couple_id, at desc);

create table if not exists public.wheel(
  couple_id uuid primary key references public.couples(id) on delete cascade,
  title text not null default 'Vòng quay',
  items text[] not null default '{}',
  last jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- Hàm hỗ trợ ----------
create or replace function public.is_member(cid uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists(select 1 from members where couple_id = cid and user_id = auth.uid())
$$;

create or replace function public.my_slot(cid uuid) returns text
language sql security definer set search_path = public stable as $$
  select slot from members where couple_id = cid and user_id = auth.uid()
$$;

create or replace function public.new_code(n int) returns text
language plpgsql as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; r text := ''; i int;
begin
  for i in 1..n loop r := r || substr(a, 1 + floor(random()*length(a))::int, 1); end loop;
  return r;
end $$;

-- Tạo cặp đôi mới, người tạo là p1
create or replace function public.create_couple(p_name text, p_gender text) returns text
language plpgsql security definer set search_path = public as $$
declare c uuid; k text;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  if exists(select 1 from members where user_id = auth.uid()) then raise exception 'Máy này đã kết nối một cặp đôi'; end if;
  loop
    k := new_code(6);
    exit when not exists(select 1 from couples where code = k);
  end loop;
  insert into couples(code) values (k) returning id into c;
  insert into members(couple_id, slot, user_id, name, gender)
    values (c, 'p1', auth.uid(), left(coalesce(trim(p_name),''),30), case when p_gender='nu' then 'nu' else 'nam' end);
  insert into member_secrets values (c, 'p1', new_code(8));
  insert into wheel(couple_id) values (c);
  return k;
end $$;

-- Người thứ hai nhập mã để kết nối, thành p2
create or replace function public.join_couple(p_code text, p_name text, p_gender text) returns text
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  select id into c from couples where code = upper(trim(p_code));
  if c is null then raise exception 'Không tìm thấy mã cặp đôi này'; end if;
  if exists(select 1 from members where user_id = auth.uid()) then
    if exists(select 1 from members where user_id = auth.uid() and couple_id = c) then return 'ok'; end if;
    raise exception 'Máy này đã kết nối một cặp đôi khác';
  end if;
  if exists(select 1 from members where couple_id = c and slot = 'p2') then raise exception 'Cặp đôi này đã đủ 2 người'; end if;
  insert into members(couple_id, slot, user_id, name, gender)
    values (c, 'p2', auth.uid(), left(coalesce(trim(p_name),''),30), case when p_gender='nam' then 'nam' else 'nu' end);
  insert into member_secrets values (c, 'p2', new_code(8));
  return 'ok';
end $$;

-- Khôi phục trên máy mới bằng mã cặp đôi + mã khôi phục của mình
create or replace function public.rejoin_couple(p_code text, p_key text) returns text
language plpgsql security definer set search_path = public as $$
declare c uuid; s text;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  select id into c from couples where code = upper(trim(p_code));
  if c is null then raise exception 'Không tìm thấy mã cặp đôi này'; end if;
  select slot into s from member_secrets where couple_id = c and recovery = upper(trim(p_key));
  if s is null then raise exception 'Mã khôi phục không đúng'; end if;
  if exists(select 1 from members where user_id = auth.uid() and not (couple_id = c and slot = s)) then
    raise exception 'Máy này đã kết nối một cặp đôi khác';
  end if;
  update members set user_id = auth.uid(), updated_at = now() where couple_id = c and slot = s;
  return s;
end $$;

create or replace function public.my_recovery() returns text
language sql security definer set search_path = public stable as $$
  select s.recovery from member_secrets s join members m on m.couple_id = s.couple_id and m.slot = s.slot
  where m.user_id = auth.uid()
$$;

revoke all on function public.create_couple(text,text), public.join_couple(text,text,text), public.rejoin_couple(text,text), public.my_recovery() from public, anon;
grant execute on function public.create_couple(text,text), public.join_couple(text,text,text), public.rejoin_couple(text,text), public.my_recovery(), public.is_member(uuid), public.my_slot(uuid) to authenticated;

-- ---------- Quyền truy cập bảng (cần khi tắt "Grant API access to new tables automatically") ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.couples, public.members, public.moods, public.memories, public.notes, public.wheel to authenticated;
revoke all on public.member_secrets from anon, authenticated;

-- ---------- Phân quyền (RLS) ----------
alter table public.couples enable row level security;
alter table public.members enable row level security;
alter table public.member_secrets enable row level security;
alter table public.moods enable row level security;
alter table public.memories enable row level security;
alter table public.notes enable row level security;
alter table public.wheel enable row level security;

do $$ declare t text; p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname='public' and policyname like 'yeuoi_%' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Cặp đôi: hai người cùng xem/sửa ngày yêu, ảnh nền
create policy yeuoi_couples_sel on public.couples for select to authenticated using (is_member(id));
create policy yeuoi_couples_upd on public.couples for update to authenticated using (is_member(id)) with check (is_member(id));

-- Hồ sơ: cùng xem, mỗi người CHỈ sửa hồ sơ của mình
create policy yeuoi_members_sel on public.members for select to authenticated using (is_member(couple_id));
create policy yeuoi_members_upd on public.members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Tâm trạng: cùng xem, mỗi người chỉ đặt tâm trạng của mình
create policy yeuoi_moods_sel on public.moods for select to authenticated using (is_member(couple_id));
create policy yeuoi_moods_ins on public.moods for insert to authenticated with check (slot = my_slot(couple_id));
create policy yeuoi_moods_upd on public.moods for update to authenticated using (slot = my_slot(couple_id)) with check (slot = my_slot(couple_id));

-- Kỷ niệm, lời nhắn: cùng xem, cùng thêm, cùng xoá
create policy yeuoi_mem_sel on public.memories for select to authenticated using (is_member(couple_id));
create policy yeuoi_mem_ins on public.memories for insert to authenticated with check (is_member(couple_id));
create policy yeuoi_mem_del on public.memories for delete to authenticated using (is_member(couple_id));
create policy yeuoi_notes_sel on public.notes for select to authenticated using (is_member(couple_id));
create policy yeuoi_notes_ins on public.notes for insert to authenticated with check (is_member(couple_id) and slot = my_slot(couple_id));
create policy yeuoi_notes_del on public.notes for delete to authenticated using (is_member(couple_id));

-- Vòng quay
create policy yeuoi_wheel_sel on public.wheel for select to authenticated using (is_member(couple_id));
create policy yeuoi_wheel_ins on public.wheel for insert to authenticated with check (is_member(couple_id));
create policy yeuoi_wheel_upd on public.wheel for update to authenticated using (is_member(couple_id)) with check (is_member(couple_id));

-- ---------- Đồng bộ trực tiếp (Realtime) ----------
do $$ declare t text;
begin
  foreach t in array array['couples','members','moods','memories','notes','wheel'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- Lưu ảnh (Storage) ----------
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists yeuoi_photos_ins on storage.objects;
drop policy if exists yeuoi_photos_del on storage.objects;
drop policy if exists yeuoi_photos_sel on storage.objects;
create policy yeuoi_photos_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.is_member(nullif((storage.foldername(name))[1],'')::uuid));
create policy yeuoi_photos_sel on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.is_member(nullif((storage.foldername(name))[1],'')::uuid));
create policy yeuoi_photos_del on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and public.is_member(nullif((storage.foldername(name))[1],'')::uuid));

-- ---------- Widget iPhone (Scriptable): đọc số liệu bằng mã cặp đôi ----------
create or replace function public.widget_info(p_code text) returns json
language sql security definer set search_path = public stable as $$
  select json_build_object(
    'start_date', c.start_date,
    'bg', c.bg,
    'p1', (select json_build_object('name', m.name, 'gender', m.gender, 'avatar', m.avatar,
            'mood', (select mood from moods where couple_id = c.id and slot = 'p1' and date = (now() at time zone 'Asia/Ho_Chi_Minh')::date))
           from members m where m.couple_id = c.id and m.slot = 'p1'),
    'p2', (select json_build_object('name', m.name, 'gender', m.gender, 'avatar', m.avatar,
            'mood', (select mood from moods where couple_id = c.id and slot = 'p2' and date = (now() at time zone 'Asia/Ho_Chi_Minh')::date))
           from members m where m.couple_id = c.id and m.slot = 'p2'))
  from couples c where c.code = upper(trim(p_code))
$$;
grant execute on function public.widget_info(text) to anon, authenticated;

-- ---------- Thông báo đẩy (Web Push) ----------
create table if not exists public.push_subs(
  endpoint text primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  user_id uuid not null default auth.uid(),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
grant select, insert, update, delete on public.push_subs to authenticated;
drop policy if exists yeuoi_push_sel on public.push_subs;
drop policy if exists yeuoi_push_ins on public.push_subs;
drop policy if exists yeuoi_push_upd on public.push_subs;
drop policy if exists yeuoi_push_del on public.push_subs;
create policy yeuoi_push_sel on public.push_subs for select to authenticated using (user_id = auth.uid());
create policy yeuoi_push_ins on public.push_subs for insert to authenticated with check (user_id = auth.uid() and slot = my_slot(couple_id));
create policy yeuoi_push_upd on public.push_subs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and slot = my_slot(couple_id));
create policy yeuoi_push_del on public.push_subs for delete to authenticated using (user_id = auth.uid());

-- Khoá bí mật của app (khoá VAPID do Edge Function tự tạo). Chỉ service role đọc được.
create table if not exists public.app_secrets(name text primary key, value text not null);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;

-- Edge Function (service_role) cần quyền trên các bảng của app
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- ---------- Ngày đặc biệt do hai bạn tự tạo ----------
create table if not exists public.special_days(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  date date not null,
  yearly boolean not null default true,
  remind int not null default 3 check (remind in (0, 1, 3, 7, 14, 30)),
  slot text,
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists special_days_couple_idx on public.special_days(couple_id);
alter table public.special_days enable row level security;
grant select, insert, update, delete on public.special_days to authenticated;
grant select, insert, update, delete on public.special_days to service_role;
drop policy if exists yeuoi_sd_sel on public.special_days;
drop policy if exists yeuoi_sd_ins on public.special_days;
drop policy if exists yeuoi_sd_upd on public.special_days;
drop policy if exists yeuoi_sd_del on public.special_days;
create policy yeuoi_sd_sel on public.special_days for select to authenticated using (is_member(couple_id));
create policy yeuoi_sd_ins on public.special_days for insert to authenticated with check (is_member(couple_id));
create policy yeuoi_sd_upd on public.special_days for update to authenticated using (is_member(couple_id)) with check (is_member(couple_id));
create policy yeuoi_sd_del on public.special_days for delete to authenticated using (is_member(couple_id));
do $$ begin
  alter publication supabase_realtime add table public.special_days;
exception when duplicate_object then null;
end $$;

-- widget_info: thêm ngày sinh và danh sách ngày đặc biệt để widget nhắc nhở
create or replace function public.widget_info(p_code text) returns json
language sql security definer set search_path = public stable as $$
  select json_build_object(
    'start_date', c.start_date,
    'bg', c.bg,
    'p1', (select json_build_object('name', m.name, 'gender', m.gender, 'avatar', m.avatar, 'birthday', m.birthday,
            'mood', (select mood from moods where couple_id = c.id and slot = 'p1' and date = (now() at time zone 'Asia/Ho_Chi_Minh')::date))
           from members m where m.couple_id = c.id and m.slot = 'p1'),
    'p2', (select json_build_object('name', m.name, 'gender', m.gender, 'avatar', m.avatar, 'birthday', m.birthday,
            'mood', (select mood from moods where couple_id = c.id and slot = 'p2' and date = (now() at time zone 'Asia/Ho_Chi_Minh')::date))
           from members m where m.couple_id = c.id and m.slot = 'p2'),
    'special', coalesce((select json_agg(json_build_object('title', sd.title, 'date', sd.date, 'yearly', sd.yearly, 'remind', sd.remind) order by sd.date)
           from special_days sd where sd.couple_id = c.id), '[]'::json))
  from couples c where c.code = upper(trim(p_code))
$$;
grant execute on function public.widget_info(text) to anon, authenticated;

-- ---------- Nhiều máy cho một người (vd. app trên màn hình chính + Safari khi bấm widget) ----------
create table if not exists public.member_devices(
  user_id uuid primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  created_at timestamptz not null default now()
);
alter table public.member_devices enable row level security;
grant select on public.member_devices to authenticated;
grant select, insert, update, delete on public.member_devices to service_role;
drop policy if exists yeuoi_dev_sel on public.member_devices;
create policy yeuoi_dev_sel on public.member_devices for select to authenticated using (user_id = auth.uid());

-- Mã liên kết máy: mỗi người một mã, gắn trong link của widget. Không ai đọc trực tiếp được.
create table if not exists public.device_links(
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  token text not null unique,
  created_at timestamptz not null default now(),
  primary key (couple_id, slot)
);
alter table public.device_links enable row level security;
revoke all on public.device_links from anon, authenticated;
grant select, insert, update, delete on public.device_links to service_role;

-- Thành viên = người tạo/ghép cặp HOẶC máy đã liên kết
create or replace function public.is_member(cid uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists(select 1 from members where couple_id = cid and user_id = auth.uid())
      or exists(select 1 from member_devices where couple_id = cid and user_id = auth.uid())
$$;
create or replace function public.my_slot(cid uuid) returns text
language sql security definer set search_path = public stable as $$
  select coalesce((select slot from members where couple_id = cid and user_id = auth.uid()),
                  (select slot from member_devices where couple_id = cid and user_id = auth.uid()))
$$;
create or replace function public.my_membership() returns json
language sql security definer set search_path = public stable as $$
  select coalesce(
    (select json_build_object('couple_id', couple_id, 'slot', slot, 'device', false) from members where user_id = auth.uid()),
    (select json_build_object('couple_id', couple_id, 'slot', slot, 'device', true) from member_devices where user_id = auth.uid()))
$$;
create or replace function public.my_recovery() returns text
language sql security definer set search_path = public stable as $$
  select s.recovery from member_secrets s
  where (s.couple_id, s.slot) in (select couple_id, slot from members where user_id = auth.uid()
                                  union select couple_id, slot from member_devices where user_id = auth.uid())
  limit 1
$$;
-- Lấy (hoặc tạo) mã liên kết của chính mình
create or replace function public.my_link_token() returns text
language plpgsql security definer set search_path = public as $$
declare m json; c uuid; s text; t text;
begin
  m := my_membership();
  if m is null then raise exception 'Chưa kết nối cặp đôi'; end if;
  c := (m->>'couple_id')::uuid; s := m->>'slot';
  select token into t from device_links where couple_id = c and slot = s;
  if t is null then
    t := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    insert into device_links(couple_id, slot, token) values (c, s, t);
  end if;
  return t;
end $$;
-- Máy mới mở link có mã: gắn máy này vào đúng hồ sơ
create or replace function public.link_device(p_token text) returns text
language plpgsql security definer set search_path = public as $$
declare l record;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  select couple_id, slot into l from device_links where token = p_token;
  if l is null then raise exception 'Mã liên kết không đúng hoặc đã bị đổi'; end if;
  if exists(select 1 from members where user_id = auth.uid() and not (couple_id = l.couple_id and slot = l.slot)) then
    raise exception 'Máy này đang thuộc một hồ sơ khác';
  end if;
  if exists(select 1 from members where user_id = auth.uid()) then return l.slot; end if;
  insert into member_devices(user_id, couple_id, slot) values (auth.uid(), l.couple_id, l.slot)
    on conflict (user_id) do update set couple_id = excluded.couple_id, slot = excluded.slot;
  return l.slot;
end $$;
revoke all on function public.my_link_token(), public.link_device(text), public.my_membership() from public, anon;
grant execute on function public.my_link_token(), public.link_device(text), public.my_membership() to authenticated;

-- Hồ sơ: máy liên kết cũng sửa được hồ sơ của đúng người đó
drop policy if exists yeuoi_members_upd on public.members;
create policy yeuoi_members_upd on public.members for update to authenticated using (slot = my_slot(couple_id)) with check (slot = my_slot(couple_id));

-- =====================================================================
-- Tính năng mới 12/2026: nhớ nhau, gửi tâm trạng, khoảnh khắc, nhờ mua,
-- điều muốn làm, mini game, tủ đồ. Chạy lại nhiều lần vẫn an toàn.
-- =====================================================================

-- Hoạt động: nhớ, tâm trạng, khoảnh khắc, nhờ mua, mời chơi… (popup, chuông, thông báo đẩy)
create table if not exists public.activity(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  kind text not null check (kind in ('miss','seen','mood','moment','errand','wish','game')),
  text text not null default '' check (char_length(text) <= 200),
  ref text check (char_length(ref) <= 80),
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists activity_couple_idx on public.activity(couple_id, at desc);

-- Khoảnh khắc: ảnh + chữ, trả lời bằng ảnh, thả tim
create table if not exists public.moments(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  photo text not null check (char_length(photo) <= 140),
  caption text not null default '' check (char_length(caption) <= 200),
  reply_to uuid references public.moments(id) on delete set null,
  liked boolean not null default false,
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists moments_couple_idx on public.moments(couple_id, at desc);

-- Nhờ mua
create table if not exists public.errands(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  title text not null check (char_length(title) between 1 and 80),
  note text not null default '' check (char_length(note) <= 120),
  photo text check (char_length(photo) <= 140),
  cat text not null default 'khac' check (cat in ('an','nha','canhan','khac')),
  urgent boolean not null default false,
  done boolean not null default false,
  done_at bigint,
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists errands_couple_idx on public.errands(couple_id, at desc);

-- 100 điều muốn làm cùng nhau
create table if not exists public.wishes(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  text text not null check (char_length(text) between 1 and 100),
  done boolean not null default false,
  done_at bigint,
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists wishes_couple_idx on public.wishes(couple_id);

-- Mini game: mỗi ván một dòng, trạng thái bàn chơi trong state (jsonb), ver chống ghi đè
create table if not exists public.games(
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  kind text not null,
  status text not null default 'play' check (status in ('play','done','cancel')),
  created_by text not null check (created_by in ('p1','p2')),
  turn text check (turn in ('p1','p2')),
  winner text check (winner in ('p1','p2','draw')),
  ver int not null default 0,
  state jsonb not null default '{}'::jsonb check (pg_column_size(state) < 20000),
  at bigint not null default (extract(epoch from now())*1000)::bigint,
  updated_at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists games_couple_idx on public.games(couple_id, updated_at desc);
-- Danh sách trò chơi: thêm trò mới thì sửa ở đây rồi chạy lại cả file (bỏ ràng buộc cũ, tạo lại)
do $$ declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'public.games'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%' loop
    execute format('alter table public.games drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.games add constraint games_kind_check check (kind in
  ('caro','dots','ship','word','sudoku','numbers','cowboy','four','flip','nim','memo','rps'));

create table if not exists public.game_msgs(
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  text text not null check (char_length(text) between 1 and 200),
  at bigint not null default (extract(epoch from now())*1000)::bigint
);
create index if not exists game_msgs_game_idx on public.game_msgs(game_id, at);

-- Tủ đồ: xu, đồ đã có, đồ đang mặc (mỗi người một dòng)
create table if not exists public.closet(
  couple_id uuid not null references public.couples(id) on delete cascade,
  slot text not null check (slot in ('p1','p2')),
  coins int not null default 50 check (coins between 0 and 1000000),
  owned text[] not null default '{}' check (coalesce(array_length(owned,1),0) <= 100),
  wear jsonb not null default '{}'::jsonb check (pg_column_size(wear) < 4000),
  updated_at timestamptz not null default now(),
  primary key (couple_id, slot)
);

-- Quyền bảng
grant select, insert, delete on public.activity, public.moments to authenticated;
grant update (liked) on public.moments to authenticated;
grant select, insert, update, delete on public.errands, public.wishes, public.games to authenticated;
grant select, insert on public.game_msgs to authenticated;
grant select, insert, update on public.closet to authenticated;
grant select, insert, update, delete on public.activity, public.moments, public.errands, public.wishes, public.games, public.game_msgs, public.closet to service_role;

alter table public.activity enable row level security;
alter table public.moments enable row level security;
alter table public.errands enable row level security;
alter table public.wishes enable row level security;
alter table public.games enable row level security;
alter table public.game_msgs enable row level security;
alter table public.closet enable row level security;

do $$ declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname='public'
    and tablename in ('activity','moments','errands','wishes','games','game_msgs','closet') and policyname like 'yeuoi_%' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Hoạt động: cùng xem, mỗi người chỉ ghi/xoá hoạt động của mình
create policy yeuoi_act_sel on public.activity for select to authenticated using (is_member(couple_id));
create policy yeuoi_act_ins on public.activity for insert to authenticated with check (slot = my_slot(couple_id));
create policy yeuoi_act_del on public.activity for delete to authenticated using (slot = my_slot(couple_id));

-- Khoảnh khắc: cùng xem, mỗi người gửi/xoá ảnh của mình, ai cũng thả tim được (chỉ cột liked)
create policy yeuoi_mom_sel on public.moments for select to authenticated using (is_member(couple_id));
create policy yeuoi_mom_ins on public.moments for insert to authenticated with check (slot = my_slot(couple_id));
create policy yeuoi_mom_upd on public.moments for update to authenticated using (is_member(couple_id)) with check (is_member(couple_id));
create policy yeuoi_mom_del on public.moments for delete to authenticated using (slot = my_slot(couple_id));

-- Nhờ mua, điều muốn làm: cùng xem, cùng sửa (đánh dấu đã mua/đã làm), cùng xoá
create policy yeuoi_err_sel on public.errands for select to authenticated using (is_member(couple_id));
create policy yeuoi_err_ins on public.errands for insert to authenticated with check (slot = my_slot(couple_id));
create policy yeuoi_err_upd on public.errands for update to authenticated using (is_member(couple_id)) with check (is_member(couple_id));
create policy yeuoi_err_del on public.errands for delete to authenticated using (is_member(couple_id));
create policy yeuoi_wish_sel on public.wishes for select to authenticated using (is_member(couple_id));
create policy yeuoi_wish_ins on public.wishes for insert to authenticated with check (slot = my_slot(couple_id));
create policy yeuoi_wish_upd on public.wishes for update to authenticated using (is_member(couple_id)) with check (is_member(couple_id));
create policy yeuoi_wish_del on public.wishes for delete to authenticated using (is_member(couple_id));

-- Game: cùng xem, người tạo phải đúng là mình, cùng cập nhật bàn chơi
create policy yeuoi_game_sel on public.games for select to authenticated using (is_member(couple_id));
create policy yeuoi_game_ins on public.games for insert to authenticated with check (created_by = my_slot(couple_id));
create policy yeuoi_game_upd on public.games for update to authenticated using (is_member(couple_id)) with check (is_member(couple_id));
create policy yeuoi_game_del on public.games for delete to authenticated using (is_member(couple_id));
create policy yeuoi_gmsg_sel on public.game_msgs for select to authenticated using (is_member(couple_id));
create policy yeuoi_gmsg_ins on public.game_msgs for insert to authenticated
  with check (slot = my_slot(couple_id) and exists(select 1 from games g where g.id = game_id and g.couple_id = game_msgs.couple_id));

-- Tủ đồ: cùng xem, mỗi người chỉ sửa tủ đồ của mình
create policy yeuoi_closet_sel on public.closet for select to authenticated using (is_member(couple_id));
create policy yeuoi_closet_ins on public.closet for insert to authenticated with check (slot = my_slot(couple_id));
create policy yeuoi_closet_upd on public.closet for update to authenticated using (slot = my_slot(couple_id)) with check (slot = my_slot(couple_id));

-- Lưu bàn chơi có kiểm tra phiên bản (hai máy cùng ghi thì máy sau nhận 'conflict' và tải lại)
create or replace function public.game_save(p_id uuid, p_ver int, p_state jsonb, p_status text, p_turn text, p_winner text) returns int
language plpgsql security invoker set search_path = public as $$
declare v int;
begin
  update games set state = p_state, status = coalesce(p_status, status), turn = p_turn, winner = p_winner,
         ver = ver + 1, updated_at = (extract(epoch from now())*1000)::bigint
   where id = p_id and ver = p_ver returning ver into v;
  if v is null then raise exception 'conflict'; end if;
  return v;
end $$;

-- Game cùng lúc: ghi kết quả của chính mình vào state.r.<slot>, không đè kết quả người kia
create or replace function public.game_mine(p_id uuid, p_data jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare s text; st jsonb;
begin
  select my_slot(couple_id) into s from games where id = p_id;
  if s is null then raise exception 'Không tìm thấy ván'; end if;
  update games set state = jsonb_set(state || jsonb_build_object('r', coalesce(state->'r', '{}'::jsonb)), array['r', s], p_data),
         ver = ver + 1, updated_at = (extract(epoch from now())*1000)::bigint
   where id = p_id and status = 'play' returning state into st;
  if st is null then raise exception 'Ván đã kết thúc'; end if;
  return st;
end $$;
revoke all on function public.game_save(uuid,int,jsonb,text,text,text), public.game_mine(uuid,jsonb) from public, anon;
grant execute on function public.game_save(uuid,int,jsonb,text,text,text), public.game_mine(uuid,jsonb) to authenticated;

do $$ declare t text;
begin
  foreach t in array array['activity','moments','errands','wishes','games','game_msgs','closet'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
