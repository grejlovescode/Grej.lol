import { createBrowserClient } from '@supabase/ssr';
import { supabaseEnv } from '../env';

/** Used for uploads, which go straight to storage, and for connecting Discord. */
export function browserClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
