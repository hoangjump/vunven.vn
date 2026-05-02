-- Migration: Track Click User ID
-- Created: 2026-02-08
-- Description: Add clicker_user_id to track which user clicked the link
--              This is essential for Share Deal to identify the BUYER (not the sharer)

-- ============================================================
-- Add clicker_user_id to url_click_logs
-- This tracks WHO clicked the link (if they're logged in)
-- ============================================================
ALTER TABLE url_click_logs 
ADD COLUMN IF NOT EXISTS clicker_user_id INT REFERENCES users(user_id) ON DELETE SET NULL;

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_url_click_logs_clicker_user 
ON url_click_logs(clicker_user_id) WHERE clicker_user_id IS NOT NULL;

-- ============================================================
-- Add buyer_user_id to share_deal_conversions (distinct from subId2)
-- buyer_user_id = actual buyer (from click tracking)  
-- NOT the same as sharer (who created the link)
-- ============================================================
-- Note: buyer_user_id column already exists, just need to use it correctly

-- ============================================================
-- View to help match clicks to orders for Share Deal
-- ============================================================
CREATE OR REPLACE VIEW v_share_deal_click_order_match AS
SELECT 
    sd.id as share_deal_id,
    sd.share_code,
    sd.sharer_user_id,
    sd.short_url_id,
    sd.item_id as share_deal_item_id,
    sd.shop_id as share_deal_shop_id,
    ucl.log_id as click_log_id,
    ucl.clicker_user_id as click_user_id,
    ucl.ip_address as click_ip,
    ucl.device_fingerprint as click_fingerprint,
    ucl.clicked_at as click_time,
    -- User info for the clicker
    u.referral_code as clicker_ref_code,
    u.email as clicker_email
FROM share_deals sd
LEFT JOIN url_click_logs ucl ON ucl.url_id = sd.short_url_id
LEFT JOIN users u ON u.user_id = ucl.clicker_user_id
WHERE sd.status = 'active'
  AND ucl.clicked_at > NOW() - INTERVAL '30 days'
ORDER BY ucl.clicked_at DESC;

COMMENT ON VIEW v_share_deal_click_order_match IS 
'View to match Share Deal clicks with potential orders. 
 clicker_user_id = the actual BUYER (not the sharer).
 Use click_time and clicker_user_id to match with Shopee orders.';

-- ============================================================
-- Function to find likely buyer for a Share Deal order
-- Based on click time closest to order time
-- ============================================================
CREATE OR REPLACE FUNCTION find_share_deal_buyer(
    p_short_url_id INT,
    p_order_time TIMESTAMP,
    p_time_window_hours INT DEFAULT 24
) RETURNS TABLE(
    user_id INT,
    referral_code VARCHAR,
    click_time TIMESTAMP,
    click_ip VARCHAR,
    click_fingerprint VARCHAR,
    confidence INT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ucl.clicker_user_id,
        u.referral_code,
        ucl.clicked_at,
        ucl.ip_address,
        ucl.device_fingerprint,
        -- Confidence based on time difference
        CASE 
            WHEN ucl.clicked_at > p_order_time - INTERVAL '5 minutes' 
                 AND ucl.clicked_at < p_order_time THEN 100  -- Very likely
            WHEN ucl.clicked_at > p_order_time - INTERVAL '1 hour' 
                 AND ucl.clicked_at < p_order_time THEN 80   -- Likely
            WHEN ucl.clicked_at > p_order_time - INTERVAL '24 hours' 
                 AND ucl.clicked_at < p_order_time THEN 50   -- Possible
            ELSE 20  -- Unlikely
        END::INT as confidence
    FROM url_click_logs ucl
    JOIN users u ON u.user_id = ucl.clicker_user_id
    WHERE ucl.url_id = p_short_url_id
      AND ucl.clicker_user_id IS NOT NULL
      AND ucl.clicked_at > p_order_time - (p_time_window_hours || ' hours')::INTERVAL
      AND ucl.clicked_at < p_order_time + INTERVAL '5 minutes'  -- Allow small delay
    ORDER BY ABS(EXTRACT(EPOCH FROM (ucl.clicked_at - p_order_time)))
    LIMIT 5;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION find_share_deal_buyer IS
'Find the most likely buyer for a Share Deal order based on click timing.
 Returns top 5 candidates with confidence scores.
 p_short_url_id: The shortened URL ID of the share deal
 p_order_time: When the order was placed
 p_time_window_hours: How far back to look for clicks (default 24h)';
