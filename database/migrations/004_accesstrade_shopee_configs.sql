-- Migration: Create AccessTrade and Shopee configs tables
-- Date: 2026-01-28
-- Description: Add affiliate platform configuration tables

-- ===== AccessTrade Configs =====
CREATE TABLE IF NOT EXISTS accesstrade_configs (
    id SERIAL PRIMARY KEY,
    region VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    
    -- API Credentials (base64 encoded)
    access_key VARCHAR(255),
    secret_key VARCHAR(255),
    publisher_id VARCHAR(100),
    website_id VARCHAR(100),
    
    -- Sub-affiliate tracking labels
    sub_id1_label VARCHAR(100),
    sub_id2_label VARCHAR(100),
    sub_id3_label VARCHAR(100),
    
    -- Commission Rates
    default_commission_rate DECIMAL(5,2) DEFAULT 0,
    cashback_rate DECIMAL(5,2) DEFAULT 0,
    
    -- Merchant-specific rates (JSONB)
    merchant_rates JSONB,
    
    -- API Settings
    api_base_url VARCHAR(255) DEFAULT 'https://api.accesstrade.vn',
    dashboard_url VARCHAR(255) DEFAULT 'https://pub.accesstrade.vn',
    
    -- Sync Settings
    auto_sync_enabled BOOLEAN DEFAULT false,
    sync_interval_minutes INT DEFAULT 60,
    last_sync_at TIMESTAMP,
    last_sync_status VARCHAR(50),
    last_sync_error TEXT,
    last_sync_count INT DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    verification_status VARCHAR(50) DEFAULT 'pending',
    verified_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== Shopee Configs =====
CREATE TABLE IF NOT EXISTS shopee_configs (
    id SERIAL PRIMARY KEY,
    region VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    
    -- Integration Method: 'cookie' or 'oauth'
    integration_method VARCHAR(50) DEFAULT 'cookie',
    
    -- Cookie method credentials (base64 encoded)
    cookies TEXT,
    
    -- OAuth method credentials (base64 encoded)
    app_id VARCHAR(255),
    app_secret VARCHAR(255),
    access_token TEXT,
    refresh_token TEXT,
    token_expires_at TIMESTAMP,
    
    -- Affiliate ID
    affiliate_id VARCHAR(255),
    
    -- Cashback Rate (commission is fetched from Shopee API)
    platform_cashback_percentage DECIMAL(5,2) DEFAULT 80,
    
    -- Category-specific rates (JSONB)
    category_rates JSONB,
    
    -- API Settings
    api_base_url VARCHAR(255) DEFAULT 'https://partner.shopeemobile.com',
    
    -- Sync Settings
    auto_sync_enabled BOOLEAN DEFAULT false,
    sync_interval_minutes INT DEFAULT 30,
    last_sync_at TIMESTAMP,
    last_sync_status VARCHAR(50),
    last_sync_error TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    verification_status VARCHAR(50) DEFAULT 'pending',
    verified_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== Shopee Orders =====
CREATE TABLE IF NOT EXISTS shopee_orders (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id),
    region VARCHAR(50) NOT NULL,
    
    -- Shopee Order Info
    shopee_order_id VARCHAR(255) UNIQUE NOT NULL,
    item_id VARCHAR(255),
    item_name VARCHAR(500),
    shop_id VARCHAR(255),
    shop_name VARCHAR(255),
    
    -- Amounts
    order_amount DECIMAL(15,2) DEFAULT 0,
    commission_rate DECIMAL(5,2) DEFAULT 0,
    estimated_commission DECIMAL(15,2) DEFAULT 0,
    final_commission DECIMAL(15,2) DEFAULT 0,
    cashback_amount DECIMAL(15,2) DEFAULT 0,
    
    -- Status
    shopee_status VARCHAR(50) DEFAULT 'pending',
    internal_status VARCHAR(50) DEFAULT 'pending',
    
    -- Timestamps
    order_time TIMESTAMP,
    confirmed_time TIMESTAMP,
    settled_time TIMESTAMP,
    
    -- Tracking
    click_id VARCHAR(255),
    sub_id VARCHAR(255),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== AccessTrade Conversions =====
CREATE TABLE IF NOT EXISTS accesstrade_conversions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id),
    region VARCHAR(50) NOT NULL,
    
    -- AccessTrade Conversion Info
    conversion_id VARCHAR(255) UNIQUE NOT NULL,
    merchant_id VARCHAR(255),
    merchant_name VARCHAR(255),
    transaction_id VARCHAR(255),
    
    -- Amounts
    sale_amount DECIMAL(15,2) DEFAULT 0,
    commission_rate DECIMAL(5,2) DEFAULT 0,
    commission DECIMAL(15,2) DEFAULT 0,
    cashback_amount DECIMAL(15,2) DEFAULT 0,
    
    -- Status
    accesstrade_status VARCHAR(50) DEFAULT 'pending',
    internal_status VARCHAR(50) DEFAULT 'pending',
    
    -- Timestamps
    transaction_time TIMESTAMP,
    approved_time TIMESTAMP,
    rejected_time TIMESTAMP,
    
    -- Tracking
    click_id VARCHAR(255),
    sub_id1 VARCHAR(255),
    sub_id2 VARCHAR(255),
    sub_id3 VARCHAR(255),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_accesstrade_configs_region ON accesstrade_configs(region);
CREATE INDEX IF NOT EXISTS idx_shopee_configs_region ON shopee_configs(region);
CREATE INDEX IF NOT EXISTS idx_shopee_orders_user_id ON shopee_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_shopee_orders_region ON shopee_orders(region);
CREATE INDEX IF NOT EXISTS idx_shopee_orders_status ON shopee_orders(shopee_status);
CREATE INDEX IF NOT EXISTS idx_accesstrade_conversions_user_id ON accesstrade_conversions(user_id);
CREATE INDEX IF NOT EXISTS idx_accesstrade_conversions_region ON accesstrade_conversions(region);
CREATE INDEX IF NOT EXISTS idx_accesstrade_conversions_status ON accesstrade_conversions(accesstrade_status);

-- Comments
COMMENT ON TABLE accesstrade_configs IS 'AccessTrade affiliate platform configurations';
COMMENT ON TABLE shopee_configs IS 'Shopee affiliate platform configurations';
COMMENT ON TABLE shopee_orders IS 'Orders tracked from Shopee affiliate';
COMMENT ON TABLE accesstrade_conversions IS 'Conversions tracked from AccessTrade affiliate';
