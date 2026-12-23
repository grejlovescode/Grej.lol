import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { COOKIE_CONTENT, supabaseEnv } from '../env';

/** Acts as the signed-in user. Row level security decides what it can touch. */
export async function userClient() {
  const store = await cookies(); // first: it marks the page as per-request, so a build without settings still works
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookies: {
      encode: COOKIE_CONTENT,
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components cannot write cookies. src/proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** Acts as an anonymous visitor. Reads no cookies, so pages that use it can be cached. */
export function publicClient() {
  const { url, key } = supabaseEnv();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
