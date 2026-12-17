-- Spec 102 — what the parent pages (apps/pay) may do, by token only. Each function returns just what its page shows:
-- no phone numbers, no ids but due ids. Granted to anon (the pages use the publishable key).

-- The student behind a pay link, or nothing.
create function public.student_by_token(p_token text) returns public.students
language sql stable security definer set search_path = '' as $$
  select * from public.students where pay_token = p_token
$$;

create function public.ist_period() returns text
language sql stable set search_path = '' as $$
  select to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM')
$$;

-- Pro shows no "Made with Gurukool" (rules: unbranded receipts). The plan is written by the server (spec 105).
create function public.tutor_branded(t public.tutors) returns boolean
language sql stable set search_path = '' as $$
  select not (t.plan = 'pro' and (t.plan_renews_at is null or t.plan_renews_at > now()))
$$;

-- This month's due for one student, if it isn't there yet (a student added since the nightly job).
create function public.ensure_student_due(s public.students) returns void
language sql security definer set search_path = '' as $$
  insert into public.dues (tutor_id, student_id, period, amount, due_date)
  select s.tutor_id, s.id, public.ist_period(), f.amount, f.due_date
  from public.due_for(s.monthly_fee, s.due_day, s.joined_on, s.active, public.ist_period()) f
  on conflict (student_id, period) do nothing
$$;

-- Marks a locked due claimed and tells the tutor (shared by claim_due and the pay page).
create function public.mark_claimed(d public.dues, p_utr_last4 text) returns public.dues
language plpgsql security definer set search_path = '' as $$
begin
  update public.dues set status = 'claimed', claimed_at = now(), claim_utr_last4 = p_utr_last4
  where id = d.id
  returning * into d;
  insert into public.notifications (tutor_id, kind, due_id) values (d.tutor_id, 'claim', d.id);
  return d;
end $$;

create or replace function public.claim_due(p_due_id uuid, p_utr_last4 text default null) returns public.dues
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
  if d.status = 'claimed' then
    return d;
  end if;
  return public.mark_claimed(d, p_utr_last4);
end $$;

