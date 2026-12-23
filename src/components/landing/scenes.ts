import type { World } from '@/lib/site/options';
import type { SiteDoc } from '@/lib/site/types';
import { SAMPLES } from '@/templates/samples';
import { applyLook, type LookKey } from '@/templates/themes';

export type Scene = {
  id: string; site: SiteDoc; light?: boolean;
  /** Everything but the opening scene has a word standing behind the card, and a line about it. */
  word?: string; font?: string; /** Width of the word at 1px, so any word can fill any screen. */ wide?: number; title?: string; text?: string;
};

const dress = (site: SiteDoc, look: LookKey, world: World, layout: Partial<SiteDoc['theme']['layout']> = {}): SiteDoc => {
  const t = applyLook(site.theme, look);
  return { ...site, theme: { ...t, background: { ...t.background, type: 'world', world, dim: 0 }, effects: { ...t.effects, ambient: 'none' }, layout: { ...t.layout, ...layout } } };
};

/** The rooms of the front page. Each one is a real page, drawn by the same code as everyone's. */
export const SCENES: Scene[] = [
  { id: 'prism', site: dress(SAMPLES.prism, 'sakura', 'hall', { cardWidth: 480, thickness: 26 }) },
  {
    id: 'orbit', site: dress(SAMPLES.orbit, 'noir', 'mercury', { cardWidth: 500 }), word: 'ROUND', font: 'var(--font-syne)', wide: 6,
    title: 'Links that circle you', text: 'Nineteen platforms, as icons or as buttons. You see how often each one is clicked.',
  },
  {
    id: 'loud', site: dress(SAMPLES.banner, 'crimson', 'silk', { cardWidth: 520, linkStyle: 'icons', align: 'center', thickness: 22 }), word: 'LOUD', font: 'var(--font-unbounded)', wide: 3.6,
    title: 'It moves to your music', text: 'Up to twenty of your own songs, with covers. The card and the world behind it follow the bass.',
  },
  {
    id: 'tunnel', site: dress(SAMPLES.tunnel, 'dusk', 'tide', { cardWidth: 460 }), word: 'DEEP', font: 'var(--font-archivo)', wide: 2.75,
    title: 'More rooms behind the first', text: 'Text, galleries, projects, videos. Every section gets a card, lined up into the distance.',
  },
  {
    id: 'quiet', site: SAMPLES.bare, light: true, word: 'quiet', font: 'var(--font-instrument-serif)', wide: 1.75,
    title: 'Or almost nothing', text: 'Turn all of it off. A name, a line and a few links are a page too.',
  },
];
