import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { starterSite } from '@/lib/site/starter';
import type { SiteDoc } from '@/lib/site/types';

/**
 * Talks straight to the Supabase API, the way an attacker would, with no app in between.
 * Local stack only: npx supabase start
 */
const URL = process.env.TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321';
// Well-known demo keys that every local Supabase stack uses. They open nothing else.
const status = () => JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as Record<string, string>;
const keys = process.env.TEST_ANON_KEY ? { ANON_KEY: process.env.TEST_ANON_KEY, SERVICE_ROLE_KEY: process.env.TEST_SERVICE_KEY! } : status();
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(URL)) throw new Error('Database tests only run against a local stack.');

const make = (key: string) => createClient(URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = make(keys.SERVICE_ROLE_KEY!);
const anon = make(keys.ANON_KEY!);
const run = randomUUID().slice(0, 6);

type Person = { db: SupabaseClient; id: string; profile: string; username: string; doc: SiteDoc };
async function person(name: string): Promise<Person> {
  const email = `${name}-${run}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: 'correct horse battery', email_confirm: true });
  if (error) throw error;
  const db = make(keys.ANON_KEY!);
  await db.auth.signInWithPassword({ email, password: 'correct horse battery' });
  const username = `${name}-${run}`;
  const p = await db.from('profiles').insert({ user_id: data.user.id, username, display_name: name }).select('id').single();
  if (p.error) throw p.error;
  const doc = starterSite(name);
  return { db, id: data.user.id, profile: p.data.id, username, doc };
}

let ana: Person;
let bo: Person;
beforeAll(async () => { [ana, bo] = await Promise.all([person('ana'), person('bo')]); });

const count = async (q: PromiseLike<{ data: unknown[] | null }>) => (await q).data?.length ?? 0;

describe('drafts', () => {
  it('save as one transaction, and refuse a stale revision', async () => {
    ana.doc.profile.bio = 'secret draft';
    ana.doc.links = [
      { id: randomUUID(), platform: 'github', label: '', url: 'https://github.com/ana', visible: true },
      { id: randomUUID(), platform: 'x', label: 'hidden one', url: 'https://x.com/hidden', visible: false },
    ];
    expect((await ana.db.rpc('save_site', { p_doc: ana.doc, p_revision: 0 })).data).toBe(1);
    expect((await ana.db.rpc('save_site', { p_doc: ana.doc, p_revision: 0 })).error?.code).toBe('GR004');
    const broken = { ...ana.doc, profile: { ...ana.doc.profile, bio: 'lost' }, links: [{ ...ana.doc.links[0], url: 'javascript:alert(1)' }] };
    expect((await ana.db.rpc('save_site', { p_doc: broken, p_revision: 1 })).error).not.toBeNull();
    expect((await ana.db.from('profiles').select('bio, revision').single()).data).toEqual({ bio: 'secret draft', revision: 1 });
    expect(await count(ana.db.from('social_links').select('id'))).toBe(2);
  });

  it('are invisible to visitors and to other users', async () => {
    for (const table of ['profiles', 'profile_themes', 'social_links', 'projects', 'profile_sections', 'profile_badges', 'analytics', 'reports', 'moderators', 'reserved_usernames']) {
      expect((await anon.from(table).select('*')).error, `anon ${table}`).not.toBeNull();
      const { data } = await bo.db.from(table).select('*');
      expect(JSON.stringify(data ?? []), `bo ${table}`).not.toContain(ana.profile);
    }
  });

  it('cannot be changed by someone else', async () => {
    expect(await count(bo.db.from('profiles').update({ bio: 'hacked' }).eq('id', ana.profile).select())).toBe(0);
    expect(await count(bo.db.from('social_links').delete().eq('profile_id', ana.profile).select())).toBe(0);
    expect((await bo.db.from('social_links').insert({ profile_id: ana.profile, platform: 'x', url: 'https://x.com/a' })).error).not.toBeNull();
    expect((await bo.db.from('profiles').update({ user_id: ana.id }).eq('id', bo.profile)).error).not.toBeNull();
    expect((await anon.rpc('save_site', { p_doc: ana.doc, p_revision: 1 })).error).not.toBeNull();
    expect((await ana.db.from('profiles').select('bio').single()).data?.bio).toBe('secret draft');
  });

  it('cannot grant themselves anything', async () => {
    for (const patch of [{ featured: true }, { published: true }, { suspended_at: null }]) {
      expect((await bo.db.from('profiles').update(patch).eq('id', bo.profile)).error, JSON.stringify(patch)).not.toBeNull();
    }
    expect((await bo.db.from('moderators').insert({ user_id: bo.id })).error).not.toBeNull();
    expect((await bo.db.from('profile_badges').insert({ profile_id: bo.profile, badge: 'verified' })).error).not.toBeNull();
    expect((await bo.db.from('profiles').update({ uid: 1 }).eq('id', bo.profile)).error).not.toBeNull();
    expect((await bo.db.from('published_sites').insert({ profile_id: bo.profile, username: 'x', display_name: '', category: 'other', template: 'card', snapshot: {}, discoverable: true })).error).not.toBeNull();
  });

  it('are limited in size', async () => {
    const rows = Array.from({ length: 25 }, () => ({ profile_id: bo.profile, platform: 'x', url: 'https://x.com/a' }));
    expect((await bo.db.from('social_links').insert(rows)).error?.code).toBe('GR002');
  });
});

describe('usernames', () => {
  const rename = async (name: string) => (await bo.db.from('profiles').update({ username: name }).eq('id', bo.profile)).error;
  it('protect routes, the brand and other people', async () => {
    for (const name of ['admin', 'dashboard', 'grej', 'grej-lol', 'grej-support', 'official_grej', 'a-p-i', 'Login', 'sup-port']) {
      expect((await rename(name))?.code, name).toBe('GR001');
    }
    expect((await rename(ana.username))?.code).toBe('23505');
    expect((await rename(ana.username.toUpperCase()))?.code).toBe('23505');
    expect((await rename('no spaces'))?.code).toBe('23514');
    expect((await anon.rpc('username_status', { p_name: 'admin' })).data).toBe('reserved');
    expect((await anon.rpc('username_status', { p_name: ana.username })).data).toBe('taken');
    expect((await anon.rpc('username_status', { p_name: `free-${run}` })).data).toBe('available');
  });
});

describe('publishing', () => {
  const visit = (name: string) => anon.rpc('get_public_site', { p_username: name }).maybeSingle<{ snapshot: SiteDoc }>();

  it('shows the snapshot, without hidden items or private data', async () => {
    expect((await visit(ana.username)).data).toBeNull();
    expect((await ana.db.rpc('publish_site')).data).toBe(ana.username);
    const { data } = await visit(ana.username);
    expect(data?.snapshot.links.map((l) => l.platform)).toEqual(['github']);
    const text = JSON.stringify(data);
    for (const secret of ['hidden one', 'x.com/hidden', '@example.com', ana.id, 'revision', 'user_id']) expect(text, secret).not.toContain(secret);
  });

  it('keeps later edits private until the next publish', async () => {
    ana.doc.profile.bio = 'new words';
    await ana.db.rpc('save_site', { p_doc: ana.doc, p_revision: 1 });
    expect((await visit(ana.username)).data?.snapshot.profile.bio).toBe('secret draft');
    await ana.db.rpc('publish_site');
    expect((await visit(ana.username)).data?.snapshot.profile.bio).toBe('new words');
  });

  const listed = async () => (await anon.from('published_sites').select('username').eq('username', ana.username)).data?.length;
  it('lets people leave discovery and keep their address', async () => {
    expect(await listed()).toBe(1);
    await ana.db.from('profiles').update({ discoverable: false }).eq('id', ana.profile);
    expect(await listed()).toBe(0);
    expect((await visit(ana.username)).data).not.toBeNull();
    await ana.db.from('profiles').update({ discoverable: true }).eq('id', ana.profile);
  });

  it('follows a username change at once', async () => {
    const next = `ana2-${run}`;
    await ana.db.from('profiles').update({ username: next }).eq('id', ana.profile);
    expect((await visit(ana.username)).data).toBeNull();
    expect((await visit(next)).data).not.toBeNull();
    ana.username = next;
  });
});

describe('analytics', () => {
  it('counts a visitor once and shows numbers only to the owner', async () => {
    const hit = (event: string, target: string, who: string) => anon.rpc('track_event', { p_username: ana.username, p_event: event, p_target: target, p_visitor: who });
    await hit('view', '', 'v1'); await hit('view', '', 'v1'); await hit('view', '', 'v2'); await hit('link_click', 'GitHub', 'v1');
    const { data } = await ana.db.rpc('site_analytics', { p_days: 7 });
    expect(data.days).toHaveLength(7);
    expect(data.days.at(-1)).toMatchObject({ views: 2, visitors: 2 });
    expect(data).toMatchObject({ clicks: 1, top: [{ target: 'GitHub', clicks: 1 }] });
    expect((await bo.db.rpc('site_analytics', { p_days: 7 })).data.days.at(-1).views).toBe(0);
    expect((await anon.rpc('site_analytics')).error).not.toBeNull();
    expect((await hit('made_up', '', 'v1')).error).not.toBeNull();
  });
});

describe('moderation', () => {
  it('takes reports from anyone and acts only for moderators', async () => {
    expect((await anon.rpc('report_site', { p_username: ana.username, p_reason: 'spam', p_details: 'x' })).error).toBeNull();
    expect((await bo.db.rpc('moderate_site', { p_username: ana.username, p_action: 'suspend' })).error?.code).toBe('42501');
    expect((await bo.db.rpc('moderation_queue')).data).toEqual([]);
    expect((await anon.rpc('moderation_queue')).error).not.toBeNull();
    expect((await bo.db.rpc('admin_people')).data).toEqual([]);
    expect((await anon.rpc('admin_people')).error).not.toBeNull();

    await admin.from('moderators').insert({ user_id: bo.id });
    expect((await bo.db.rpc('moderation_queue')).data).toEqual(expect.arrayContaining([expect.objectContaining({ username: ana.username, reason: 'spam' })]));
    expect((await bo.db.rpc('moderate_site', { p_username: ana.username, p_action: 'suspend' })).error).toBeNull();
    expect((await anon.rpc('get_public_site', { p_username: ana.username }).maybeSingle()).data).toBeNull();

    // A suspended owner cannot get back online by republishing.
    expect((await ana.db.rpc('publish_site')).error?.code).toBe('GR005');
    await ana.db.rpc('unpublish_site');
    expect((await ana.db.rpc('publish_site')).error?.code).toBe('GR005');
    await bo.db.rpc('moderate_site', { p_username: ana.username, p_action: 'unsuspend' });
    expect((await ana.db.rpc('publish_site')).error).toBeNull();
  });
});

describe('badges', () => {
  it('come from the database or a moderator, never from the owner', async () => {
    const badges = async () => (await anon.rpc('get_public_site', { p_username: ana.username }).maybeSingle<{ badges: string[] }>()).data?.badges;
    expect(await badges()).toContain('early');
    expect((await ana.db.rpc('moderate_site', { p_username: ana.username, p_action: 'grant:verified' })).error?.code).toBe('42501');
    expect((await bo.db.rpc('moderate_site', { p_username: ana.username, p_action: 'grant:verified' })).error).toBeNull();
    expect((await bo.db.rpc('moderate_site', { p_username: ana.username, p_action: 'grant:king' })).error).not.toBeNull();
    expect(await badges()).toEqual(expect.arrayContaining(['early', 'verified']));
    expect((await ana.db.rpc('my_badges')).data).toContain('verified');
    const found = (await bo.db.rpc('admin_people', { p_query: ana.username.toUpperCase() })).data;
    expect(found).toEqual([expect.objectContaining({ username: ana.username, badges: expect.arrayContaining(['verified']), total: 1 })]);
    await bo.db.rpc('moderate_site', { p_username: ana.username, p_action: 'revoke:verified' });
    expect(await badges()).not.toContain('verified');
  });
});

describe('storage', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  it('accepts images in your own folder only', async () => {
    const put = (who: SupabaseClient, path: string, type: string) => who.storage.from('media').upload(path, png, { contentType: type });
    expect((await put(ana.db, `${ana.profile}/a.png`, 'image/png')).error).toBeNull();
    expect((await put(bo.db, `${ana.profile}/b.png`, 'image/png')).error).not.toBeNull();
    expect((await put(anon, `${ana.profile}/c.png`, 'image/png')).error).not.toBeNull();
    expect((await put(ana.db, `${ana.profile}/f.woff2`, 'font/woff2')).error).toBeNull();
    expect((await put(ana.db, `${ana.profile}/d.svg`, 'image/svg+xml')).error).not.toBeNull();
    expect((await put(ana.db, `${ana.profile}/e.html`, 'text/html')).error).not.toBeNull();
    expect((await bo.db.storage.from('media').remove([`${ana.profile}/a.png`])).data).toEqual([]);
    expect((await ana.db.storage.from('media').remove([`${ana.profile}/a.png`])).data).toHaveLength(1);
  });
});

describe('leaving', () => {
  it('deletes only your own account, and everything in it', async () => {
    expect((await anon.rpc('delete_my_account')).error).not.toBeNull();
    expect((await ana.db.rpc('delete_my_account')).error).toBeNull();
    expect((await anon.rpc('get_public_site', { p_username: ana.username }).maybeSingle()).data).toBeNull();
    expect((await admin.from('profile_themes').select('id').eq('profile_id', ana.profile)).data).toEqual([]);
    expect((await admin.auth.admin.getUserById(bo.id)).data.user?.id).toBe(bo.id);
  });
});
