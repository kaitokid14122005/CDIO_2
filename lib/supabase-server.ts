import { createClient } from '@supabase/supabase-js'

// Dùng placeholder khi env vars chưa có (lúc Vercel build) để không crash
// Env vars PHẢI được set trong Vercel Dashboard để app chạy đúng
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'

// Prefer service role for server-side IoT ingest. Fallback to anon for development.
const activeKey = serviceRoleKey || anonKey

export const supabaseServer = createClient(supabaseUrl, activeKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})
