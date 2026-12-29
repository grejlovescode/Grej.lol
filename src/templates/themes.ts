import type { TemplateSlug } from '@/lib/site/options';
import type { Colors, SiteTheme, Typography } from '@/lib/site/types';

/** Layouts and looks. Plain data with no React, so the server and the tests can use it too. */

export const LAYOUTS: Record<TemplateSlug, { name: string; line: string; layout: Partial<SiteTheme['layout']> }> = {
  card: { name: 'Card', line: 'Everything centered on one card.', layout: { align: 'center', cardWidth: 560 } },
  banner: { name: 'Banner', line: 'A cover image on top, details below.', layout: { align: 'left', cardWidth: 600 } },
  split: { name: 'Wide', line: 'Avatar on one side, the rest next to it.', layout: { align: 'left', cardWidth: 760 } },
  bare: { name: 'No card', line: 'Straight on the background.', layout: { align: 'center', cardWidth: 620 } },
  prism: { name: 'Prism', line: 'A solid that turns. Every section gets a side of its own.', layout: { align: 'center', cardWidth: 460 } },
  orbit: { name: 'Orbit', line: 'Links circle around the avatar.', layout: { align: 'center', cardWidth: 520 } },
  tunnel: { name: 'Tunnel', line: 'Cards lined up into the distance.', layout: { align: 'center', cardWidth: 500 } },
  poster: { name: 'Poster', line: 'Your name fills the screen, and each section gets a screen of its own.', layout: { align: 'left', cardWidth: 560 } },
};

export type Look = {
  name: string; colors: Colors; image: string; gradient: [string, string];
  typography?: Partial<Typography>; effects?: Partial<SiteTheme['effects']>; dim?: number;
};

const c = (background: string, text: string, muted: string, accent: string, border: string): Colors => ({ background, text, muted, accent, border });
const scene = (name: string) => `/samples/${name}.webp`;

/** One tap changes colors, background, font and effects together. */
export const LOOKS = {
  sakura: { name: 'Sakura', colors: c('#0d090b', '#fff0f4', '#c9b1b9', '#ffb7ca', '#6b4a56'), gradient: ['#2a171e', '#080506'], image: scene('petal-1'), effects: { ambient: 'petals' } },
  noir: { name: 'Noir', colors: c('#080808', '#ededed', '#a6a6a6', '#ffffff', '#4a4a4a'), gradient: ['#181818', '#040404'], image: scene('smoke-1'), effects: { ambient: 'snow' } },
  ember: { name: 'Ember', colors: c('#0b0908', '#f6efe6', '#c3b7aa', '#eab274', '#6a5646'), gradient: ['#1d1511', '#060505'], image: scene('night-2') },
  dusk: { name: 'Dusk', colors: c('#10121a', '#f3ece6', '#b7bac6', '#ff9466', '#4b5169'), gradient: ['#4a2430', '#0c0e15'], image: scene('sky-1'), effects: { ambient: 'stars' } },
  moss: { name: 'Moss', colors: c('#0a110f', '#e6f2ec', '#a3b8ae', '#7fe0ac', '#3c574b'), gradient: ['#143026', '#050908'], image: scene('sky-2'), typography: { headingFont: 'space-grotesk' } },
  rain: { name: 'Rain', colors: c('#090c10', '#e6edf3', '#a2b0bd', '#9cc9ff', '#3f4d5c'), gradient: ['#1a2632', '#05070a'], image: scene('city-1'), typography: { headingFont: 'jetbrains-mono', bodyFont: 'jetbrains-mono', bodySize: 14 }, effects: { ambient: 'rain' } },
  crimson: { name: 'Crimson', colors: c('#0d0607', '#ffecec', '#c7a5a6', '#ff4d55', '#6b2f33'), gradient: ['#3a0d11', '#070304'], image: scene('smoke-4'), typography: { headingFont: 'unbounded', headingWeight: 600 } },
  gothic: { name: 'Gothic', colors: c('#050303', '#f6eeee', '#b9a5a5', '#e8141f', '#5a2226'), gradient: ['#3d0509', '#050303'], image: scene('smoke-4'), typography: { headingFont: 'blackletter', headingWeight: 400 }, effects: { name: 'none' } },
  paper: { name: 'Paper', colors: c('#f4f2ee', '#191816', '#5f5b54', '#b8412a', '#b9b3a7'), gradient: ['#ffffff', '#ddd8cd'], image: scene('fog-1'), typography: { headingFont: 'instrument-serif', headingWeight: 400, nameScale: 1.25 }, effects: { name: 'none' }, dim: 0.1 },
} satisfies Record<string, Look>;
export type LookKey = keyof typeof LOOKS;
export const LOOK_KEYS = Object.keys(LOOKS) as LookKey[];

