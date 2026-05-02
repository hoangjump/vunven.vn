-- 076: Addon Messages — store webhook data from Telegram monitor addon
CREATE TABLE IF NOT EXISTS addon_messages (
    id SERIAL PRIMARY KEY,
    source VARCHAR(50) NOT NULL DEFAULT 'telegram-monitor',
    channel_username VARCHAR(100) NOT NULL,
    message_id INT NOT NULL,
    text TEXT,
    processed_text TEXT,
    links JSONB DEFAULT '[]',
    prices JSONB DEFAULT '[]',
    media JSONB DEFAULT '[]',
    has_affiliate_link BOOLEAN DEFAULT FALSE,
    has_price_info BOOLEAN DEFAULT FALSE,
    has_media BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP,
    captured_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Unique per channel + message (dedup)
CREATE UNIQUE INDEX IF NOT EXISTS idx_addon_messages_channel_msg
    ON addon_messages (channel_username, message_id);

-- Query by channel
CREATE INDEX IF NOT EXISTS idx_addon_messages_channel
    ON addon_messages (channel_username);

-- Query recent messages with affiliate links
CREATE INDEX IF NOT EXISTS idx_addon_messages_affiliate
    ON addon_messages (has_affiliate_link, created_at DESC);
