/** Public configuration. Read here only, so a missing value has one clear error. */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const siteHost = siteUrl.replace(/^https?:\/\//, '');
export const isConfigured = Boolean(url && key);

export function supabaseEnv(): { url: string; key: string } {
  if (!url || !key) {
    throw new Error('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then rebuild. See .env.example.');
  }
  return { url, key };
}