const BASE: SiteTheme = {
  colors: LOOKS.sakura.colors,
  typography: {
    headingFont: 'geist', bodyFont: 'geist', customFonts: [], headingScale: 1, nameScale: 1, headingWeight: 600, headingCase: 'none',
    bodyWeight: 400, bodySize: 15, lineHeight: 1.6, letterSpacing: -0.03,
  },
  background: {
    type: 'image', gradientFrom: '#2a171e', gradientTo: '#080506', gradientAngle: 180, imageUrl: LOOKS.sakura.image, videoUrl: '', slides: [], slideSeconds: 8, world: 'mercury', worldSpeed: 1, parallax: true,
    dim: 0.2, blur: 0, position: 'center', pattern: 'none', patternSize: 28, patternOpacity: 0.4,
  },
  effects: {
    entrance: 'rise', hover: 'none', ambient: 'none', cursor: 'none', cursorUrl: '', name: 'glow', bio: 'none',
    enter: false, enterText: 'click to enter', tracks: [], shuffle: false, pulse: true, volume: 0.4, showPlayer: true, discordId: '', discordCard: 'full',
  },
  layout: {
    spacing: 1, align: 'center', showAvatar: true, showStatus: true, showLocation: true, showBio: true, showViews: true, showUid: false,
    hiddenBadges: [], avatarSize: 100, avatarRadius: 50, linkStyle: 'icons', linkColor: 'text', linkGlow: true,
    cardOpacity: 0.45, cardBlur: 18, cardRadius: 20, cardWidth: 560, motion: 1, depth: 0.7, thickness: 16, finish: 'gloss', remix: true,
  },
};

/** Changes the look and leaves the layout, sizes, uploads and music alone. */
export function applyLook(theme: SiteTheme, key: LookKey): SiteTheme {
  const look: Look = LOOKS[key];
  const { headingFont, bodyFont, headingWeight, nameScale, bodySize } = BASE.typography;
  // A person's own picture or video stays. Only built-in scenes are swapped.
  const own = theme.background.type === 'video' || theme.background.type === 'world' || (theme.background.type === 'image' && !theme.background.imageUrl.startsWith('/samples/') && theme.background.imageUrl !== '');
  return {
    ...theme,
    colors: { ...look.colors },
    typography: { ...theme.typography, headingFont, bodyFont, headingWeight, nameScale, bodySize, ...look.typography },
    background: {
      ...theme.background, gradientFrom: look.gradient[0], gradientTo: look.gradient[1],
      ...(!own && { type: 'image' as const, imageUrl: look.image, dim: look.dim ?? BASE.background.dim }),
    },
    // A glow around dark icons on a light page only looks like dirt.
    layout: { ...theme.layout, linkGlow: key !== 'paper' },
    effects: { ...theme.effects, ambient: 'none', name: 'glow', ...look.effects },
  };
}

export function defaultTheme(layout: TemplateSlug, look: LookKey = 'sakura'): SiteTheme {
  const theme = applyLook(structuredClone(BASE), look);
  return { ...theme, layout: { ...theme.layout, ...LAYOUTS[layout].layout } };
}

/** Built-in backgrounds offered in the editor. */
export const SCENES = ['petal-1', 'petal-2', 'smoke-1', 'smoke-2', 'smoke-3', 'smoke-4', 'night-1', 'night-2', 'night-3', 'sky-1', 'sky-2', 'city-1', 'city-2', 'fog-1'].map(scene);
