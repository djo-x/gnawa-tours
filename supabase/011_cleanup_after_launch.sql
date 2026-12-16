-- Run only once the new site is live: the old site still reads these settings.
-- site_settings is publicly readable, so this also removes private emails and Telegram ids from it.
DELETE FROM site_settings WHERE key IN (
  'notification_admin_emails', 'notification_telegram_chat_ids',
  'notification_telegram_enabled', 'showcase_images');
