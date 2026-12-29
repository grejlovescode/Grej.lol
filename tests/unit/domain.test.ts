import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, inkOn } from '@/lib/site/color';
import { BADGE_KEYS, toBadges } from '@/lib/site/badges';
import { starterSite } from '@/lib/site/starter';
import { TEMPLATE_SLUGS } from '@/lib/site/options';
import { parseSite } from '@/lib/site/parse';
import { siteSchema, themeSchema } from '@/lib/site/schema';
import { embedFor, isLinkUrl, normalizeLink } from '@/lib/site/urls';
import { safeNext } from '@/lib/safe-next';
import { usernameSchema } from '@/lib/username';
import { SAMPLES } from '@/templates/samples';
import { ownDesign } from '@/templates/own';
import { parseLook, surprise, toLook } from '@/lib/site/look';
import { applyLook, defaultTheme, LAYOUTS, LOOK_KEYS, SCENES } from '@/templates/themes';

const migrations = readdirSync('supabase/migrations').sort().map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
it('starts everyone with a valid card', () => {
  expect(siteSchema.safeParse(starterSite('Grej')).error).toBeUndefined();
});

describe('looks and layouts', () => {
  it('match the catalogue seeded in the database', () => {
    for (const slug of TEMPLATE_SLUGS) expect(migrations).toMatch(new RegExp(`\\('${slug}',\\s+'${LAYOUTS[slug].name}'`));
  });
  it('are valid, readable and use pictures that exist', () => {
    for (const key of LOOK_KEYS) {
      const theme = applyLook(defaultTheme('card'), key);
      const { text, muted, background } = theme.colors;
      expect(themeSchema.safeParse(theme).error).toBeUndefined();
      expect(contrast(text, background), `${key} text`).toBeGreaterThan(4.5);
      expect(contrast(muted, background), `${key} muted`).toBeGreaterThan(4.5);
    }
    for (const url of [...SCENES, ...Object.values(SAMPLES).flatMap((d) => [d.profile.avatarUrl, d.profile.coverUrl, d.theme.background.imageUrl]).filter(Boolean)]) expect(existsSync(`public${url}`), url).toBe(true);
  });
  it('never replace a picture or a layout someone chose', () => {
    const mine = defaultTheme('card');
    mine.background.imageUrl = 'https://example.com/me.png';
    mine.layout.cardWidth = 700;
    const next = applyLook(mine, 'noir');
    expect(next.background.imageUrl).toBe('https://example.com/me.png');
    expect(next.layout.cardWidth).toBe(700);
    expect(next.colors.accent).toBe('#ffffff');
  });
});

describe('designs that travel', () => {
  it('leave everything personal behind', () => {
    const mine = defaultTheme('orbit');
    const id = crypto.randomUUID();
    const secret = 'https://example.com/private';
    mine.background = { ...mine.background, type: 'image', imageUrl: secret, slides: [secret], videoUrl: secret };
    mine.effects = { ...mine.effects, cursor: 'custom', cursorUrl: secret, discordId: '123456789012345678', tracks: [{ id, url: secret, title: 'private', artist: '', coverUrl: secret }] };
    mine.typography = { ...mine.typography, headingFont: `custom-${id}`, customFonts: [{ id, name: 'private', url: secret }] };
    const look = toLook({ template: 'orbit', theme: mine });
    expect(themeSchema.safeParse(look.theme).error).toBeUndefined();
    expect(JSON.stringify(look)).not.toMatch(/private|123456789|custom-/);
    expect(parseLook(JSON.stringify(look))).toEqual(look);
    expect(parseLook(JSON.stringify({ template: 'orbit', theme: mine }))).toEqual(look);
  });
  it('survive junk', () => {
    for (const bad of [null, '', '{', 'x'.repeat(30_000)]) expect(parseLook(bad)).toBeNull();
    expect(themeSchema.safeParse(parseLook('{"template":"x","theme":{"colors":{"text":"red;}"}}}')?.theme).success).toBe(true);
  });
  it('are always valid and readable when picked by chance', () => {
    const mine = defaultTheme('card');
    mine.background.imageUrl = 'https://example.com/me.png';
    for (let i = 0; i < 200; i++) {
      const { theme } = surprise(i % 2 ? mine : defaultTheme('card'));
      expect(themeSchema.safeParse(theme).error).toBeUndefined();
      expect(contrast(theme.colors.text, theme.colors.background)).toBeGreaterThan(4.5);
      if (i % 2) expect(theme.background).toMatchObject({ type: 'image', imageUrl: 'https://example.com/me.png' });
    }
  });
});

it('has the same badges in the app and the database', () => {
  for (const b of BADGE_KEYS) expect(migrations, b).toContain(`'${b}'`);
  expect(toBadges(['early', 'made-up'])).toEqual(['early']);
});

