-- Anant Exotika Billing - Initial Schema

CREATE TYPE user_role AS ENUM ('admin', 'manager', 'cashier');
CREATE TYPE payment_method AS ENUM ('cash', 'upi', 'bank', 'credit');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'cashier',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  vendor_name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method payment_method NOT NULL DEFAULT 'cash',
  reference_no TEXT,
  notes TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  customer_name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method payment_method NOT NULL DEFAULT 'cash',
  reference_no TEXT,
  notes TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_purchases_transaction_date ON purchases(transaction_date DESC);
CREATE INDEX idx_purchases_vendor_name ON purchases(vendor_name);
CREATE INDEX idx_sales_transaction_date ON sales(transaction_date DESC);
CREATE INDEX idx_sales_customer_name ON sales(customer_name);
CREATE INDEX idx_sales_created_by ON sales(created_by);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER purchases_updated_at
  BEFORE UPDATE ON purchases
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER sales_updated_at
  BEFORE UPDATE ON sales
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
  SELECT COALESCE(get_user_role() = 'admin', false)
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active = true
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.can_manage_purchases()
RETURNS boolean AS $$
  SELECT COALESCE(get_user_role() IN ('admin', 'manager'), false)
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.can_view_all_sales()
RETURNS boolean AS $$
  SELECT COALESCE(get_user_role() IN ('admin', 'manager'), false)
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.can_delete_transactions()
RETURNS boolean AS $$
  SELECT COALESCE(get_user_role() IN ('admin', 'manager'), false)
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own profile or admin reads all"
  ON profiles FOR SELECT
  USING (id = auth.uid() OR is_admin());

CREATE POLICY "Admin inserts profiles"
  ON profiles FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admin updates any profile"
  ON profiles FOR UPDATE
  USING (is_admin());

CREATE POLICY "Users update own non-role fields"
  ON profiles FOR UPDATE
  USING (id = auth.uid() AND NOT is_admin())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT p.role FROM profiles p WHERE p.id = auth.uid())
    AND is_active = (SELECT p.is_active FROM profiles p WHERE p.id = auth.uid())
  );

CREATE POLICY "Managers view purchases"
  ON purchases FOR SELECT
  USING (can_manage_purchases());

CREATE POLICY "Managers insert purchases"
  ON purchases FOR INSERT
  WITH CHECK (can_manage_purchases() AND created_by = auth.uid() AND is_active_user());

CREATE POLICY "Managers update purchases"
  ON purchases FOR UPDATE
  USING (can_manage_purchases());

CREATE POLICY "Managers delete purchases"
  ON purchases FOR DELETE
  USING (can_delete_transactions());

CREATE POLICY "View sales by role"
  ON sales FOR SELECT
  USING (can_view_all_sales() OR (created_by = auth.uid() AND is_active_user()));

CREATE POLICY "Active users insert sales"
  ON sales FOR INSERT
  WITH CHECK (created_by = auth.uid() AND is_active_user());

CREATE POLICY "Update sales by role"
  ON sales FOR UPDATE
  USING (can_view_all_sales() OR created_by = auth.uid());

CREATE POLICY "Managers delete sales"
  ON sales FOR DELETE
  USING (can_delete_transactions());

-- Dashboard summary RPC (respects RLS on underlying tables)
CREATE OR REPLACE FUNCTION public.get_dashboard_summary(
  p_start_date DATE,
  p_end_date DATE
)
RETURNS TABLE (
  total_sales NUMERIC,
  total_purchases NUMERIC,
  sales_count BIGINT,
  purchases_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE((SELECT SUM(amount) FROM sales WHERE transaction_date BETWEEN p_start_date AND p_end_date), 0),
    COALESCE((SELECT SUM(amount) FROM purchases WHERE transaction_date BETWEEN p_start_date AND p_end_date), 0),
    (SELECT COUNT(*) FROM sales WHERE transaction_date BETWEEN p_start_date AND p_end_date),
    (SELECT COUNT(*) FROM purchases WHERE transaction_date BETWEEN p_start_date AND p_end_date);
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_daily_totals(p_days INT DEFAULT 30)
RETURNS TABLE (
  day DATE,
  sales_total NUMERIC,
  purchases_total NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  WITH date_series AS (
    SELECT generate_series(
      CURRENT_DATE - (p_days - 1),
      CURRENT_DATE,
      '1 day'::interval
    )::date AS day
  )
  SELECT
    ds.day,
    COALESCE((SELECT SUM(s.amount) FROM sales s WHERE s.transaction_date = ds.day), 0),
    COALESCE((SELECT SUM(p.amount) FROM purchases p WHERE p.transaction_date = ds.day), 0)
  FROM date_series ds
  ORDER BY ds.day;
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public;
