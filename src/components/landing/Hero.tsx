'use client';

import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { SAMPLES, SAMPLE_META } from '@/templates/samples';
import { SitePreview } from '../SitePreview';
import { ButtonLink } from '../ui/Button';
import { Claim, useName } from './Claim';

const ORDER = ['prism', 'card', 'orbit', 'tunnel'] as const;

const FRAME = { width: 860, height: 1060 };

/** The slash from the address, cut open. What shows through it is a real site wearing the visitor's name. */
export function Hero({ host }: { host: string }) {
  const { name } = useName();
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || reduced) return;
    const timer = setInterval(() => setAt((n) => (n + 1) % ORDER.length), 6500);
    return () => clearInterval(timer);
  }, [held, reduced]);

  return (
    <section className="relative isolate overflow-hidden lg:min-h-[min(100svh,900px)]">
      <div className="absolute inset-y-0 right-0 -z-10 w-[58%] [clip-path:polygon(33%_0,100%_0,100%_0,67%_100%,0_100%)] max-lg:hidden" aria-hidden="true">
        {ORDER.map((slug, i) => (
          <SitePreview
            key={slug} motion={i === at ? 'moving' : 'still'} meta={SAMPLE_META} frame={FRAME} site={{ ...SAMPLES[slug], theme: { ...SAMPLES[slug].theme, layout: { ...SAMPLES[slug].theme.layout, cardWidth: 420 } }, profile: { ...SAMPLES[slug].profile, displayName: name || SAMPLES[slug].profile.displayName } }}
            style={{ position: 'absolute', inset: 0, clipPath: i === at ? 'inset(0)' : 'inset(100% 0 0 0)', zIndex: i === at ? 1 : 0, transition: 'clip-path .9s cubic-bezier(.7,0,.1,1), z-index 0s .9s' }}
          />
        ))}
      </div>
      <div className="wrap flex flex-col justify-center pt-32 pb-12 lg:min-h-[min(100svh,900px)] lg:pb-20">
        <h1 className="display text-[clamp(36px,5vw,76px)] uppercase">Your space.<br />Your identity.<br />Your internet.</h1>
        <p className="mt-7 max-w-[41ch] text-lg text-bone/80">One link with everything about you on it: your name, your links, your music, in a 3D space you designed. Free, and open source.</p>
        <div className="mt-9 max-w-[660px] lg:max-w-[480px]"><Claim host={host} /></div>
        <div className="mt-5 -ml-5"><ButtonLink href="/explore" look="plain" className="uppercase">Explore profiles</ButtonLink></div>
      </div>
      <div className="absolute right-0 bottom-0 flex items-center gap-1 p-6 text-sm max-lg:hidden" role="group" aria-label="Sample shown">
        <span className="mr-2 text-smoke">Sample:</span>
        {ORDER.map((slug, i) => (
          <button key={slug} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setHeld(true); }} className="rounded-sm px-2 py-1 text-smoke hover:text-bone aria-pressed:text-sakura">{SAMPLES[slug].profile.displayName}</button>
        ))}
      </div>
      <div className="[clip-path:polygon(0_9%,100%_0,100%_91%,0_100%)] lg:hidden">
        <SitePreview meta={SAMPLE_META} site={{ ...SAMPLES.prism, profile: { ...SAMPLES.prism.profile, displayName: name || SAMPLES.prism.profile.displayName } }} motion="play" frame={{ width: 480, height: 680 }} label="Sample page" style={{ aspectRatio: '480 / 680' }} />
      </div>
    </section>
  );
}
