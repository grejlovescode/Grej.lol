import type { SiteMeta } from '@/lib/site/badges';
import type { SiteDoc, SiteTheme, SocialLink } from '@/lib/site/types';
import type { TemplateSlug } from '@/lib/site/options';
import { defaultTheme, type LookKey } from './themes';

/**
 * Invented people for the front page. They are not users: every place that shows
 * one says it is a sample. Artwork comes from scripts/render-samples.mjs.
 */

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const art = (name: string) => `/samples/${name}.webp`;
const theme = (layout: TemplateSlug, look: LookKey, patch: Partial<SiteTheme['layout']> = {}): SiteTheme => {
  const t = defaultTheme(layout, look);
  return { ...t, layout: { ...t.layout, ...patch } };
};
const links = (...list: [SocialLink['platform'], string][]): SocialLink[] => list.map(([platform, label], i) => ({ id: id(i + 1), platform, label, url: 'https://example.com', visible: true }));

/** Shown next to the samples. */
export const SAMPLE_META: SiteMeta = { views: 2048, uid: 16, badges: ['early', 'contributor'] };

export const SAMPLES: Record<TemplateSlug, SiteDoc> = {
  card: {
    profile: { displayName: 'vesna', bio: 'i draw small things on purpose.\ncommissions open twice a year.', status: 'drawing moths', location: 'Split', avatarUrl: art('petal-face'), coverUrl: '' },
    template: 'card', theme: theme('card', 'sakura'),
    links: links(['twitch', ''], ['discord', ''], ['x', ''], ['youtube', ''], ['kofi', '']), projects: [], sections: [],
  },
  split: {
    profile: { displayName: 'night_bus', bio: 'beats for the last ride home. every track is one take, mistakes included.', status: 'new tape on friday', location: '', avatarUrl: art('city-face'), coverUrl: '' },
    template: 'split', theme: theme('split', 'rain', { avatarRadius: 14, linkColor: 'brand' }),
    links: links(['soundcloud', ''], ['spotify', ''], ['instagram', ''], ['discord', '']), projects: [], sections: [],
  },
  banner: {
    profile: { displayName: 'Halden', bio: 'Speedruns of games nobody else plays.', status: 'Live most evenings', location: 'Tartu', avatarUrl: art('smoke-face'), coverUrl: art('smoke-4') },
    template: 'banner', theme: theme('banner', 'crimson', { linkStyle: 'buttons', linkColor: 'accent' }),
    links: links(['twitch', 'Watch live'], ['steam', 'Steam profile'], ['youtube', 'Old runs']), projects: [], sections: [],
  },
  bare: {
    profile: { displayName: 'Ines Moor', bio: 'Short stories about long walks.', status: '', location: 'Coimbra', avatarUrl: art('fog-1'), coverUrl: '' },
    template: 'bare', theme: theme('bare', 'paper'),
    links: links(['website', 'Stories'], ['instagram', ''], ['email', '']), projects: [], sections: [],
  },
};
