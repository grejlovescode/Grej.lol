import type { SiteTheme, Colors, Typography } from '@/lib/site/types';
import type { TemplateSlug } from '@/lib/site/options';

/**
 * Default look of each template, plus alternative palettes. Plain data with no
 * React, so the server, the recommender and the tests can all use it.
 */

export type Preset = {
  id: string;
  name: string;
  colors: Colors;
  typography?: Partial<Typography>;
  gradient?: [string, string];
  /** Built-in background, for templates that start with one. */
  image?: string;
};

type TemplateData = {
  name: string;
  line: string;
  /** Has a card whose surface can be adjusted. */
  card?: boolean;
  category: string;
  /** Names of the two arrangements offered under Appearance > Layout. */
  variants: { a: string; b: string };
  theme: SiteTheme;
  /** The first preset is the default palette. */
  presets: [Preset, ...Preset[]];
};

const show = { showAvatar: true, showCover: true, showStatus: true, showLocation: true, showBio: true };
const card = { showViews: true, linkStyle: 'design', cardOpacity: 0.45, cardBlur: 18, cardRadius: 18, cardWidth: 560, cardTilt: true } as const;
const extras = { cursorUrl: '', name: 'none', enter: false, enterText: 'click to enter', audioUrl: '', audioTitle: '', volume: 0.4 } as const;

function theme(
  colors: Colors,
  type: Omit<Typography, 'nameScale' | 'headingCase' | 'bodyWeight'>,
  rest: { effects: Pick<SiteTheme['effects'], 'entrance' | 'hover' | 'ambient' | 'cursor'> & Partial<SiteTheme['effects']>; align?: SiteTheme['layout']['align']; type?: 'solid' | 'gradient' | 'image'; image?: string; dim?: number; gradient: [string, string] },
): SiteTheme {
  return {
    colors,
    typography: { nameScale: 1, headingCase: 'design', bodyWeight: 400, ...type },
    background: {
      type: rest.type ?? 'solid', gradientFrom: rest.gradient[0], gradientTo: rest.gradient[1], gradientAngle: 180,
      imageUrl: rest.image ?? '', videoUrl: '', dim: rest.dim ?? 0.55, blur: 0, position: 'center', pattern: 'none', patternSize: 28, patternOpacity: 0.4,
    },
    effects: { ...extras, ...rest.effects },
    layout: { variant: 'a', spacing: 1, align: rest.align ?? 'left', ...show, ...card },
  };
}

const c = (background: string, text: string, muted: string, accent: string, border: string): Colors => ({ background, text, muted, accent, border });

const monolith = c('#dedcd7', '#141413', '#55534e', '#d9431e', '#141413');
const afterdark = c('#0b0908', '#f6efe6', '#c3b7aa', '#eab274', '#6a5646');
const index = c('#f6f7f5', '#161a18', '#5f6763', '#1f6b4a', '#d3d8d4');
const glitch = c('#ecebe7', '#121212', '#5a5955', '#ff4f81', '#121212');
const acid = c('#d6ff3f', '#0c0f05', '#434d1c', '#ff2f7e', '#0c0f05');

