CREATE TABLE IF NOT EXISTS accesstrade_order_products (
  id SERIAL PRIMARY KEY,
  region VARCHAR(50) NOT NULL,
  order_id VARCHAR(100) NOT NULL,
  merchant VARCHAR(100) NOT NULL,
  product_line_id VARCHAR(255) NOT NULL,
  campaign_id VARCHAR(100),
  goods_id VARCHAR(255),
  result_id VARCHAR(100),
  seq_no VARCHAR(100),
  vn_click_id VARCHAR(255),
  billing_approved DECIMAL(15, 2) NOT NULL DEFAULT 0,
  billing_pending DECIMAL(15, 2) NOT NULL DEFAULT 0,
  billing_reject DECIMAL(15, 2) NOT NULL DEFAULT 0,
  commission_approved DECIMAL(15, 2) NOT NULL DEFAULT 0,
  commission_pending DECIMAL(15, 2) NOT NULL DEFAULT 0,
  commission_reject DECIMAL(15, 2) NOT NULL DEFAULT 0,
  quantity_approved INTEGER NOT NULL DEFAULT 0,
  quantity_pending INTEGER NOT NULL DEFAULT 0,
  quantity_reject INTEGER NOT NULL DEFAULT 0,
  product_price DECIMAL(15, 2) NOT NULL DEFAULT 0,
  product_quantity INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  reason_rejected TEXT,
  click_time TIMESTAMP,
  sales_time TIMESTAMP,
  confirmed_time TIMESTAMP,
  utm_source VARCHAR(255),
  utm_campaign VARCHAR(255),
  utm_tool VARCHAR(100),
  raw_data JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_accesstrade_order_products_line UNIQUE (region, order_id, merchant, product_line_id)
);

CREATE INDEX IF NOT EXISTS idx_accesstrade_order_products_order
  ON accesstrade_order_products(region, order_id, merchant);

CREATE INDEX IF NOT EXISTS idx_accesstrade_order_products_status
  ON accesstrade_order_products(region, status);

CREATE INDEX IF NOT EXISTS idx_accesstrade_order_products_confirmed_time
  ON accesstrade_order_products(confirmed_time);
