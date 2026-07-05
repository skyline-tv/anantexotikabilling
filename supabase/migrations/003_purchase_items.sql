-- Line-item invoice rows for purchases (column-wise storage)

CREATE TABLE purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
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
  UNIQUE (purchase_id, line_no)
);

CREATE INDEX idx_purchase_items_purchase_id ON purchase_items(purchase_id);

ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers view purchase items"
  ON purchase_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM purchases p
      WHERE p.id = purchase_id AND can_manage_purchases()
    )
  );

CREATE POLICY "Managers insert purchase items"
  ON purchase_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM purchases p
      WHERE p.id = purchase_id AND can_manage_purchases()
    )
  );

CREATE POLICY "Managers update purchase items"
  ON purchase_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM purchases p
      WHERE p.id = purchase_id AND can_manage_purchases()
    )
  );

CREATE POLICY "Managers delete purchase items"
  ON purchase_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM purchases p
      WHERE p.id = purchase_id AND can_manage_purchases()
    )
  );
