-- GST fields for purchase records

CREATE TYPE gst_amount_type AS ENUM ('inclusive', 'exclusive');

ALTER TABLE purchases
  ADD COLUMN vendor_gstin TEXT,
  ADD COLUMN gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18 CHECK (gst_rate >= 0 AND gst_rate <= 28),
  ADD COLUMN gst_type gst_amount_type NOT NULL DEFAULT 'inclusive',
  ADD COLUMN is_inter_state BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN taxable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (taxable_amount >= 0),
  ADD COLUMN cgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cgst_amount >= 0),
  ADD COLUMN sgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (sgst_amount >= 0),
  ADD COLUMN igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (igst_amount >= 0),
  ADD COLUMN gst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (gst_amount >= 0);

-- Backfill existing rows: treat stored amount as taxable with no GST split
UPDATE purchases
SET
  taxable_amount = amount,
  gst_amount = 0,
  cgst_amount = 0,
  sgst_amount = 0,
  igst_amount = 0
WHERE taxable_amount = 0;
