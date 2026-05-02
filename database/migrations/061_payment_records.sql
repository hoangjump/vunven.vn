-- ============================================
-- Migration: Payment Records (PayOS Integration)
-- ============================================
-- Description: Track payment transactions via PayOS
-- Created: 2025-03-15
-- ============================================

-- Payment Records Table
CREATE TABLE IF NOT EXISTS payment_records (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    order_code VARCHAR(50) UNIQUE NOT NULL,
    amount BIGINT NOT NULL, -- Amount in VND (smallest unit: VND)
    description VARCHAR(500),
    payment_status VARCHAR(50) DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'CANCELLED', 'FAILED')),
    transaction_code VARCHAR(100), -- Transaction code from PayOS
    payos_data JSONB DEFAULT '{}',
    cancel_url VARCHAR(500),
    return_url VARCHAR(500),
    checkout_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP,
    cancelled_at TIMESTAMP,
    payment_type VARCHAR(50) DEFAULT 'NAP_TIEN' CHECK (payment_type IN ('NAP_TIEN', 'MUA_XU', 'DICH_VU')),
    reference_id INT,
    reference_type VARCHAR(50)
);

-- Indexes for performance
CREATE INDEX idx_payment_records_user_id ON payment_records(user_id, created_at DESC);
CREATE INDEX idx_payment_records_order_code ON payment_records(order_code);
CREATE INDEX idx_payment_records_status ON payment_records(payment_status, created_at DESC);
CREATE INDEX idx_payment_records_payment_type ON payment_records(payment_type);

-- Comment
COMMENT ON TABLE payment_records IS 'Lưu lịch sử giao dịch thanh toán qua PayOS';
COMMENT ON COLUMN payment_records.amount IS 'Số tiền thanh toán (VNĐ)';
COMMENT ON COLUMN payment_records.payment_status IS 'Trạng thái: PENDING, PAID, CANCELLED, FAILED';
COMMENT ON COLUMN payment_records.payment_type IS 'Loại thanh toán: NAP_TIEN, MUA_XU, DICH_VU';
