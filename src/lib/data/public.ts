import 'server-only';
import { cache } from 'react';
import { isConfigured } from '../env';
import { CATEGORY_KEYS, TEMPLATE_SLUGS, type Category, type TemplateSlug } from '../site/options';
import { parseSite } from '../site/parse';
import type { SiteDoc } from '../site/types';
import { publicClient } from '../supabase/server';
import { usernameSchema } from '../username';

export type PublicSite = { username: string; discoverable: boolean; updatedAt: string; views: number; site: SiteDoc };

/** Null means "not published". An outage throws instead, so it is never cached as a missing page. */
export const getPublicSite = cache(async (username: string): Promise<PublicSite | null> => {
  const name = usernameSchema.safeParse(username);
  if (!name.success) return null;
  const { data, error } = await publicClient().rpc('get_public_site', { p_username: name.data }).maybeSingle<{
    username: string; discoverable: boolean; snapshot: unknown; updated_at: string; views: number;
  }>();
  if (error) throw new Error(`Could not load site: ${error.message}`);
  return data && { username: data.username, discoverable: data.discoverable, updatedAt: data.updated_at, views: data.views, site: parseSite(data.snapshot) };
});

export type Listing = { username: string; displayName: string; category: Category; site: SiteDoc };
export type ExploreQuery = { q?: string; category?: Category; template?: TemplateSlug; featured?: boolean; limit?: number; page?: number };

/** Published sites whose owners allow discovery. The database policy enforces that part. */
export async function listSites({ q, category, template, featured, limit = 12, page = 0 }: ExploreQuery = {}): Promise<{ sites: Listing[]; more: boolean }> {
  if (!isConfigured) return { sites: [], more: false };
  let query = publicClient().from('published_sites')
    .select('username, display_name, category, snapshot')
    .order('published_at', { ascending: false })
    .order('username')
    .range(page * limit, page * limit + limit); // one extra row tells us if there is more
  if (category) query = query.eq('category', category);
  if (template) query = query.eq('template', template);
  if (featured) query = query.eq('featured', true);
  // Letters, digits, spaces, _ and - only, so nothing can escape the filter syntax.
  const term = q?.replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, 40);
  if (term) {
    const like = term.replaceAll('_', '\\_');
    query = query.or(`username.ilike."%${like.replaceAll('\\', '\\\\')}%",display_name.ilike."%${like.replaceAll('\\', '\\\\')}%"`);
  }
  const { data, error } = await query;
  if (error) throw new Error(`Could not load profiles: ${error.message}`);
  return {
    more: data.length > limit,
    sites: data.slice(0, limit).map((s) => ({
      username: s.username,
      displayName: s.display_name,
      category: CATEGORY_KEYS.find((c) => c === s.category) ?? 'other',
      site: parseSite(s.snapshot),
    })),
  };
}

export type CatalogueTemplate = { slug: TemplateSlug; name: string; description: string; category: string };

/** The templates on offer. The database can switch one off without a deploy. */
export async function listTemplates(): Promise<CatalogueTemplate[]> {
  const { data, error } = await publicClient().from('templates').select('slug, name, description, category').order('sort_order');
  if (error) throw new Error(`Could not load templates: ${error.message}`);
  return data.flatMap((t) => {
    const slug = TEMPLATE_SLUGS.find((s) => s === t.slug);
    return slug ? [{ ...t, slug }] : [];
  });
}
