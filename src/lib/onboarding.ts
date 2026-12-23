import { z } from 'zod';
import { TEMPLATES } from '@/templates/themes';
import { CATEGORIES, CATEGORY_KEYS, TEMPLATE_SLUGS, type Platform, type TemplateSlug } from './site/options';
import type { Section, SiteDoc } from './site/types';
import { defaultTheme } from '@/templates/themes';

export const GOALS = {
  portfolio: 'Personal portfolio',
  professional: 'Professional identity',
  showcase: 'Creative showcase',
  social: 'Social profile',
  devfolio: 'Developer portfolio',
  personal: 'Personal website',
} as const;

export const AESTHETICS = {
  dark: 'Dark and mysterious',
  minimal: 'Minimal',
  futuristic: 'Futuristic',
  brutalist: 'Brutalist',
  experimental: 'Experimental',
  colorful: 'Colorful',
  luxury: 'Luxury',
  cyber: 'Cyber-inspired',
} as const;

export const ATMOSPHERES = {
  professional: 'Professional',
  artistic: 'Artistic',
  mysterious: 'Mysterious',
  aggressive: 'Aggressive',
  calm: 'Calm',
  elegant: 'Elegant',
  unconventional: 'Unconventional',
} as const;

export const FEATURES = {
  links: 'Social links',
  projects: 'Projects',
  github: 'GitHub',
  discord: 'Discord',
  instagram: 'Instagram',
  x: 'X',
  youtube: 'YouTube',
  bio: 'Custom biography',
  music: 'Music embed',
  sections: 'Custom sections',
} as const;

type Keys<T> = [keyof T & string, ...(keyof T & string)[]];
const keys = <T extends object>(o: T) => Object.keys(o) as Keys<T>;

export const answersSchema = z.object({
  identity: z.enum(CATEGORY_KEYS),
  goal: z.enum(keys(GOALS)),
  aesthetic: z.enum(keys(AESTHETICS)),
  atmosphere: z.enum(keys(ATMOSPHERES)),
  features: z.array(z.enum(keys(FEATURES))).max(10),
});
export type Answers = z.infer<typeof answersSchema>;

export const DEFAULT_ANSWERS: Answers = { identity: 'other', goal: 'personal', aesthetic: 'minimal', atmosphere: 'calm', features: ['links', 'bio'] };

type Weights = Partial<Record<TemplateSlug, number>>;

// How strongly each answer points at each template. Aesthetic matters most.
const BY_AESTHETIC: Record<Answers['aesthetic'], Weights> = {
  dark: { afterdark: 11, glitch: 4, monolith: 3 },
  minimal: { index: 10, afterdark: 3, monolith: 3 },
  futuristic: { afterdark: 9, glitch: 7, monolith: 4 },
  brutalist: { monolith: 10, glitch: 5, index: 2 },
  experimental: { glitch: 10, monolith: 6, afterdark: 2 },
  colorful: { glitch: 9, monolith: 6, index: 3 },
  luxury: { afterdark: 9, index: 6, monolith: 3 },
  cyber: { glitch: 10, afterdark: 5, monolith: 3 },
};
const BY_ATMOSPHERE: Record<Answers['atmosphere'], Weights> = {
  professional: { index: 6, monolith: 3 },
  artistic: { afterdark: 4, glitch: 4, monolith: 3 },
  mysterious: { afterdark: 6, glitch: 2 },
  aggressive: { monolith: 6, glitch: 5 },
  calm: { index: 5, afterdark: 4 },
  elegant: { afterdark: 5, index: 5 },
  unconventional: { glitch: 6, monolith: 4 },
};
const BY_GOAL: Record<Answers['goal'], Weights> = {
  portfolio: { index: 3, monolith: 3 },
  professional: { index: 4, monolith: 1 },
  showcase: { monolith: 3, afterdark: 2, glitch: 2 },
  social: { afterdark: 6, glitch: 3 },
  devfolio: { index: 3, glitch: 2, monolith: 1 },
  personal: { afterdark: 2, index: 2 },
};
const BY_IDENTITY: Record<Answers['identity'], Weights> = {
  developer: { index: 2, glitch: 2 },
  designer: { index: 2, monolith: 2 },
  artist: { afterdark: 2, monolith: 2 },
  creator: { afterdark: 2, glitch: 1 },
  social: { afterdark: 3, glitch: 1 },
  gamer: { afterdark: 3, glitch: 2 },
  student: { index: 2, glitch: 1 },
  entrepreneur: { index: 2, monolith: 2 },
  other: {},
};

