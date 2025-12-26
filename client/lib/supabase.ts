import { createClient } from '@supabase/supabase-js';

// Use a more robust way to access env variables in Vite
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null as any;

if (!supabase) {
  console.warn('Supabase client not initialized: missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
}
