-- Migration: 012_user_ranks.sql
-- Description: Add user ranking system with weighted cashback distribution
-- Date: 2026-02-01

-- ===== Create user_ranks table for rank configuration =====
CREATE TABLE IF NOT EXISTS user_ranks (
    rank_id SERIAL PRIMARY KEY,
    rank_code VARCHAR(20) UNIQUE NOT NULL,
    rank_name VARCHAR(50) NOT NULL,
    rank_name_vi VARCHAR(50) NOT NULL,
    min_orders INT NOT NULL DEFAULT 0,
    cashback_min_percent DECIMAL(5,2) NOT NULL,
    cashback_max_percent DECIMAL(5,2) NOT NULL,
    cashback_weight_low DECIMAL(5,2) NOT NULL,  -- Lower bound of weighted range
    cashback_weight_high DECIMAL(5,2) NOT NULL, -- Upper bound of weighted range  
    weight_factor DECIMAL(3,2) NOT NULL DEFAULT 0.70, -- How much to favor the weighted range
    badge_color VARCHAR(20) NOT NULL,
    badge_icon VARCHAR(50),
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== Insert rank configurations =====
INSERT INTO user_ranks (rank_code, rank_name, rank_name_vi, min_orders, cashback_min_percent, cashback_max_percent, cashback_weight_low, cashback_weight_high, weight_factor, badge_color, badge_icon, display_order) VALUES
('trainee', 'Trainee', 'Tập Sự', 0, 18.00, 28.00, 18.00, 23.00, 0.70, '#A0522D', '🟤', 1),
('expert', 'Expert', 'Cao Thủ', 5, 20.00, 30.00, 20.00, 25.00, 0.70, '#22C55E', '🟢', 2),
('elite', 'Elite', 'Tinh Anh', 20, 22.00, 32.00, 23.00, 27.00, 0.70, '#3B82F6', '🔵', 3),
('champion', 'Champion', 'Quán Quân', 50, 25.00, 35.00, 25.00, 30.00, 0.70, '#8B5CF6', '🟣', 4),
('master', 'Master', 'Bậc Thầy', 100, 28.00, 38.00, 28.00, 33.00, 0.70, '#EAB308', '🟡', 5)
ON CONFLICT (rank_code) DO UPDATE SET
    rank_name = EXCLUDED.rank_name,
    rank_name_vi = EXCLUDED.rank_name_vi,
    min_orders = EXCLUDED.min_orders,
    cashback_min_percent = EXCLUDED.cashback_min_percent,
    cashback_max_percent = EXCLUDED.cashback_max_percent,
    cashback_weight_low = EXCLUDED.cashback_weight_low,
    cashback_weight_high = EXCLUDED.cashback_weight_high,
    weight_factor = EXCLUDED.weight_factor,
    badge_color = EXCLUDED.badge_color,
    badge_icon = EXCLUDED.badge_icon,
    display_order = EXCLUDED.display_order,
    updated_at = CURRENT_TIMESTAMP;

-- ===== Add rank columns to users table =====
ALTER TABLE users ADD COLUMN IF NOT EXISTS rank_code VARCHAR(20) DEFAULT 'trainee';
ALTER TABLE users ADD COLUMN IF NOT EXISTS total_orders INT DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS total_cashback_earned DECIMAL(12,2) DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rank_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- ===== Add foreign key constraint =====
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_users_rank'
    ) THEN
        ALTER TABLE users ADD CONSTRAINT fk_users_rank 
        FOREIGN KEY (rank_code) REFERENCES user_ranks(rank_code);
    END IF;
END $$;

-- ===== Create index for faster rank queries =====
CREATE INDEX IF NOT EXISTS idx_users_rank_code ON users(rank_code);
CREATE INDEX IF NOT EXISTS idx_users_total_orders ON users(total_orders);

-- ===== Create function to calculate weighted random cashback =====
CREATE OR REPLACE FUNCTION calculate_weighted_cashback_percent(
    p_min_percent DECIMAL,
    p_max_percent DECIMAL,
    p_weight_low DECIMAL,
    p_weight_high DECIMAL,
    p_weight_factor DECIMAL
) RETURNS DECIMAL AS $$
DECLARE
    v_random DECIMAL;
    v_result DECIMAL;
