import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publicKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
export const supabaseConfigured = Boolean(
  url && publicKey && url.startsWith('https://') && !url.includes('TU-PROYECTO') && !publicKey.includes('tu-anon-key'),
);
export const supabase = supabaseConfigured ? createClient(url!, publicKey!) : null;
