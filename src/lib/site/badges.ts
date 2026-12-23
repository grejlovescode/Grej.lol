/** Badges are handed out by the database or a moderator. Owners choose which ones to show. */
export const BADGES = {
  staff: { name: 'Staff', how: 'Works on GREJ.LOL.' },
  verified: { name: 'Verified', how: 'A moderator checked that this person is who they say they are.' },
  featured: { name: 'Featured', how: 'Picked for the top of Explore.' },
  early: { name: 'Early', how: 'One of the first 1,000 people here. Given automatically.' },
  contributor: { name: 'Contributor', how: 'Improved the open-source code.' },
  hunter: { name: 'Bug hunter', how: 'Reported a bug that got fixed.' },
} as const;
export type Badge = keyof typeof BADGES;
export const BADGE_KEYS = Object.keys(BADGES) as [Badge, ...Badge[]];
export const toBadges = (raw: unknown): Badge[] => BADGE_KEYS.filter((b) => Array.isArray(raw) && raw.includes(b));

/** Facts about a page that its owner cannot type in themselves. */
export type SiteMeta = { views: number; uid: number; badges: Badge[] };