-- P01. Makes sure this month's due exists (a student added since the nightly job), then shows what's open.
create function public.pay_page(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.students := public.student_by_token(p_token);
  t public.tutors;
  cur text := public.ist_period();
begin
  if s.id is null then
    return null;
  end if;
  select * into t from public.tutors where id = s.tutor_id;
  perform public.ensure_student_due(s);
  return jsonb_build_object(
    'class', t.class_name,
    'tutorName', t.name,
    'town', t.town,
    'upiVpa', t.upi_vpa,
    'branded', public.tutor_branded(t),
    'locale', coalesce(s.parent_locale, t.message_locale, t.locale, 'en'),
    'student', s.name,
    'optedOut', s.parent_opted_out_at is not null,
    'deletionRequested', s.deletion_requested_at is not null,
    'dues', coalesce((
      select jsonb_agg(jsonb_build_object('id', d.id, 'period', d.period, 'amount', d.amount, 'paid', d.amount_paid, 'status', d.status) order by d.period)
      from public.dues d
      where d.student_id = s.id and d.period <= cur and d.status in ('due', 'partial', 'claimed')
    ), '[]'::jsonb),
    'latestReceiptToken', (
      select p.receipt_token from public.payments p join public.dues d on d.id = p.due_id
      where d.student_id = s.id order by p.created_at desc, p.receipt_no desc limit 1
    )
  );
end $$;

-- P01 "I've paid": every open, unclaimed due on the page is claimed at once; then the page again.
create function public.claim_by_token(p_token text, p_utr_last4 text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.students := public.student_by_token(p_token);
  d public.dues;
begin
  if s.id is null then
    raise exception 'not_found';
  end if;
  if p_utr_last4 is not null and p_utr_last4 !~ '^[0-9]{4}$' then
    raise exception 'bad_reference';
  end if;
  perform public.ensure_student_due(s);
  for d in
    select * from public.dues
    where student_id = s.id and period <= public.ist_period() and status in ('due', 'partial')
    order by period for update
  loop
    perform public.mark_claimed(d, p_utr_last4);
  end loop;
  return public.pay_page(p_token);
end $$;

-- P02: the last 4 digits of the UPI reference, added once to the claims that have none.
create function public.add_claim_reference(p_token text, p_utr_last4 text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.students := public.student_by_token(p_token);
begin
  if s.id is null then
    raise exception 'not_found';
  end if;
  if p_utr_last4 is null or p_utr_last4 !~ '^[0-9]{4}$' then
    raise exception 'bad_reference';
  end if;
  update public.dues set claim_utr_last4 = p_utr_last4
  where student_id = s.id and status = 'claimed' and claim_utr_last4 is null;
end $$;

-- P03.
create function public.receipt_page(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'class', t.class_name,
    'town', t.town,
    'branded', public.tutor_branded(t),
    'locale', coalesce(s.parent_locale, t.message_locale, t.locale, 'en'),
    'receiptNo', p.receipt_no,
    'student', s.name,
    'batch', b.name,
    'period', d.period,
    'receivedOn', p.received_on,
    'method', p.method,
    'utrLast4', p.utr_last4,
    'amount', p.amount,
    'payToken', s.pay_token
  )
  from public.payments p
  join public.dues d on d.id = p.due_id
  join public.students s on s.id = d.student_id
  join public.batches b on b.id = s.batch_id
  join public.tutors t on t.id = p.tutor_id
  where p.receipt_token = p_token
$$;

-- Footer: stop / restart Gurukool messages for this student's parent; the tutor is told when it changes.
create function public.set_messages(p_token text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.students := public.student_by_token(p_token);
begin
  if s.id is null then
    raise exception 'not_found';
  end if;
  if p_on and s.parent_opted_out_at is not null then
    update public.students set parent_opted_out_at = null where id = s.id;
    insert into public.notifications (tutor_id, kind, student_id) values (s.tutor_id, 'opt_in', s.id);
  elsif not p_on and s.parent_opted_out_at is null then
    update public.students set parent_opted_out_at = now() where id = s.id;
    insert into public.notifications (tutor_id, kind, student_id) values (s.tutor_id, 'opt_out', s.id);
  end if;
  return jsonb_build_object('optedOut', not p_on);
end $$;

-- Footer: ask the tutor to delete this student's data (once).
create function public.request_deletion(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.students := public.student_by_token(p_token);
begin
  if s.id is null then
    raise exception 'not_found';
  end if;
  if s.deletion_requested_at is null then
    update public.students set deletion_requested_at = now() where id = s.id;
    insert into public.notifications (tutor_id, kind, student_id) values (s.tutor_id, 'deletion_request', s.id);
  end if;
end $$;

-- G19: the tutor removes a student with their dues, payments and notifications (the parent's deletion request).
create function public.delete_student(p_student_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t uuid := public.current_tutor_id();
begin
  if t is null or not exists (select 1 from public.students where id = p_student_id and tutor_id = t) then
    raise exception 'not_found';
  end if;
  delete from public.notifications
    where tutor_id = t and (student_id = p_student_id or due_id in (select id from public.dues where student_id = p_student_id));
  delete from public.payments where tutor_id = t and due_id in (select id from public.dues where student_id = p_student_id);
  delete from public.dues where tutor_id = t and student_id = p_student_id;
  delete from public.students where id = p_student_id;
end $$;

revoke execute on function public.student_by_token(text), public.ist_period(), public.tutor_branded(public.tutors),
  public.mark_claimed(public.dues, text), public.ensure_student_due(public.students)
  from public, anon, authenticated;
revoke execute on function public.pay_page(text), public.claim_by_token(text, text), public.add_claim_reference(text, text),
  public.receipt_page(text), public.set_messages(text, boolean), public.request_deletion(text), public.delete_student(uuid)
  from public;
grant execute on function public.pay_page(text), public.claim_by_token(text, text), public.add_claim_reference(text, text),
  public.receipt_page(text), public.set_messages(text, boolean), public.request_deletion(text)
  to anon, authenticated;
revoke execute on function public.delete_student(uuid) from anon;
grant execute on function public.delete_student(uuid) to authenticated;
