'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getAccount, requireUser } from '../data/account';
import { siteUrl } from '../env';
import { allow, clientIp } from '../rate-limit';
import { fail, ok, type Result } from '../result';
import { safeNext } from '../safe-next';
import { userClient } from '../supabase/server';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.'));
const password = z.string().min(10, 'Use at least 10 characters for your password.').max(72, 'Use 72 characters or fewer for your password.');

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password do not match.',
  email_not_confirmed: 'Confirm your email first. We sent you a link when you registered.',
  weak_password: 'That password is too easy to guess. Try a longer one.',
  current_password_invalid: 'That is not your current password.',
  current_password_required: 'Enter your current password too.',
  same_password: 'That is already your password.',
  over_email_send_rate_limit: 'We cannot send more emails right now. Try again in an hour, or continue with Discord if you see that button.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  email_exists: 'Another account uses that email.',
  signup_disabled: 'New registrations are closed right now.',
};
function authError(error: { code?: string; message: string }) {
  const known = MESSAGES[error.code ?? ''];
  if (!known) console.error('[auth]', error.code, error.message);
  return fail(known ?? 'Something went wrong on our side. Try again in a moment.', error.code);
}

const MINUTE = 60_000;
const tooMany = () => fail('Too many attempts. Wait 15 minutes and try again.', 'too_many');
/**
 * Supabase sees every one of these requests come from this server, so it cannot tell a guesser
 * from everyone else. This can. The address is part of each key, so nobody can lock out someone else.
 */
async function mayTry(what: string, email: string, each: number, all: number): Promise<boolean> {
  const ip = clientIp(await headers());
  const one = allow(`${what}:${ip}:${email}`, each, 15 * MINUTE);
  return (ip === 'unknown' || allow(`${what}:${ip}`, all, 15 * MINUTE)) && one;
}

export async function register(_: unknown, form: FormData): Promise<Result<{ email: string }>> {
  const parsed = z.object({ email, password }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Check the form.');
  if (!(await mayTry('register', parsed.data.email, 5, 10))) return tooMany();
  const name = String(form.get('username') ?? '');
  const next = `/claim${name ? `?username=${encodeURIComponent(name)}` : ''}`;
  const supabase = await userClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    // Kept with the account, so the name survives confirming on another device.
    options: { data: name ? { wanted_username: name.slice(0, 30) } : undefined, emailRedirectTo: `${siteUrl}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) return authError(error);
  if (data.session) redirect(next); // email confirmation is switched off
  // Same answer when the address already has an account, so nobody can probe for one.
  return ok({ email: parsed.data.email });
}

export async function login(_: unknown, form: FormData): Promise<Result> {
  const parsed = z.object({ email, password: z.string().min(1, 'Enter your password.') }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Check the form.');
  if (!(await mayTry('login', parsed.data.email, 10, 40))) return tooMany();
  const supabase = await userClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return authError(error);
  redirect(safeNext(form.get('next'), '/dashboard'));
}

/** Logging in and signing up are the same thing here. No email is needed. */
export async function continueWithDiscord(_: unknown, form: FormData): Promise<Result> {
  const next = safeNext(form.get('next'), '/dashboard');
  const supabase = await userClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'discord', options: { redirectTo: `${siteUrl}/auth/confirm?via=discord&next=${encodeURIComponent(next)}` },
  });
  if (error) return authError(error);
  redirect(data.url);
}

export async function logout() {
  const supabase = await userClient();
  await supabase.auth.signOut({ scope: 'local' });
  revalidatePath('/', 'layout');
  redirect('/');
}

export async function requestReset(_: unknown, form: FormData): Promise<Result<{ email: string }>> {
  const parsed = email.safeParse(form.get('email'));
  if (!parsed.success) return fail('Enter a valid email address.');
  if (!(await mayTry('reset', parsed.data, 5, 15))) return tooMany();
  const supabase = await userClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${siteUrl}/auth/confirm?next=/reset-password` });
  if (error) return authError(error);
  return ok({ email: parsed.data });
}

export async function setPassword(_: unknown, form: FormData): Promise<Result> {
  const parsed = password.safeParse(form.get('password'));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Check your password.');
  const user = await requireUser();
  if (!(await mayTry('password', user.email, 10, 40))) return tooMany();
  const supabase = await userClient();
  // Supabase insists on the current password, except right after a link from a reset email.
  const current = String(form.get('current') ?? '');
  const { error } = await supabase.auth.updateUser({ password: parsed.data, ...(current && { current_password: current }) });
  if (error) return authError(error);
  if (form.get('then') === 'dashboard') redirect('/dashboard');
  return ok(undefined);
}

export async function changeEmail(_: unknown, form: FormData): Promise<Result<{ email: string }>> {
  const parsed = email.safeParse(form.get('email'));
  if (!parsed.success) return fail('Enter a valid email address.');
  const user = await requireUser();
  if (parsed.data === user.email) return fail('That is already your email.');
  const supabase = await userClient();
  const { error } = await supabase.auth.updateUser({ email: parsed.data }, { emailRedirectTo: `${siteUrl}/auth/confirm?next=/dashboard/settings` });
  if (error) return authError(error);
  return ok({ email: parsed.data });
}

export async function deleteAccount(_: unknown, form: FormData): Promise<Result> {
  await requireUser();
  const account = await getAccount();
  const expected = account?.username ?? 'delete';
  if (form.get('confirm') !== expected) return fail(`Type "${expected}" to confirm.`);
  const supabase = await userClient();

  if (account) {
    // Files first: once the account is gone, nothing is allowed to remove them.
    for (;;) {
      const { data, error } = await supabase.storage.from('media').list(account.profileId, { limit: 100 });
      if (error) return fail('Could not remove your files. Nothing was deleted. Try again in a moment.');
      if (data.length === 0) break;
      const removed = await supabase.storage.from('media').remove(data.map((f) => `${account.profileId}/${f.name}`));
      if (removed.error || removed.data.length === 0) return fail('Could not remove your files. Your account still exists. Try again in a moment.');
    }
  }
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return authError(error);
  await supabase.auth.signOut({ scope: 'local' });
  if (account) revalidatePath(`/${account.username}`);
  revalidatePath('/');
  redirect('/login?deleted=1');
}
