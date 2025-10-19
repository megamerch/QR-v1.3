import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

console.log('=== SUPABASE CONFIG DEBUG ===');
console.log('VITE_SUPABASE_URL:', supabaseUrl || 'MISSING');
console.log('VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'MISSING');
console.log('All env vars:', import.meta.env);
console.log('============================');

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('⚠️ Missing Supabase environment variables!');
  console.error('The app will not work without these variables.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

export interface QRCodeData {
  id?: string;
  short_code?: string;
  qr_type: string;
  content: Record<string, string>;
  color: string;
  bg_color: string;
  size: number;
  error_level: string;
  created_at?: string;
}

export interface QRClickData {
  qr_code_id: string;
  user_agent?: string;
  referer?: string;
  ip_address?: string;
}
