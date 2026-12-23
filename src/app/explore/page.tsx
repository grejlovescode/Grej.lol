import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer, Header } from '@/components/Brand';
import { ProfileCard } from '@/components/ProfileCard';
import { Button, buttonClass, ButtonLink } from '@/components/ui/Button';
import { listSites, type ExploreQuery } from '@/lib/data/public';
import { CATEGORIES, CATEGORY_KEYS, TEMPLATE_SLUGS } from '@/lib/site/options';
import { TEMPLATES } from '@/templates/themes';

export const metadata: Metadata = { title: 'Explore', description: 'Personal sites that people have published on GREJ.LOL.', alternates: { canonical: '/explore' } };

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

export default async function Page({ searchParams }: PageProps<'/explore'>) {
  const params = await searchParams;
  const query: ExploreQuery = {
    q: one(params.q)?.slice(0, 40),
    category: CATEGORY_KEYS.find((c) => c === params.category),
    template: TEMPLATE_SLUGS.find((t) => t === params.template),
    page: Math.min(200, Math.max(0, Math.trunc(Number(one(params.page))) || 0)),
  };
  const filtered = Boolean(query.q || query.category || query.template);
  const page = query.page ?? 0;
  const [featured, recent] = await Promise.all([
    filtered || page > 0 ? { sites: [] } : listSites({ featured: true, limit: 3 }),
    listSites(query),
  ]);
  const href = (patch: Record<string, string | undefined>) => {
    const next = { q: query.q, category: query.category, template: query.template, ...patch };
    const search = new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => Boolean(e[1]))).toString();
    return `/explore${search ? `?${search}` : ''}`;
  };
  const chip = 'px-3 py-1.5 text-[15px] rounded-sm text-smoke hover:text-bone aria-[current]:bg-bone aria-[current]:text-void aria-[current]:font-medium';
  const grid = 'grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <>
      <Header />
      <main className="wrap pt-36 pb-24">
        <h1 className="display text-[clamp(36px,5vw,72px)]">Explore</h1>
        <form action="/explore" role="search" className="mt-9 flex max-w-xl gap-2">
          {query.category && <input type="hidden" name="category" value={query.category} />}
          {query.template && <input type="hidden" name="template" value={query.template} />}
          <input type="search" name="q" key={query.q} defaultValue={query.q} maxLength={40} placeholder="Name or username" aria-label="Search by name or username" className="h-11 min-w-0 flex-1 rounded-sm border border-transparent bg-ash px-4 placeholder:text-smoke hover:border-line focus:border-sakura focus:outline-none" />
          <Button type="submit">Search</Button>
        </form>
        <nav aria-label="Categories" className="mt-7 -ml-3 flex flex-wrap gap-y-1">
          <Link href={href({ category: undefined })} aria-current={!query.category ? 'true' : undefined} className={chip}>Everyone</Link>
          {CATEGORY_KEYS.map((c) => <Link key={c} href={href({ category: c })} aria-current={query.category === c ? 'true' : undefined} className={chip}>{CATEGORIES[c]}</Link>)}
        </nav>
        <nav aria-label="Templates" className="mt-1 -ml-3 flex flex-wrap gap-y-1">
          <Link href={href({ template: undefined })} aria-current={!query.template ? 'true' : undefined} className={chip}>Any template</Link>
          {TEMPLATE_SLUGS.map((t) => <Link key={t} href={href({ template: t })} aria-current={query.template === t ? 'true' : undefined} className={chip}>{TEMPLATES[t].name}</Link>)}
        </nav>

        {featured.sites.length > 0 && (
          <section className="mt-16">
            <h2 className="display mb-7 text-3xl">Featured</h2>
            <ul className={grid}>{featured.sites.map((s) => <li key={s.username}><ProfileCard listing={s} /></li>)}</ul>
          </section>
        )}
        <section className="mt-16">
          <h2 className="display mb-7 text-3xl">{filtered ? 'Results' : 'Recently published'}</h2>
          {recent.sites.length > 0 ? (
            <ul className={grid}>{recent.sites.map((s) => <li key={s.username}><ProfileCard listing={s} /></li>)}</ul>
          ) : filtered || page > 0 ? (
            <p className="text-lg text-smoke">No published site matches that. <Link href="/explore" className="text-bone underline underline-offset-4">Show everyone</Link></p>
          ) : (
            <div className="grid justify-items-start gap-6">
              <p className="max-w-[46ch] text-lg text-smoke">Nobody has published a site yet. The first one on this page could be yours.</p>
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
      </main>
      <Footer />
    </>
  );
}
