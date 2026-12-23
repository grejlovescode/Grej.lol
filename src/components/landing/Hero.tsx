'use client';

import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { TEMPLATE_SLUGS } from '@/lib/site/options';
import { SAMPLES, SAMPLE_VIEWS } from '@/templates/samples';
import { TEMPLATES } from '@/templates/themes';
import { SitePreview } from '../SitePreview';
import { ButtonLink } from '../ui/Button';
import { Claim, useName } from './Claim';

const ORDER = ['afterdark', 'monolith', 'glitch', 'index'] as const satisfies readonly (typeof TEMPLATE_SLUGS)[number][];

const FRAME = { width: 960, height: 1180 };

/** The slash from the address, cut open. What shows through it is a real site wearing the visitor's name. */
export function Hero({ host }: { host: string }) {
  const { name } = useName();
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || reduced) return;
    const timer = setInterval(() => setAt((n) => (n + 1) % ORDER.length), 5200);
    return () => clearInterval(timer);
  }, [held, reduced]);

  return (
    <section className="relative isolate overflow-hidden lg:min-h-[min(100svh,900px)]">
      <div className="absolute inset-y-0 right-0 -z-10 w-[58%] [clip-path:polygon(33%_0,100%_0,100%_0,67%_100%,0_100%)] max-lg:hidden" aria-hidden="true">
        {ORDER.map((slug, i) => (
          <SitePreview
            key={slug} views={SAMPLE_VIEWS} frame={FRAME} site={{ ...SAMPLES[slug], profile: { ...SAMPLES[slug].profile, displayName: name || SAMPLES[slug].profile.displayName } }}
            style={{ position: 'absolute', inset: 0, clipPath: i === at ? 'inset(0)' : 'inset(100% 0 0 0)', zIndex: i === at ? 1 : 0, transition: 'clip-path .9s cubic-bezier(.7,0,.1,1), z-index 0s .9s' }}
          />
        ))}
      </div>
      <div className="wrap flex flex-col justify-center pt-32 pb-12 lg:min-h-[min(100svh,900px)] lg:pb-20">
        <h1 className="display text-[clamp(36px,5vw,76px)] uppercase">Your space.<br />Your identity.<br />Your internet.</h1>
        <p className="mt-7 max-w-[41ch] text-lg text-bone/80">Create a personal website that feels like you. Choose a design, make it yours, and publish your own corner of the internet.</p>
        <div className="mt-9 max-w-[660px] lg:max-w-[480px]"><Claim host={host} /></div>
        <div className="mt-5 -ml-5"><ButtonLink href="/explore" look="plain" className="uppercase">Explore profiles</ButtonLink></div>
      </div>
      <div className="absolute right-0 bottom-0 flex items-center gap-1 p-6 text-sm max-lg:hidden" role="group" aria-label="Sample shown">
        <span className="mr-2 text-smoke">Sample site:</span>
        {ORDER.map((slug, i) => (
          <button key={slug} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setHeld(true); }} className="rounded-sm px-2 py-1 text-smoke hover:text-bone aria-pressed:text-sakura">{TEMPLATES[slug].name}</button>
        ))}
      </div>
      <div className="[clip-path:polygon(0_9%,100%_0,100%_91%,0_100%)] lg:hidden">
        <SitePreview views={SAMPLE_VIEWS} site={{ ...SAMPLES.afterdark, profile: { ...SAMPLES.afterdark.profile, displayName: name || 'mira' } }} device="tablet" label="Sample site in the Afterdark template" style={{ aspectRatio: '1 / 1' }} />
      </div>
    </section>
  );
}
