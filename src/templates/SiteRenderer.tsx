'use client';

import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { SiteMeta } from '@/lib/site/badges';
import { inkOn } from '@/lib/site/color';
import { fontCss } from '@/lib/site/options';
import type { SiteDoc } from '@/lib/site/types';
import { Card } from './Card';
import { EnterScreen } from './Entry';
import { Player } from './Player';
import { useViewpoint } from './space/Scene';
import { WorldCanvas } from './space/WorldCanvas';
import { Particles, type Kind } from './Particles';
import { StillContext } from './shared';
import './site.css';
import './card.css';
import './space/space.css';

type Props = {
  site: SiteDoc;
  /** live: the public page. edit: the editor canvas. still: a thumbnail. demo: moves, but its links go nowhere. */
  mode?: 'live' | 'edit' | 'still' | 'demo';
  /** The section to turn to, in layouts that show one card at a time. */
  focus?: string | null;
  /** Height of one screen, as CSS. Previews pass the height of the device they imitate. */
  screen?: string;
  meta?: SiteMeta;
  /** Stands between the background and the card. Only the front page uses it. */
  behind?: ReactNode;
};
const NO_META: SiteMeta = { views: 0, uid: 0, badges: [] };

function variables(site: SiteDoc, screen: string): CSSProperties {
  const { colors, typography: t, background: b, layout } = site.theme;
  return {
    '--bg': colors.background, '--text': colors.text, '--muted': colors.muted, '--accent': colors.accent, '--border': colors.border,
    '--on-accent': inkOn(colors.accent),
    '--head': fontCss(t.headingFont), '--body': fontCss(t.bodyFont),
    '--hs': t.headingScale, '--ns': t.nameScale, '--bw': t.bodyWeight, '--hw': t.headingWeight, '--ls': `${t.letterSpacing}em`,
    '--hst': t.headingFont === 'archivo' ? '118%' : 'normal', '--bst': t.bodyFont === 'archivo' ? '110%' : 'normal',
    '--fs': `${t.bodySize}px`, '--lh': t.lineHeight,
    '--sp': layout.spacing, '--dim': b.dim,
    '--g1': b.gradientFrom, '--g2': b.gradientTo, '--ga': `${b.gradientAngle}deg`,
    '--blur': `${b.blur}px`, '--pos': b.position, '--ps': `${b.patternSize}px`, '--po': b.patternOpacity,
    '--co': `${layout.cardOpacity * 100}%`, '--cb': `${layout.cardBlur}px`, '--cr': `${layout.cardRadius}px`, '--cw': `${layout.cardWidth}px`,
    ...(site.theme.effects.cursor === 'custom' && site.theme.effects.cursorUrl
      ? { cursor: `url("${encodeURI(site.theme.effects.cursorUrl).replace(/["'()\\]/g, '')}") 4 4, auto` } : {}),
    '--mo': layout.motion, '--dp': layout.depth, '--th': `${layout.thickness}px`,
    '--as': `${layout.avatarSize}px`, '--ar': `${layout.avatarRadius}%`,
    '--screen': screen,
  } as CSSProperties;
}

