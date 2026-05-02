-- Add PARTNER_SUB to payment_type CHECK constraint
ALTER TABLE payment_records DROP CONSTRAINT IF EXISTS payment_records_payment_type_check;
ALTER TABLE payment_records ADD CONSTRAINT payment_records_payment_type_check
  CHECK (payment_type IN ('NAP_TIEN', 'MUA_XU', 'DICH_VU', 'PARTNER_SUB'));
