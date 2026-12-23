import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Questions } from '@/components/onboarding/Questions';
import { getAccount, getAnswers } from '@/lib/data/account';
import { siteHost } from '@/lib/env';
import { cleanUsername } from '@/lib/username';

export const metadata: Metadata = { title: 'Set up your space' };

export default async function Page({ searchParams }: PageProps<'/onboarding'>) {
  const { username } = await searchParams;
  const account = await getAccount();
  if (account?.hasSite) redirect('/dashboard');
  return (
    <Questions
      host={siteHost}
      username={account?.username ?? (typeof username === 'string' ? cleanUsername(username) : '')}
      displayName={account?.site.profile.displayName ?? ''}
      answers={account ? await getAnswers() : null}
    />
  );
}
