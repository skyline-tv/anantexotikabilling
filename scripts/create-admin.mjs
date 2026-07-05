/**
 * One-time bootstrap: creates auth user via signUp.
 * Run:
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=yourpass node scripts/create-admin.mjs
 * Then run supabase/seed_admin.sql in Supabase SQL Editor.
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(__dirname, '../.env.local')
const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.split('=').map((s) => s.trim()))
    .filter(([k]) => k),
)

const email = process.env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables.')
  process.exit(1)
}

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)

const { data: signInData } = await supabase.auth.signInWithPassword({ email, password })

if (signInData.user) {
  console.log('User already exists. ID:', signInData.user.id)
  console.log('Run supabase/seed_admin.sql in SQL Editor if profile is missing.')
  process.exit(0)
}

const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: { data: { full_name: 'Admin' } },
})

if (error) {
  console.error('Sign up failed:', error.message)
  process.exit(1)
}

if (data.user) {
  console.log('Auth user created. ID:', data.user.id)
  console.log('Run supabase/seed_admin.sql in Supabase SQL Editor next.')
} else {
  console.log('Sign up submitted — confirm email if required, then run seed_admin.sql.')
}
