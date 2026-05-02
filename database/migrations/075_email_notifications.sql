-- 075: Add email channel to notification preferences

ALTER TABLE notification_preferences
  ADD COLUMN IF NOT EXISTS email_enabled BOOLEAN DEFAULT true;
