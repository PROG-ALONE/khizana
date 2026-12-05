-- =====================================================================
-- خِزانة — التهيئة الأولى: ملفات المستخدمين + حالة كل مستخدم، مع RLS
-- تُطبَّق على مشروع Supabase بعد المراجعة فقط (لا تُنفَّذ تلقائياً)
-- =====================================================================

create extension if not exists "pgcrypto";

-- 1) الملفات الشخصية -------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- لا سياسة حذف: حذف الحساب يتم من auth ويجرف الصف عبر cascade.

-- 2) إنشاء الملف تلقائياً عند تسجيل مستخدم جديد ---------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    nullif(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3) حالة خِزانة لكل مستخدم (JSONB كامل، بلا كشف بنية الحسابات) ----
create table if not exists public.khizana_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  schema_version integer not null default 1,
  client_id text,
  updated_at timestamptz not null default now()
);

create index if not exists khizana_states_updated_at_idx
  on public.khizana_states (updated_at desc);

alter table public.khizana_states enable row level security;

drop policy if exists "khizana_states_select_own" on public.khizana_states;
create policy "khizana_states_select_own" on public.khizana_states
  for select using (auth.uid() = user_id);

drop policy if exists "khizana_states_insert_own" on public.khizana_states;
create policy "khizana_states_insert_own" on public.khizana_states
  for insert with check (auth.uid() = user_id);

drop policy if exists "khizana_states_update_own" on public.khizana_states;
create policy "khizana_states_update_own" on public.khizana_states
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "khizana_states_delete_own" on public.khizana_states;
create policy "khizana_states_delete_own" on public.khizana_states
  for delete using (auth.uid() = user_id);

-- 4) تحديث updated_at في الملفات الشخصية ---------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- 5) التحقق ---------------------------------------------------------
-- select tablename, rowsecurity from pg_tables where schemaname = 'public';
-- select * from pg_policies where schemaname = 'public';