const cssUrl = (url: string) => encodeURI(url).replace(/["'()\\]/g, '');
/** Uploaded fonts. The id was checked to be a UUID, and the address cannot leave the quotes. */
const fontFaces = (site: SiteDoc) => site.theme.typography.customFonts.filter((f) => f.url)
  .map((f) => `@font-face{font-family:"custom-${f.id}";src:url("${cssUrl(f.url)}");font-display:swap}`).join('');

/** Pictures that take turns. The next one is fetched while the current one is showing. */
function Slides({ urls, seconds, still }: { urls: string[]; seconds: number; still: boolean }) {
  const [at, setAt] = useState(0);
  const count = urls.length;
  useEffect(() => {
    if (still || count < 2) return;
    const timer = setInterval(() => { if (!document.hidden) setAt((n) => n + 1); }, seconds * 1000);
    return () => clearInterval(timer);
  }, [count, seconds, still]);
  const now = at % count;
  return urls.map((url, i) => (i === now || (!still && (i === (now + 1) % count || i === (now + count - 1) % count))) && <img key={`${i}-${url}`} src={url} alt="" data-show={i === now || undefined} />);
}

/** A muted loop. Holds its first picture for reduced motion, and waits for a tap where the phone does not let it start by itself. */
function Film({ url, still }: { url: string; still: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const film = ref.current;
    if (!film || still) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const start = () => {
      if (calm.matches) return film.pause();
      film.muted = true;
      film.play().catch(() => {});
    };
    const tap = () => { if (film.paused) start(); };
    start();
    calm.addEventListener('change', start);
    addEventListener('pointerup', tap);
    return () => { calm.removeEventListener('change', start); removeEventListener('pointerup', tap); };
  }, [still]);
  return <video ref={ref} src={url} muted loop playsInline preload={still ? 'metadata' : 'auto'} />;
}

const isParticles = (v: string): v is Kind => ['snow', 'rain', 'stars', 'petals'].includes(v);

function Backdrop({ site, still }: { site: SiteDoc; still: boolean }) {
  const { background: b, effects } = site.theme;
  return (
    <div className="s-back" aria-hidden="true">
      <div className="s-back-in" data-type={b.type} data-parallax={b.parallax || undefined}>
        {b.type === 'image' && b.imageUrl && <Slides urls={[b.imageUrl, ...b.slides.filter(Boolean)]} seconds={b.slideSeconds} still={still} />}
        {b.type === 'world' && <WorldCanvas world={b.world} from={b.gradientFrom} to={b.gradientTo} accent={site.theme.colors.accent} speed={b.worldSpeed} still={still} />}
        {b.type === 'video' && b.videoUrl && <Film key={b.videoUrl} url={b.videoUrl} still={still} />}
        {(b.type === 'image' || b.type === 'video' || b.type === 'world') && <i className="s-dim" />}
        {b.pattern !== 'none' && <i className={`s-pattern s-p-${b.pattern}`} />}
        {isParticles(effects.ambient) ? <Particles kind={effects.ambient} still={still} />
          : effects.ambient !== 'none' && <i className={`s-ambient s-${effects.ambient}`} />}
      </div>
      {effects.cursor === 'spotlight' && !still && <i className="s-spot" />}
    </div>
  );
}

/**
 * Draws a site. Layout responds to the width of this element, not the window,
 * so the same code is exact on the public page, in the editor and in thumbnails.
 */
export const SiteRenderer = memo(function SiteRenderer({ site, mode = 'live', screen = '100svh', meta = NO_META, focus, behind }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const { effects, layout } = site.theme;
  const still = mode === 'still';
  const [entered, setEntered] = useState(false);
  const gate = effects.enter && mode === 'live' && !entered;

  useViewpoint(root, !still);

  // Entrance animations are plain CSS and play on load. This only holds back the
  // ones below the fold, so the page is complete without JavaScript.
  useEffect(() => {
    const el = root.current;
    if (!el || mode !== 'live' || effects.entrance === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.removeAttribute('data-wait');
        seen.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const item of el.querySelectorAll('.rv')) {
      if (item.getBoundingClientRect().top < innerHeight) continue;
      item.setAttribute('data-wait', '');
      seen.observe(item);
    }
    return () => seen.disconnect();
  }, [mode, effects.entrance, site.template]);

  useEffect(() => {
    const el = root.current;
    if (!el || still || (effects.cursor !== 'spotlight' && effects.cursor !== 'crosshair')) return;
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const scale = box.width / el.offsetWidth || 1; // the editor shrinks the canvas
      el.style.setProperty('--mx', `${(e.clientX - box.left) / scale}px`);
      el.style.setProperty('--my', `${(e.clientY - box.top) / scale}px`);
      el.dataset.pointer = e.pointerType;
    };
    el.addEventListener('pointermove', move);
    return () => el.removeEventListener('pointermove', move);
  }, [still, effects.cursor]);

  return (
    <div
      ref={root} className={`site t-${site.template}`} style={variables(site, screen)} data-mode={mode}
      data-align={layout.align} data-hover={effects.hover} data-entrance={still || mode === 'demo' ? 'none' : effects.entrance} data-cursor={effects.cursor} data-gate={gate || undefined}
      data-case={site.theme.typography.headingCase}
    >
      {site.theme.typography.customFonts.length > 0 && <style dangerouslySetInnerHTML={{ __html: fontFaces(site) }} />}
      <Backdrop site={site} still={still} />
      {behind}
      <StillContext value={still || mode === 'demo'}>
        <div className="s-page" inert={gate || undefined}><Card site={site} editing={mode === 'edit'} meta={meta} focus={focus} /></div>
      </StillContext>
      {mode === 'live' && effects.tracks.some((t) => t.url) && <Player key={effects.tracks.map((t) => t.id).join()} effects={{ ...effects, tracks: effects.tracks.filter((t) => t.url) }} play={entered} />}
      {gate && <EnterScreen text={effects.enterText} onEnter={() => setEntered(true)} />}
      {effects.cursor === 'crosshair' && !still && <i className="s-cross" aria-hidden="true" />}
    </div>
  );
});
