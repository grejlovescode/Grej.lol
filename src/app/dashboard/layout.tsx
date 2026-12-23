import type { Metadata } from 'next';
import { Mark } from '@/components/Brand';
import { DashboardNav } from '@/components/dashboard/Nav';
import { Button } from '@/components/ui/Button';
import { logout } from '@/lib/actions/auth';
import { isModerator, requireSite } from '@/lib/data/account';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireSite();
  return (
    <>
      <header className="wrap flex flex-wrap items-center gap-x-10 gap-y-1 pt-6">
        <Mark href="/dashboard" />
        <div className="order-3 w-full overflow-x-auto md:order-none md:w-auto md:flex-1"><DashboardNav moderator={await isModerator()} /></div>
        <form action={logout} className="ml-auto"><Button type="submit" look="plain" size="sm">Log out</Button></form>
      </header>
      <main className="wrap pt-12 pb-28">{children}</main>
    </>
  );
}
