import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Falha alto e cedo — melhor quebrar no console em dev do que o
  // admin descobrir em produção que o login simplesmente não funciona.
  throw new Error(
    'VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY precisam estar definidos no .env — veja .env.example'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
