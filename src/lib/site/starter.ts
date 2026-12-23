import { defaultTheme } from '@/templates/themes';
import type { Look } from './look';
import type { SiteDoc } from './types';

/** The first draft: a finished-looking card with your name on it. */
export const starterSite = (displayName: string, look?: Look | null): SiteDoc => ({
  profile: { displayName, bio: '', status: '', location: '', avatarUrl: '', coverUrl: '' },
  template: look?.template ?? 'card', theme: look?.theme ?? defaultTheme('card'), links: [], projects: [], sections: [],
});
