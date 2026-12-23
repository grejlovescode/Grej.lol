import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ClaimForm } from '@/components/ClaimForm';
import { Mark } from '@/components/Brand';
import { getAccount, requireUser } from '@/lib/data/account';
import { siteHost } from '@/lib/env';
import { cleanUsername } from '@/lib/username';

export const metadata: Metadata = { title: 'Claim your username', robots: { index: false } };

export default async function Page({ searchParams }: PageProps<'/claim'>) {
  const [user, account, { username }] = await Promise.all([requireUser(), getAccount(), searchParams]);
  if (account?.hasSite) redirect('/dashboard');
  const wanted = account?.username ?? cleanUsername(typeof username === 'string' ? username : user.wantedUsername);
  return (
    <div className="wrap flex min-h-svh flex-col py-7">
      <Mark />
      <main className="mx-auto my-auto w-full max-w-5xl py-14"><ClaimForm host={siteHost} initial={wanted} current={account?.username} /></main>
    </div>
  );
}
