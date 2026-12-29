import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { toBadges, type SiteMeta } from '../site/badges';
import type { Category } from '../site/options';
import { parseSite } from '../site/parse';
import type { SiteDoc } from '../site/types';
import { userClient } from '../supabase/server';

export type Account = {
  profileId: string;
  uid: number;
  username: string;
  category: Category;
  discoverable: boolean;
  revision: number;
  published: boolean;
  publishedRevision: number | null;
  suspended: boolean;
  hasSite: boolean;
  site: SiteDoc;
};

/** Verified user id and email. Redirects to login when there is no session. */
export const requireUser = cache(async () => {
  const supabase = await userClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login');
  const hasPassword = data.user.identities?.some((i) => i.provider === 'email') ?? true;
  return { id: data.user.id, hasPassword, email: data.user.email ?? '', newEmail: data.user.new_email ?? null, wantedUsername: String(data.user.user_metadata.wanted_username ?? '') };
});

const COLUMNS = `id, uid, username, display_name, bio, status, location, avatar_url, cover_url, category, selected_template, discoverable,
  revision, published, published_revision, suspended_at,
  profile_themes (colors, typography, background, effects, layout_configuration),
  social_links (id, platform, label, url, visible, display_order),
  projects (id, title, description, image_url, project_url, visible, display_order),
  profile_sections (id, section_type, configuration, visible, display_order)`;

const byOrder = (a: { display_order: number }, b: { display_order: number }) => a.display_order - b.display_order;

export const getAccount = cache(async (): Promise<Account | null> => {
  const user = await requireUser();
  const supabase = await userClient();
  const { data: p, error } = await supabase.from('profiles').select(COLUMNS).eq('user_id', user.id).maybeSingle();
  if (error) throw new Error(`Could not load your site: ${error.message}`);
  if (!p) return null;

  // One-to-one, which PostgREST returns as an object and the untyped client types as an array.
  const theme = [p.profile_themes].flat()[0];
  return {
    profileId: p.id,
    uid: p.uid,
    username: p.username,
    category: p.category as Category,
    discoverable: p.discoverable,
    revision: p.revision,
    published: p.published,
    publishedRevision: p.published_revision,
    suspended: p.suspended_at !== null,
    hasSite: p.selected_template !== null,
    site: parseSite({
      profile: {
        displayName: p.display_name, bio: p.bio, status: p.status, location: p.location, avatarUrl: p.avatar_url, coverUrl: p.cover_url,
      },
      template: p.selected_template,
      theme: theme && {
        colors: theme.colors, typography: theme.typography, background: theme.background, effects: theme.effects, layout: theme.layout_configuration,
      },
      links: [...p.social_links].sort(byOrder),
      projects: [...p.projects].sort(byOrder).map((x) => ({
        id: x.id, title: x.title, description: x.description, imageUrl: x.image_url, url: x.project_url, visible: x.visible,
      })),
      sections: [...p.profile_sections].sort(byOrder).map((x) => ({ id: x.id, type: x.section_type, config: x.configuration, visible: x.visible })),
    }),
  };
});

/** For pages that need a finished site. Anyone without a username yet goes to claim one. */
export async function requireSite(): Promise<Account> {
  const account = await getAccount();
  if (!account?.hasSite) redirect('/claim');
  return account;
}

export async function isModerator(): Promise<boolean> {
  const supabase = await userClient();
  const { data } = await supabase.rpc('is_moderator');
  return data === true;
}

export type Analytics = {
  days: { day: string; views: number; visitors: number }[];
  clicks: number;
  /** All views, ever. The number shown on the site itself. */
  total: number;
  top: { target: string; kind: 'link_click' | 'project_click'; clicks: number }[];
};

export async function getAnalytics(days = 30): Promise<Analytics> {
  const supabase = await userClient();
  const { data, error } = await supabase.rpc('site_analytics', { p_days: days });
  if (error) throw new Error(`Could not load analytics: ${error.message}`);
  return data as Analytics;
}

/** What visitors see next to the site: views, number and badges. */
export async function getMeta(): Promise<SiteMeta> {
  const supabase = await userClient();
  const [account, { total }, badges] = await Promise.all([requireSite(), getAnalytics(1), supabase.rpc('my_badges')]);
  return { views: total, uid: account.uid, badges: toBadges(badges.data) };
}

export type Report = {
  id: string; username: string; display_name: string; reason: string; details: string; created_at: string; suspended: boolean; featured: boolean;
};
export async function getReports(): Promise<Report[]> {
  const supabase = await userClient();
  const { data, error } = await supabase.rpc('moderation_queue');
  if (error) throw new Error(`Could not load reports: ${error.message}`);
  return data as Report[];
}

export const PEOPLE_PER_PAGE = 50;
export type Person = {
  uid: number; username: string; display_name: string; created_at: string; published: boolean; suspended: boolean; featured: boolean; badges: string[]; total: number;
};
export async function getPeople(query: string, page: number): Promise<Person[]> {
  const supabase = await userClient();
  const { data, error } = await supabase.rpc('admin_people', { p_query: query, p_page: page });
  if (error) throw new Error(`Could not load people: ${error.message}`);
  return data as Person[];
}
