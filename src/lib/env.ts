/** Public configuration. Read here only, so a missing value has one clear error. */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const siteHost = siteUrl.replace(/^https?:\/\//, '');
export const isConfigured = Boolean(url && key);

/** Where live Discord activity comes from: Lanyard, or the bot in /bot, which answers in the same way. */
export const presenceUrl = (process.env.NEXT_PUBLIC_PRESENCE_URL || 'https://api.lanyard.rest').replace(/\/$/, '');
export const ownBot = Boolean(process.env.NEXT_PUBLIC_PRESENCE_URL);
/** Where a browser asks. Our own bot is asked by this server, see lib/bot.ts. */
export const presencePath = ownBot ? '/api/presence' : `${presenceUrl}/v1/users`;
/** The server people join, so that the bot can see them. */
export const discordInvite = process.env.NEXT_PUBLIC_DISCORD_INVITE || 'https://discord.gg/lanyard';

export function supabaseEnv(): { url: string; key: string } {
  if (!url || !key) {
    throw new Error('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then rebuild. See .env.example.');
  }
  return { url, key };
}
