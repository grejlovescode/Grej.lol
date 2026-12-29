import { z } from 'zod';
import { BADGE_KEYS } from './badges';
import { FONT_KEYS, LIMITS, PLATFORM_KEYS, TEMPLATE_SLUGS, WORLD_KEYS, type AnyFont } from './options';
import { isHttpUrl, isLinkUrl } from './urls';

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const httpUrl = z.string().max(1000).refine((v) => v === '' || isHttpUrl(v), 'Must be a full https:// link');
/** Built-in backgrounds ship with the app and are the only relative addresses allowed. */
const imageUrl = z.string().max(1000).refine((v) => v === '' || isHttpUrl(v) || /^\/samples\/[a-z0-9-]+\.webp$/.test(v), 'Must be a full https:// link');
const num = (min: number, max: number) => z.number().min(min).max(max);

export const colorsSchema = z.object({ background: hex, text: hex, muted: hex, accent: hex, border: hex });

const font = z.custom<AnyFont>((v) => typeof v === 'string' && ((FONT_KEYS as readonly string[]).includes(v) || /^custom-[0-9a-f-]{36}$/.test(v)));
export const customFontSchema = z.object({ id: z.uuid(), name: z.string().max(60), url: httpUrl });

export const typographySchema = z.object({
  headingFont: font,
  bodyFont: font,
  customFonts: z.array(customFontSchema).max(LIMITS.fonts),
  /** Multiplies every heading size. */
  headingScale: num(0.5, 1.6),
  /** Extra size for the name alone, on top of headingScale. */
  nameScale: num(0.4, 1.8),
  headingWeight: num(300, 900),
  headingCase: z.enum(['none', 'uppercase', 'lowercase']),
  bodyWeight: num(300, 700),
  /** Pixels. */
  bodySize: num(13, 24),
  lineHeight: num(1.1, 2.1),
  /** Em, headings only. */
  letterSpacing: num(-0.08, 0.2),
});

export const backgroundSchema = z.object({
  type: z.enum(['solid', 'gradient', 'image', 'video', 'world']),
  gradientFrom: hex,
  gradientTo: hex,
  gradientAngle: num(0, 360),
  imageUrl,
  videoUrl: httpUrl,
  /** More pictures, shown in turn after the first one. */
  slides: z.array(imageUrl).max(LIMITS.slides),
  slideSeconds: num(3, 60),
  world: z.enum(WORLD_KEYS),
  worldSpeed: num(0, 3),
  /** Pictures and videos shift a little against the viewpoint. */
  parallax: z.boolean(),
  /** How much of the background colour is laid over an image or video, so text stays readable. */
  dim: num(0, 1),
  /** Pixels, images and video only. */
  blur: num(0, 40),
  position: z.enum(['top', 'center', 'bottom', 'left', 'right']),
  /** Drawn in the border colour over any background type. */
  pattern: z.enum(['none', 'dots', 'grid', 'lines', 'diagonal']),
  patternSize: num(8, 80),
  patternOpacity: num(0.05, 1),
});

export const trackSchema = z.object({ id: z.uuid(), url: httpUrl, title: z.string().max(80), artist: z.string().max(80), coverUrl: httpUrl });

export const effectsSchema = z.object({
  entrance: z.enum(['none', 'fade', 'rise', 'wipe']),
  hover: z.enum(['none', 'underline', 'shift', 'invert']),
  ambient: z.enum(['none', 'grain', 'drift', 'scanlines', 'snow', 'rain', 'stars', 'petals']),
  cursor: z.enum(['none', 'spotlight', 'crosshair', 'custom']),
  cursorUrl: httpUrl,
  name: z.enum(['none', 'glow', 'shimmer', 'typewriter']),
  /** 'typewriter' types each line of the bio in turn. */
  bio: z.enum(['none', 'typewriter']),
  /** Shows live Discord status, through Lanyard or our own bot. */
  /** The full activity with art and time, or one line. */
  discordCard: z.enum(['full', 'status']),
  discordId: z.string().regex(/^(\d{17,20})?$/, 'A Discord user ID has 17 to 20 digits'),
  /** A screen to click through first. Browsers only allow sound after a click. */
  enter: z.boolean(),
  enterText: z.string().max(40),
  tracks: z.array(trackSchema).max(LIMITS.tracks),
  shuffle: z.boolean(),
  /** The card and 3D backgrounds move with the bass. */
  pulse: z.boolean(),
  volume: num(0, 1),
  /** Off: visitors only get a volume control, and never see what is playing. */
  showPlayer: z.boolean(),
});

