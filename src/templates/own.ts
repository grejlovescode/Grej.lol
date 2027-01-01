import type { Project, Section, SiteDoc, SocialLink } from '@/lib/site/types';
import { defaultTheme } from './themes';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const project = (n: number, title: string, description: string, url: string, imageUrl = ''): Project => ({ id: id(n), title, description, url, imageUrl, visible: true });

/** Newest first. Shown until the account has projects of its own. */
const PROJECTS = [
  project(10, 'VYNE', 'A music player for Windows, Android and iPhone.', 'https://grej.lol/vyne', '/vyne/cover.jpg'),
  project(11, 'GREJ.LOL', 'The site this page lives on. Free and open source.', 'https://github.com/grejlovescode/Grej.lol'),
  project(12, 'Veyreon Injector', 'A DLL injector for Windows, in C++ with Dear ImGui.', 'https://github.com/grejlovescode/Veyreon-Injector-Cpp'),
  project(13, 'GrejLabs Tweaker', 'A lightweight Windows optimization tool.', 'https://github.com/grejlovescode/GrejLabs-Tweaker'),
  project(14, 'Chronova Calendar', 'An all-in-one calendar, in Kotlin.', 'https://github.com/grejlovescode/Chronova-Calendar'),
];
const SECTIONS: Section[] = [
  { id: id(20), visible: true, type: 'projects', config: { title: 'Recent projects' } },
  { id: id(21), visible: true, type: 'list', config: { title: 'What I do', rows: [{ label: 'Reverse engineering', detail: '' }, { label: 'ImGui development', detail: '' }, { label: 'Windows tools', detail: 'C++ and C#' }, { label: 'Websites', detail: 'TypeScript' }] } },
];
const LABELS: Partial<Record<SocialLink['platform'], string>> = { discord: 'Join Grej Labs', github: 'GitHub' };

/**
 * The design of grej.lol/own lives here, not in the editor. The name, bio, links and Discord still come from the account.
 * shortcut: design changes made in the editor do not show on this page, delete this file once the page itself is saved as Poster.
 */
export function ownDesign(site: SiteDoc): SiteDoc {
  const t = defaultTheme('poster', 'gothic');
  const { discordId, discordCard, volume } = site.theme.effects;
  return {
    ...site,
    template: 'poster',
    links: site.links.map((l) => ({ ...l, label: l.label || LABELS[l.platform] || '' })),
    ...(site.projects.length === 0 && { projects: PROJECTS, sections: SECTIONS }),
    theme: {
      ...t,
      background: { ...t.background, type: 'world', world: 'statue', dim: 0 },
      effects: {
        ...t.effects, ambient: 'none', discordId, discordCard, volume, showPlayer: false,
        tracks: [{ id: id(1), url: '/samples/own/song.m4a', title: '', artist: '', coverUrl: '' }],
      },
      // The Discord card already shows the current picture. Remix stays off: the song and projects here are not part of a design.
      layout: { ...t.layout, showAvatar: false, showViews: site.theme.layout.showViews, remix: false, linkStyle: 'buttons' },
    },
  };
}
