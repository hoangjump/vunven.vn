-- Migration: Device Fingerprint Support
-- Created: 2026-02-08
-- Description: Add device fingerprint columns for anti-fraud detection

-- ============================================================
-- Add fingerprint columns to url_click_logs
-- ============================================================
ALTER TABLE url_click_logs 
ADD COLUMN IF NOT EXISTS device_fingerprint VARCHAR(50),
ADD COLUMN IF NOT EXISTS fingerprint_confidence INT DEFAULT 0;

-- Index for fast fingerprint lookups
CREATE INDEX IF NOT EXISTS idx_url_click_logs_fingerprint 
ON url_click_logs(device_fingerprint) WHERE device_fingerprint IS NOT NULL;

-- ============================================================
-- Add fingerprint columns to share_deals (sharer's fingerprint)
-- ============================================================
ALTER TABLE share_deals 
ADD COLUMN IF NOT EXISTS sharer_fingerprint VARCHAR(50),
ADD COLUMN IF NOT EXISTS sharer_fp_confidence INT DEFAULT 0;

-- Index
CREATE INDEX IF NOT EXISTS idx_share_deals_sharer_fingerprint 
ON share_deals(sharer_fingerprint) WHERE sharer_fingerprint IS NOT NULL;

-- ============================================================
-- Add fingerprint columns to share_deal_conversions (buyer's click fingerprint)
-- ============================================================
ALTER TABLE share_deal_conversions 
ADD COLUMN IF NOT EXISTS click_fingerprint VARCHAR(50),
ADD COLUMN IF NOT EXISTS click_fp_confidence INT DEFAULT 0;

-- Index
CREATE INDEX IF NOT EXISTS idx_share_deal_conversions_fingerprint 
ON share_deal_conversions(click_fingerprint) WHERE click_fingerprint IS NOT NULL;

-- ============================================================
-- Add fingerprint to click_tracking (legacy tracking)
-- ============================================================
ALTER TABLE click_tracking 
ADD COLUMN IF NOT EXISTS device_fingerprint VARCHAR(50);

CREATE INDEX IF NOT EXISTS idx_click_tracking_fingerprint 
ON click_tracking(device_fingerprint) WHERE device_fingerprint IS NOT NULL;

-- ============================================================
-- Create fingerprint_logs table for analysis
-- Track fingerprint patterns over time
-- ============================================================
CREATE TABLE IF NOT EXISTS fingerprint_logs (
    id SERIAL PRIMARY KEY,
    fingerprint VARCHAR(50) NOT NULL,
    user_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    
    -- Detailed components (for analysis)
    components JSONB,
    confidence INT DEFAULT 0,
    
    -- Context
    context_type VARCHAR(20) NOT NULL,  -- 'click', 'share', 'login', 'signup'
    context_id INT,  -- Reference to related record
    
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fingerprint_logs_fingerprint ON fingerprint_logs(fingerprint);
CREATE INDEX IF NOT EXISTS idx_fingerprint_logs_user_id ON fingerprint_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_fingerprint_logs_created_at ON fingerprint_logs(created_at);

-- ============================================================
-- Add fraud flag for fingerprint match
-- ============================================================
-- Update fraud_flags enum to include SAME_FINGERPRINT
-- Note: fraud_flags is TEXT[] in share_deal_conversions, no schema change needed

-- ============================================================
-- Create function to check fingerprint fraud
-- ============================================================
CREATE OR REPLACE FUNCTION check_fingerprint_fraud(
    p_share_deal_id INT,
    p_click_fingerprint VARCHAR(50)
) RETURNS TABLE(
    is_fraud BOOLEAN,
    fraud_score INT,
    fraud_reason TEXT
) AS $$
DECLARE
    v_sharer_fingerprint VARCHAR(50);
    v_score INT := 0;
    v_reason TEXT := '';
BEGIN
    -- Get sharer's fingerprint
    SELECT sharer_fingerprint INTO v_sharer_fingerprint
    FROM share_deals
    WHERE id = p_share_deal_id;
    
    -- If both fingerprints exist and match exactly
    IF v_sharer_fingerprint IS NOT NULL 
       AND p_click_fingerprint IS NOT NULL 
       AND v_sharer_fingerprint = p_click_fingerprint THEN
        v_score := 100;
        v_reason := 'SAME_FINGERPRINT: Exact match between sharer and buyer device';
        RETURN QUERY SELECT TRUE, v_score, v_reason;
        RETURN;
    END IF;
    
    -- Check if fingerprint matches first 2 parts (partial match = same device family)
    IF v_sharer_fingerprint IS NOT NULL 
       AND p_click_fingerprint IS NOT NULL 
       AND split_part(v_sharer_fingerprint, '-', 1) = split_part(p_click_fingerprint, '-', 1)
       AND split_part(v_sharer_fingerprint, '-', 2) = split_part(p_click_fingerprint, '-', 2) THEN
        v_score := 70;
        v_reason := 'SIMILAR_FINGERPRINT: Partial match - possibly same device with minor changes';
        RETURN QUERY SELECT TRUE, v_score, v_reason;
        RETURN;
    END IF;
    
    -- No fraud detected
    RETURN QUERY SELECT FALSE, 0, ''::TEXT;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- Create view for suspicious fingerprint patterns
-- ============================================================
CREATE OR REPLACE VIEW v_suspicious_fingerprints AS
SELECT 
    fingerprint,
    COUNT(DISTINCT user_id) as user_count,
    COUNT(DISTINCT ip_address) as ip_count,
    COUNT(*) as total_logs,
    MIN(created_at) as first_seen,
    MAX(created_at) as last_seen,
    array_agg(DISTINCT context_type) as contexts
FROM fingerprint_logs
WHERE fingerprint IS NOT NULL
GROUP BY fingerprint
HAVING COUNT(DISTINCT user_id) > 1  -- Same fingerprint, multiple users = suspicious
ORDER BY user_count DESC;

COMMENT ON VIEW v_suspicious_fingerprints IS 'Fingerprints used by multiple users - potential fraud indicator';
