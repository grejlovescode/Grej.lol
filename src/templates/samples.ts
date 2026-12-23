import type { TemplateSlug } from '@/lib/site/options';
import type { Section, SiteDoc, SocialLink } from '@/lib/site/types';
import { defaultTheme } from './themes';

/**
 * Invented people for template previews. They are not users: every place that
 * shows one says it is a sample. Artwork comes from scripts/render-samples.mjs.
 */

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const art = (name: string) => `/samples/${name}.webp`;
const link = (n: number, platform: SocialLink['platform'], url: string): SocialLink => ({ id: id(n), platform, label: '', url, visible: true });
const project = (n: number, title: string, description: string, image: string) =>
  ({ id: id(n), title, description, imageUrl: art(image), url: '', visible: true });
const section = <T extends Section['type']>(n: number, type: T, config: Extract<Section, { type: T }>['config']) =>
  ({ id: id(n), type, visible: true, config }) as Extract<Section, { type: T }>;

/** Shown as the view count in previews. */
export const SAMPLE_VIEWS = 2048;

export const SAMPLES: Record<TemplateSlug, SiteDoc> = {
  monolith: {
    profile: {
      displayName: 'Odd Harbour', status: 'Taking commissions from March', location: 'Rotterdam',
      bio: 'I cast furniture, stairs and the occasional wall. Heavy things, made once.',
      avatarUrl: art('slab-face'), coverUrl: art('slab-1'),
    },
    template: 'monolith', theme: defaultTheme('monolith'),
    links: [link(1, 'instagram', 'https://instagram.com/example'), link(2, 'youtube', 'https://youtube.com/@example'), link(3, 'email', 'mailto:hello@example.com')],
    projects: [
      project(11, 'Bench for two strangers', 'One pour, 640 kg, no joints. It lives outside a tram stop.', 'slab-2'),
      project(12, 'Stair without a wall', 'Eleven cantilevered treads for a house that needed fewer lines.', 'slab-3'),
    ],
    sections: [
      section(21, 'projects', { title: 'Work' }),
      section(22, 'quote', { text: 'If it can be moved by one person, it is not finished.', source: 'Workshop rule' }),
      section(23, 'text', { title: 'Process', body: 'Drawings first, then a plywood mould, then a long night with the mixer. You are welcome to come and watch the pour.' }),
      section(24, 'links', { title: 'Contact' }),
    ],
  },
  afterdark: {
    profile: {
      displayName: 'mira', status: 'new record in autumn', location: 'Tromsø',
      bio: 'slow music for long drives. i score films that mostly happen at night.',
      avatarUrl: art('night-face'), coverUrl: '',
    },
    template: 'afterdark', theme: defaultTheme('afterdark'),
    links: [link(1, 'discord', 'https://discord.gg/example'), link(2, 'instagram', 'https://instagram.com/example'), link(3, 'youtube', 'https://youtube.com/@example'), link(4, 'x', 'https://x.com/example'), link(5, 'website', 'https://example.com')],
    projects: [
      project(11, 'Low Sun', 'Nine pieces for tape loop, cello and a furnace.', 'night-2'),
      project(12, 'The Last Ferry', 'Original score. Ninety minutes, four notes.', 'night-3'),
    ],
    sections: [
      section(21, 'links', { title: '' }),
      section(22, 'projects', { title: 'Out now' }),
    ],
  },
  index: {
    profile: {
      displayName: 'Jonas Reed', status: 'Product designer', location: 'Lisbon',
      bio: 'I design tools for people who read a lot: library software, annotation, a newspaper app that knows when to stop.',
      avatarUrl: art('paper-face'), coverUrl: '',
    },
    template: 'index', theme: defaultTheme('index'),
    links: [link(1, 'github', 'https://github.com/example'), link(2, 'linkedin', 'https://linkedin.com/in/example'), link(3, 'email', 'mailto:hello@example.com')],
    projects: [
      project(11, 'Marginalia', 'Shared notes in the margins of any PDF. Used by reading groups in forty libraries.', 'paper-1'),
      project(12, 'Evening Edition', 'A news app with a last page. When you reach it, you are done for the day.', 'paper-2'),
      project(13, 'Shelfmark', 'Search that understands how books are actually arranged.', 'paper-3'),
    ],
    sections: [
      section(21, 'projects', { title: 'Projects' }),
      section(22, 'list', { title: 'Experience', rows: [{ label: '2023 to now', detail: 'Lead designer, public library network' }, { label: '2019 to 2023', detail: 'Designer, newspaper product team' }, { label: '2016 to 2019', detail: 'Typesetter' }] }),
      section(23, 'text', { title: 'Writing', body: 'I keep notes on reading interfaces and post them when they are ready, which is about four times a year.' }),
      section(24, 'links', { title: 'Contact' }),
    ],
  },
  glitch: {
    profile: {
      displayName: 'pixel moth', status: 'streaming tonight 21:00', location: 'somewhere on the internet',
      bio: 'I break games until they turn into something prettier. The windows on this page move, if you grab them.',
      avatarUrl: art('signal-face'), coverUrl: '',
    },
    template: 'glitch', theme: defaultTheme('glitch'),
    links: [link(1, 'twitch', 'https://twitch.tv/example'), link(2, 'discord', 'https://discord.gg/example'), link(3, 'x', 'https://x.com/example'), link(4, 'youtube', 'https://youtube.com/@example')],
    projects: [
      project(11, 'Memory Leak', 'A platformer that forgets its own levels.', 'signal-1'),
      project(12, 'wrong_palette', 'Forty broken colour tables, free to use.', 'signal-2'),
      project(13, 'No Clip', 'Photographs taken from outside the map.', 'signal-3'),
    ],
    sections: [
      section(21, 'links', { title: 'find me' }),
      section(22, 'projects', { title: 'things that crashed well' }),
      section(23, 'list', { title: 'rig', rows: [{ label: 'keyboard', detail: 'missing the F7 key' }, { label: 'monitor', detail: 'a CRT, obviously' }] }),
      section(24, 'quote', { text: 'It is not a bug if you frame it.', source: '' }),
    ],
  },
};
