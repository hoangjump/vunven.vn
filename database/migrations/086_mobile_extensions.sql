CREATE TABLE IF NOT EXISTS mobile_extensions (
  id SERIAL PRIMARY KEY,
  module_key VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(150) NOT NULL,
  placement VARCHAR(100) NOT NULL,
  render_type VARCHAR(50) NOT NULL,
  icon VARCHAR(100),
  title VARCHAR(150),
  subtitle TEXT,
  description TEXT,
  action_type VARCHAR(50) NOT NULL,
  action_value TEXT,
  supported_platforms JSONB NOT NULL DEFAULT '["ios"]'::jsonb,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  start_at TIMESTAMP NULL,
  end_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mobile_extensions_module_key
  ON mobile_extensions(module_key);

CREATE INDEX IF NOT EXISTS idx_mobile_extensions_placement
  ON mobile_extensions(placement);

CREATE INDEX IF NOT EXISTS idx_mobile_extensions_is_active
  ON mobile_extensions(is_active);

INSERT INTO mobile_extensions (
  module_key,
  display_name,
  placement,
  render_type,
  icon,
  title,
  subtitle,
  description,
  action_type,
  action_value,
  supported_platforms,
  config_json,
  is_active,
  sort_order
)
SELECT
  'facebook_offer',
  'Facebook Offer',
  'home.shortcuts',
  'shortcut_item',
  'facebook_offer',
  'Facebook 22%',
  'Tạo link hoàn tiền để dán vào bài viết Facebook mẫu',
  'Mở rộng native cho tính năng tạo link Facebook',
  'native_module',
  'facebook_offer',
  '["ios"]'::jsonb,
  '{
    "trackingSource": "VunVenFacebook",
    "facebookPostUrl": "https://www.facebook.com/share/p/187cEUCxJL/",
    "supportText": "Hỗ trợ link sản phẩm, shop, deal, voucher từ Shopee",
    "trackingNote": "Link chỉ tracking nguồn VunVenFacebook, không tracking user cụ thể.",
    "steps": [
      "Dán link Shopee vào ô nhập",
      "Nhấn Tạo Link để lấy link hoàn tiền",
      "Mở bài viết Facebook mẫu và dán link vừa tạo"
    ],
    "generator": {
      "title": "Tạo Link Shopee cho Facebook",
      "subtitle": "Tạo link hoàn tiền và dán vào bài viết Facebook mẫu",
      "inputLabel": "Link Shopee gốc",
      "inputPlaceholder": "https://shopee.vn/product/...",
      "submitLabel": "Tạo Link",
      "loadingLabel": "Đang tạo...",
      "successTitle": "Link đã tạo thành công",
      "copyLabel": "Copy",
      "copiedLabel": "Đã copy!",
      "openFacebookCtaTitle": "Đăng lên Facebook ngay",
      "openFacebookCtaSubtitle": "Mở bài viết mẫu để comment link",
      "articleCtaTitle": "Bấm vào đây để mở bài viết",
      "articleCtaSubtitle": "Dán link ngay dưới bài viết này để nhận voucher MXH"
    }
  }'::jsonb,
  TRUE,
  10
WHERE NOT EXISTS (
  SELECT 1 FROM mobile_extensions WHERE module_key = 'facebook_offer'
);
