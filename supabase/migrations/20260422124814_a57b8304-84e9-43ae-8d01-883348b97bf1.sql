SELECT cron.schedule(
  'retention-cleanup-weekly',
  '0 4 * * 0',
  $$
  SELECT net.http_post(
    url := 'https://gjkybznosvnkgvaxyjkx.supabase.co/functions/v1/retention-cleanup',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);