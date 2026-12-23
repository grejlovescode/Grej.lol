'use client';

import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { inkOn } from '@/lib/site/color';
import { FONTS } from '@/lib/site/options';
import type { SiteDoc } from '@/lib/site/types';
import { AudioPlayer, EnterScreen } from './Entry';
import { Particles } from './Particles';
import { COMPONENTS } from './registry';
import { StillContext } from './shared';
import './site.css';
import './monolith/monolith.css';
import './afterdark/afterdark.css';
import './index/index.css';
import './glitch/glitch.css';

type Props = {
  site: SiteDoc;
  /** live: the public page. edit: the editor canvas. still: a thumbnail, no motion or interaction. */
  mode?: 'live' | 'edit' | 'still';
  /** Height of one screen, as CSS. Previews pass the height of the device they imitate. */
  screen?: string;
  views?: number;
};

function variables(site: SiteDoc, screen: string): CSSProperties {
  const { colors, typography: t, background: b, layout } = site.theme;
  return {
    '--bg': colors.background, '--text': colors.text, '--muted': colors.muted, '--accent': colors.accent, '--border': colors.border,
    '--on-accent': inkOn(colors.accent),
    '--head': FONTS[t.headingFont].css, '--body': FONTS[t.bodyFont].css,
    '--hs': t.headingScale, '--ns': t.nameScale, '--bw': t.bodyWeight, '--hw': t.headingWeight, '--ls': `${t.letterSpacing}em`,
    '--hst': t.headingFont === 'archivo' ? '118%' : 'normal', '--bst': t.bodyFont === 'archivo' ? '110%' : 'normal',
    '--fs': `${t.bodySize}px`, '--lh': t.lineHeight,
    '--sp': layout.spacing, '--dim': b.dim,
    '--g1': b.gradientFrom, '--g2': b.gradientTo, '--ga': `${b.gradientAngle}deg`,
    '--blur': `${b.blur}px`, '--pos': b.position, '--ps': `${b.patternSize}px`, '--po': b.patternOpacity,
    '--co': `${layout.cardOpacity * 100}%`, '--cb': `${layout.cardBlur}px`, '--cr': `${layout.cardRadius}px`, '--cw': `${layout.cardWidth}px`,
    ...(site.theme.effects.cursor === 'custom' && site.theme.effects.cursorUrl
      ? { cursor: `url("${encodeURI(site.theme.effects.cursorUrl).replace(/["'()\\]/g, '')}") 4 4, auto` } : {}),
    '--screen': screen,
  } as CSSProperties;
}

const isParticles = (v: string): v is 'snow' | 'rain' | 'stars' => v === 'snow' || v === 'rain' || v === 'stars';

function Backdrop({ site, still }: { site: SiteDoc; still: boolean }) {
  const { background: b, effects } = site.theme;
  return (
    <div className="s-back" aria-hidden="true">
      <div className="s-back-in" data-type={b.type}>
        {b.type === 'image' && b.imageUrl && <img src={b.imageUrl} alt="" />}
        {b.type === 'video' && b.videoUrl && <video key={b.videoUrl} src={b.videoUrl} autoPlay={!still} muted loop playsInline preload={still ? 'metadata' : 'auto'} />}
        {(b.type === 'image' || b.type === 'video') && <i className="s-dim" />}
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
export const SiteRenderer = memo(function SiteRenderer({ site, mode = 'live', screen = '100svh', views = 0 }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const Template = COMPONENTS[site.template];
  const { effects, layout } = site.theme;
  const still = mode === 'still';
  const [entered, setEntered] = useState(false);
  const gate = effects.enter && mode === 'live' && !entered;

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
      ref={root} className={`site t-${site.template}`} style={variables(site, screen)} data-mode={mode} data-variant={layout.variant}
      data-align={layout.align} data-hover={effects.hover} data-entrance={still ? 'none' : effects.entrance} data-cursor={effects.cursor} data-gate={gate || undefined}
      data-case={site.theme.typography.headingCase}
    >
      <Backdrop site={site} still={still} />
      <StillContext value={still}>
        <div className="s-page" inert={gate || undefined}><Template site={site} editing={mode === 'edit'} inert={mode !== 'live'} views={views} /></div>
      </StillContext>
      {mode === 'live' && effects.audioUrl && <AudioPlayer key={effects.audioUrl} src={effects.audioUrl} title={effects.audioTitle} volume={effects.volume} play={entered} />}
      {gate && <EnterScreen text={effects.enterText} onEnter={() => setEntered(true)} />}
      {effects.cursor === 'crosshair' && !still && <i className="s-cross" aria-hidden="true" />}
    </div>
  );
});
