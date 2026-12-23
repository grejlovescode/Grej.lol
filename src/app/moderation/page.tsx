import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Mark } from '@/components/Brand';
import { ModerateButtons, ModerateByName } from '@/components/ModerationForms';
import { getReports, isModerator } from '@/lib/data/account';
import { REASONS, type Reason } from '@/lib/reports';

export const metadata: Metadata = { title: 'Moderation', robots: { index: false } };

export default async function Page() {
  if (!(await isModerator())) notFound();
  const reports = await getReports();
  const names = [...new Set(reports.map((r) => r.username))];
  const sites = names.map((name) => [name, reports.filter((r) => r.username === name)] as const);
  return (
    <div className="wrap py-7">
      <Mark href="/dashboard" />
      <main className="grid gap-16 py-14">
        <section>
          <h1 className="display text-4xl">Open reports</h1>
          {sites.length === 0 && <p className="mt-5 text-lg text-smoke">Nothing to look at.</p>}
          <ul className="mt-8">
            {sites.map(([username, list]) => (
              <li key={username} className="grid gap-4 border-t border-ash py-7 md:grid-cols-[1fr_1.4fr]">
                <div>
                  <a href={`/${username}`} target="_blank" className="text-lg font-semibold underline decoration-line underline-offset-4 hover:decoration-sakura">{username}</a>
                  <p className="mb-4 text-smoke">{list[0]!.display_name}</p>
                  <ModerateButtons username={username} actions={list[0]!.suspended ? ['unsuspend', 'dismiss'] : ['suspend', 'dismiss']} />
                </div>
                <ul className="grid gap-3">
                  {list.map((r) => <li key={r.id}><p className="font-medium">{REASONS[r.reason as Reason]} <span className="font-normal text-smoke">{new Date(r.created_at).toISOString().slice(0, 10)}</span></p>{r.details && <p className="break-words whitespace-pre-line text-smoke">{r.details}</p>}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </section>
        <section><h2 className="display mb-6 text-3xl">Act on a site</h2><ModerateByName /></section>
      </main>
    </div>
  );
}
