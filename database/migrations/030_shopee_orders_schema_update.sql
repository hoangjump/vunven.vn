-- =============================================
-- Migration 030: Shopee Orders Schema Update
-- Đồng bộ DB schema với ShopeeOrder entity
-- =============================================

-- Rename shopee_order_id → order_id để khớp với entity
-- (entity: orderId → TypeORM snake_case: order_id)
-- Nhưng DB hiện tại dùng shopee_order_id → cần giữ lại và tạo alias
-- QUAN TRỌNG: Không rename vì có thể break existing queries
-- Thay vào đó, thêm cột mới nếu thiếu

-- ===== Cột mới cần thêm =====

-- order_sn: Mã đơn hàng Shopee (VD: 260202KBCV2QCM)
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS order_sn VARCHAR(100);
CREATE INDEX IF NOT EXISTS idx_shopee_orders_order_sn ON shopee_orders(order_sn);

-- tracking_id: Click tracking ID
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS tracking_id VARCHAR(100);
CREATE INDEX IF NOT EXISTS idx_shopee_orders_tracking_id ON shopee_orders(tracking_id);

-- quantity: Số lượng sản phẩm
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS quantity INT DEFAULT 1;

-- item_price: Giá sản phẩm (VND)
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS item_price DECIMAL(15,2) DEFAULT 0;

-- currency: Loại tiền
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'VND';

-- actual_commission: Commission thực tế từ Shopee
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS actual_commission DECIMAL(15,2) DEFAULT 0;

-- cashback_rate: % cashback cho user (weighted random theo rank)
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS cashback_rate DECIMAL(5,2) DEFAULT 0;

-- completed_time: Thời gian hoàn thành đơn
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS completed_time TIMESTAMP;

-- approved_time: Thời gian approved commission
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS approved_time TIMESTAMP;

-- category_id: Category level 1 từ Shopee
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS category_id VARCHAR(100);

-- category_name: Tên category level 1
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS category_name VARCHAR(255);

-- transaction_id: Link đến cashback_transactions
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS transaction_id INT REFERENCES cashback_transactions(transaction_id);

-- raw_data: Data gốc từ Shopee API (JSONB)
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS raw_data JSONB;

-- synced_at: Lần cuối sync từ Shopee
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS synced_at TIMESTAMP;

-- ===== Fix column name mapping =====
-- Entity dùng orderId → TypeORM tạo cột order_id
-- Nhưng DB có shopee_order_id. Cần đổi tên cho khớp
-- CẢNH BÁO: Chỉ chạy nếu chưa có cột order_id

DO $$
BEGIN
  -- Nếu chưa có cột order_id, rename shopee_order_id → order_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'shopee_orders' AND column_name = 'order_id'
  ) THEN
    ALTER TABLE shopee_orders RENAME COLUMN shopee_order_id TO order_id;
    -- Cần re-create unique constraint
    ALTER TABLE shopee_orders DROP CONSTRAINT IF EXISTS shopee_orders_shopee_order_id_key;
    ALTER TABLE shopee_orders ADD CONSTRAINT shopee_orders_order_id_key UNIQUE (order_id);
  END IF;
  
  -- Rename final_commission → chỉ là alias, entity không dùng
  -- Entity dùng actualCommission. Giữ final_commission cho backward compat
  
  -- Rename confirmed_time nếu entity ko dùng (entity dùng completedTime, approvedTime)
  -- confirmed_time và settled_time giữ nguyên cho backward compat
END $$;

-- ===== Comments =====
COMMENT ON COLUMN shopee_orders.order_sn IS 'Shopee Order Serial Number (VD: 260202KBCV2QCM)';
COMMENT ON COLUMN shopee_orders.tracking_id IS 'Click tracking ID';
COMMENT ON COLUMN shopee_orders.cashback_rate IS 'Phần trăm cashback cho user (weighted random theo rank)';
COMMENT ON COLUMN shopee_orders.raw_data IS 'Raw data từ Shopee Affiliate API response';
COMMENT ON COLUMN shopee_orders.synced_at IS 'Lần cuối sync từ Shopee API';
