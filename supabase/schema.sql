-- MB Bautechnik – Arbeitszeit App Schema
create extension if not exists pgcrypto;

-- PROFILES
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null check (role in ('admin','worker')),
  created_at timestamptz not null default now()
);

-- REPORT SETTINGS (single row keyed by id=1)
create table if not exists public.report_settings (
  id int primary key default 1,
  report_emails text[] not null default array['info@mbbautechnik.de']::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.report_settings (id) values (1)
on conflict (id) do nothing;

-- TIME ENTRIES
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null,
  site_name text not null,
  start_time time not null,
  end_time time not null,
  break_minutes int not null default 0,
  auto_break boolean not null default true,
  note text,
  status text not null default 'open' check (status in ('open','submitted','approved')),
  created_at timestamptz not null default now()
);

create index if not exists time_entries_user_date_idx on public.time_entries(user_id, work_date);

-- RLS
alter table public.profiles enable row level security;
alter table public.time_entries enable row level security;
alter table public.report_settings enable row level security;

-- profiles: user can see own profile
create policy "profiles_select_own" on public.profiles
for select using (auth.uid() = user_id);

-- time_entries: user can CRUD own rows
create policy "time_entries_select_own" on public.time_entries
for select using (auth.uid() = user_id);

create policy "time_entries_insert_own" on public.time_entries
for insert with check (auth.uid() = user_id);

create policy "time_entries_update_own" on public.time_entries
for update using (auth.uid() = user_id);

create policy "time_entries_delete_own" on public.time_entries
for delete using (auth.uid() = user_id);

-- report_settings: nobody via anon/auth; server uses service role (bypasses RLS)
create policy "report_settings_no_access" on public.report_settings
for all using (false) with check (false);

