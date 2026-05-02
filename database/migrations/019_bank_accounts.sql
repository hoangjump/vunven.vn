-- Migration: Create bank_accounts table for multiple bank accounts per user
-- Date: 2026-02-04

-- Create bank_accounts table
CREATE TABLE IF NOT EXISTS bank_accounts (
    bank_account_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    bank_code VARCHAR(20) NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    bank_short_name VARCHAR(50) NOT NULL,
    bank_logo VARCHAR(255),
    account_number VARCHAR(50) NOT NULL,
    account_holder_name VARCHAR(100) NOT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Unique constraint: user can't have duplicate account numbers for same bank
    CONSTRAINT unique_user_bank_account UNIQUE (user_id, bank_code, account_number)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_bank_accounts_user_id ON bank_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_bank_accounts_is_default ON bank_accounts(user_id, is_default) WHERE is_default = TRUE;

-- Add comments
COMMENT ON TABLE bank_accounts IS 'User bank accounts for withdrawal';
COMMENT ON COLUMN bank_accounts.bank_code IS 'Bank code from VietQR API (e.g., VCB, TCB, MB)';
COMMENT ON COLUMN bank_accounts.bank_name IS 'Full bank name';
COMMENT ON COLUMN bank_accounts.bank_short_name IS 'Short bank name for display';
COMMENT ON COLUMN bank_accounts.bank_logo IS 'Bank logo URL from VietQR CDN';
COMMENT ON COLUMN bank_accounts.is_default IS 'Default account for withdrawal';
COMMENT ON COLUMN bank_accounts.is_verified IS 'Account verified by admin';

-- Function to ensure only one default account per user
CREATE OR REPLACE FUNCTION ensure_single_default_bank_account()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_default = TRUE THEN
        UPDATE bank_accounts 
        SET is_default = FALSE 
        WHERE user_id = NEW.user_id 
        AND bank_account_id != NEW.bank_account_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to maintain single default account
DROP TRIGGER IF EXISTS trigger_single_default_bank_account ON bank_accounts;
CREATE TRIGGER trigger_single_default_bank_account
    AFTER INSERT OR UPDATE OF is_default ON bank_accounts
    FOR EACH ROW
    WHEN (NEW.is_default = TRUE)
    EXECUTE FUNCTION ensure_single_default_bank_account();

-- Migrate existing bank info from users table to bank_accounts
INSERT INTO bank_accounts (user_id, bank_code, bank_name, bank_short_name, account_number, account_holder_name, is_default)
SELECT 
    user_id,
    COALESCE(bank_name, 'UNKNOWN') as bank_code,
    COALESCE(bank_name, 'Unknown Bank') as bank_name,
    COALESCE(bank_name, 'Unknown') as bank_short_name,
    bank_account_number,
    COALESCE(bank_account_name, full_name) as account_holder_name,
    TRUE as is_default
FROM users 
WHERE bank_account_number IS NOT NULL 
AND bank_account_number != ''
ON CONFLICT DO NOTHING;
