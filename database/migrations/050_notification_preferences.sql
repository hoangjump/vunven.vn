-- Migration 050: Notification Preferences
-- Cho phép user tùy chỉnh nhận thông báo theo loại và kênh

CREATE TABLE IF NOT EXISTS notification_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL DEFAULT 'system',
    in_app_enabled BOOLEAN NOT NULL DEFAULT true,
    telegram_enabled BOOLEAN NOT NULL DEFAULT true,
    messenger_enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, notification_type)
);

CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON notification_preferences(user_id);

COMMENT ON TABLE notification_preferences IS 'User notification preferences per type and channel';
COMMENT ON COLUMN notification_preferences.notification_type IS 'cashback | withdrawal | system | promotion';
COMMENT ON COLUMN notification_preferences.in_app_enabled IS 'Show in-app notification bell';
COMMENT ON COLUMN notification_preferences.telegram_enabled IS 'Send via Telegram bot';
COMMENT ON COLUMN notification_preferences.messenger_enabled IS 'Send via Facebook Messenger';
