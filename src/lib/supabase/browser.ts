import { createBrowserClient } from '@supabase/ssr';
import { supabaseEnv } from '../env';

/** Only used for uploading files, so they go straight to storage and not through our server. */
export function browserClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
