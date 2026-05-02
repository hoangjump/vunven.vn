ALTER TABLE users
ADD COLUMN IF NOT EXISTS withdrawal_otp_enabled BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN users.withdrawal_otp_enabled IS 'Require OTP verification for withdrawal requests';
