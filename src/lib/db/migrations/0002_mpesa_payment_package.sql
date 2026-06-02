-- Add package_id reference to mpesa_payments so payments tie to investment_packages
ALTER TABLE IF EXISTS mpesa_payments
  ADD COLUMN IF NOT EXISTS package_id uuid REFERENCES investment_packages(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS mpesa_payments_package_id_idx ON mpesa_payments(package_id);
