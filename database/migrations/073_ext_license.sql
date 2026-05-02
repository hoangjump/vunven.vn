-- 073: Partner Extension License System
-- Tables: partner_extension_plans, partner_license_keys, partner_extension_logs

-- ============================================
-- 1. Extension Plans
-- ============================================
CREATE TABLE IF NOT EXISTS partner_extension_plans (
    id            SERIAL PRIMARY KEY,
    code          VARCHAR(20) UNIQUE NOT NULL,
    display_name  VARCHAR(100) NOT NULL,
    price_monthly BIGINT NOT NULL DEFAULT 0,
    price_yearly  BIGINT NOT NULL DEFAULT 0,
    duration_days INT NOT NULL DEFAULT 30,
    features      JSONB NOT NULL DEFAULT '{}',
    is_active     BOOLEAN DEFAULT true,
    sort_order    INT DEFAULT 0,
    created_at    TIMESTAMPTZ DEFAULT NOW(),
    updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Seed plans
INSERT INTO partner_extension_plans (code, display_name, price_monthly, price_yearly, duration_days, features, sort_order) VALUES
('free',       'Free',       0,       0,       36500, '{"maxKeywords":1,"maxSPPerKW":50,"bulkCrawl":false,"export":false,"analytics":false,"dailySearches":5}', 0),
('starter',    'Starter',    99000,   950000,  30,    '{"maxKeywords":5,"maxSPPerKW":200,"bulkCrawl":true,"export":true,"analytics":false,"dailySearches":30}', 1),
('pro',        'Pro',        199000,  1900000, 30,    '{"maxKeywords":20,"maxSPPerKW":1000,"bulkCrawl":true,"export":true,"analytics":true,"dailySearches":100}', 2),
('enterprise', 'Enterprise', 499000,  4800000, 30,    '{"maxKeywords":-1,"maxSPPerKW":-1,"bulkCrawl":true,"export":true,"analytics":true,"dailySearches":-1}', 3)
ON CONFLICT (code) DO NOTHING;

-- ============================================
-- 2. License Keys
-- ============================================
CREATE TABLE IF NOT EXISTS partner_license_keys (
    id              SERIAL PRIMARY KEY,
    license_key     VARCHAR(20) UNIQUE NOT NULL,
    user_id         INT REFERENCES users(user_id),
    plan_id         INT NOT NULL REFERENCES partner_extension_plans(id),
    billing_cycle   VARCHAR(10) DEFAULT 'monthly',
    status          VARCHAR(20) DEFAULT 'unused',
    max_devices     INT DEFAULT 2,
    active_devices  JSONB DEFAULT '[]',
    activated_at    TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ,
    revoked_at      TIMESTAMPTZ,
    revoke_reason   VARCHAR(255),
    notes           VARCHAR(500),
    generated_by    INT REFERENCES users(user_id),
    batch_id        VARCHAR(50),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plk_key ON partner_license_keys(license_key);
CREATE INDEX IF NOT EXISTS idx_plk_user ON partner_license_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_plk_status ON partner_license_keys(status);
CREATE INDEX IF NOT EXISTS idx_plk_batch ON partner_license_keys(batch_id);
CREATE INDEX IF NOT EXISTS idx_plk_expires ON partner_license_keys(expires_at);

-- ============================================
-- 3. Extension Usage Logs
-- ============================================
CREATE TABLE IF NOT EXISTS partner_extension_logs (
    id            BIGSERIAL PRIMARY KEY,
    user_id       INT NOT NULL REFERENCES users(user_id),
    license_id    INT REFERENCES partner_license_keys(id),
    action        VARCHAR(50) NOT NULL,
    keyword       VARCHAR(255),
    items_count   INT DEFAULT 0,
    ip_address    VARCHAR(45),
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pel_user_date ON partner_extension_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_pel_action ON partner_extension_logs(action);
