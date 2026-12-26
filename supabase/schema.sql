-- DersTakvim — Supabase / PostgreSQL Veritabanı Şeması
-- Bu dosyanın tamamını Supabase > SQL Editor bölümüne yapıştırıp Run'a basman yeterli.

-- 1. Hızlı ve güvenli anlık cihazlar arası senkron tablosu (Uygulamanın doğrudan kullandığı)
create table if not exists user_app_state (
  user_id uuid primary key references auth.users on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table user_app_state enable row level security;

drop policy if exists "own_app_state_select" on user_app_state;
drop policy if exists "own_app_state_insert" on user_app_state;
drop policy if exists "own_app_state_update" on user_app_state;

create policy "own_app_state_select" on user_app_state
  for select using (auth.uid() = user_id);
create policy "own_app_state_insert" on user_app_state
  for insert with check (auth.uid() = user_id);
create policy "own_app_state_update" on user_app_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. İleride raporlama / detaylı sorgulama için ilişkisel tablolar
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  color text not null default '#4f46e5',
  created_at timestamptz default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  course_id uuid references courses on delete set null,
  title text not null,
  notes text default '',
  due_date date not null,
  estimated_minutes int not null check (estimated_minutes > 0),
  remaining_minutes int not null check (remaining_minutes >= 0),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  created_at timestamptz default now()
);

create table if not exists routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  course_id uuid references courses on delete set null,
  title text not null,
  routine_type text not null check (routine_type in ('fixed_days', 'weekly_quota')),
  days_of_week int[] default '{}',
  target_per_week int default 1,
  duration_minutes int not null check (duration_minutes > 0),
  active boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists availability (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  day_of_week int not null check (day_of_week between 1 and 7),
  max_minutes int not null default 120 check (max_minutes >= 0),
  unique (user_id, day_of_week)
);

create table if not exists schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  scheduled_date date not null,
  duration_minutes int not null check (duration_minutes > 0),
  source_type text not null check (source_type in ('task', 'routine')),
  source_id uuid not null,
  title text not null,
  course_id uuid references courses on delete set null,
  status text not null default 'planned' check (status in ('planned', 'done', 'skipped')),
  created_at timestamptz default now()
);

create table if not exists study_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  block_id uuid references schedule_blocks on delete set null,
  title text not null,
  actual_minutes int not null check (actual_minutes > 0),
  finished_at timestamptz default now()
);

alter table courses enable row level security;
alter table tasks enable row level security;
alter table routines enable row level security;
alter table availability enable row level security;
alter table schedule_blocks enable row level security;
alter table study_logs enable row level security;

drop policy if exists "own_courses" on courses;
drop policy if exists "own_tasks" on tasks;
drop policy if exists "own_routines" on routines;
drop policy if exists "own_availability" on availability;
drop policy if exists "own_schedule_blocks" on schedule_blocks;
drop policy if exists "own_study_logs" on study_logs;

create policy "own_courses" on courses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_tasks" on tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_routines" on routines for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_availability" on availability for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_schedule_blocks" on schedule_blocks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_study_logs" on study_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
