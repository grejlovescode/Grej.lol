'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { allow, clientIp } from '../rate-limit';
import { dbError, fail, ok, type Result } from '../result';
import { publicClient, userClient } from '../supabase/server';
import { usernameSchema } from '../username';
import { BADGES, type Badge } from '../site/badges';
import { REASONS, type Reason } from '../reports';

const reportSchema = z.object({
  username: usernameSchema,
  reason: z.enum(Object.keys(REASONS) as [Reason, ...Reason[]], 'Choose a reason.'),
  details: z.string().trim().max(1000),
});

export async function reportSite(_: unknown, form: FormData): Promise<Result> {
  if (!allow(`report:${clientIp(await headers())}`, 5, 60 * 60_000)) return fail('You have sent several reports already. Try again in an hour.');
  const parsed = reportSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Check the form.');
  const { username, reason, details } = parsed.data;
  const { error } = await publicClient().rpc('report_site', { p_username: username, p_reason: reason, p_details: details });
  return error ? dbError(error, 'reportSite') : ok(undefined);
}

const ACTIONS = ['suspend', 'unsuspend', 'feature', 'unfeature', 'dismiss'] as const;
const GRANTS = (Object.keys(BADGES) as Badge[]).filter((b) => b !== 'featured').flatMap((b) => [`grant:${b}`, `revoke:${b}`] as const);

export async function moderate(_: unknown, form: FormData): Promise<Result<string>> {
  const parsed = z.object({ username: usernameSchema, action: z.enum([...ACTIONS, ...GRANTS]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail('Enter a valid username.');
  const supabase = await userClient();
  // The database checks that the caller is a moderator.
  const { error } = await supabase.rpc('moderate_site', { p_username: parsed.data.username, p_action: parsed.data.action });
  if (error) return error.code === '42501' ? fail('Only moderators can do that.') : dbError(error, 'moderate');
  revalidatePath(`/${parsed.data.username}`);
  revalidatePath('/');
  revalidatePath('/moderation');
  const done = { suspend: 'is suspended', unsuspend: 'is live again', feature: 'is featured', unfeature: 'is no longer featured', dismiss: 'has no open reports' };
  const { username, action } = parsed.data;
  if (action in done) return ok(`${username} ${done[action as keyof typeof done]}.`);
  const [verb, badge] = action.split(':') as ['grant' | 'revoke', Badge];
  return ok(`${username} ${verb === 'grant' ? 'now has' : 'no longer has'} the ${BADGES[badge].name} badge.`);
}
