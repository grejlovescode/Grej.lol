import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, inkOn } from '@/lib/site/color';
import { AESTHETICS, answersSchema, ATMOSPHERES, FEATURES, GOALS, recommend, starterSite, type Answers } from '@/lib/onboarding';
import { CATEGORY_KEYS, TEMPLATE_SLUGS } from '@/lib/site/options';
import { parseSite } from '@/lib/site/parse';
import { siteSchema, themeSchema } from '@/lib/site/schema';
import { embedFor, isLinkUrl, normalizeLink } from '@/lib/site/urls';
import { safeNext } from '@/lib/safe-next';
import { usernameSchema } from '@/lib/username';
import { applyPreset, defaultTheme, TEMPLATES } from '@/templates/themes';

const migrations = readdirSync('supabase/migrations').sort().map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
const answers = (a: Partial<Answers> = {}): Answers => ({ identity: 'other', goal: 'personal', aesthetic: 'minimal', atmosphere: 'calm', features: [], ...a });

describe('recommendations', () => {
  const all = CATEGORY_KEYS.flatMap((identity) => Object.keys(GOALS).flatMap((goal) => Object.keys(AESTHETICS).flatMap((aesthetic) =>
    Object.keys(ATMOSPHERES).map((atmosphere) => answersSchema.parse({ identity, goal, aesthetic, atmosphere, features: ['projects'] })))));

  it('gives exactly four different templates for every possible combination', () => {
    for (const a of all) {
      const r = recommend(a);
      expect(r).toHaveLength(4);
      expect(new Set(r.map((x) => x.template)).size).toBe(4);
      expect(r.map((x) => x.score)).toEqual(r.map((x) => x.score).sort((x, y) => y - x));
    }
  });
  it('depends on the answers and is stable', () => {
    expect(new Set(all.map((a) => recommend(a)[0]!.template)).size).toBe(4);
    expect(recommend(all[40]!)).toEqual(recommend(all[40]!));
    expect(recommend(answers({ aesthetic: 'brutalist', atmosphere: 'aggressive' }))[0]!.template).toBe('monolith');
    expect(recommend(answers({ aesthetic: 'dark', atmosphere: 'mysterious' }))[0]!.template).toBe('afterdark');
    expect(recommend(answers({ aesthetic: 'minimal', atmosphere: 'professional' }))[0]!.template).toBe('index');
    expect(recommend(answers({ aesthetic: 'cyber', atmosphere: 'unconventional' }))[0]!.template).toBe('glitch');
  });
  it('builds a valid starter site with a slot for each feature', () => {
    const site = starterSite({ displayName: 'Grej', answers: answers({ features: Object.keys(FEATURES) as Answers['features'] }), template: 'glitch', preset: 'void', newId: () => crypto.randomUUID() });
    expect(siteSchema.safeParse(site).success).toBe(true);
    expect(site.links.map((l) => l.platform)).toEqual(['github', 'discord', 'instagram', 'x', 'youtube']);
    expect(site.sections.map((s) => s.type)).toEqual(['text', 'projects', 'music', 'list', 'links']);
  });
});

describe('templates', () => {
  it('match the catalogue seeded in the database', () => {
    for (const slug of TEMPLATE_SLUGS) expect(migrations).toMatch(new RegExp(`\\('${slug}',\\s+'${TEMPLATES[slug].name}'`));
  });
  it('have valid defaults and readable palettes', () => {
    for (const slug of TEMPLATE_SLUGS) for (const p of TEMPLATES[slug].presets) {
      expect(themeSchema.safeParse(applyPreset(defaultTheme(slug), p)).error).toBeUndefined();
      expect(contrast(p.colors.text, p.colors.background), `${slug}/${p.id} text`).toBeGreaterThan(4.5);
      expect(contrast(p.colors.muted, p.colors.background), `${slug}/${p.id} muted`).toBeGreaterThan(4.5);
    }
  });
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
      template: 'index',
      profile: { displayName: 'Ok', avatarUrl: 'javascript:alert(1)' },
      theme: { colors: { background: 'red;} body{display:none', text: '#123456' }, typography: { bodySize: 9000 } },
      links: [{ id: crypto.randomUUID(), platform: 'x', label: '', url: 'javascript:alert(1)', visible: true }],
    });
    expect(site.profile).toMatchObject({ displayName: 'Ok', avatarUrl: '' });
    expect(site.theme.colors.background).toBe(defaultTheme('index').colors.background);
    expect(site.theme.colors.text).toBe('#123456');
    expect(site.theme.typography.bodySize).toBe(16);
    expect(site.links).toEqual([]);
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
