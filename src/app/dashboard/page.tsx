import Link from 'next/link';
import { PublishControls } from '@/components/dashboard/PublishControls';
import { ViewsChart } from '@/components/dashboard/ViewsChart';
import { ShareLink } from '@/components/ShareLink';
import { SitePreview } from '@/components/SitePreview';
import { ButtonLink } from '@/components/ui/Button';
import { getAnalytics, getMeta, requireSite } from '@/lib/data/account';
import { siteHost } from '@/lib/env';

export default async function Page() {
  const [account, analytics, meta] = await Promise.all([requireSite(), getAnalytics(30), getMeta()]);
  const { username, published, publishedRevision, revision, suspended, site } = account;
  const upToDate = publishedRevision === revision;
  const live = published && !suspended;

  return (
    <div className="grid gap-20">
      <section className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.7fr]">
        <Link href="/editor" aria-label="Open your site in the editor" className="cut group block bg-coal lg:order-last lg:-mr-[clamp(18px,4vw,64px)]">
          <SitePreview site={site} meta={meta} style={{ aspectRatio: '16 / 10' }} className="transition-opacity group-hover:opacity-85" />
        </Link>
        <div>
          <p className="flex items-center gap-2.5 text-[15px] text-smoke">
            <i aria-hidden="true" className={`size-2 rounded-full ${suspended ? 'bg-alarm' : live ? 'bg-moss' : 'bg-smoke'}`} />
            {suspended ? 'Suspended by a moderator' : !live ? 'Not published. Only you can see it.' : upToDate ? 'Live and up to date' : 'Live, with changes you have not published'}
          </p>
          <h1 className="display mt-4 mb-6 text-[clamp(40px,4.8vw,76px)] break-words">{site.profile.displayName || username}</h1>
          <ShareLink host={siteHost} username={username} live={live} />
          <div className="mt-8 flex flex-wrap gap-2.5">
            <ButtonLink href="/editor" look={live && upToDate ? 'primary' : 'solid'}>Customize</ButtonLink>
            <PublishControls live={published} upToDate={upToDate} suspended={suspended} />
            <ButtonLink href="/preview" target="_blank" look="plain">Preview</ButtonLink>
          </div>
        </div>
      </section>
      <ViewsChart data={analytics} live={live} />
    </div>
  );
}
