import type { Metadata } from 'next';
import { Editor } from '@/components/editor/Editor';
import { getMeta, requireSite } from '@/lib/data/account';
import { siteHost } from '@/lib/env';

export const metadata: Metadata = { title: 'Editor' };

export default async function Page({ searchParams }: PageProps<'/editor'>) {
  const [account, meta, { discord }] = await Promise.all([requireSite(), getMeta(), searchParams]);
  const { site, revision, publishedRevision, profileId, username, suspended } = account;
  return <Editor account={{ site, revision, publishedRevision, profileId, username, suspended }} host={siteHost} meta={meta} discord={typeof discord === 'string' ? discord : null} />;
}
