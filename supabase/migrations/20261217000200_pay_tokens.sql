-- Spec 102 — tokens for the parent pages, parents' opt-out and deletion requests, notifications about students.

-- 12 random characters of [A-Za-z0-9] (~71 bits) from two random uuids (no extension needed).
create function public.new_token() returns text
language sql volatile set search_path = '' as $$
  select left(regexp_replace(encode(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()), 'base64'), '[^A-Za-z0-9]', '', 'g'), 12)
$$;

-- One stable pay link per student (P01), one link per payment (P03). Existing rows get a token each.
alter table public.students
  add column pay_token text not null default public.new_token() unique check (pay_token ~ '^[A-Za-z0-9]{12}$'),
  add column parent_opted_out_at timestamptz,
  add column deletion_requested_at timestamptz;
alter table public.payments
  add column receipt_token text not null default public.new_token() unique check (receipt_token ~ '^[A-Za-z0-9]{12}$');

-- Notifications about a student (opt-out / opt-in / deletion request) carry the student instead of a due.
alter table public.notifications
  add column student_id uuid,
  alter column due_id drop not null,
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('claim', 'payment', 'opt_out', 'opt_in', 'deletion_request')),
  add constraint notifications_subject check (
    (kind in ('claim', 'payment')) = (due_id is not null)
    and (kind in ('opt_out', 'opt_in', 'deletion_request')) = (student_id is not null)
  ),
  add foreign key (tutor_id, student_id) references public.students (tutor_id, id);
create index notifications_tutor_student on public.notifications (tutor_id, student_id);

-- The app may not set tokens, opt-outs or deletion requests (only the parent's page functions do).
revoke insert, update on public.students from authenticated;
grant insert (batch_id, name, class_name, roll_no, parent_name, parent_phone, parent_locale, monthly_fee, due_day,
  joined_on, active) on public.students to authenticated;
grant update (batch_id, name, class_name, roll_no, parent_name, parent_phone, parent_locale, monthly_fee, due_day,
  joined_on, active) on public.students to authenticated;
-- Column defaults run as the inserting user, so a signed-in tutor adding a student calls it (random text only).
revoke execute on function public.new_token() from public, anon;
grant execute on function public.new_token() to authenticated;
