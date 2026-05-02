-- Migration: 006_weighted_random_cashback.sql
-- Description: Replace single cashback percentage with weighted random min/max/weight
-- Date: 2026-01-28

-- ===== Shopee Configs =====
-- Remove old column
ALTER TABLE shopee_configs DROP COLUMN IF EXISTS "platformCashbackPercentage";

-- Add weighted random cashback columns
ALTER TABLE shopee_configs ADD COLUMN IF NOT EXISTS "cashbackMinPercentage" DECIMAL(5,2) DEFAULT 40;
ALTER TABLE shopee_configs ADD COLUMN IF NOT EXISTS "cashbackMaxPercentage" DECIMAL(5,2) DEFAULT 70;
ALTER TABLE shopee_configs ADD COLUMN IF NOT EXISTS "cashbackWeightFactor" DECIMAL(3,2) DEFAULT 0.70;

-- ===== AccessTrade Configs =====
-- Remove old column
ALTER TABLE accesstrade_configs DROP COLUMN IF EXISTS "cashbackRate";

-- Add weighted random cashback columns
ALTER TABLE accesstrade_configs ADD COLUMN IF NOT EXISTS "cashbackMinPercentage" DECIMAL(5,2) DEFAULT 40;
ALTER TABLE accesstrade_configs ADD COLUMN IF NOT EXISTS "cashbackMaxPercentage" DECIMAL(5,2) DEFAULT 70;
ALTER TABLE accesstrade_configs ADD COLUMN IF NOT EXISTS "cashbackWeightFactor" DECIMAL(3,2) DEFAULT 0.70;

-- ===== Comments =====
COMMENT ON COLUMN shopee_configs."cashbackMinPercentage" IS 'Minimum cashback % to user from commission';
COMMENT ON COLUMN shopee_configs."cashbackMaxPercentage" IS 'Maximum cashback % to user from commission';
COMMENT ON COLUMN shopee_configs."cashbackWeightFactor" IS 'Weight 0-1: higher = more users get closer to min';

COMMENT ON COLUMN accesstrade_configs."cashbackMinPercentage" IS 'Minimum cashback % to user from commission';
COMMENT ON COLUMN accesstrade_configs."cashbackMaxPercentage" IS 'Maximum cashback % to user from commission';
COMMENT ON COLUMN accesstrade_configs."cashbackWeightFactor" IS 'Weight 0-1: higher = more users get closer to min';
