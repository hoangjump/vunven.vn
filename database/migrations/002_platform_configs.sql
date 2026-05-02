-- =============================================
-- DATABASE: Cashback Platform - Platform Configs
-- PostgreSQL Migration
-- =============================================

-- Bảng Platform Configurations
CREATE TABLE platform_configs (
    config_id SERIAL PRIMARY KEY,
    platform VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- API Credentials (encrypted)
    api_key TEXT,
    api_secret TEXT,
    access_token TEXT,
    refresh_token TEXT,
    
    -- Cookies (JSON format)
    cookies JSONB,
    
    -- Additional config (JSON format)
    extra_config JSONB,
    
    -- Commission rates
    commission_rate DECIMAL(5, 2) DEFAULT 0.00,
    cashback_rate DECIMAL(5, 2) DEFAULT 0.00,
    
    -- Expiry tracking
    token_expires_at TIMESTAMP,
    cookie_expires_at TIMESTAMP,
    last_verified_at TIMESTAMP,
    
    -- Verification status
    verification_status VARCHAR(20) DEFAULT 'pending',
    error_message TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX idx_platform_configs_platform ON platform_configs(platform);
CREATE INDEX idx_platform_configs_is_active ON platform_configs(is_active);
CREATE INDEX idx_platform_configs_verification_status ON platform_configs(verification_status);

-- Insert default platform configs
INSERT INTO platform_configs (platform, display_name, is_active, commission_rate, cashback_rate)
VALUES
    ('shopee', 'Shopee Vietnam', true, 10.00, 8.00),
    ('lazada', 'Lazada Vietnam', true, 8.00, 6.50),
    ('tiki', 'Tiki', true, 9.00, 7.00),
    ('tiktok', 'TikTok Shop', true, 7.50, 6.00),
    ('sendo', 'Sendo', true, 6.00, 4.50);

-- Comments
COMMENT ON TABLE platform_configs IS 'Stores platform credentials, cookies, and API configurations';
COMMENT ON COLUMN platform_configs.cookies IS 'Platform cookies stored as JSONB (SPC_EC, SPC_F, etc.)';
COMMENT ON COLUMN platform_configs.extra_config IS 'Additional platform-specific configuration';
COMMENT ON COLUMN platform_configs.verification_status IS 'Status: pending, verified, failed, expired';
