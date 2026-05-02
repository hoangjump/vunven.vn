-- Partner Vouchers: discount codes for subscription plans
CREATE TABLE IF NOT EXISTS partner_vouchers (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage', -- percentage | fixed
    discount_value DECIMAL(10,2) NOT NULL, -- e.g. 20 for 20%, or 50000 for 50k VNĐ
    applicable_tiers TEXT[] DEFAULT '{pro,ultra}', -- which tiers this voucher applies to
    max_uses INTEGER DEFAULT NULL, -- NULL = unlimited
    used_count INTEGER NOT NULL DEFAULT 0,
    min_amount DECIMAL(10,2) DEFAULT 0, -- minimum order amount
    starts_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT NULL, -- NULL = no expiry
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by INTEGER REFERENCES users(user_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Track voucher usage per partner
CREATE TABLE IF NOT EXISTS partner_voucher_usage (
    id SERIAL PRIMARY KEY,
    voucher_id INTEGER NOT NULL REFERENCES partner_vouchers(id),
    partner_id INTEGER NOT NULL REFERENCES partner_profiles(partner_id),
    subscription_id INTEGER REFERENCES partner_subscriptions(subscription_id),
    discount_amount DECIMAL(10,2) NOT NULL,
    used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_partner_vouchers_code ON partner_vouchers(code);
CREATE INDEX idx_partner_voucher_usage_voucher ON partner_voucher_usage(voucher_id);
CREATE INDEX idx_partner_voucher_usage_partner ON partner_voucher_usage(partner_id);
