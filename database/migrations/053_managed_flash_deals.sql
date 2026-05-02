-- Migration 053: Managed Flash Deals
-- Admin tạo flash deal riêng (ngoài Piggi proxy) với thời gian, merchant, cashback rate

CREATE TABLE IF NOT EXISTS managed_flash_deals (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    merchant_id INTEGER REFERENCES merchants(merchant_id) ON DELETE SET NULL,
    merchant_name VARCHAR(255),
    product_url TEXT,
    image_url TEXT,
    original_price DECIMAL(15,2),
    deal_price DECIMAL(15,2) NOT NULL,
    discount_percent INTEGER DEFAULT 0,
    cashback_rate DECIMAL(5,2) DEFAULT 0,
    cashback_extra TEXT,
    stock INTEGER DEFAULT 0,
    sold INTEGER DEFAULT 0,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    priority INTEGER DEFAULT 0,
    deal_type VARCHAR(50) DEFAULT 'flash_sale',
    platform VARCHAR(50) DEFAULT 'shopee',
    created_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_managed_flash_deals_active ON managed_flash_deals(is_active, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_managed_flash_deals_featured ON managed_flash_deals(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_managed_flash_deals_time ON managed_flash_deals(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_managed_flash_deals_merchant ON managed_flash_deals(merchant_id);

COMMENT ON TABLE managed_flash_deals IS 'Admin-managed flash deals (separate from Piggi proxy)';
COMMENT ON COLUMN managed_flash_deals.deal_type IS 'flash_sale | daily_deal | exclusive | clearance';
COMMENT ON COLUMN managed_flash_deals.cashback_extra IS 'Display text for extra cashback info';
COMMENT ON COLUMN managed_flash_deals.priority IS 'Higher = shown first';
