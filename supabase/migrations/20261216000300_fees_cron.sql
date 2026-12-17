-- Spec 101 — the nightly dues job: every day at 00:05 IST (18:35 UTC) create this IST month's dues for every tutor.
-- Daily, not monthly, so a missed run fixes itself the next night. Skipped where pg_cron isn't available (PGlite).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule(
      'gurukool-monthly-dues',
      '35 18 * * *',
      $job$select public.create_monthly_dues(to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM'))$job$
    );
  end if;
end $$;
