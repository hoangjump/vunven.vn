-- Goal Jars: reserve hạt gạo into user-defined goals without changing total coin_balance

CREATE TABLE IF NOT EXISTS goal_jars (
  id BIGSERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  source_app VARCHAR(32) NOT NULL DEFAULT 'vunven',
  name VARCHAR(120) NOT NULL,
  description TEXT,
  icon VARCHAR(64),
  color VARCHAR(32),
  target_amount BIGINT NOT NULL,
  current_amount BIGINT NOT NULL DEFAULT 0,
  status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  due_date DATE,
  completed_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (target_amount > 0),
  CHECK (current_amount >= 0),
  CHECK (current_amount <= target_amount)
);

CREATE TABLE IF NOT EXISTS goal_jar_transactions (
  id BIGSERIAL PRIMARY KEY,
  jar_id BIGINT NOT NULL REFERENCES goal_jars(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  source_app VARCHAR(32) NOT NULL DEFAULT 'vunven',
  type VARCHAR(24) NOT NULL CHECK (type IN ('deposit', 'withdraw', 'auto_deposit', 'adjustment')),
  amount BIGINT NOT NULL CHECK (amount > 0),
  jar_balance_after BIGINT NOT NULL,
  reference_type VARCHAR(50),
  reference_id VARCHAR(100),
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_jars_brand_user_status
  ON goal_jars(brand, user_id, status, sort_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_goal_jars_brand_user_created
  ON goal_jars(brand, user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_goal_jar_transactions_brand_user_created
  ON goal_jar_transactions(brand, user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_goal_jar_transactions_jar_created
  ON goal_jar_transactions(jar_id, created_at DESC);

CREATE OR REPLACE FUNCTION update_goal_jars_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_goal_jars_updated_at ON goal_jars;
CREATE TRIGGER trg_goal_jars_updated_at
  BEFORE UPDATE ON goal_jars
  FOR EACH ROW
  EXECUTE FUNCTION update_goal_jars_updated_at();