BEGIN
    v_random := random();
    
    -- weight_factor probability: use weighted range
    -- (1 - weight_factor) probability: use full range
    IF v_random < p_weight_factor THEN
        -- Weighted range (more likely)
        v_result := p_weight_low + (random() * (p_weight_high - p_weight_low));
    ELSE
        -- Full range (less likely, but can get higher values)
        v_result := p_min_percent + (random() * (p_max_percent - p_min_percent));
    END IF;
    
    RETURN ROUND(v_result, 2);
END;
$$ LANGUAGE plpgsql;

-- ===== Create function to get user rank based on orders =====
CREATE OR REPLACE FUNCTION get_user_rank(p_total_orders INT) 
RETURNS VARCHAR AS $$
DECLARE
    v_rank_code VARCHAR;
BEGIN
    SELECT rank_code INTO v_rank_code
    FROM user_ranks
    WHERE min_orders <= p_total_orders AND is_active = TRUE
    ORDER BY min_orders DESC
    LIMIT 1;
    
    RETURN COALESCE(v_rank_code, 'trainee');
END;
$$ LANGUAGE plpgsql;

-- ===== Create function to update user rank =====
CREATE OR REPLACE FUNCTION update_user_rank(p_user_id INT) 
RETURNS VARCHAR AS $$
DECLARE
    v_total_orders INT;
    v_new_rank VARCHAR;
    v_old_rank VARCHAR;
BEGIN
    -- Get current rank
    SELECT rank_code INTO v_old_rank FROM users WHERE user_id = p_user_id;
    
    -- Count confirmed/approved/paid orders
    SELECT COUNT(*) INTO v_total_orders
    FROM cashback_transactions
    WHERE user_id = p_user_id 
    AND status IN ('confirmed', 'approved', 'paid');
    
    -- Get new rank based on orders
    v_new_rank := get_user_rank(v_total_orders);
    
    -- Update user if rank changed
    IF v_new_rank != COALESCE(v_old_rank, 'trainee') THEN
        UPDATE users 
        SET rank_code = v_new_rank, 
            total_orders = v_total_orders,
            rank_updated_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = p_user_id;
    ELSE
        -- Just update order count
        UPDATE users 
        SET total_orders = v_total_orders,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = p_user_id;
    END IF;
    
    RETURN v_new_rank;
END;
$$ LANGUAGE plpgsql;

-- ===== Create trigger to auto-update rank when transaction status changes =====
CREATE OR REPLACE FUNCTION trigger_update_user_rank()
RETURNS TRIGGER AS $$
BEGIN
    -- Only trigger on status change to confirmed/approved/paid
    IF NEW.status IN ('confirmed', 'approved', 'paid') AND 
       (OLD.status IS NULL OR OLD.status NOT IN ('confirmed', 'approved', 'paid')) THEN
        PERFORM update_user_rank(NEW.user_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_user_rank ON cashback_transactions;
CREATE TRIGGER trg_update_user_rank
    AFTER INSERT OR UPDATE ON cashback_transactions
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_user_rank();

-- ===== Update existing users with their current rank =====
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT user_id FROM users LOOP
        PERFORM update_user_rank(r.user_id);
    END LOOP;
END $$;

-- ===== Comments =====
COMMENT ON TABLE user_ranks IS 'User rank configuration with weighted cashback distribution';
COMMENT ON COLUMN user_ranks.cashback_weight_low IS 'Lower bound of the preferred cashback range';
COMMENT ON COLUMN user_ranks.cashback_weight_high IS 'Upper bound of the preferred cashback range';
COMMENT ON COLUMN user_ranks.weight_factor IS 'Probability (0-1) of using weighted range vs full range';
COMMENT ON COLUMN users.rank_code IS 'Current user rank: trainee, expert, elite, champion, master';
COMMENT ON COLUMN users.total_orders IS 'Total confirmed/approved/paid orders count';
