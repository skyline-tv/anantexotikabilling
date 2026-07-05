# Anant Exotika Billing

Web-based billing software for Anant Exotika to record purchases and sales, manage staff with role-based access, and view business summaries on a dashboard.

## Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, shadcn-style UI
- **Backend:** Supabase (Auth, PostgreSQL, Row Level Security, Edge Functions)

## Features

- **Dashboard** — Today's and month-to-date sales, purchases, net totals, 7-day chart, recent activity
- **Purchases** — Log vendor purchases (Admin & Manager only)
- **Sales** — Log customer sales (all roles; Cashiers see only their own records)
- **Staff** — Admin-only team management with roles: Admin, Manager, Cashier

## Setup

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Copy your **Project URL** and **anon public key** from Settings → API.

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase credentials:

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

### 3. Run the database migration

Open the Supabase SQL Editor and run the contents of:

```
supabase/migrations/001_initial_schema.sql
```

### 4. Create the first admin user

1. In Supabase Dashboard → **Authentication** → **Users**, click **Add user**.
2. Create a user with email and password (enable "Auto Confirm User").
3. Copy the user's UUID from the users list.
4. In the SQL Editor, run:

```sql
INSERT INTO profiles (id, full_name, email, role, is_active)
VALUES (
  'PASTE-USER-UUID-HERE',
  'Admin Name',
  'admin@example.com',
  'admin',
  true
);
```

### 5. Deploy the create-staff Edge Function (for adding staff from the app)

```bash
# Install Supabase CLI if needed: https://supabase.com/docs/guides/cli
supabase login
supabase link --project-ref your-project-ref
supabase functions deploy create-staff
```

The function uses the service role key automatically in Supabase's hosted environment.

### 6. (Recommended) Disable public signup

In Supabase Dashboard → **Authentication** → **Providers** → **Email**, disable "Enable sign ups" so only admins can add staff via the app or dashboard.

### 7. Run the app locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and sign in with your admin credentials.

## Role Permissions

| Action | Admin | Manager | Cashier |
|--------|-------|---------|---------|
| View full dashboard | Yes | Yes | Own sales only |
| Manage purchases | Yes | Yes | No |
| Manage sales | Yes | Yes | Yes (own records) |
| Delete transactions | Yes | Yes | No |
| Manage staff | Yes | No | No |

Permissions are enforced by Supabase Row Level Security, not just the UI.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |

## Project Structure

```
src/
├── components/     # UI, layout, forms
├── context/        # Auth provider
├── pages/          # Dashboard, Purchases, Sales, Staff, Login
├── lib/            # Supabase client, utilities
└── types/          # TypeScript types

supabase/
├── migrations/     # Database schema + RLS
└── functions/      # Edge Functions (create-staff)
```

## Manual staff creation (without Edge Function)

If you haven't deployed the Edge Function yet:

1. Create the user in Supabase Authentication → Users.
2. Insert their profile in SQL:

```sql
INSERT INTO profiles (id, full_name, email, role, is_active)
VALUES ('USER-UUID', 'Staff Name', 'staff@example.com', 'cashier', true);
```
