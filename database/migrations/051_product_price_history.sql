-- Migration 051: Product Price History
-- Lưu trữ lịch sử giá sản phẩm từ các platform (Shopee, Lazada, Tiki)
-- Dùng cho: price bot cache, price alerts, user price tracking

CREATE TABLE IF NOT EXISTS product_price_history (
    id SERIAL PRIMARY KEY,
    platform VARCHAR(50) NOT NULL DEFAULT 'shopee',
    shop_id BIGINT,
    item_id BIGINT,
    product_name VARCHAR(500),
    product_url TEXT,
    product_image TEXT,
    current_price DECIMAL(15,2) NOT NULL DEFAULT 0,
    original_price DECIMAL(15,2),
    lowest_price DECIMAL(15,2),
    highest_price DECIMAL(15,2),
    price_data JSONB DEFAULT '[]',
    shop_location VARCHAR(100),
    rating DECIMAL(3,2),
    sold INTEGER DEFAULT 0,
    lookup_count INTEGER DEFAULT 1,
    last_checked_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(platform, shop_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_price_history_platform_item ON product_price_history(platform, shop_id, item_id);
CREATE INDEX IF NOT EXISTS idx_price_history_product_url ON product_price_history(product_url);
CREATE INDEX IF NOT EXISTS idx_price_history_last_checked ON product_price_history(last_checked_at);
CREATE INDEX IF NOT EXISTS idx_price_history_lookup_count ON product_price_history(lookup_count DESC);

COMMENT ON TABLE product_price_history IS 'Cached product price history from external APIs';
COMMENT ON COLUMN product_price_history.price_data IS 'JSON array of {ts: timestamp, price: number} snapshots';
COMMENT ON COLUMN product_price_history.lookup_count IS 'Number of times this product was queried';
