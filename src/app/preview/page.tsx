import type { Metadata } from 'next';
import { getMeta, requireSite } from '@/lib/data/account';
import { SiteRenderer } from '@/templates/SiteRenderer';

export const metadata: Metadata = { title: 'Preview', robots: { index: false } };

/** Your saved draft exactly as visitors would see it. Only you can open this. */
export default async function Page() {
  const [{ site }, meta] = await Promise.all([requireSite(), getMeta()]);
  return <SiteRenderer site={site} meta={meta} />;
}
