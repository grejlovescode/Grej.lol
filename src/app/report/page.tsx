import type { Metadata } from 'next';
import { Footer, Header } from '@/components/Brand';
import { ReportForm } from '@/components/ModerationForms';
import { cleanUsername } from '@/lib/username';

export const metadata: Metadata = { title: 'Report a site', robots: { index: false } };

export default async function Page({ searchParams }: PageProps<'/report'>) {
  const { site } = await searchParams;
  return (
    <>
      <Header />
      <main className="wrap pt-36 pb-24">
        <h1 className="display text-[clamp(36px,5vw,64px)]">Report a site</h1>
        <p className="mt-5 mb-10 max-w-[52ch] text-lg text-smoke">A moderator reads every report. The owner is not told who sent it, and we do not store who you are.</p>
        <ReportForm username={typeof site === 'string' ? cleanUsername(site) : ''} />
      </main>
      <Footer />
    </>
  );
}
