import type { Metadata } from 'next';
import { Editor } from '@/components/editor/Editor';
import { getAnalytics, requireSite } from '@/lib/data/account';
import { siteHost } from '@/lib/env';

export const metadata: Metadata = { title: 'Editor' };

export default async function Page() {
  const [account, { total }] = await Promise.all([requireSite(), getAnalytics(1)]);
  const { site, revision, publishedRevision, profileId, username, suspended } = account;
  return <Editor account={{ site, revision, publishedRevision, profileId, username, suspended }} host={siteHost} views={total} />;
}
