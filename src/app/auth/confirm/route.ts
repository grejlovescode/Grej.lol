import type { EmailOtpType } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { safeNext } from '@/lib/safe-next';
import { userClient } from '@/lib/supabase/server';

const TYPES: EmailOtpType[] = ['email', 'signup', 'recovery', 'email_change', 'magiclink', 'invite'];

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
  else if (code) done = !(await supabase.auth.exchangeCodeForSession(code)).error;
  redirect(done ? next : discord ? '/editor?discord=failed' : '/login?link=expired');
}
