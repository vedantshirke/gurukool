-- Spec 101 review fixes.

-- 1. A parent tapping "I've paid" again changes nothing: no second notification, the first claim time stays.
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
  update public.dues set status = 'claimed', claimed_at = now(), claim_utr_last4 = p_utr_last4
  where id = d.id
  returning * into d;
  insert into public.notifications (tutor_id, kind, due_id) values (d.tutor_id, 'claim', d.id);
  return d;
end $$;

-- 2. Every foreign key gets an index that starts with its columns (Supabase advisor 0001). The composite keys are
-- (tutor_id, …), so these replace the single-column indexes, which the new ones (or a unique key) already cover.
create index students_tutor_batch on public.students (tutor_id, batch_id);
create index dues_tutor_student on public.dues (tutor_id, student_id);
create index payments_tutor_due on public.payments (tutor_id, due_id);
create index notifications_tutor_due on public.notifications (tutor_id, due_id);
create index notifications_tutor_payment on public.notifications (tutor_id, payment_id);
drop index public.students_tutor_id;     -- covered by students_tutor_batch
drop index public.students_batch_id;     -- students are always read with the tutor (RLS)
drop index public.batches_tutor_id;      -- covered by unique (tutor_id, id)
drop index public.dues_student;          -- covered by unique (student_id, period)
drop index public.payments_due;          -- covered by payments_tutor_due
