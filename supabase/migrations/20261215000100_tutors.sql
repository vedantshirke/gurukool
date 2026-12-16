-- Spec 100 — the tutor's account and class. One row per signed-in user (helpers / several users per class come later:
-- only current_tutor_id() would change). Checks mirror the zod contracts in @gurukool/shared.

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.tutors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  class_name text not null check (char_length(class_name) between 1 and 80),
  town text check (char_length(town) <= 60),
  phone text not null check (phone ~ '^\+91[0-9]{10}$'),
  -- Same as VPA_PATTERN (Postgres caps a regex repeat at 255, so the local part's length is checked separately).
  upi_vpa text check (upi_vpa ~ '^[A-Za-z0-9_.\-]{2,}@[a-zA-Z][A-Za-z0-9_.\-]{1,63}$' and char_length(split_part(upi_vpa, '@', 1)) <= 256),
  locale text not null check (locale in ('en', 'mr', 'hi')),
  message_locale text check (message_locale in ('en', 'mr', 'hi')),
  receipt_address text check (char_length(receipt_address) <= 120),
  templates jsonb not null default '{}' check (jsonb_typeof(templates) = 'object'),
  teaches text[] check (teaches <@ array['school', 'competitive', 'arts', 'languages', 'other']),
  reminder_settings jsonb not null default '{"feeOnDueDay":true,"feeAfter5Days":true,"feeAfter10Days":false,"beforeEachClass":false,"onClassChange":true,"onHoliday":true,"holidayEve":true,"sendTime":"10:00"}'
    check (jsonb_typeof(reminder_settings) = 'object'),
  -- Plan: written only by the server (spec 105). The app can read it, never change it.
  plan text not null default 'free' check (plan in ('free', 'pro')),
  plan_renews_at timestamptz,
  plan_period text check (plan_period in ('monthly', 'yearly')),
  plan_cancelled boolean not null default false,
  plan_switch_to text check (plan_switch_to = 'yearly'),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger tutors_updated_at before update on public.tutors
  for each row execute function public.set_updated_at();

-- The signed-in user owns the row and its phone is their verified sign-in number, whatever the client sent.
create function public.tutors_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  verified text;
begin
  if uid is not null then
    select phone into verified from auth.users where id = uid;
    new.user_id := uid;
    new.phone := '+' || verified;
  end if;
  return new;
end $$;

create trigger tutors_before_insert before insert on public.tutors
  for each row execute function public.tutors_before_insert();

-- The signed-in user's tutor id (null when signed out or before G04). Every child table's RLS goes through this.
create function public.current_tutor_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.tutors where user_id = auth.uid()
$$;
revoke execute on function public.current_tutor_id() from public, anon;
grant execute on function public.current_tutor_id() to authenticated;

alter table public.tutors enable row level security;

create policy "tutors: read own" on public.tutors for select to authenticated
  using (user_id = (select auth.uid()));
create policy "tutors: create own" on public.tutors for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "tutors: update own" on public.tutors for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Column grants: the app may write its own details, never the id, owner, phone, plan or timestamps.
revoke all on public.tutors from anon, authenticated;
grant select on public.tutors to authenticated;
grant insert (name, class_name, town, upi_vpa, locale, message_locale, receipt_address, templates, teaches,
  reminder_settings, onboarded_at) on public.tutors to authenticated;
grant update (name, class_name, town, upi_vpa, locale, message_locale, receipt_address, templates, teaches,
  reminder_settings, onboarded_at) on public.tutors to authenticated;
