import { z } from 'zod';
import { FONT_KEYS, LIMITS, PLATFORM_KEYS, TEMPLATE_SLUGS } from './options';
import { isHttpUrl, isLinkUrl } from './urls';

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const httpUrl = z.string().max(1000).refine((v) => v === '' || isHttpUrl(v), 'Must be a full https:// link');
/** Built-in backgrounds ship with the app and are the only relative addresses allowed. */
const imageUrl = z.string().max(1000).refine((v) => v === '' || isHttpUrl(v) || /^\/samples\/[a-z0-9-]+\.webp$/.test(v), 'Must be a full https:// link');
const num = (min: number, max: number) => z.number().min(min).max(max);

export const colorsSchema = z.object({ background: hex, text: hex, muted: hex, accent: hex, border: hex });

export const typographySchema = z.object({
  headingFont: z.enum(FONT_KEYS),
  bodyFont: z.enum(FONT_KEYS),
  /** Multiplies every heading size in the template. */
  headingScale: num(0.5, 1.6),
  /** Extra size for the name alone, on top of headingScale. */
  nameScale: num(0.4, 1.8),
  headingWeight: num(300, 900),
  /** 'design' leaves the choice to the template. */
  headingCase: z.enum(['design', 'none', 'uppercase', 'lowercase']),
  bodyWeight: num(300, 700),
  /** Pixels. */
  bodySize: num(13, 24),
  lineHeight: num(1.1, 2.1),
  /** Em, headings only. */
  letterSpacing: num(-0.08, 0.2),
});

export const backgroundSchema = z.object({
  type: z.enum(['solid', 'gradient', 'image', 'video']),
  gradientFrom: hex,
  gradientTo: hex,
  gradientAngle: num(0, 360),
  imageUrl,
  videoUrl: httpUrl,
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

export const effectsSchema = z.object({
  entrance: z.enum(['none', 'fade', 'rise', 'wipe']),
  hover: z.enum(['none', 'underline', 'shift', 'invert']),
  ambient: z.enum(['none', 'grain', 'drift', 'scanlines', 'snow', 'rain', 'stars']),
  cursor: z.enum(['none', 'spotlight', 'crosshair', 'custom']),
  cursorUrl: httpUrl,
  name: z.enum(['none', 'glow', 'shimmer', 'typewriter']),
  /** A screen to click through first. Browsers only allow sound after a click. */
  enter: z.boolean(),
  enterText: z.string().max(40),
  audioUrl: httpUrl,
  audioTitle: z.string().max(60),
  volume: num(0, 1),
});

export const layoutSchema = z.object({
  variant: z.enum(['a', 'b']),
  spacing: num(0.5, 1.8),
  align: z.enum(['left', 'center', 'right']),
  showAvatar: z.boolean(),
  showCover: z.boolean(),
  showStatus: z.boolean(),
  showLocation: z.boolean(),
  showBio: z.boolean(),
  showViews: z.boolean(),
  linkStyle: z.enum(['design', 'icons', 'buttons']),
  /** Card templates only: how solid, blurred, round and wide the card is. */
  cardOpacity: num(0, 1),
  cardBlur: num(0, 40),
  cardRadius: num(0, 40),
  cardWidth: num(320, 900),
  cardTilt: z.boolean(),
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
  z.object({ ...base, type: z.literal('links'), config: z.object({ title }) }),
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
