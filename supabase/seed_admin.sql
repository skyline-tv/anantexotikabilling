-- Run this in Supabase SQL Editor AFTER:
--   1. 001_initial_schema.sql has been applied
--   2. Auth user skylinetechventures@gmail.com exists (Authentication → Users)

INSERT INTO profiles (id, full_name, email, role, is_active)
SELECT id, 'Admin', email, 'admin', true
FROM auth.users
WHERE email = 'skylinetechventures@gmail.com'
ON CONFLICT (id) DO UPDATE
SET role = 'admin', is_active = true, full_name = 'Admin';
