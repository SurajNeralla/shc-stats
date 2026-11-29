/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

// Supabase configuration - automatically connects to live database with optional env overrides
const metaEnv = (import.meta as any).env || {};
const defaultSupabaseUrl = 'https://lgxiblgnnanibldmnamm.supabase.co';
const defaultSupabaseAnonKey = 'sb_publishable_EgGsrBux7MxQxoTZnh-rMA_7oeVBXDw';

const supabaseUrl = metaEnv.VITE_SUPABASE_URL || defaultSupabaseUrl;
const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY || defaultSupabaseAnonKey;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('placeholder')
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true
  }
});
