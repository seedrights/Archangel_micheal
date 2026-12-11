import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL || 'https://usyrxbctkphjnlckucse.supabase.co';
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = publishableKey?.startsWith('sb_publishable_')
  ? createClient(url, publishableKey)
  : null;
