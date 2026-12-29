import type { SiteMeta } from '@/lib/site/badges';
import type { SiteDoc, SiteTheme, SocialLink } from '@/lib/site/types';
import type { TemplateSlug, World } from '@/lib/site/options';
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
const world = (t: SiteTheme, name: World): SiteTheme => ({ ...t, background: { ...t.background, type: 'world', world: name, dim: 0 }, effects: { ...t.effects, ambient: 'none' } });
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
  prism: {
    profile: { displayName: 'oru', bio: 'I make lamps out of things people throw away.', status: 'workshop open on sundays', location: 'Porto', avatarUrl: art('night-face'), coverUrl: '' },
    template: 'prism', theme: world(theme('prism', 'ember', { finish: 'holo', thickness: 22, cardOpacity: 0.62 }), 'hall'),
    links: links(['instagram', ''], ['tiktok', ''], ['youtube', ''], ['website', 'Shop']), projects: [],
    sections: [
      { id: id(20), visible: true, type: 'list', config: { title: 'On the bench', rows: [{ label: 'Traffic light', detail: 'rewired' }, { label: 'Church organ pipe', detail: 'drying' }, { label: 'Tram headlamp', detail: 'looking for glass' }] } },
      { id: id(21), visible: true, type: 'quote', config: { text: 'It worked before you found it. It can work again.', source: 'my grandfather, about radios' } },
      { id: id(22), visible: true, type: 'gallery', config: { title: 'Light tests', images: ['night-1', 'night-2', 'night-3', 'sky-1', 'smoke-2', 'city-2'].map((n) => ({ url: art(n), alt: '' })) } },
    ],
  },
  orbit: {
    profile: { displayName: 'KITE', bio: 'support main, mostly awake after midnight.', status: 'ranked, wish me luck', location: '', avatarUrl: art('smoke-face'), coverUrl: '' },
    template: 'orbit', theme: world(theme('orbit', 'noir', { thickness: 24 }), 'mercury'),
    links: links(['discord', ''], ['steam', ''], ['twitch', ''], ['youtube', ''], ['x', ''], ['spotify', '']), projects: [], sections: [],
  },
  tunnel: {
    profile: { displayName: 'Marisol Vane', bio: 'Field recordings from boats, piers and one lighthouse.', status: 'at sea until march', location: '', avatarUrl: art('sky-face'), coverUrl: '' },
    template: 'tunnel', theme: world(theme('tunnel', 'dusk', { avatarRadius: 18 }), 'tide'),
    links: links(['soundcloud', ''], ['spotify', ''], ['instagram', '']), projects: [],
    sections: [
      { id: id(30), visible: true, type: 'list', config: { title: 'Last recordings', rows: [{ label: 'Harbour, 4 am', detail: '18 min' }, { label: 'Under the pier', detail: '41 min' }] } },
      { id: id(31), visible: true, type: 'text', config: { title: 'How I record', body: 'Two microphones, one jacket, no editing.' } },
    ],
  },
  poster: {
    profile: { displayName: 'Orla', bio: 'Woodcuts of saints who never existed.', status: 'carving the ninth', location: 'Ghent', avatarUrl: art('smoke-face'), coverUrl: '' },
    template: 'poster', theme: world(theme('poster', 'gothic'), 'statue'),
    links: links(['instagram', ''], ['website', 'Prints'], ['email', '']), projects: [], sections: [],
  },
};
