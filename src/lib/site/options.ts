/** Choices shared by validation, the editor and the templates. No React in here. */

/** The card layouts. Called templates in the database. */
export const TEMPLATE_SLUGS = ['card', 'banner', 'split', 'bare', 'prism', 'orbit', 'tunnel', 'poster'] as const;
export type TemplateSlug = (typeof TEMPLATE_SLUGS)[number];

export const FONTS = {
  'host-grotesk': { name: 'Host Grotesk', css: 'var(--font-host), sans-serif' },
  archivo: { name: 'Archivo Expanded', css: 'var(--font-archivo), sans-serif' },
  anton: { name: 'Anton', css: 'var(--font-anton), Impact, sans-serif' },
  syne: { name: 'Syne', css: 'var(--font-syne), sans-serif' },
  unbounded: { name: 'Unbounded', css: 'var(--font-unbounded), sans-serif' },
  bricolage: { name: 'Bricolage Grotesque', css: 'var(--font-bricolage), sans-serif' },
  'instrument-sans': { name: 'Instrument Sans', css: 'var(--font-instrument-sans), sans-serif' },
  cormorant: { name: 'Cormorant', css: 'var(--font-cormorant), Georgia, serif' },
  newsreader: { name: 'Newsreader', css: 'var(--font-newsreader), Georgia, serif' },
  fraunces: { name: 'Fraunces', css: 'var(--font-fraunces), Georgia, serif' },
  'dm-mono': { name: 'DM Mono', css: 'var(--font-dm-mono), monospace' },
  pixelify: { name: 'Pixelify Sans', css: 'var(--font-pixelify), monospace' },
  geist: { name: 'Geist', css: 'var(--font-geist), sans-serif' },
  manrope: { name: 'Manrope', css: 'var(--font-manrope), sans-serif' },
  'space-grotesk': { name: 'Space Grotesk', css: 'var(--font-space-grotesk), sans-serif' },
  'dm-serif': { name: 'DM Serif Display', css: 'var(--font-dm-serif), Georgia, serif' },
  'instrument-serif': { name: 'Instrument Serif', css: 'var(--font-instrument-serif), Georgia, serif' },
  blackletter: { name: 'Blackletter', css: 'var(--font-blackletter), Georgia, serif' },
  'jetbrains-mono': { name: 'JetBrains Mono', css: 'var(--font-jetbrains-mono), monospace' },
} as const;
export type FontKey = keyof typeof FONTS;
/** One of ours, or `custom-<id>` for a font the owner uploaded. */
export type AnyFont = FontKey | `custom-${string}`;
export const fontCss = (key: AnyFont) => (key in FONTS ? FONTS[key as FontKey].css : `"${key}", system-ui, sans-serif`);
export const FONT_KEYS = Object.keys(FONTS) as [FontKey, ...FontKey[]];

export const PLATFORMS = {
  github: { name: 'GitHub', base: 'https://github.com/', hint: 'username or full link' },
  discord: { name: 'Discord', base: null, hint: 'https://discord.gg/your-invite' },
  instagram: { name: 'Instagram', base: 'https://instagram.com/', hint: 'username or full link' },
  x: { name: 'X', base: 'https://x.com/', hint: 'username or full link' },
  youtube: { name: 'YouTube', base: 'https://youtube.com/@', hint: 'handle or full link' },
  linkedin: { name: 'LinkedIn', base: 'https://linkedin.com/in/', hint: 'username or full link' },
  twitch: { name: 'Twitch', base: 'https://twitch.tv/', hint: 'username or full link' },
  tiktok: { name: 'TikTok', base: 'https://tiktok.com/@', hint: 'handle or full link' },
  spotify: { name: 'Spotify', base: null, hint: 'https://open.spotify.com/artist/…' },
  soundcloud: { name: 'SoundCloud', base: 'https://soundcloud.com/', hint: 'username or full link' },
  steam: { name: 'Steam', base: 'https://steamcommunity.com/id/', hint: 'custom id or full link' },
  roblox: { name: 'Roblox', base: null, hint: 'https://roblox.com/users/…' },
  telegram: { name: 'Telegram', base: 'https://t.me/', hint: 'username or full link' },
  snapchat: { name: 'Snapchat', base: 'https://snapchat.com/add/', hint: 'username or full link' },
  reddit: { name: 'Reddit', base: 'https://reddit.com/user/', hint: 'username or full link' },
  bluesky: { name: 'Bluesky', base: null, hint: 'https://bsky.app/profile/…' },
  kofi: { name: 'Ko-fi', base: 'https://ko-fi.com/', hint: 'username or full link' },
  website: { name: 'Website', base: null, hint: 'https://your-site.com' },
  email: { name: 'Email', base: null, hint: 'you@example.com' },
} as const;
export type Platform = keyof typeof PLATFORMS;
export const PLATFORM_KEYS = Object.keys(PLATFORMS) as [Platform, ...Platform[]];

export const CATEGORIES = {
  developer: 'Developer',
  designer: 'Designer',
  artist: 'Artist',
  creator: 'Content creator',
  social: 'Social media personality',
  gamer: 'Gamer',
  student: 'Student',
  entrepreneur: 'Entrepreneur',
  other: 'Other',
} as const;
export type Category = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as [Category, ...Category[]];

export const SECTION_TYPES = {
  text: { name: 'Text', about: 'A heading and a few paragraphs' },
  projects: { name: 'Projects', about: 'Everything from your projects list', single: true },
  list: { name: 'List', about: 'Rows of label and detail, for work, skills or gear' },
  quote: { name: 'Quote', about: 'One line, set large' },
  gallery: { name: 'Gallery', about: 'Up to twelve images' },
  music: { name: 'Music', about: 'A Spotify, SoundCloud or Apple Music player' },
  video: { name: 'Video', about: 'A YouTube or Vimeo player' },
} as const satisfies Record<string, { name: string; about: string; single?: boolean }>;

/** Moving 3D backgrounds. The shaders are in src/templates/space/worlds.ts. */
export const WORLDS = { mercury: 'Mercury', hall: 'Hall', tide: 'Tide', vortex: 'Vortex', shards: 'Shards', silk: 'Silk', statue: 'Statue' } as const;
export type World = keyof typeof WORLDS;
export const WORLD_KEYS = Object.keys(WORLDS) as [World, ...World[]];

export const LIMITS = { tracks: 20, fonts: 6, slides: 10, links: 24, projects: 40, sections: 24, gallery: 12, listRows: 24 } as const;
