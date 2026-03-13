import { createClient } from '@supabase/supabase-js'

// 这里会自动读取你在 .env.local 里存的那两串钥匙
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)