import { defaultTheme } from '@/templates/themes';
import type { SiteDoc } from './types';

/** The first draft: a finished-looking card with your name on it. */
export const starterSite = (displayName: string): SiteDoc => ({
  profile: { displayName, bio: '', status: '', location: '', avatarUrl: '', coverUrl: '' },
  template: 'card', theme: defaultTheme('card'), links: [], projects: [], sections: [],
});
