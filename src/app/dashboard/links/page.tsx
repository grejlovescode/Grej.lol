import { ContentEditor } from '@/components/dashboard/ContentEditor';
import { requireSite } from '@/lib/data/account';

export default async function Page() {
  const { site, revision, publishedRevision, profileId, suspended } = await requireSite();
  return <ContentEditor what="links" account={{ site, revision, publishedRevision, profileId, suspended }} />;
}