export const TEMPLATES: Record<TemplateSlug, TemplateData> = {
  monolith: {
    name: 'Monolith',
    line: 'A strong name, hard edges and heavy rules. Built like a wall.',
    category: 'Brutalist',
    variants: { a: 'Tower', b: 'Split' },
    theme: theme(monolith, {
      headingFont: 'anton', bodyFont: 'host-grotesk', headingScale: 1, headingWeight: 400, bodySize: 17, lineHeight: 1.5, letterSpacing: -0.005,
    }, { effects: { entrance: 'wipe', hover: 'invert', ambient: 'none', cursor: 'none' }, gradient: ['#dedcd7', '#c3c0b8'] }),
    presets: [
      { id: 'concrete', name: 'Concrete', colors: monolith },
      { id: 'basalt', name: 'Basalt', colors: c('#151515', '#eeece6', '#a09d95', '#ff5a2b', '#eeece6') },
      { id: 'signal', name: 'Signal', colors: c('#f0502a', '#0d0d0c', '#2e0d03', '#fff4e6', '#0d0d0c') },
      { id: 'marble', name: 'Marble', colors: c('#f0eeea', '#1b1916', '#66605a', '#8a6a2f', '#1b1916'), typography: { headingFont: 'archivo', headingWeight: 600, letterSpacing: -0.04 } },
    ],
  },
  afterdark: {
    name: 'Afterdark',
    line: 'One card over a full-screen scene. Your name, your links, your music.',
    category: 'Cinematic',
    card: true,
    variants: { a: 'Card', b: 'No card' },
    theme: theme(afterdark, {
      headingFont: 'geist', bodyFont: 'geist', headingScale: 1, headingWeight: 600, bodySize: 15, lineHeight: 1.6, letterSpacing: -0.03,
    }, { effects: { entrance: 'rise', hover: 'none', ambient: 'none', cursor: 'none', name: 'glow' }, align: 'center', type: 'image', image: '/samples/night-2.webp', dim: 0.2, gradient: ['#1d1511', '#060505'] }),
    presets: [
      { id: 'ember', name: 'Ember', colors: afterdark, gradient: ['#1d1511', '#060505'], image: '/samples/night-2.webp' },
      { id: 'noir', name: 'Noir', colors: c('#080808', '#ededed', '#a6a6a6', '#ffffff', '#4a4a4a'), gradient: ['#181818', '#040404'], image: '/samples/smoke-1.webp' },
      { id: 'gilt', name: 'Gilt', colors: c('#0d120f', '#efe8d4', '#b4b8a6', '#cfae5b', '#4a574e'), gradient: ['#18231c', '#070a08'], image: '/samples/sky-2.webp' },
      { id: 'sakura', name: 'Sakura', colors: c('#0d090b', '#fff0f4', '#c9b1b9', '#ffb7ca', '#6b4a56'), gradient: ['#2a171e', '#080506'], image: '/samples/smoke-2.webp' },
      { id: 'dusk', name: 'Dusk', colors: c('#10121a', '#f3ece6', '#b7bac6', '#ff9466', '#4b5169'), gradient: ['#4a2430', '#0c0e15'], image: '/samples/sky-1.webp' },
    ],
  },
  index: {
    name: 'Index',
    line: 'An editorial contents page. Everything listed, nothing shouted.',
    category: 'Editorial',
    variants: { a: 'Margin', b: 'Column' },
    theme: theme(index, {
      headingFont: 'newsreader', bodyFont: 'instrument-sans', headingScale: 1, headingWeight: 400, bodySize: 16, lineHeight: 1.6, letterSpacing: -0.02,
    }, { effects: { entrance: 'rise', hover: 'shift', ambient: 'none', cursor: 'none' }, gradient: ['#f6f7f5', '#dfe6e1'] }),
    presets: [
      { id: 'leaf', name: 'Leaf', colors: index },
      { id: 'ink', name: 'Ink', colors: c('#ffffff', '#111111', '#666666', '#111111', '#dddddd') },
      { id: 'night', name: 'Night edition', colors: c('#121413', '#eceeec', '#949b97', '#8fd1af', '#2b302d') },
      { id: 'primary', name: 'Primary', colors: c('#fdf6f0', '#22201e', '#716a64', '#d9361e', '#ecdfd3'), typography: { headingFont: 'bricolage', headingWeight: 600 } },
    ],
  },
  glitch: {
    name: 'Glitch',
    line: 'Cut type and loose windows that visitors can move around.',
    category: 'Experimental',
    variants: { a: 'Scattered', b: 'Stacked' },
    theme: theme(glitch, {
      headingFont: 'syne', bodyFont: 'dm-mono', headingScale: 1, headingWeight: 700, bodySize: 15, lineHeight: 1.6, letterSpacing: -0.04,
    }, { effects: { entrance: 'rise', hover: 'invert', ambient: 'none', cursor: 'none' }, gradient: ['#ecebe7', '#f3c3d0'] }),
    presets: [
      { id: 'static', name: 'Static', colors: glitch },
      { id: 'acid', name: 'Acid', colors: acid },
      { id: 'void', name: 'Void', colors: c('#0b0b0c', '#f2f2ee', '#9c9c96', '#ff4b2e', '#f2f2ee') },
      { id: 'bubblegum', name: 'Bubblegum', colors: c('#ff9de0', '#1a0713', '#5e1f48', '#ffef3e', '#1a0713') },
      { id: 'terminal', name: 'Terminal', colors: c('#06140f', '#b9ffd9', '#69a888', '#ffd23e', '#b9ffd9'), typography: { headingFont: 'pixelify', headingWeight: 600, letterSpacing: -0.02 } },
    ],
  },
};

export function applyPreset(theme: SiteTheme, preset: Preset): SiteTheme {
  return {
    ...theme,
    colors: { ...preset.colors },
    typography: { ...theme.typography, ...preset.typography },
    background: preset.gradient
      ? {
          ...theme.background, gradientFrom: preset.gradient[0], gradientTo: preset.gradient[1],
          // Swap one built-in scene for another, but never someone's own picture.
          imageUrl: preset.image && (theme.background.imageUrl === '' || theme.background.imageUrl.startsWith('/samples/')) ? preset.image : theme.background.imageUrl,
        }
      : { ...theme.background, gradientFrom: preset.colors.background },
  };
}

export function defaultTheme(slug: TemplateSlug, presetId?: string): SiteTheme {
  const t = TEMPLATES[slug];
  const preset = t.presets.find((p) => p.id === presetId);
  return structuredClone(preset ? applyPreset(t.theme, preset) : t.theme);
}

/** Built-in backgrounds offered in the editor. */
export const SCENES = ['night-1', 'night-2', 'night-3', 'smoke-1', 'smoke-2', 'smoke-3', 'sky-1', 'sky-2', 'slab-1'].map((n) => `/samples/${n}.webp`);
