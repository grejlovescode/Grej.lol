import type { Metadata } from 'next';
import { Editor } from '@/components/editor/Editor';
import { getMeta, requireSite } from '@/lib/data/account';
import { siteHost } from '@/lib/env';

export const metadata: Metadata = { title: 'Editor' };

export default async function Page() {
  const [account, meta] = await Promise.all([requireSite(), getMeta()]);
  const { site, revision, publishedRevision, profileId, username, suspended } = account;
  return <Editor account={{ site, revision, publishedRevision, profileId, username, suspended }} host={siteHost} meta={meta} />;
}
