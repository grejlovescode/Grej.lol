import type { MetadataRoute } from 'next';
import { isConfigured, siteUrl } from '@/lib/env';
import { TEMPLATE_SLUGS } from '@/lib/site/options';
import { publicClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Pages, plus the 1,000 newest sites whose owners allow discovery. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['', '/explore', '/templates', ...TEMPLATE_SLUGS.map((s) => `/templates/${s}`)].map((p) => ({ url: siteUrl + p }));
  if (!isConfigured) return pages;
  const { data } = await publicClient().from('published_sites').select('username, updated_at').order('published_at', { ascending: false }).limit(1000);
  return [...pages, ...(data ?? []).map((s) => ({ url: `${siteUrl}/${s.username}`, lastModified: s.updated_at }))];
}
