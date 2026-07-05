-- GST fields and line-item invoice rows for sales

DO $$ BEGIN
  CREATE TYPE gst_amount_type AS ENUM ('inclusive', 'exclusive');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE sales
  ADD COLUMN IF NOT EXISTS customer_gstin TEXT,
  ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18 CHECK (gst_rate >= 0 AND gst_rate <= 28),
  ADD COLUMN IF NOT EXISTS gst_type gst_amount_type NOT NULL DEFAULT 'inclusive',
  ADD COLUMN IF NOT EXISTS is_inter_state BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS taxable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (taxable_amount >= 0),
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cgst_amount >= 0),
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (sgst_amount >= 0),
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (igst_amount >= 0),
  ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (gst_amount >= 0);

UPDATE sales
SET
  taxable_amount = amount,
  gst_amount = 0,
  cgst_amount = 0,
  sgst_amount = 0,
  igst_amount = 0
WHERE taxable_amount = 0;

CREATE TABLE sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  line_no INTEGER NOT NULL CHECK (line_no > 0),
  description TEXT NOT NULL,
  hsn_code TEXT,
  qty NUMERIC(12, 3) NOT NULL CHECK (qty > 0),
  unit TEXT NOT NULL DEFAULT 'pcs',
  rate NUMERIC(12, 2) NOT NULL CHECK (rate >= 0),
  gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18 CHECK (gst_rate >= 0 AND gst_rate <= 28),
  taxable_amount NUMERIC(12, 2) NOT NULL CHECK (taxable_amount >= 0),
  cgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cgst_amount >= 0),
  sgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (sgst_amount >= 0),
  igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (igst_amount >= 0),
  gst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (gst_amount >= 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total > 0),
  UNIQUE (sale_id, line_no)
);

CREATE INDEX idx_sale_items_sale_id ON sale_items(sale_id);

ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View sale items by role"
  ON sale_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sales s
      WHERE s.id = sale_id
      AND (can_view_all_sales() OR (s.created_by = auth.uid() AND is_active_user()))
    )
  );

CREATE POLICY "Insert sale items with sale access"
  ON sale_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sales s
      WHERE s.id = sale_id
      AND is_active_user()
      AND (can_view_all_sales() OR s.created_by = auth.uid())
    )
  );

CREATE POLICY "Update sale items with sale access"
  ON sale_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM sales s
      WHERE s.id = sale_id
      AND (can_view_all_sales() OR s.created_by = auth.uid())
    )
  );

CREATE POLICY "Delete sale items with sale access"
  ON sale_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM sales s
      WHERE s.id = sale_id
      AND (can_view_all_sales() OR s.created_by = auth.uid())
    )
  );
