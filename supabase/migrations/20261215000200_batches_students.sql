-- Spec 100 — batches and students. Rows belong to a tutor; RLS lets a user reach only their tutor's rows.
-- Nothing is deleted from the app (a batch or student becomes inactive); account deletion cascades.

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default public.current_tutor_id() references public.tutors (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  subject text check (char_length(subject) <= 60),
  days text[] not null check (cardinality(days) between 1 and 7 and days <@ array['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']),
  starts_at text not null check (starts_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ends_at text not null check (ends_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  monthly_fee bigint not null check (monthly_fee >= 0), -- paise
  due_day smallint not null check (due_day between 1 and 28),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tutor_id, id)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default public.current_tutor_id() references public.tutors (id) on delete cascade,
  batch_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  class_name text check (char_length(class_name) <= 40),
  roll_no integer check (roll_no > 0),
  parent_name text not null check (char_length(parent_name) between 1 and 80),
  parent_phone text not null check (parent_phone ~ '^\+91[0-9]{10}$'),
  parent_locale text check (parent_locale in ('en', 'mr', 'hi')),
  monthly_fee bigint not null check (monthly_fee >= 0), -- paise
  due_day smallint not null check (due_day between 1 and 28),
  joined_on date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A student can only be in one of the same tutor's batches.
  foreign key (tutor_id, batch_id) references public.batches (tutor_id, id)
);

create index batches_tutor_id on public.batches (tutor_id);
create index students_tutor_id on public.students (tutor_id);
create index students_batch_id on public.students (batch_id);

create trigger batches_updated_at before update on public.batches
  for each row execute function public.set_updated_at();
create trigger students_updated_at before update on public.students
  for each row execute function public.set_updated_at();

alter table public.batches enable row level security;
alter table public.students enable row level security;

create policy "batches: read own" on public.batches for select to authenticated
  using (tutor_id = (select public.current_tutor_id()));
create policy "batches: create own" on public.batches for insert to authenticated
  with check (tutor_id = (select public.current_tutor_id()));
create policy "batches: update own" on public.batches for update to authenticated
  using (tutor_id = (select public.current_tutor_id())) with check (tutor_id = (select public.current_tutor_id()));

create policy "students: read own" on public.students for select to authenticated
  using (tutor_id = (select public.current_tutor_id()));
create policy "students: create own" on public.students for insert to authenticated
  with check (tutor_id = (select public.current_tutor_id()));
create policy "students: update own" on public.students for update to authenticated
  using (tutor_id = (select public.current_tutor_id())) with check (tutor_id = (select public.current_tutor_id()));

revoke all on public.batches, public.students from anon, authenticated;
grant select, insert, update on public.batches, public.students to authenticated;
