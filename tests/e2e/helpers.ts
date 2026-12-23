import { createClient } from '@supabase/supabase-js';
import { expect, test as base, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { starterSite } from '../../src/lib/site/starter';
import type { TemplateSlug } from '../../src/lib/site/options';
import { defaultTheme } from '../../src/templates/themes';

const API = 'http://127.0.0.1:54321';
const MAIL = 'http://127.0.0.1:54324';
export const PASSWORD = 'correct horse battery';

// Printed by the local stack. They open nothing but your own machine.
let keys: { ANON_KEY: string; SERVICE_ROLE_KEY: string } | undefined;
const localKeys = () => (keys ??= JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })));
export const admin = () => createClient(API, localKeys().SERVICE_ROLE_KEY, { auth: { persistSession: false } });

/** A small grey gradient. */
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAN0lEQVR4nGNkZWVloAZg4eLioo5B3Nzcw9WgYRxGo14jbNCo1+ho0KjXCBs06LzG+OvXL6oYBABGegYZXL0k8wAAAABJRU5ErkJggg==', 'base64');

export const unique = (name: string) => `${name}-${randomUUID().slice(0, 6)}`;

/** The newest link in an inbox of the local mail catcher. */
export async function mailLink(to: string, subject: RegExp): Promise<string> {
  let link = '';
  await expect(async () => {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json() as { messages: { ID: string; Subject: string; To: { Address: string }[] }[] };
    const mail = list.messages.find((m) => subject.test(m.Subject) && m.To.some((t) => t.Address === to));
    expect(mail).toBeTruthy();
    const body = await (await fetch(`${MAIL}/api/v1/message/${mail!.ID}`)).json() as { HTML: string };
    link = body.HTML.match(/href="([^"]+auth\/confirm[^"]*)"/)?.[1]?.replaceAll('&amp;', '&') ?? '';
    expect(link).toBeTruthy();
  }).toPass({ timeout: 15_000 });
  return link;
}

export type Member = { email: string; username: string; userId: string };

/** A confirmed account that has claimed a username, without clicking through it. */
export async function member(name: string, template: TemplateSlug = 'card'): Promise<Member> {
  const username = unique(name);
  const email = `${username}@example.com`;
  const { data, error } = await admin().auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const db = createClient(API, localKeys().ANON_KEY, { auth: { persistSession: false } });
  await db.auth.signInWithPassword({ email, password: PASSWORD });
  const profile = await db.from('profiles').insert({ user_id: data.user.id, username, display_name: name }).select('id').single();
  if (profile.error) throw profile.error;
  const doc = { ...starterSite(name), template, theme: defaultTheme(template) };
  const saved = await db.rpc('save_site', { p_doc: doc, p_revision: 0 });
  if (saved.error) throw saved.error;
  return { email, username, userId: data.user.id };
}

export async function login(page: Page, who: Member) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL('**/dashboard');
}

/** Any uncaught error, or console error that a test did not expect, fails the test. */
export const test = base.extend<{ quiet: RegExp | null }>({
  quiet: [null, { option: true }],
  page: async ({ page, quiet }, run) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => { const text = `${m.text()} ${m.location().url}`; if (m.type() === 'error' && !quiet?.test(text)) problems.push(text); });
    await run(page);
    expect(problems).toEqual([]);
  },
});
export { expect };
