-- Migration: Add category metadata for AccessTrade campaign sections
-- Date: 2026-04-05
-- Description: Supports grouped iOS sections like fashion, food, travel

ALTER TABLE accesstrade_campaign_links
  ADD COLUMN IF NOT EXISTS category_slug VARCHAR(100) NOT NULL DEFAULT 'uncategorized',
  ADD COLUMN IF NOT EXISTS category_name VARCHAR(255) NOT NULL DEFAULT 'Khac',
  ADD COLUMN IF NOT EXISTS category_emoji VARCHAR(50),
  ADD COLUMN IF NOT EXISTS category_sort_order INT NOT NULL DEFAULT 999;

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_category_sort
ON accesstrade_campaign_links(category_sort_order, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_ios_page_category_sort
ON accesstrade_campaign_links(show_on_ios_page, is_active, category_sort_order, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_ios_dashboard_category_sort
ON accesstrade_campaign_links(show_on_ios_dashboard, is_active, category_sort_order, sort_order, id);

UPDATE accesstrade_campaign_links
SET
  category_slug = 'food-drink',
  category_name = 'An uong',
  category_emoji = '🍰',
  category_sort_order = 2
WHERE slug IN ('highlands', 'thecoffeehouse');
