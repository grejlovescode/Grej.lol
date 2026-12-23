import Link from 'next/link';
import type { Listing } from '@/lib/data/public';
import { siteHost } from '@/lib/env';
import { SitePreview } from './SitePreview';

export function ProfileCard({ listing: l }: { listing: Listing }) {
  return (
    <Link href={`/${l.username}`} prefetch={false} className="group block">
      <SitePreview site={l.site} label={`${l.displayName}'s site`} style={{ aspectRatio: '16 / 11' }} className="transition-transform duration-500 ease-out group-hover:-translate-y-1.5" />
      <span className="mt-3.5 block truncate text-lg font-semibold group-hover:text-sakura">{l.displayName}</span>
      <span className="block truncate text-[15px] text-smoke">{siteHost}/{l.username}</span>
    </Link>
  );
}
