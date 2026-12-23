import { createBrowserClient } from '@supabase/ssr';
import { COOKIE_CONTENT, supabaseEnv } from '../env';

/** Used for uploads, which go straight to storage, and for connecting Discord. */
export function browserClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key, { cookies: { encode: COOKIE_CONTENT } });
}
