import type { Metadata } from 'next';
import { getAnalytics, requireSite } from '@/lib/data/account';
import { SiteRenderer } from '@/templates/SiteRenderer';

export const metadata: Metadata = { title: 'Preview', robots: { index: false } };

/** Your saved draft exactly as visitors would see it. Only you can open this. */
export default async function Page() {
  const [{ site }, { total }] = await Promise.all([requireSite(), getAnalytics(1)]);
  return <SiteRenderer site={site} views={total} />;
}
