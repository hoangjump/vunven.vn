-- Lazada Affiliate Campaign Scraper

CREATE TABLE IF NOT EXISTS lazada_configs (
    id SERIAL PRIMARY KEY,
    cookie TEXT NOT NULL,
    token VARCHAR(100),
    app_key VARCHAR(20) NOT NULL DEFAULT '23868882',
    campaigns JSONB NOT NULL DEFAULT '[]',
    is_active BOOLEAN NOT NULL DEFAULT true,
    last_synced_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lazada_products (
    id SERIAL PRIMARY KEY,
    campaign_id VARCHAR(50) NOT NULL,
    activity_id VARCHAR(20) NOT NULL,
    item_id VARCHAR(50) NOT NULL,
    title TEXT NOT NULL,
    price VARCHAR(50),
    discount_percent VARCHAR(20),
    commission VARCHAR(20),
    sold_count VARCHAR(50),
    link TEXT,
    affiliate_link TEXT,
    image_url TEXT,
    raw_data JSONB,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_lazada_products_item_id ON lazada_products(item_id);
CREATE INDEX IF NOT EXISTS idx_lazada_products_campaign ON lazada_products(campaign_id);
CREATE INDEX IF NOT EXISTS idx_lazada_products_synced ON lazada_products(synced_at);
CREATE INDEX IF NOT EXISTS idx_lazada_products_commission ON lazada_products(commission);
