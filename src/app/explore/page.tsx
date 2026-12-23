import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer, Header } from '@/components/Brand';
import { WorldBack } from '@/components/WorldBack';
import { ProfileCard } from '@/components/ProfileCard';
import { Button, buttonClass, ButtonLink } from '@/components/ui/Button';
import { listSites, type ExploreQuery } from '@/lib/data/public';
import { CATEGORIES, CATEGORY_KEYS } from '@/lib/site/options';

export const metadata: Metadata = { title: 'Explore', description: 'Personal sites that people have published on GREJ.LOL.', alternates: { canonical: '/explore' } };

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

export default async function Page({ searchParams }: PageProps<'/explore'>) {
  const params = await searchParams;
  const query: ExploreQuery = {
    q: one(params.q)?.slice(0, 40),
    category: CATEGORY_KEYS.find((c) => c === params.category),
    page: Math.min(200, Math.max(0, Math.trunc(Number(one(params.page))) || 0)),
  };
  const filtered = Boolean(query.q || query.category);
  const page = query.page ?? 0;
  const [featured, recent] = await Promise.all([
    filtered || page > 0 ? { sites: [] } : listSites({ featured: true, limit: 3 }),
    listSites(query),
  ]);
  const href = (patch: Record<string, string | undefined>) => {
    const next = { q: query.q, category: query.category, ...patch };
    const search = new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => Boolean(e[1]))).toString();
    return `/explore${search ? `?${search}` : ''}`;
  };
  const chip = 'px-3 py-1.5 text-[15px] rounded-sm text-bone/80 hover:text-bone aria-[current]:bg-bone aria-[current]:text-void aria-[current]:font-medium';
  const grid = 'grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:[&>li:first-child:nth-last-child(n+6)]:col-span-2 lg:[&>li:first-child:nth-last-child(n+6)]:row-span-2';

  return (
    <>
      <Header />
      <main>
        <div className={`relative isolate flex flex-col justify-end pt-32 ${filtered || page > 0 ? 'min-h-[46svh]' : 'min-h-[72svh]'}`}>
        <WorldBack world="tide" />
        <div className="wrap w-full">
        <h1 className="display text-[clamp(56px,12.5vw,200px)] leading-[0.85]">Explore</h1>
        <form action="/explore" role="search" className="mt-[5svh] flex items-end gap-4 border-b-2 border-bone/40 pb-3 focus-within:border-sakura">
          {query.category && <input type="hidden" name="category" value={query.category} />}
          <input type="search" name="q" key={query.q} defaultValue={query.q} maxLength={40} placeholder="Name or username" aria-label="Search by name or username" className="display h-12 min-w-0 flex-1 bg-transparent text-[clamp(20px,2.6vw,36px)] placeholder:text-bone/55 focus:outline-none" />
          <Button type="submit">Search</Button>
        </form>
        <nav aria-label="Categories" className="mt-5 -ml-3 flex flex-wrap gap-y-1">
          <Link href={href({ category: undefined })} aria-current={!query.category ? 'true' : undefined} className={chip}>Everyone</Link>
          {CATEGORY_KEYS.map((c) => <Link key={c} href={href({ category: c })} aria-current={query.category === c ? 'true' : undefined} className={chip}>{CATEGORIES[c]}</Link>)}
        </nav>
        </div>
        </div>
        <div className="wrap pb-28">

        {featured.sites.length > 0 && (
          <section className="mt-16">
            <h2 className="display mb-7 text-3xl">Featured</h2>
            <ul className={grid}>{featured.sites.map((s) => <li key={s.username}><ProfileCard listing={s} /></li>)}</ul>
          </section>
        )}
        <section className="mt-16">
          <h2 className={recent.sites.length > 0 ? 'display mb-7 text-3xl' : 'sr-only'}>{filtered ? 'Results' : 'Recently published'}</h2>
          {recent.sites.length > 0 ? (
            <ul className={grid}>{recent.sites.map((s) => <li key={s.username}><ProfileCard listing={s} /></li>)}</ul>
          ) : filtered || page > 0 ? (
            <p className="text-lg text-smoke">No published site matches that. <Link href="/explore" className="text-bone underline underline-offset-4">Show everyone</Link></p>
          ) : (
            <div className="flex flex-wrap items-end justify-between gap-8">
              <p className="display max-w-[17ch] text-[clamp(30px,4.4vw,66px)] text-smoke">Nobody has published a site yet. <span className="text-bone">The first one here could be yours.</span></p>
              <ButtonLink href="/register" look="primary" size="lg">Create your space</ButtonLink>
            </div>
          )}
          {(page > 0 || recent.more) && (
            <nav aria-label="Pages" className="mt-14 flex gap-3">
              {page > 0 && <Link className={buttonClass()} href={href({ page: page > 1 ? String(page - 1) : undefined })}>Newer</Link>}
              {recent.more && <Link className={buttonClass()} href={href({ page: String(page + 1) })}>Older</Link>}
            </nav>
          )}
        </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
