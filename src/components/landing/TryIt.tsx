'use client';

import { useState } from 'react';
import { FONTS, type FontKey, type TemplateSlug } from '@/lib/site/options';
import type { SiteTheme } from '@/lib/site/types';
import { SAMPLES, SAMPLE_META } from '@/templates/samples';
import { applyLook, LAYOUTS, LOOK_KEYS, LOOKS } from '@/templates/themes';
import { SitePreview } from '../SitePreview';
import { Choice, RangeField } from '../ui/fields';
import { useName } from './Claim';

const FONTS_SHOWN: FontKey[] = ['geist', 'instrument-serif', 'archivo', 'pixelify', 'dm-mono', 'unbounded'];

/** A small piece of the real editor, driving the real renderer. */
export function TryIt() {
  const { name } = useName();
  const [template, setTemplate] = useState<TemplateSlug>('card');
  const [theme, setTheme] = useState<SiteTheme>(SAMPLES.card.theme);
  const type = (patch: Partial<SiteTheme['typography']>) => setTheme((t) => ({ ...t, typography: { ...t.typography, ...patch } }));
  const layout = (patch: Partial<SiteTheme['layout']>) => setTheme((t) => ({ ...t, layout: { ...t.layout, ...patch } }));
  const effects = (patch: Partial<SiteTheme['effects']>) => setTheme((t) => ({ ...t, effects: { ...t.effects, ...patch } }));
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <SitePreview meta={SAMPLE_META} site={{ ...SAMPLES.card, profile: { ...SAMPLES.card.profile, displayName: name || SAMPLES.card.profile.displayName }, template, theme }} label="Sample site that follows the controls" frame={{ width: 900, height: 820 }} style={{ aspectRatio: '900 / 820' }} className="lg:sticky lg:top-8 lg:self-start" />
      <div className="grid content-start gap-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Look</legend>
          <div className="grid grid-cols-4 gap-2">
            {LOOK_KEYS.map((key) => (
              <button key={key} type="button" aria-label={LOOKS[key].name} title={LOOKS[key].name} aria-pressed={theme.colors.background === LOOKS[key].colors.background} onClick={() => setTheme((t) => applyLook(t, key))}
                className="h-12 bg-cover bg-center outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-sakura" style={{ backgroundImage: `url(${LOOKS[key].image})` }} />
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
        <RangeField label="Name size" min={0.6} max={1.8} step={0.05} value={theme.typography.nameScale} format={(v) => `${Math.round(v * 100)}%`} onChange={(nameScale) => type({ nameScale })} />
        <Choice label="Name effect" columns={2} value={theme.effects.name} options={{ none: 'None', glow: 'Glow', shimmer: 'Shimmer', typewriter: 'Typewriter' }} onChange={(name) => effects({ name })} />
        <RangeField label="Rounded corners" min={0} max={40} step={1} value={theme.layout.cardRadius} format={(v) => `${v}px`} onChange={(cardRadius) => layout({ cardRadius })} />
        <Choice label="Links" value={theme.layout.linkStyle} options={{ icons: 'Icons', buttons: 'Buttons' }} onChange={(linkStyle) => layout({ linkStyle })} />
        <Choice label="Layout" columns={2} value={template} options={{ card: 'Card', banner: 'Banner', split: 'Wide', bare: 'No card' }} onChange={(next) => { setTemplate(next); layout(LAYOUTS[next].layout); }} />
        <Choice label="Alignment" value={theme.layout.align} options={{ left: 'Left', center: 'Center', right: 'Right' }} onChange={(align) => layout({ align })} />
      </div>
    </div>
  );
}