describe('links', () => {
  it('understands handles, bare domains and full links', () => {
    expect(normalizeLink('github', '@grej')).toBe('https://github.com/grej');
    expect(normalizeLink('github', 'github.com/grej')).toBe('https://github.com/grej');
    expect(normalizeLink('youtube', 'grejux')).toBe('https://youtube.com/@grejux');
    expect(normalizeLink('discord', 'discord.gg/abc')).toBe('https://discord.gg/abc');
    expect(normalizeLink('discord', 'grej')).toBeNull();
    expect(normalizeLink('email', 'me@example.com')).toBe('mailto:me@example.com');
    expect(normalizeLink('website', '')).toBe('');
  });
  it('refuses anything that could run code', () => {
    for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', ' vbscript:x', 'java\nscript:alert(1)', 'mailto:a@b.co?bcc=x']) {
      expect(isLinkUrl(bad.trim()), bad).toBe(false);
      expect(normalizeLink('website', bad), bad).toBeNull();
    }
  });
  it('only embeds known players', () => {
    expect(embedFor('https://open.spotify.com/track/abc123?si=1')?.src).toBe('https://open.spotify.com/embed/track/abc123');
    expect(embedFor('https://youtu.be/dQw4w9WgXcQ')?.src).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(embedFor('https://www.youtube.com/shorts/dQw4w9WgXcQ')).not.toBeNull();
    expect(embedFor('https://evil.com/https://open.spotify.com/track/abc')).toBeNull();
    expect(embedFor('https://open.spotify.com.evil.com/track/abc')).toBeNull();
    expect(embedFor('https://youtube.com/watch?v="><script>')).toBeNull();
  });
  it('never redirects off the site', () => {
    expect(safeNext('/editor?x=1', '/d')).toBe('/editor?x=1');
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', '/\t/evil.com', null, 'evil']) expect(safeNext(bad, '/d'), String(bad)).toBe('/d');
  });
});

describe('stored data', () => {
  it('is always renderable, whatever is in the database', () => {
    for (const junk of [null, 1, 'x', [], {}, { template: 'nope', theme: 5, links: {}, sections: [null] }]) {
      expect(siteSchema.safeParse(parseSite(junk)).success).toBe(true);
    }
  });
  it('drops bad fields and keeps good ones', () => {
    const site = parseSite({
      template: 'card',
      profile: { displayName: 'Ok', avatarUrl: 'javascript:alert(1)' },
      theme: { colors: { background: 'red;} body{display:none', text: '#123456' }, typography: { bodySize: 9000 } },
      links: [{ id: crypto.randomUUID(), platform: 'x', label: '', url: 'javascript:alert(1)', visible: true }],
    });
    expect(site.profile).toMatchObject({ displayName: 'Ok', avatarUrl: '' });
    expect(site.theme.colors.background).toBe(defaultTheme('card').colors.background);
    expect(site.theme.colors.text).toBe('#123456');
    expect(site.theme.typography.bodySize).toBe(15);
    expect(site.theme.effects.showPlayer, 'pages saved before the setting existed keep their player').toBe(true);
    expect(site.links).toEqual([]);
  });
});

describe('grej.lol/own', () => {
  it('gets its design from the code and keeps the words and links', () => {
    const before = SAMPLES.card;
    const after = ownDesign(before);
    expect(after).toMatchObject({ template: 'poster', profile: before.profile });
    expect(after.links.map((l) => l.url)).toEqual(before.links.map((l) => l.url));
    expect(after.projects.length).toBeGreaterThan(0);
    // Projects added in the editor win.
    const own = { ...before, projects: after.projects.slice(0, 1) };
    expect(ownDesign(own)).toMatchObject({ projects: own.projects, sections: own.sections });
    expect(after.theme.effects.showPlayer).toBe(false);
    expect(existsSync(`public${after.theme.effects.tracks[0]!.url}`)).toBe(true);
  });
});

describe('usernames', () => {
  it('follow the same rule as the database', () => {
    for (const good of ['abc', 'a-b', 'grej_1', 'a'.repeat(30)]) expect(usernameSchema.safeParse(good).success, good).toBe(true);
    for (const bad of ['ab', '-abc', 'abc-', 'a b c', 'a.b.c', 'ünï', 'a'.repeat(31), '../etc']) expect(usernameSchema.safeParse(bad).success, bad).toBe(false);
  });
  it('can never shadow a page of the app', () => {
    const list = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())
      .flatMap((d) => (d.name.startsWith('(') ? list(`${dir}/${d.name}`) : d.name.startsWith('[') ? [] : [d.name]));
    const routes = [...list('src/app'), ...(existsSync('public') ? readdirSync('public') : [])].map((r) => r.replace(/\..*$/, ''));
    expect(routes.length).toBeGreaterThan(1);
    for (const route of routes) expect(migrations, `"${route}" must be in reserved_usernames`).toContain(`'${route}'`);
  });
});

it('picks readable ink', () => {
  expect(inkOn('#ffffff')).toBe('#0a090a');
  expect(inkOn('#101010')).toBe('#ffffff');
});
