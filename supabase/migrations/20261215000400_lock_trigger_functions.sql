-- Spec 100 — trigger functions are never called directly (Supabase advisor 0028/0029).
revoke execute on function public.tutors_before_insert() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
