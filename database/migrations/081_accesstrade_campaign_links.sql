-- Migration: Create AccessTrade campaign links catalog
-- Date: 2026-04-04
-- Description: DB-backed catalog for AccessTrade campaign/store links used by web and iOS

CREATE TABLE IF NOT EXISTS accesstrade_campaign_links (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    campaign_id VARCHAR(100) NOT NULL,
    target_url TEXT NOT NULL,
    fallback_url TEXT,
    cover_image_url TEXT NOT NULL,
    cashback_label VARCHAR(100) NOT NULL,
    utm_campaign VARCHAR(100),
    utm_content VARCHAR(100),
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    show_on_web_homepage BOOLEAN NOT NULL DEFAULT false,
    show_on_ios_dashboard BOOLEAN NOT NULL DEFAULT false,
    show_on_ios_page BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_active_sort
ON accesstrade_campaign_links(is_active, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_web_homepage
ON accesstrade_campaign_links(show_on_web_homepage, is_active, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_ios_dashboard
ON accesstrade_campaign_links(show_on_ios_dashboard, is_active, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_ios_page
ON accesstrade_campaign_links(show_on_ios_page, is_active, sort_order, id);

INSERT INTO accesstrade_campaign_links (
    slug,
    name,
    campaign_id,
    target_url,
    fallback_url,
    cover_image_url,
    cashback_label,
    utm_campaign,
    utm_content,
    sort_order,
    is_active,
    show_on_web_homepage,
    show_on_ios_dashboard,
    show_on_ios_page
)
VALUES
(
    'highlands',
    'Highlands Coffee',
    '6709203674879803188',
    'https://zalo.me/s/327411629127312067/games/affiliate',
    'https://bom.so/wRToNp',
    'https://i0.wp.com/highlandsvoucher.com/wp-content/uploads/2026/02/highland-khuyen-mai.png?w=600&ssl=1',
    'Hoan 5%',
    'highlands',
    'banner',
    0,
    true,
    true,
    true,
    true
),
(
    'thecoffeehouse',
    'The Coffee House',
    '6699917486599106569',
    'https://promothecoffeeehouse.com.vn/',
    'https://shorten.asia/N6eKZrkS',
    'https://thecoffeehousevoucher.vn/wp-content/uploads/2025/09/coffee-house-voucher.jpg',
    'Hoan 4%',
    'thecoffeehouse',
    'banner',
    1,
    true,
    true,
    true,
    true
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    campaign_id = EXCLUDED.campaign_id,
    target_url = EXCLUDED.target_url,
    fallback_url = EXCLUDED.fallback_url,
    cover_image_url = EXCLUDED.cover_image_url,
    cashback_label = EXCLUDED.cashback_label,
    utm_campaign = EXCLUDED.utm_campaign,
    utm_content = EXCLUDED.utm_content,
    sort_order = EXCLUDED.sort_order,
    is_active = EXCLUDED.is_active,
    show_on_web_homepage = EXCLUDED.show_on_web_homepage,
    show_on_ios_dashboard = EXCLUDED.show_on_ios_dashboard,
    show_on_ios_page = EXCLUDED.show_on_ios_page,
    updated_at = CURRENT_TIMESTAMP;

COMMENT ON TABLE accesstrade_campaign_links IS 'Catalog of AccessTrade campaign links for web and iOS surfaces';
