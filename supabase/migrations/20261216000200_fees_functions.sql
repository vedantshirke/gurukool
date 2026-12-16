-- Spec 101 — every fee write. Each function runs in one transaction, locks the due it changes, and checks that the
-- due belongs to the caller's tutor. Errors are fixed words the app maps (repositories/supabase/fees.ts):
-- not_found, not_payable, more_than_due, not_claimed, not_claimable, not_waivable, not_allowed.

-- Switches for dev projects only (the local seed; gurukool-dev by hand). Production has no rows. Nobody but the
-- functions below can read or write it.
create table public.dev_flags (
  name text primary key check (name in ('debug_claims'))
);
alter table public.dev_flags enable row level security;
revoke all on public.dev_flags from anon, authenticated;

-- The caller's due, locked; not_found when it isn't theirs (or doesn't exist).
create function public.own_due(p_due_id uuid) returns public.dues
language plpgsql security definer set search_path = '' as $$
declare
  d public.dues;
begin
  select * into d from public.dues where id = p_due_id and tutor_id = public.current_tutor_id() for update;
  if not found then
    raise exception 'not_found';
  end if;
  return d;
end $$;

-- Creates the missing dues of one tutor for a month (dueFor's rule, via due_for). Race-safe and idempotent.
create function public.ensure_dues_for(p_tutor_id uuid, p_period text) returns void
language sql security definer set search_path = '' as $$
  insert into public.dues (tutor_id, student_id, period, amount, due_date)
  select s.tutor_id, s.id, p_period, f.amount, f.due_date
  from public.students s
  cross join lateral public.due_for(s.monthly_fee, s.due_day, s.joined_on, s.active, p_period) f
  where s.tutor_id = p_tutor_id
  on conflict (student_id, period) do nothing
$$;

-- The app: make sure this month's (or any month's) dues exist before listing them.
create function public.ensure_dues(p_period text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t uuid := public.current_tutor_id();
begin
  if t is null then
    raise exception 'not_allowed';
  end if;
  if p_period !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
    raise exception 'bad_period';
  end if;
  perform public.ensure_dues_for(t, p_period);
end $$;

-- Records money against a locked due: next receipt number, amounts, status, a payment notification.
create function public.pay_due(d public.dues, p_amount bigint, p_method text, p_received_on date, p_utr_last4 text)
returns public.payments
language plpgsql security definer set search_path = '' as $$
declare
  n int;
  p public.payments;
  total bigint := d.amount_paid + p_amount;
  yr int := extract(year from p_received_on)::int;
begin
  if d.status in ('paid', 'waived') then
    raise exception 'not_payable';
  end if;
  if p_amount <= 0 or p_amount > d.amount - d.amount_paid then
    raise exception 'more_than_due';
  end if;
  insert into public.receipt_counters as c (tutor_id, year, last) values (d.tutor_id, yr, 1001)
    on conflict (tutor_id, year) do update set last = c.last + 1
    returning c.last into n;
  insert into public.payments (tutor_id, due_id, amount, method, received_on, receipt_no, utr_last4)
    values (d.tutor_id, d.id, p_amount, p_method, p_received_on, 'GK-' || yr || '-' || n, p_utr_last4)
    returning * into p;
  update public.dues set
    amount_paid = total,
    status = case when total >= d.amount then 'paid' else 'partial' end,
    paid_at = case when total >= d.amount then now() else paid_at end
  where id = d.id;
  insert into public.notifications (tutor_id, kind, due_id, payment_id) values (d.tutor_id, 'payment', d.id, p.id);
  return p;
end $$;

create function public.record_payment(p_due_id uuid, p_amount bigint, p_method text, p_received_on date)
returns public.payments
language plpgsql security definer set search_path = '' as $$
begin
  return public.pay_due(public.own_due(p_due_id), p_amount, p_method, p_received_on, null);
end $$;

-- The parent said they paid by UPI and the tutor agrees: pay what's left, keeping the parent's last 4 digits.
create function public.confirm_claim(p_due_id uuid, p_received_on date) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare
  d public.dues := public.own_due(p_due_id);
begin
  if d.status <> 'claimed' then
    raise exception 'not_claimed';
  end if;
  return public.pay_due(d, d.amount - d.amount_paid, 'upi', p_received_on, d.claim_utr_last4);
end $$;

-- The tutor didn't get the money: back to due (or partial). The parent is not told.
create function public.reject_claim(p_due_id uuid) returns public.dues
language plpgsql security definer set search_path = '' as $$
declare
  d public.dues := public.own_due(p_due_id);
begin
  if d.status <> 'claimed' then
    raise exception 'not_claimed';
  end if;
  update public.dues set
    status = case when amount_paid > 0 then 'partial' else 'due' end,
    claimed_at = null,
    claim_utr_last4 = null
  where id = d.id
  returning * into d;
  return d;
end $$;

create function public.waive_due(p_due_id uuid) returns public.dues
language plpgsql security definer set search_path = '' as $$
declare
  d public.dues := public.own_due(p_due_id);
begin
  if d.status = 'paid' then
    raise exception 'not_waivable';
  end if;
  update public.dues set status = 'waived' where id = d.id returning * into d;
  return d;
end $$;

-- A parent's "I've paid" (P01). The pay page's Edge Function (spec 102) calls it with the service role. A signed-in
-- tutor may claim their own due only where dev_flags has 'debug_claims' (local seed, gurukool-dev) for testing.
create function public.claim_due(p_due_id uuid, p_utr_last4 text default null) returns public.dues
language plpgsql security definer set search_path = '' as $$
declare
  d public.dues;
begin
  if auth.role() = 'service_role' then
    select * into d from public.dues where id = p_due_id for update;
    if not found then
      raise exception 'not_found';
    end if;
  elsif exists (select 1 from public.dev_flags where name = 'debug_claims') then
    d := public.own_due(p_due_id);
  else
    raise exception 'not_allowed';
  end if;
  if d.status in ('paid', 'waived') then
    raise exception 'not_claimable';
  end if;
  update public.dues set status = 'claimed', claimed_at = now(), claim_utr_last4 = p_utr_last4
  where id = d.id
  returning * into d;
  insert into public.notifications (tutor_id, kind, due_id) values (d.tutor_id, 'claim', d.id);
  return d;
end $$;

create function public.mark_notifications_read() returns void
language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now()
  where tutor_id = public.current_tutor_id() and read_at is null
$$;

-- The nightly job: every tutor's dues for a month.
create function public.create_monthly_dues(p_period text) returns void
language sql security definer set search_path = '' as $$
  select public.ensure_dues_for(t.id, p_period) from public.tutors t
$$;

-- Who may call what. Internal helpers: nobody but the owner (and the functions above, as definer).
revoke execute on function public.own_due(uuid), public.ensure_dues_for(uuid, text),
  public.pay_due(public.dues, bigint, text, date, text), public.create_monthly_dues(text)
  from public, anon, authenticated;
revoke execute on function public.ensure_dues(text), public.record_payment(uuid, bigint, text, date),
  public.confirm_claim(uuid, date), public.reject_claim(uuid), public.waive_due(uuid),
  public.claim_due(uuid, text), public.mark_notifications_read()
  from public, anon;
grant execute on function public.ensure_dues(text), public.record_payment(uuid, bigint, text, date),
  public.confirm_claim(uuid, date), public.reject_claim(uuid), public.waive_due(uuid),
  public.claim_due(uuid, text), public.mark_notifications_read()
  to authenticated;
grant execute on function public.claim_due(uuid, text), public.create_monthly_dues(text) to service_role;
