'use client';

import { useState } from 'react';
import { keepLook, surprise, toLook } from '@/lib/site/look';
import { FONTS, TEMPLATE_SLUGS, type FontKey, type TemplateSlug } from '@/lib/site/options';
import type { SiteDoc, SiteTheme } from '@/lib/site/types';
import { SAMPLES, SAMPLE_META } from '@/templates/samples';
import { applyLook, LAYOUTS, LOOK_KEYS, LOOKS } from '@/templates/themes';
import { WorldCanvas } from '@/templates/space/WorldCanvas';
import { SitePreview } from '../SitePreview';
import { Button, ButtonLink } from '../ui/Button';
import { Choice, RangeField } from '../ui/fields';
import { useName } from './Claim';

const LAYOUT_NAMES = Object.fromEntries(TEMPLATE_SLUGS.map((s) => [s, LAYOUTS[s].name])) as Record<TemplateSlug, string>;
const WORLDS_SHOWN = ['mercury', 'hall', 'tide', 'vortex'] as const;
const FONTS_SHOWN: FontKey[] = ['geist', 'instrument-serif', 'archivo', 'pixelify', 'dm-mono', 'unbounded'];

/** A small piece of the real editor, driving the real renderer. */
export function TryIt() {
  const { name } = useName();
  const [{ template, theme }, setDesign] = useState<Pick<SiteDoc, 'template' | 'theme'>>(SAMPLES.prism);
  // Whatever is made here waits in the browser and becomes the first page after signing up.
  const change = (next: (t: SiteTheme) => SiteTheme, layoutName: TemplateSlug = template) => {
    const design = { template: layoutName, theme: next(theme) };
    setDesign(design);
    keepLook(toLook(design));
  };
  const part = <K extends keyof SiteTheme>(key: K) => (patch: Partial<SiteTheme[K]>) => change((t) => ({ ...t, [key]: { ...t[key], ...patch } }));
  const [type, layout, effects, background] = [part('typography'), part('layout'), part('effects'), part('background')];
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <SitePreview meta={SAMPLE_META} motion="play" site={{ ...SAMPLES.prism, profile: { ...SAMPLES.prism.profile, displayName: name || SAMPLES.prism.profile.displayName }, template, theme }} label="Sample site that follows the controls" frame={{ width: 900, height: 820 }} style={{ aspectRatio: '900 / 820' }} className="lg:sticky lg:top-8 lg:self-start" />
      <div className="grid content-start gap-6">
        <Button look="primary" onClick={() => { const next = surprise(theme); change(() => next.theme, next.template); }}>Surprise me</Button>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Look</legend>
          <div className="grid grid-cols-4 gap-2">
            {LOOK_KEYS.map((key) => (
              <button key={key} type="button" aria-label={LOOKS[key].name} title={LOOKS[key].name} aria-pressed={theme.colors.background === LOOKS[key].colors.background} onClick={() => change((t) => applyLook(t, key))}
                className="h-12 bg-cover bg-center outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-sakura" style={{ backgroundImage: `url(${LOOKS[key].image})` }} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">3D world</legend>
          <div className="grid grid-cols-4 gap-2">
            {WORLDS_SHOWN.map((w) => (
              <button key={w} type="button" aria-label={w} title={w} aria-pressed={theme.background.type === 'world' && theme.background.world === w} onClick={() => background({ type: 'world', world: w })}
                className="h-12 outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-sakura [&>canvas]:block [&>canvas]:size-full"><WorldCanvas world={w} from={theme.background.gradientFrom} to={theme.background.gradientTo} accent={theme.colors.accent} speed={1} still /></button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Heading font</legend>
          <div className="grid grid-cols-2 gap-1">
            {FONTS_SHOWN.map((f) => (
              <button key={f} type="button" aria-pressed={theme.typography.headingFont === f} onClick={() => type({ headingFont: f })} style={{ fontFamily: FONTS[f].css }}
                className="h-10 truncate rounded-sm bg-ash px-3 text-left text-smoke hover:text-bone aria-pressed:bg-bone aria-pressed:text-void">{FONTS[f].name}</button>
            ))}
          </div>
        </fieldset>
        <RangeField label="Rounded corners" min={0} max={40} step={1} value={theme.layout.cardRadius} format={(v) => `${v}px`} onChange={(cardRadius) => layout({ cardRadius })} />
        <RangeField label="Glass thickness" min={0} max={60} step={2} value={theme.layout.thickness} format={(v) => `${v}px`} onChange={(thickness) => layout({ thickness })} />
        <Choice label="Finish" value={theme.layout.finish} options={{ none: 'Clear', gloss: 'Gloss', holo: 'Hologram' }} onChange={(finish) => layout({ finish })} />
        <Choice label="Name effect" columns={2} value={theme.effects.name} options={{ none: 'None', glow: 'Glow', shimmer: 'Shimmer', typewriter: 'Typewriter' }} onChange={(name) => effects({ name })} />
        <Choice label="Layout" columns={3} value={template} options={LAYOUT_NAMES} onChange={(next) => change((t) => ({ ...t, layout: { ...t.layout, ...LAYOUTS[next].layout } }), next)} />
        <ButtonLink href="/register" look="solid" onClick={() => keepLook(toLook({ template, theme }))}>Keep this design</ButtonLink>
      </div>
    </div>
  );
}
