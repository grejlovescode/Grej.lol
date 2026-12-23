'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getAccount, getAnswers, requireUser } from '../data/account';
import { listTemplates } from '../data/public';
import { answersSchema, starterSite } from '../onboarding';
import { dbError, fail, ok, type Result } from '../result';
import { siteSchema } from '../site/schema';
import type { SiteDoc } from '../site/types';
import { userClient } from '../supabase/server';
import { usernameSchema } from '../username';
import { TEMPLATES, defaultTheme } from '@/templates/themes';

export type NameStatus = 'available' | 'taken' | 'reserved' | 'invalid';

export async function checkUsername(name: string): Promise<Result<NameStatus>> {
  if (!usernameSchema.safeParse(name).success) return ok('invalid');
  const supabase = await userClient();
  const { data, error } = await supabase.rpc('username_status', { p_name: name });
  return error ? dbError(error, 'checkUsername') : ok(data as NameStatus);
}

/** Saves the draft. Returns the new revision, or GR004 when another tab saved first. */
export async function saveSite(doc: SiteDoc, revision: number): Promise<Result<number>> {
  const parsed = siteSchema.safeParse(doc);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(`Could not save: ${issue?.message ?? 'something is not valid'} (${issue?.path.join(' > ')}).`, 'invalid');
  }
  if (!Number.isInteger(revision)) return fail('Could not save.', 'invalid');
  const supabase = await userClient();
  const { data, error } = await supabase.rpc('save_site', { p_doc: parsed.data, p_revision: revision });
  return error ? dbError(error, 'saveSite') : ok(data as number);
}

export async function publishSite(): Promise<Result<string>> {
  const supabase = await userClient();
  const { data, error } = await supabase.rpc('publish_site');
  if (error) return dbError(error, 'publishSite');
  refreshPublic(data as string);
  return ok(data as string);
}

export async function unpublishSite(): Promise<Result> {
  const supabase = await userClient();
  const { data, error } = await supabase.rpc('unpublish_site');
  if (error) return dbError(error, 'unpublishSite');
  refreshPublic(data as string);
  return ok(undefined);
}

function refreshPublic(...usernames: string[]) {
  for (const name of usernames) revalidatePath(`/${name}`, 'layout');
  revalidatePath('/');
  revalidatePath('/dashboard', 'layout');
}

const onboardingInput = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(1, 'Add a name for your site.').max(60),
  answers: answersSchema,
});

export async function finishQuestions(input: z.input<typeof onboardingInput>): Promise<Result> {
  const parsed = onboardingInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Check your answers.');
  const { username, displayName, answers } = parsed.data;
  const user = await requireUser();
  const supabase = await userClient();

  const saved = await supabase.from('onboarding').upsert({ user_id: user.id, answers }, { onConflict: 'user_id' });
  if (saved.error) return dbError(saved.error, 'finishQuestions');

  const row = { username, display_name: displayName, category: answers.identity };
  const account = await getAccount();
  const { error } = account
    ? await supabase.from('profiles').update(row).eq('user_id', user.id)
    : await supabase.from('profiles').insert({ ...row, user_id: user.id });
  if (error) return error.code === '23505' ? fail('Someone just took that username. Try another.', 'taken') : dbError(error, 'finishQuestions');
  return ok(undefined);
}

/**
 * First time: builds a starter site from the onboarding answers.
 * Later: swaps the design and leaves every word, link and project alone.
 */
export async function chooseTemplate(template: string, preset: string): Promise<Result> {
  const chosen = (await listTemplates()).find((t) => t.slug === template);
  if (!chosen) return fail('That template is not available.');
  const presetId = TEMPLATES[chosen.slug].presets.find((p) => p.id === preset)?.id;
  const account = await getAccount();
  if (!account) redirect('/onboarding');

  const doc: SiteDoc = account.hasSite
    ? { ...account.site, template: chosen.slug, theme: defaultTheme(chosen.slug, presetId) }
    : starterSite({ displayName: account.site.profile.displayName, answers: await getAnswers(), template: chosen.slug, preset: presetId, newId: randomUUID });
  const saved = await saveSite(doc, account.revision);
  if (!saved.ok) return saved;

  if (!account.hasSite) {
    const user = await requireUser();
    const supabase = await userClient();
    await supabase.from('onboarding').update({ completed_at: new Date().toISOString() }).eq('user_id', user.id);
  }
  redirect('/editor');
}

export async function changeUsername(_: unknown, form: FormData): Promise<Result<string>> {
  const parsed = usernameSchema.safeParse(form.get('username'));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'That username is not valid.');
  const account = await getAccount();
  if (!account) return fail('Finish setting up your site first.');
  if (parsed.data === account.username) return ok(parsed.data);
  const supabase = await userClient();
  const { error } = await supabase.from('profiles').update({ username: parsed.data }).eq('id', account.profileId);
  if (error) return error.code === '23505' ? fail('That username is taken.') : dbError(error, 'changeUsername');
  refreshPublic(account.username, parsed.data);
  return ok(parsed.data);
}

const discoverySchema = z.object({ category: answersSchema.shape.identity, discoverable: z.boolean() });

export async function updateDiscovery(_: unknown, form: FormData): Promise<Result> {
  const parsed = discoverySchema.safeParse({ category: form.get('category'), discoverable: form.get('discoverable') === 'on' });
  if (!parsed.success) return fail('Choose a category from the list.');
  const account = await getAccount();
  if (!account) return fail('Finish setting up your site first.');
  const supabase = await userClient();
  const { error } = await supabase.from('profiles').update(parsed.data).eq('id', account.profileId);
  if (error) return dbError(error, 'updateDiscovery');
  refreshPublic(account.username);
  return ok(undefined);
}
