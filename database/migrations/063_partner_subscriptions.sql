-- Partner Subscription History
CREATE TABLE IF NOT EXISTS partner_subscriptions (
  subscription_id  SERIAL PRIMARY KEY,
  partner_id       INT NOT NULL REFERENCES partner_profiles(partner_id),
  tier             VARCHAR(10) NOT NULL,
  amount           BIGINT NOT NULL,
  payment_id       INT REFERENCES payment_records(id),
  starts_at        TIMESTAMPTZ NOT NULL,
  expires_at       TIMESTAMPTZ NOT NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active', 'expired', 'cancelled', 'refunded')),
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sub_partner ON partner_subscriptions(partner_id);
CREATE INDEX idx_sub_status ON partner_subscriptions(status);
