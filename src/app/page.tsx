import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { Footer, Header } from '@/components/Brand';
import { Claim, NameProvider } from '@/components/landing/Claim';
import { Journey } from '@/components/landing/Journey';
import { NameWall } from '@/components/landing/NameWall';
import { Worlds } from '@/components/landing/Worlds';
import { ProfileCard } from '@/components/ProfileCard';
import { ButtonLink } from '@/components/ui/Button';
import { WorldBack } from '@/components/WorldBack';
import { listSites, type Listing } from '@/lib/data/public';
import { siteHost } from '@/lib/env';
import { PlatformIcon } from '@/templates/PlatformIcon';
import '@/components/landing/landing.css';

export const metadata: Metadata = { alternates: { canonical: '/' } };
export const revalidate = 120;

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

const TITLE = 'display text-[clamp(34px,5.4vw,84px)]';

export default async function Page() {
  const sites = await community();
  return (
    <NameProvider>
      <main>
        {/* The header travels with the scenes and stops where they stop. */}
        <div className="relative">
          <div className="absolute inset-0 z-30 mix-blend-difference pointer-events-none"><Header along /></div>
          <Journey host={siteHost} />
        </div>

        <section className="overflow-x-clip pt-32 lg:pt-48">
          <div className="wrap mb-12 flex flex-wrap items-end justify-between gap-x-16 gap-y-5">
            <h2 className={`${TITLE} max-w-[12ch]`}>Pick the world outside</h2>
            <p className="max-w-[40ch] text-lg text-smoke">Six that move, in your own colors. Or hang up your own video, or a whole row of pictures that take turns.</p>
          </div>
          <Worlds />
        </section>

        <section className="wrap py-32 lg:py-52">
          <h2 className="sr-only">What you can put on it</h2>
          <p className="told display">
            Put up <b>your own pictures</b> <i className="told-pics" aria-hidden="true"><img src="/samples/petal-1.webp" alt="" loading="lazy" /><img src="/samples/night-face.webp" alt="" loading="lazy" /><img src="/samples/sky-1.webp" alt="" loading="lazy" /></i>{' '}
            and <b>your own songs</b> <i className="told-bars" aria-hidden="true">{[0.3, 0.9, 0.55, 1.1, 0.7].map((t, n) => <span key={n} style={{ animationDuration: `${0.4 + t / 2}s`, animationDelay: `-${t}s` } as CSSProperties} />)}</i>.{' '}
            Write in <b style={{ fontFamily: 'var(--font-instrument-serif)', fontSize: '1.16em', lineHeight: 0.9 }}>your own font</b>.{' '}
            Send people to <b>everything else you do</b> <i className="told-icons" aria-hidden="true"><PlatformIcon platform="instagram" /><PlatformIcon platform="youtube" /><PlatformIcon platform="spotify" /><PlatformIcon platform="twitch" /></i>.{' '}
            And let <b>Discord</b> <i className="told-icons" aria-hidden="true"><PlatformIcon platform="discord" /></i> tell them <b>what you are playing right now</b>.
          </p>
        </section>

        {sites.length > 0 && (
          <section className="wrap pb-32 lg:pb-52">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
              <h2 className={TITLE}>People who live here</h2>
              <ButtonLink href="/explore">See everyone</ButtonLink>
            </div>
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{sites.map((s) => <li key={s.username}><ProfileCard listing={s} /></li>)}</ul>
          </section>
        )}

        <NameWall />

        <section className="last">
          <WorldBack world="vortex" />
          <div className="wrap">
            <h2 className={`${TITLE} mb-[8svh]`}>What comes after the slash?</h2>
            <Claim host={siteHost} large />
            <p className="mt-8 max-w-[48ch] text-lg text-bone/85">Free. The first 1,000 people who move in keep an Early badge that nobody can get later.</p>
          </div>
        </section>
      </main>
      <Footer />
    </NameProvider>
  );
}
