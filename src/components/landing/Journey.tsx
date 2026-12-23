'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { keepLook, toLook } from '@/lib/site/look';
import { SAMPLE_META } from '@/templates/samples';
import { SiteRenderer } from '@/templates/SiteRenderer';
import { ButtonLink } from '../ui/Button';
import { Claim, useName } from './Claim';
import { SCENES } from './scenes';

/** Screens of scrolling per scene: it stands still for the first part, then the slash crosses. */
const HOLD = 0.45;
const SPAN = HOLD + 1;

/**
 * The front page is a walk through real pages. Scrolling pulls the slash from the
 * address across the screen, and behind it is the next one. Without scripts, or with
 * reduced motion, the same scenes simply follow each other (landing.css).
 */
export function Journey({ host }: { host: string }) {
  const { name } = useName();
  const track = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<[number, number]>([0, 0]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const layers = [...el.querySelectorAll<HTMLElement>('.scene')];
    let frame = 0;
    const update = () => {
      frame = 0;
      const gone = Math.max(0, -el.getBoundingClientRect().top / innerHeight);
      const at = Math.min(SCENES.length - 1, Math.floor(gone / (calm.matches ? 1 : SPAN)));
      const cut = calm.matches ? gone % 1 : Math.min(1, Math.max(0, (gone - at * SPAN - HOLD) / 1));
      layers.forEach((layer, i) => {
        layer.style.setProperty('--in', String(i <= at ? 1 : i === at + 1 ? cut : 0));
        layer.style.setProperty('--out', String(i < at ? 1 : i === at ? cut : 0));
      });
      const next = cut > 0 ? Math.min(SCENES.length - 1, at + 1) : at;
      setShown((s) => (s[0] === at && s[1] === next ? s : [at, next]));
      el.dataset.light = String(Boolean(SCENES[cut > 0.55 ? next : at]!.light));
    };
    const ask = () => { frame ||= requestAnimationFrame(update); };
    update();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask); };
  }, []);

  return (
    <div ref={track} className="journey" style={{ '--scenes': SCENES.length, '--span': SPAN, '--hold': HOLD } as CSSProperties}>
      <div className="journey-stage">
        {SCENES.map((scene, i) => {
          const { theme } = scene.site;
          const drawn = i >= shown[0] - 1 && i <= shown[1] + 1;
          const visible = i >= shown[0] && i <= shown[1];
          const site = name ? { ...scene.site, profile: { ...scene.site.profile, displayName: name } } : scene.site;
          return (
            <section key={scene.id} id={i === 0 ? undefined : scene.id} data-scene={scene.id} data-visible={visible || undefined} className="scene"
              onFocus={(e) => { if (!visible && track.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) { e.stopPropagation(); scrollTo({ top: track.current.getBoundingClientRect().top + scrollY + (i * SPAN + (i && 0.1)) * innerHeight }); } }}
              style={{ '--ink': theme.colors.text, '--hue': theme.colors.accent, '--ground': theme.colors.background, zIndex: i } as CSSProperties}>
              <div className="scene-cut">
                <div className="scene-site" aria-hidden="true" inert>
                  {drawn && <SiteRenderer site={site} mode={visible ? 'demo' : 'still'} meta={SAMPLE_META}
                    behind={scene.word && <b className="scene-word" style={{ fontFamily: scene.font, '--wide': scene.wide } as CSSProperties}>{scene.word}</b>} />}
                </div>
                {i === 0 ? (
                  <div className="scene-open wrap">
                    <h1 className="display uppercase">Your space.<br />Your identity.<br />Your internet.</h1>
                    <div className="scene-start">
                      <Claim host={host} />
                      <p>One link for your name, your music and everything you make, in a 3D space you designed. Free and open source.</p>
                      <Link href="/explore" className="uppercase">Explore profiles</Link>
                    </div>
                  </div>
                ) : (
                  <div className="scene-line wrap">
                    <div><h2 className="display">{scene.title}</h2><p>{scene.text}</p></div>
                    <ButtonLink href="/register" look="glass" size="lg" onClick={() => keepLook(toLook(scene.site))}>Start with this one</ButtonLink>
                  </div>
                )}
              </div>
              {i > 0 && <i className="scene-edge" aria-hidden="true" />}
            </section>
          );
        })}
      </div>
    </div>
  );
}
