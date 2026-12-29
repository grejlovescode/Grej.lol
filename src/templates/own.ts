import type { SiteDoc } from '@/lib/site/types';
import { defaultTheme } from './themes';

/**
 * The design of grej.lol/own lives here, not in the editor. Words, links and Discord still come from the account.
 * shortcut: design changes made in the editor do not show on this page, delete this file once the page itself is saved as Poster.
 */
export function ownDesign(site: SiteDoc): SiteDoc {
  const t = defaultTheme('poster', 'gothic');
  const { discordId, discordCard, volume } = site.theme.effects;
  return {
    ...site,
    template: 'poster',
    theme: {
      ...t,
      background: { ...t.background, type: 'world', world: 'statue', dim: 0 },
      effects: {
        ...t.effects, ambient: 'none', discordId, discordCard, volume, showPlayer: false,
        tracks: [{ id: '00000000-0000-4000-8000-000000000001', url: '/samples/own/song.m4a', title: '', artist: '', coverUrl: '' }],
      },
      // The Discord card already shows the current picture. Remix stays off until the database knows Poster.
      layout: { ...t.layout, showAvatar: false, showViews: site.theme.layout.showViews, remix: false },
    },
  };
}
