-- Migration: 013_referral_commission_percent.sql
-- Description: Change referral system from fixed bonus to percentage-based commission
-- Date: 2026-02-01

-- ===== Update referral_earnings table =====
-- Add transaction_id to link with cashback transaction
ALTER TABLE referral_earnings 
ADD COLUMN IF NOT EXISTS transaction_id INT REFERENCES cashback_transactions(transaction_id);

-- Add source_cashback_amount to track the original cashback amount
ALTER TABLE referral_earnings 
ADD COLUMN IF NOT EXISTS source_cashback_amount DECIMAL(10,2);

-- Add commission_rate to track the % used for this earning
ALTER TABLE referral_earnings 
ADD COLUMN IF NOT EXISTS commission_rate DECIMAL(5,2) DEFAULT 5.00;

-- Create index on transaction_id
CREATE INDEX IF NOT EXISTS idx_referral_transaction ON referral_earnings(transaction_id);

-- ===== Comments =====
COMMENT ON COLUMN referral_earnings.transaction_id IS 'Reference to the cashback transaction that generated this referral earning';
COMMENT ON COLUMN referral_earnings.source_cashback_amount IS 'The cashback amount received by referred user that this earning is based on';
COMMENT ON COLUMN referral_earnings.commission_rate IS 'The commission rate (%) applied to source_cashback_amount';
