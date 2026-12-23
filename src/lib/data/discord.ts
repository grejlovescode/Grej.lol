import 'server-only';
import { isConfigured, supabaseEnv } from '../env';

/** Whether people can log in with Discord: it has to be set up in Supabase first. */
export async function discordLoginOn(): Promise<boolean> {
  if (!isConfigured) return false;
  const { url, key } = supabaseEnv();
  try {
    const answer = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, next: { revalidate: 300 }, signal: AbortSignal.timeout(3_000) });
    return ((await answer.json()) as { external?: { discord?: boolean } }).external?.discord === true;
  } catch {
    return false;
  }
}
