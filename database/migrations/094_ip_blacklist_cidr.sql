-- Add CIDR support for IP blacklist entries.
ALTER TABLE ip_blacklist
  ADD COLUMN IF NOT EXISTS cidr VARCHAR(45);
