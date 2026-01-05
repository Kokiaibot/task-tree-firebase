import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Check if environment variables are set
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ Supabase environment variables not found. Running in local-only mode.')
  console.warn('To enable cloud sync and authentication:')
  console.warn('1. Create a Supabase project at https://supabase.com')
  console.warn('2. Copy .env.local.example to .env.local')
  console.warn('3. Add your Supabase URL and anon key')
}

export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null
