import type { Metadata } from 'next';
import { Footer, Header, REPO } from '@/components/Brand';
import { Claim, NameProvider } from '@/components/landing/Claim';
import { Hero } from '@/components/landing/Hero';
import { TryIt } from '@/components/landing/TryIt';
import { ProfileCard } from '@/components/ProfileCard';
import { ButtonLink, buttonClass } from '@/components/ui/Button';
import { BADGES, BADGE_KEYS } from '@/lib/site/badges';
import { BadgeIcon } from '@/templates/Badges';
import { listSites, type Listing } from '@/lib/data/public';
import { siteHost } from '@/lib/env';

export const metadata: Metadata = { alternates: { canonical: '/' } };
export const revalidate = 120;

const PARTS = [
  ['Background', 'Your own image or video, a gradient, or one of fourteen scenes. Blur it, darken it, let it snow.'],
  ['Music', 'Upload a track and an enter screen, so it plays from the first click.'],
  ['Name and bio', 'Eighteen fonts, glow, shimmer and a typewriter that goes through your bio line by line.'],
  ['Links', 'Nineteen platforms, as icons or buttons, in your color or theirs. You see how often each one is clicked.'],
  ['Discord status', 'Whether you are online, and what you are playing or listening to right now.'],
  ['More cards', 'Projects, galleries, videos, lists and quotes under the main card, if one card is not enough.'],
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

        <section className="bg-coal py-20">
          <div className="wrap">
            <h2 className={title}>Go on, change something</h2>
            <p className="mt-4 mb-10 max-w-[56ch] text-lg text-smoke">This is a real page and these are real controls. The person on it is invented.</p>
            <TryIt />
          </div>
        </section>

        <section className="wrap grid gap-x-16 gap-y-10 pt-32 lg:grid-cols-[1fr_1.8fr]">
          <h2 className={`${title} max-w-[9ch] lg:sticky lg:top-16 lg:self-start`}>All of it is yours to change</h2>
          <dl className="border-b border-ash">
            {PARTS.map(([name, about]) => (
              <div key={name} className="grid gap-x-10 gap-y-1.5 border-t border-ash py-6 sm:grid-cols-[1fr_2fr]">
                <dt className="text-xl font-semibold">{name}</dt>
                <dd className="max-w-[56ch] text-smoke">{about}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="wrap grid gap-x-16 gap-y-10 pt-32 lg:grid-cols-[1fr_1.8fr]">
          <div><h2 className={`${title} max-w-[9ch]`}>Badges you cannot buy</h2></div>
          <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {BADGE_KEYS.map((b) => (
              <li key={b} className="flex gap-4 text-sakura [&>svg]:size-8 [&>svg]:shrink-0">
                <BadgeIcon badge={b} />
                <div><h3 className="text-lg font-semibold text-bone">{BADGES[b].name}</h3><p className="text-smoke">{BADGES[b].how}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="wrap pt-32">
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

        <section className="wrap grid items-end gap-x-16 gap-y-10 pt-36 lg:grid-cols-2">
          <h2 className={title}>Open source, all the way down</h2>
          <div>
            <p className="max-w-[54ch] text-lg text-smoke">Every line is on GitHub under the MIT license. Read it, change it, or run the whole thing on your own server.</p>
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
