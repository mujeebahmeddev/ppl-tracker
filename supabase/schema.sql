-- Run this in the Supabase SQL editor for your project.
-- Enables signed-in cloud backup for PPL Tracker (RLS per user).

create table if not exists public.exercises (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  day_type text not null,
  primary_muscle text not null default '',
  equipment text not null default '',
  notes text not null default '',
  video_url text not null default '',
  created_at bigint not null
);

create table if not exists public.sessions (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  day_type text not null,
  template_id text,
  started_at bigint not null,
  completed_at bigint,
  date_key text not null,
  body_weight_kg double precision,
  perceived_effort double precision,
  session_notes text
);

create table if not exists public.session_exercises (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id text not null,
  exercise_id text not null,
  order_index integer not null default 0,
  target_sets integer not null default 0,
  target_reps text not null default '',
  set_style text not null default 'reps',
  is_warmup boolean not null default false,
  superset_group text,
  notes text not null default ''
);

create table if not exists public.sets (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_exercise_id text not null,
  set_number integer not null,
  reps double precision not null default 0,
  weight double precision not null default 0,
  duration_sec double precision not null default 0,
  completed boolean not null default false
);

create table if not exists public.measurements (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date_key text not null,
  body_weight_kg double precision,
  body_fat_pct double precision,
  chest_cm double precision,
  waist_cm double precision,
  abdomen_cm double precision,
  hips_cm double precision,
  left_arm_cm double precision,
  right_arm_cm double precision,
  left_thigh_cm double precision,
  right_thigh_cm double precision,
  notes text not null default '',
  created_at bigint not null,
  updated_at bigint not null,
  unique (user_id, date_key)
);

create index if not exists exercises_user_id_idx on public.exercises (user_id);
create index if not exists sessions_user_id_date_idx on public.sessions (user_id, date_key);
create index if not exists session_exercises_user_id_idx on public.session_exercises (user_id);
create index if not exists sets_user_id_idx on public.sets (user_id);
create index if not exists measurements_user_id_date_idx on public.measurements (user_id, date_key);

alter table public.exercises enable row level security;
alter table public.sessions enable row level security;
alter table public.session_exercises enable row level security;
alter table public.sets enable row level security;
alter table public.measurements enable row level security;

create policy "exercises_own" on public.exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "sessions_own" on public.sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "session_exercises_own" on public.session_exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "sets_own" on public.sets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "measurements_own" on public.measurements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
