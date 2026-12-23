import { defaultTheme, applyLook, LAYOUTS, LOOK_KEYS } from '@/templates/themes';
import { FONT_KEYS, TEMPLATE_SLUGS, WORLD_KEYS, type TemplateSlug } from './options';
import { parseTheme, toTemplateSlug } from './parse';
import type { SiteDoc, SiteTheme } from './types';

/** A design without anything that belongs to its owner: no uploads, songs, fonts or accounts. */
export type Look = { template: TemplateSlug; theme: SiteTheme };

export function toLook({ template, theme }: Pick<SiteDoc, 'template' | 'theme'>): Look {
  const plain = defaultTheme(template);
  const { background: b, effects: e, typography: t, layout } = theme;
  const ours = b.imageUrl.startsWith('/samples/');
  const font = (key: string) => (key.startsWith('custom-') ? 'geist' : key) as typeof t.headingFont;
  return {
    template,
    theme: {
      colors: theme.colors,
      typography: { ...t, headingFont: font(t.headingFont), bodyFont: font(t.bodyFont), customFonts: [] },
      background: { ...b, type: b.type === 'video' || (b.type === 'image' && !ours) ? 'gradient' : b.type, imageUrl: ours ? b.imageUrl : '', videoUrl: '', slides: b.slides.filter((u) => u.startsWith('/samples/')) },
      effects: { ...plain.effects, entrance: e.entrance, hover: e.hover, ambient: e.ambient, name: e.name, bio: e.bio, cursor: e.cursor === 'custom' ? 'none' : e.cursor },
      layout: { ...layout, hiddenBadges: [], remix: true },
    },
  };
}

/** Reads a look from the browser's storage or a form. Anything invalid falls back to the default. */
export function parseLook(text: unknown): Look | null {
  if (typeof text !== 'string' || text === '' || text.length > 20_000) return null;
  try {
    const raw = JSON.parse(text) as { template?: unknown; theme?: unknown };
    const template = toTemplateSlug(raw.template);
    return toLook({ template, theme: parseTheme(raw.theme, template) });
  } catch {
    return null;
  }
}

const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

/** A random design that still works: colors come from a tested look, everything around them is free. */
export function surprise(theme: SiteTheme): Look {
  const template = any(TEMPLATE_SLUGS);
  // A person's own picture or video always stays.
  const own = theme.background.type === 'video' || (theme.background.type === 'image' && /^https?:/.test(theme.background.imageUrl));
  const t = applyLook(own ? theme : { ...theme, background: { ...theme.background, type: 'image', imageUrl: '', slides: [] } }, any(LOOK_KEYS));
  const mono = t.colors.background > '#c';
  return {
    template,
    theme: {
      ...t,
      typography: { ...t.typography, headingFont: any(FONT_KEYS), nameScale: any([1, 1.15, 1.3]) },
      background: own ? t.background : { ...t.background, type: Math.random() < 0.6 ? 'world' : 'image', world: any(WORLD_KEYS) },
      effects: { ...t.effects, name: mono ? 'none' : any(['none', 'glow', 'shimmer'] as const), ambient: any(['none', 'none', 'snow', 'stars', 'petals', 'grain'] as const) },
      layout: {
        ...t.layout, ...LAYOUTS[template].layout, finish: any(['none', 'gloss', 'holo'] as const), cardRadius: any([0, 8, 18, 28, 40]), thickness: any([0, 10, 18, 30]), depth: any([0.4, 0.7, 1]),
        cardOpacity: any([0.35, 0.5, 0.7]), avatarRadius: any([0, 14, 50]), linkStyle: any(['icons', 'icons', 'buttons'] as const), linkColor: any(['text', 'accent'] as const),
      },
    },
  };
}

const KEY = 'grej-look';

/** A design someone made or picked up before they had an account waits in their own browser. */
export function keepLook(look: Look | null) {
  try {
    if (look) localStorage.setItem(KEY, JSON.stringify(look)); else localStorage.removeItem(KEY);
    dispatchEvent(new Event(KEY));
  } catch { /* storage is off: they start from the default */ }
}

let last: { text: string | null; look: Look | null } = { text: null, look: null };
export function readLook(): Look | null {
  let text: string | null = null;
  try { text = localStorage.getItem(KEY); } catch { /* storage is off */ }
  if (text !== last.text) last = { text, look: parseLook(text) };
  return last.look;
}
export function subscribeLook(changed: () => void) {
  addEventListener(KEY, changed);
  addEventListener('storage', changed);
  return () => { removeEventListener(KEY, changed); removeEventListener('storage', changed); };
}