export const layoutSchema = z.object({
  spacing: num(0.5, 1.8),
  align: z.enum(['left', 'center', 'right']),
  showAvatar: z.boolean(),
  showStatus: z.boolean(),
  showLocation: z.boolean(),
  showBio: z.boolean(),
  showViews: z.boolean(),
  showUid: z.boolean(),
  hiddenBadges: z.array(z.enum(BADGE_KEYS)).max(BADGE_KEYS.length),
  /** Pixels. */
  avatarSize: num(56, 200),
  /** Percent: 0 is square, 50 is a circle. */
  avatarRadius: num(0, 50),
  linkStyle: z.enum(['icons', 'buttons']),
  linkColor: z.enum(['text', 'accent', 'brand']),
  linkGlow: z.boolean(),
  cardOpacity: num(0, 1),
  cardBlur: num(0, 40),
  cardRadius: num(0, 40),
  cardWidth: num(320, 900),
  /** How far things turn with the viewpoint. */
  motion: num(0, 2),
  /** How far the parts of the card float apart. */
  depth: num(0, 1.5),
  /** Pixels of glass behind the card. */
  thickness: num(0, 60),
  finish: z.enum(['none', 'gloss', 'holo']),
  /** Lets visitors start their own page from this design. */
  remix: z.boolean(),
});

export const themeSchema = z.object({
  colors: colorsSchema,
  typography: typographySchema,
  background: backgroundSchema,
  effects: effectsSchema,
  layout: layoutSchema,
});

export const profileSchema = z.object({
  displayName: z.string().max(60),
  bio: z.string().max(600),
  status: z.string().max(80),
  location: z.string().max(60),
  avatarUrl: httpUrl,
  coverUrl: httpUrl,
});

export const linkSchema = z.object({
  id: z.uuid(),
  platform: z.enum(PLATFORM_KEYS),
  label: z.string().max(60),
  url: z.string().max(1000).refine((v) => v === '' || isLinkUrl(v), 'Must be a full link'),
  visible: z.boolean(),
});

export const projectSchema = z.object({
  id: z.uuid(),
  title: z.string().max(100),
  description: z.string().max(600),
  imageUrl: httpUrl,
  url: httpUrl,
  visible: z.boolean(),
});

const title = z.string().max(80);
const base = { id: z.uuid(), visible: z.boolean() };

export const sectionSchema = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('text'), config: z.object({ title, body: z.string().max(4000) }) }),
  z.object({ ...base, type: z.literal('projects'), config: z.object({ title }) }),
  z.object({
    ...base,
    type: z.literal('list'),
    config: z.object({
      title,
      rows: z.array(z.object({ label: z.string().max(80), detail: z.string().max(160) })).max(LIMITS.listRows),
    }),
  }),
  z.object({ ...base, type: z.literal('quote'), config: z.object({ text: z.string().max(300), source: z.string().max(80) }) }),
  z.object({
    ...base,
    type: z.literal('gallery'),
    config: z.object({ title, images: z.array(z.object({ url: httpUrl, alt: z.string().max(160) })).max(LIMITS.gallery) }),
  }),
  z.object({ ...base, type: z.literal('music'), config: z.object({ title, url: httpUrl }) }),
  z.object({ ...base, type: z.literal('video'), config: z.object({ title, url: httpUrl }) }),
]);

export const siteSchema = z.object({
  profile: profileSchema,
  template: z.enum(TEMPLATE_SLUGS),
  theme: themeSchema,
  links: z.array(linkSchema).max(LIMITS.links),
  projects: z.array(projectSchema).max(LIMITS.projects),
  sections: z.array(sectionSchema).max(LIMITS.sections),
});
