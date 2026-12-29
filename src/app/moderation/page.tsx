import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Mark } from '@/components/Brand';
import { ModerateButtons, ModerateByName } from '@/components/ModerationForms';
import { Button } from '@/components/ui/Button';
import { getPeople, getReports, isModerator, PEOPLE_PER_PAGE } from '@/lib/data/account';
import { REASONS, type Reason } from '@/lib/reports';
import { BADGES, toBadges } from '@/lib/site/badges';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

export default async function Page({ searchParams }: PageProps<'/moderation'>) {
  if (!(await isModerator())) notFound();
  const params = await searchParams;
  const q = one(params.q)?.trim().slice(0, 60) ?? '';
  const page = Math.min(10_000, Math.max(0, Math.trunc(Number(one(params.page))) || 0));
  const [reports, people] = await Promise.all([getReports(), getPeople(q, page)]);
  const total = people[0]?.total ?? 0;
  const href = (n: number) => `/moderation?${new URLSearchParams({ ...(q && { q }), page: String(n) })}`;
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
        <section>
          <h2 className="display text-3xl">People {total > 0 && <span className="text-smoke tabular-nums">{total}</span>}</h2>
          <form action="/moderation" role="search" className="mt-6 flex max-w-md gap-3">
            <input type="search" name="q" key={q} defaultValue={q} maxLength={60} placeholder="Find a name" aria-label="Find people" className="h-11 min-w-0 flex-1 rounded-sm border border-transparent bg-ash px-3.5 text-[15px] placeholder:text-smoke/70 hover:border-line focus:border-sakura focus:outline-none" />
            <Button type="submit">Search</Button>
          </form>
          {people.length === 0 && <p className="mt-5 text-lg text-smoke">Nobody here.</p>}
          <ul aria-label="People" className="mt-8">
            {people.map((p) => (
              <li key={p.uid} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-ash py-5">
                <div className="min-w-0">
                  <p className="break-words">
                    {p.published && !p.suspended ? <a href={`/${p.username}`} target="_blank" className="font-semibold underline decoration-line underline-offset-4 hover:decoration-sakura">{p.username}</a> : <span className="font-semibold">{p.username}</span>}
                    <span className="text-smoke"> {p.display_name}</span>
                  </p>
                  <p className="text-sm text-smoke">
                    {[`#${p.uid}`, `joined ${p.created_at.slice(0, 10)}`, p.suspended ? 'suspended' : p.published ? 'live' : 'not published', ...toBadges(p.badges).map((b) => BADGES[b].name)].join(', ')}
                  </p>
                </div>
                <ModerateButtons username={p.username} actions={[p.badges.includes('verified') ? 'revoke:verified' : 'grant:verified', p.featured ? 'unfeature' : 'feature', p.suspended ? 'unsuspend' : 'suspend']} />
              </li>
            ))}
          </ul>
          <nav aria-label="Pages of people" className="flex gap-6 font-medium">
            {page > 0 && <Link href={href(page - 1)}>Newer</Link>}
            {(page + 1) * PEOPLE_PER_PAGE < total && <Link href={href(page + 1)}>Older</Link>}
          </nav>
        </section>
        <section><h2 className="display mb-6 text-3xl">Act on a site</h2><ModerateByName /></section>
      </main>
    </div>
  );
}
