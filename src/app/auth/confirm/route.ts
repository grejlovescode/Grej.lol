import type { EmailOtpType } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { askBot } from '@/lib/bot';
import { ownBot } from '@/lib/env';
import { safeNext } from '@/lib/safe-next';
import { userClient } from '@/lib/supabase/server';

const TYPES: EmailOtpType[] = ['email', 'signup', 'recovery', 'email_change', 'magiclink', 'invite'];

/** Hands the one-time yes from Discord to our bot, which adds them to the server and starts showing their activity. */
async function joinBot(token: string | null | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    return (await askBot('/v1/connect', token)).status === 200;
  } catch {
    return false;
  }
}

/**
 * Where every emailed link lands. Supports the templates in supabase/templates
 * (token_hash, works in any browser) and Supabase's default ones (code).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNext(params.get('next'), '/dashboard');
  const type = TYPES.find((t) => t === params.get('type'));
  const token = params.get('token_hash');
  const code = params.get('code');
  const supabase = await userClient();

  // Connecting Discord also ends here. Someone who said no is still logged in.
  const discord = next === '/editor?discord=linked';

  let done = false;
  if (token && type) done = !(await supabase.auth.verifyOtp({ type, token_hash: token })).error;
  else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    done = !error;
    // Saves the login again without Discord's own tokens, which would otherwise sit in the cookie.
    if (data.session?.provider_token) await supabase.auth.setSession(data.session);
    if (done && discord && ownBot && !(await joinBot(data.session?.provider_token))) redirect('/editor?discord=alone');
  }
  redirect(done ? next : discord ? '/editor?discord=failed' : params.get('via') === 'discord' ? '/login?discord=failed' : '/login?link=expired');
}
