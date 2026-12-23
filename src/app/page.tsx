import type { Metadata } from 'next';
import { Footer, Header, REPO } from '@/components/Brand';
import { Claim, NameProvider } from '@/components/landing/Claim';
import { Hero } from '@/components/landing/Hero';
import { Showcase } from '@/components/landing/Showcase';
import { TryIt } from '@/components/landing/TryIt';
import { ProfileCard } from '@/components/ProfileCard';
import { ButtonLink, buttonClass } from '@/components/ui/Button';
import { listSites, type Listing } from '@/lib/data/public';
import { siteHost } from '@/lib/env';

export const metadata: Metadata = { alternates: { canonical: '/' } };
export const revalidate = 120;

const STEPS = [
  ['Claim your address', 'Pick a username. That is your link, for as long as you want it.'],
  ['Answer five questions', 'Who you are, what you are making and how it should feel.'],
  ['Pick from four templates', 'Chosen for your answers, already wearing your name.'],
  ['Make it yours and publish', 'Change the words, colors, fonts and layout while you watch. Go live with one button.'],
];

/** Featured sites first, then the newest. The front page must survive a database outage. */
async function community(): Promise<Listing[]> {
  try {
    const featured = (await listSites({ featured: true, limit: 3 })).sites;
    if (featured.length === 3) return featured;
    const recent = (await listSites({ limit: 6 })).sites.filter((s) => !featured.some((f) => f.username === s.username));
    return [...featured, ...recent].slice(0, 3);
  } catch (error) {
    console.error('[landing]', error);
    return [];
  }
}

export default async function Page() {
  const sites = await community();
  const title = 'display text-[clamp(30px,3.9vw,58px)]';
  return (
    <NameProvider>
      <Header />
      <main>
        <Hero host={siteHost} />

        <section className="wrap pt-28">
          {sites.length > 0 ? (
            <>
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <h2 className={title}>People who live here</h2>
                <ButtonLink href="/explore">See everyone</ButtonLink>
              </div>
              <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{sites.map((s) => <li key={s.username}><ProfileCard listing={s} /></li>)}</ul>
            </>
          ) : (
            <div className="grid gap-5 lg:grid-cols-[1fr_1fr] lg:items-end">
              <h2 className={title}>Nobody has moved in yet</h2>
              <p className="max-w-[48ch] text-lg text-smoke">Published sites will appear here. We would rather show you an empty street than invent some neighbours.</p>
            </div>
          )}
        </section>

        <section className="wrap grid gap-x-16 gap-y-12 pt-36 lg:grid-cols-[1fr_1.5fr]">
          <h2 className={`${title} max-w-[9ch] lg:sticky lg:top-16 lg:self-start`}>From nothing to live</h2>
          <ol className="border-b border-ash">
            {STEPS.map(([name, about]) => (
              <li key={name} className="grid gap-x-10 gap-y-2 border-t border-ash py-7 sm:grid-cols-[1fr_1.1fr]">
                <h3 className="text-xl font-semibold">{name}</h3>
                <p className="text-smoke">{about}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap pt-36">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className={title}>Four ways to be seen</h2>
            <p className="max-w-[42ch] text-smoke">The people in these previews are invented. The templates are real, and so is every pixel you see.</p>
          </div>
          <Showcase />
        </section>

        <section className="mt-28 bg-coal py-24">
          <div className="wrap">
            <h2 className={title}>Go on, change something</h2>
            <p className="mt-4 mb-12 max-w-[56ch] text-lg text-smoke">These controls work. The full editor adds your own backgrounds, music, cursors, sections and projects.</p>
            <TryIt />
          </div>
        </section>

        <section className="wrap grid items-end gap-x-16 gap-y-10 pt-36 lg:grid-cols-2">
          <h2 className={title}>Open source, all the way down</h2>
          <div>
            <p className="max-w-[54ch] text-lg text-smoke">Every line is on GitHub under the MIT license. Read it, change it, add a template, or run the whole thing on your own server.</p>
            <a href={REPO} className={buttonClass({ look: 'solid' }, 'mt-7')}>View the source</a>
          </div>
        </section>

        <section className="wrap pt-44 pb-24">
          <h2 className={`${title} mb-14`}>What comes after the slash?</h2>
          <Claim host={siteHost} large />
        </section>
      </main>
      <Footer />
    </NameProvider>
  );
}
