-- Remove dead Discord webhook URL for daily_report from routing,
-- so daily/weekly reports fall back to the working "general" webhook.
UPDATE public.site_settings
SET value = ((value::jsonb) - 'daily_report' - 'weekly_digest')
WHERE key = 'webhook_notification_urls';

-- Clear the dead-routes marker now that the bad URL is removed.
UPDATE public.site_settings
SET value = jsonb_build_object('urls', '[]'::jsonb, 'updated_at', now()::text)
WHERE key = 'webhook_dead_routes';