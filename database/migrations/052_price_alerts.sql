-- Migration 052: Price Alerts
-- User đặt cảnh báo giá → khi giá giảm xuống target → thông báo

CREATE TABLE IF NOT EXISTS price_alerts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    product_price_history_id INTEGER REFERENCES product_price_history(id) ON DELETE SET NULL,
    platform VARCHAR(50) NOT NULL DEFAULT 'shopee',
    product_url TEXT NOT NULL,
    product_name VARCHAR(500),
    product_image TEXT,
    current_price_at_creation DECIMAL(15,2) NOT NULL DEFAULT 0,
    target_price DECIMAL(15,2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_triggered BOOLEAN NOT NULL DEFAULT false,
    triggered_price DECIMAL(15,2),
    triggered_at TIMESTAMP,
    notification_sent BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_price_alerts_user_id ON price_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_price_alerts_active ON price_alerts(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_price_alerts_product ON price_alerts(product_price_history_id);

COMMENT ON TABLE price_alerts IS 'User price drop alerts for tracked products';
COMMENT ON COLUMN price_alerts.target_price IS 'User-defined target price to trigger alert';
COMMENT ON COLUMN price_alerts.is_triggered IS 'Whether the alert has been triggered (price reached target)';
