-- Migration 055: User Devices
-- Persistent device registry for push notifications, trusted devices, and cross-session tracking

CREATE TABLE IF NOT EXISTS user_devices (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    
    -- Device identification
    device_id VARCHAR(255) NOT NULL,          -- Unique device identifier (fingerprint/UUID)
    device_name VARCHAR(100),                 -- User-friendly name: "iPhone 15 Pro", "Chrome on Windows"
    device_type VARCHAR(20) NOT NULL DEFAULT 'unknown',  -- mobile, desktop, tablet, extension
    platform VARCHAR(30) NOT NULL DEFAULT 'web',         -- ios, android, web, chrome_extension
    
    -- Device details
    browser VARCHAR(100),
    os VARCHAR(100),
    app_version VARCHAR(20),                  -- iOS/Android app version
    
    -- Push notification tokens
    push_token TEXT,                           -- FCM/APNs token for push notifications
    push_provider VARCHAR(20),                -- fcm, apns, telegram, web_push
    
    -- Trust & security
    is_trusted BOOLEAN NOT NULL DEFAULT FALSE, -- Trusted device (skip 2FA)
    trusted_at TIMESTAMP,
    last_ip VARCHAR(45),
    last_active_at TIMESTAMP DEFAULT NOW(),
    
    -- Metadata
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Unique constraint: one device_id per user
    CONSTRAINT uq_user_devices_user_device UNIQUE (user_id, device_id)
);

-- Indexes
CREATE INDEX idx_user_devices_user_id ON user_devices(user_id);
CREATE INDEX idx_user_devices_device_id ON user_devices(device_id);
CREATE INDEX idx_user_devices_push_token ON user_devices(push_token) WHERE push_token IS NOT NULL;
CREATE INDEX idx_user_devices_platform ON user_devices(platform);
CREATE INDEX idx_user_devices_last_active ON user_devices(last_active_at DESC);

-- Comments
COMMENT ON TABLE user_devices IS 'Persistent device registry for push notifications and trusted devices';
COMMENT ON COLUMN user_devices.device_id IS 'Unique device identifier — fingerprint hash or client-generated UUID';
COMMENT ON COLUMN user_devices.is_trusted IS 'Trusted devices can skip 2FA verification';
COMMENT ON COLUMN user_devices.push_token IS 'FCM/APNs/WebPush token for sending push notifications';
COMMENT ON COLUMN user_devices.push_provider IS 'Push notification provider: fcm, apns, telegram, web_push';
