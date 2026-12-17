-- Spec 101 — fees on the server: dues, payments, receipt numbers, the tutor's notifications.
-- The app only reads these tables; every write goes through the functions in 20261216000200_fees_functions.sql.

-- The due rule, mirrored from dueFor / proratedFirstFee in packages/shared/src/rules/dues.ts so the nightly job runs
-- without the app. tests/dues-parity.test.ts compares the two on a grid; change both together.
-- Returns the due's amount (paise) and date for `period`, or no row when the student had left or hadn't joined.
create function public.due_for(monthly_fee bigint, due_day int, joined_on date, active boolean, period text)
returns table (amount bigint, due_date date)
language plpgsql immutable set search_path = '' as $$
declare
  first_day date := to_date(period || '-01', 'YYYY-MM-DD');
  joined_period text := to_char(joined_on, 'YYYY-MM');
  total int;
  day int;
  on_due_day date;
begin
  if not active or period < joined_period then
    return;
  end if;
  on_due_day := first_day + (due_day - 1);
  if period > joined_period then
    return query select monthly_fee, on_due_day;
    return;
  end if;
  -- First month: prorated by days left including the joining day, rounded to the nearest ₹10 (1000 paise).
  total := extract(day from (first_day + interval '1 month' - interval '1 day'))::int;
  day := extract(day from joined_on)::int;
  return query select
    case when day <= 1 then monthly_fee
         else (round(monthly_fee::numeric * (total - day + 1) / total / 1000) * 1000)::bigint end,
    greatest(on_due_day, joined_on);
end $$;

-- dues reference students by (tutor_id, id), so a due can only belong to the same tutor's student.
alter table public.students add constraint students_tutor_id_id unique (tutor_id, id);

create table public.dues (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  student_id uuid not null,
  period text not null check (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  amount bigint not null check (amount >= 0), -- paise
  amount_paid bigint not null default 0 check (amount_paid >= 0 and amount_paid <= amount),
  due_date date not null,
  status text not null default 'due' check (status in ('due', 'claimed', 'partial', 'paid', 'waived')),
  claimed_at timestamptz,
  claim_utr_last4 text check (claim_utr_last4 ~ '^[0-9]{4}$'),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, period),
  unique (tutor_id, id),
  foreign key (tutor_id, student_id) references public.students (tutor_id, id),
  -- The states can't disagree with the amounts (AC-101.6).
  constraint dues_state check (
    (status <> 'paid' or (amount_paid = amount and paid_at is not null))
    and (status <> 'partial' or (amount_paid > 0 and amount_paid < amount))
    and (status <> 'due' or amount_paid = 0)
    and (status <> 'claimed' or claimed_at is not null)
  )
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  due_id uuid not null,
  amount bigint not null check (amount > 0), -- paise
  method text not null check (method in ('upi', 'cash', 'bank', 'gateway')),
  received_on date not null,
  receipt_no text not null,
  utr_last4 text check (utr_last4 ~ '^[0-9]{4}$'),
  created_at timestamptz not null default now(),
  unique (tutor_id, receipt_no),
  unique (tutor_id, id),
  foreign key (tutor_id, due_id) references public.dues (tutor_id, id)
);

create table public.receipt_counters (
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  year int not null,
  last int not null,
  primary key (tutor_id, year)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  kind text not null check (kind in ('claim', 'payment')),
  due_id uuid not null,
  payment_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  foreign key (tutor_id, due_id) references public.dues (tutor_id, id),
  foreign key (tutor_id, payment_id) references public.payments (tutor_id, id),
  check ((kind = 'payment') = (payment_id is not null))
);

create index dues_tutor_period on public.dues (tutor_id, period);
create index dues_student on public.dues (student_id);
create index payments_due on public.payments (due_id);
create index notifications_tutor_created on public.notifications (tutor_id, created_at desc);

create trigger dues_updated_at before update on public.dues
  for each row execute function public.set_updated_at();

alter table public.dues enable row level security;
alter table public.payments enable row level security;
alter table public.receipt_counters enable row level security;
alter table public.notifications enable row level security;

create policy "dues: read own" on public.dues for select to authenticated
  using (tutor_id = (select public.current_tutor_id()));
create policy "payments: read own" on public.payments for select to authenticated
  using (tutor_id = (select public.current_tutor_id()));
create policy "notifications: read own" on public.notifications for select to authenticated
  using (tutor_id = (select public.current_tutor_id()));
-- receipt_counters: no policy — only the functions touch it.

revoke all on public.dues, public.payments, public.receipt_counters, public.notifications from anon, authenticated;
grant select on public.dues, public.payments, public.notifications to authenticated;
revoke execute on function public.due_for(bigint, int, date, boolean, text) from public, anon;
grant execute on function public.due_for(bigint, int, date, boolean, text) to authenticated;