// Which palette of each template fits an aesthetic. Missing = the template's default.
const PRESET: Record<TemplateSlug, Partial<Record<Answers['aesthetic'], string>>> = {
  monolith: { dark: 'basalt', futuristic: 'basalt', cyber: 'basalt', colorful: 'signal', experimental: 'signal', luxury: 'marble', minimal: 'marble' },
  afterdark: { dark: 'noir', brutalist: 'noir', minimal: 'noir', luxury: 'gilt', colorful: 'dusk', futuristic: 'dusk', experimental: 'sakura', cyber: 'sakura' },
  index: { dark: 'night', futuristic: 'night', cyber: 'night', brutalist: 'ink', minimal: 'ink', colorful: 'primary', experimental: 'primary' },
  glitch: { dark: 'void', brutalist: 'void', luxury: 'void', minimal: 'static', cyber: 'terminal', futuristic: 'terminal', colorful: 'acid', experimental: 'static' },
};

const SUITS: Record<TemplateSlug, string> = {
  monolith: 'puts your name first and leaves no doubt about it',
  afterdark: 'puts everything that matters on one card, over a scene you choose',
  index: 'lets people scan everything you do in one look',
  glitch: 'gives visitors something to play with',
};

export type Recommendation = { template: TemplateSlug; preset: string; presetName: string; score: number; reason: string };

/** Exactly four, best first. The same answers always give the same result. */
export function recommend(answers: Answers): Recommendation[] {
  const scored = TEMPLATE_SLUGS.map((template) => {
    const parts = [
      { points: BY_AESTHETIC[answers.aesthetic][template] ?? 0, because: `You asked for ${AESTHETICS[answers.aesthetic].toLowerCase()}` },
      { points: (BY_ATMOSPHERE[answers.atmosphere][template] ?? 0) * 1.2, because: `You want it to feel ${ATMOSPHERES[answers.atmosphere].toLowerCase()}` },
      { points: BY_GOAL[answers.goal][template] ?? 0, because: `For a ${GOALS[answers.goal].toLowerCase()}` },
      { points: answers.identity === 'other' ? 0 : (BY_IDENTITY[answers.identity][template] ?? 0), because: `As ${/^[aeiou]/i.test(CATEGORIES[answers.identity]) ? 'an' : 'a'} ${CATEGORIES[answers.identity].toLowerCase()}` },
    ];
    if (template === 'index' && answers.features.includes('projects')) parts.push({ points: 2, because: 'You have projects to show' });
    if (template === 'afterdark' && answers.features.includes('music')) parts.push({ points: 2, because: 'You want music on the page' });
    const best = parts.reduce((a, b) => (b.points > a.points ? b : a));
    const presets = TEMPLATES[template].presets;
    const preset = presets.find((p) => p.id === PRESET[template][answers.aesthetic]) ?? presets[0];
    return {
      template,
      preset: preset.id,
      presetName: preset.name,
      score: parts.reduce((sum, p) => sum + p.points, 0),
      reason: best.points > 0 ? `${best.because}, and this one ${SUITS[template]}.` : `The wildcard: this one ${SUITS[template]}.`,
    };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, 4);
}

/** The first draft a new user sees: their own details, and a slot for each feature they asked for. */
export function starterSite(input: {
  displayName: string; answers: Answers; template: TemplateSlug; preset?: string; newId: () => string;
}): SiteDoc {
  const { answers, newId } = input;
  const has = (f: Answers['features'][number]) => answers.features.includes(f);
  const wanted: Platform[] = (['github', 'discord', 'instagram', 'x', 'youtube'] as const).filter(has);
  if (has('links') && wanted.length === 0) wanted.push('website');

  const sections: Section[] = [];
  const add = (s: Section) => sections.push(s);
  if (has('bio')) add({ id: newId(), type: 'text', visible: true, config: { title: 'About', body: '' } });
  if (has('projects')) add({ id: newId(), type: 'projects', visible: true, config: { title: 'Projects' } });
  if (has('music')) add({ id: newId(), type: 'music', visible: true, config: { title: 'On repeat', url: '' } });
  if (has('sections')) add({ id: newId(), type: 'list', visible: true, config: { title: 'Right now', rows: [] } });
  add({ id: newId(), type: 'links', visible: true, config: { title: 'Elsewhere' } });

  const theme = defaultTheme(input.template, input.preset);
  // A page people asked to put music on starts behind a click, because browsers block sound without one.
  if (has('music')) theme.effects.enter = true;

  return {
    profile: { displayName: input.displayName, bio: '', status: '', location: '', avatarUrl: '', coverUrl: '' },
    template: input.template,
    theme,
    links: wanted.map((platform) => ({ id: newId(), platform, label: '', url: '', visible: true })),
    projects: [],
    sections,
  };
}
