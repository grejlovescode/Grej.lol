import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Tracker } from '@/components/Tracker';
import { Remix } from '@/components/Remix';
import { toLook } from '@/lib/site/look';
import { getPublicSite } from '@/lib/data/public';
import { siteHost, siteUrl } from '@/lib/env';
import { SiteRenderer } from '@/templates/SiteRenderer';

// Rendered on the first visit, then cached. Publishing clears the cache for that
// address at once (lib/actions/site.ts); the timer is what keeps the view count fresh.
export const revalidate = 60;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<'/[username]'>): Promise<Metadata> {
  const { username } = await params;
  const found = await getPublicSite(username);
  if (!found) return { title: 'Nobody lives here yet', robots: { index: false } };
  const { profile } = found.site;
  const name = profile.displayName || found.username;
  const description = (profile.bio || profile.status || `${name} on ${siteHost}`).replace(/\s+/g, ' ').slice(0, 200);
  return {
    title: { absolute: name },
    description,
    alternates: { canonical: `/${found.username}` },
    robots: { index: found.discoverable },
    openGraph: { type: 'profile', title: name, description, url: `/${found.username}`, siteName: 'GREJ.LOL', username: found.username },
    twitter: { card: 'summary_large_image', title: name, description },
    ...(profile.avatarUrl && { icons: { icon: profile.avatarUrl } }),
  };
}

export default async function Page({ params }: PageProps<'/[username]'>) {
  const { username } = await params;
  const found = await getPublicSite(username);
  if (!found) notFound();
  const { profile, links } = found.site;
  const person = {
    '@context': 'https://schema.org', '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person', name: profile.displayName || found.username, url: `${siteUrl}/${found.username}`,
      description: profile.bio || undefined, image: profile.avatarUrl || undefined,
      sameAs: links.filter((l) => /^https?:/.test(l.url)).map((l) => l.url),
    },
  };
  return (
    <>
      <main><SiteRenderer site={found.site} meta={found.meta} /></main>
      <footer className="flex flex-wrap justify-between gap-x-8 gap-y-1 bg-void px-5 py-4 text-sm text-smoke">
        <Link href="/" className="hover:text-bone">Made with GREJ.LOL<span className="text-sakura">/</span></Link>
        {found.site.theme.layout.remix && <Remix look={toLook(found.site)} />}
        <Link href={`/report?site=${found.username}`} rel="nofollow" className="hover:text-bone">Report</Link>
      </footer>
      <Tracker username={found.username} />
      {/* "<" is escaped, so nothing in a profile can close this script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }} />
    </>
  );
}
