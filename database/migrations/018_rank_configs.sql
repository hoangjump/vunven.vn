-- =============================================
-- Migration: Rank Configs Table
-- Description: Lưu cấu hình rank và weighted random cashback
-- =============================================

-- Create rank_configs table
CREATE TABLE IF NOT EXISTS rank_configs (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    name_vi VARCHAR(100) NOT NULL,
    min_orders INT DEFAULT 0,
    
    -- Cashback Range
    cashback_min_percent DECIMAL(5, 2) DEFAULT 18.00,
    cashback_max_percent DECIMAL(5, 2) DEFAULT 28.00,
    
    -- Weighted Range (phổ biến hơn)
    cashback_weight_low DECIMAL(5, 2) DEFAULT 18.00,
    cashback_weight_high DECIMAL(5, 2) DEFAULT 23.00,
    weight_factor DECIMAL(3, 2) DEFAULT 0.70,
    
    -- Display
    badge_color VARCHAR(20) DEFAULT '#A0522D',
    badge_icon VARCHAR(10) DEFAULT '🟤',
    
    -- Statistics
    avg_cashback DECIMAL(5, 2) DEFAULT 20.00,
    company_retention DECIMAL(5, 2) DEFAULT 80.00,
    cashback_bonus DECIMAL(5, 2) DEFAULT 0.00,
    
    -- Flags
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_rank_configs_code ON rank_configs(code);
CREATE INDEX IF NOT EXISTS idx_rank_configs_min_orders ON rank_configs(min_orders);

-- Insert default rank configs
INSERT INTO rank_configs (code, name, name_vi, min_orders, 
    cashback_min_percent, cashback_max_percent, 
    cashback_weight_low, cashback_weight_high, weight_factor,
    badge_color, badge_icon, avg_cashback, company_retention, cashback_bonus, sort_order)
VALUES 
    ('trainee', 'Trainee', 'Tập Sự', 0, 
     18.00, 28.00, 18.00, 23.00, 0.70,
     '#A0522D', '🟤', 20.00, 80.00, 0.00, 1),
    
    ('expert', 'Expert', 'Cao Thủ', 5, 
     20.00, 30.00, 20.00, 25.00, 0.70,
     '#22C55E', '🟢', 22.00, 78.00, 2.00, 2),
    
    ('elite', 'Elite', 'Tinh Anh', 20, 
     22.00, 32.00, 23.00, 27.00, 0.70,
     '#3B82F6', '🔵', 25.00, 75.00, 4.00, 3),
    
    ('champion', 'Champion', 'Quán Quân', 50, 
     25.00, 35.00, 25.00, 30.00, 0.70,
     '#8B5CF6', '🟣', 27.00, 73.00, 7.00, 4),
    
    ('master', 'Master', 'Bậc Thầy', 100, 
     28.00, 38.00, 28.00, 33.00, 0.70,
     '#EAB308', '🟡', 30.00, 70.00, 10.00, 5)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    name_vi = EXCLUDED.name_vi,
    min_orders = EXCLUDED.min_orders,
    cashback_min_percent = EXCLUDED.cashback_min_percent,
    cashback_max_percent = EXCLUDED.cashback_max_percent,
    cashback_weight_low = EXCLUDED.cashback_weight_low,
    cashback_weight_high = EXCLUDED.cashback_weight_high,
    weight_factor = EXCLUDED.weight_factor,
    badge_color = EXCLUDED.badge_color,
    badge_icon = EXCLUDED.badge_icon,
    avg_cashback = EXCLUDED.avg_cashback,
    company_retention = EXCLUDED.company_retention,
    cashback_bonus = EXCLUDED.cashback_bonus,
    sort_order = EXCLUDED.sort_order,
    updated_at = NOW();

-- Create function to update timestamp
CREATE OR REPLACE FUNCTION update_rank_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_rank_configs_updated_at ON rank_configs;
CREATE TRIGGER trigger_rank_configs_updated_at
    BEFORE UPDATE ON rank_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_rank_configs_updated_at();
