-- Migration: 0004_payhero_fields.sql
-- Adds columns required for PayHero integration to mpesa_payments.

ALTER TABLE mpesa_payments
  ADD COLUMN IF NOT EXISTS external_reference TEXT,
  ADD COLUMN IF NOT EXISTS package_id         UUID REFERENCES investment_packages(id) ON DELETE SET NULL;

-- Index for fast callback lookup by external_reference
CREATE INDEX IF NOT EXISTS mpesa_payments_external_reference_idx
  ON mpesa_payments (external_reference);
