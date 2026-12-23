'use client';

import { useState } from 'react';
import { FONTS, type FontKey } from '@/lib/site/options';
import type { SiteTheme } from '@/lib/site/types';
import { SAMPLES, SAMPLE_VIEWS } from '@/templates/samples';
import { applyPreset, TEMPLATES } from '@/templates/themes';
import { SitePreview } from '../SitePreview';
import { Choice, RangeField } from '../ui/fields';
import { useName } from './Claim';

const FONTS_SHOWN: FontKey[] = ['geist', 'instrument-serif', 'archivo', 'pixelify', 'dm-mono', 'unbounded'];

/** A small piece of the real editor, driving the real renderer. */
export function TryIt() {
  const { name } = useName();
  const [theme, setTheme] = useState<SiteTheme>(SAMPLES.afterdark.theme);
  const type = (patch: Partial<SiteTheme['typography']>) => setTheme((t) => ({ ...t, typography: { ...t.typography, ...patch } }));
  const layout = (patch: Partial<SiteTheme['layout']>) => setTheme((t) => ({ ...t, layout: { ...t.layout, ...patch } }));
  const effects = (patch: Partial<SiteTheme['effects']>) => setTheme((t) => ({ ...t, effects: { ...t.effects, ...patch } }));
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <SitePreview views={SAMPLE_VIEWS} site={{ ...SAMPLES.afterdark, profile: { ...SAMPLES.afterdark.profile, displayName: name || SAMPLES.afterdark.profile.displayName }, theme }} label="Sample site that follows the controls" style={{ aspectRatio: '16 / 10.5' }} />
      <div className="grid content-start gap-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Look</legend>
          <div className="grid grid-cols-5 gap-2">
            {TEMPLATES.afterdark.presets.map((p) => (
              <button key={p.id} type="button" aria-label={p.name} title={p.name} aria-pressed={theme.colors.background === p.colors.background} onClick={() => setTheme((t) => ({ ...t, ...applyPreset(t, p), layout: t.layout, typography: t.typography }))}
                className="flex h-11 overflow-hidden outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-sakura">
                <i className="flex-1 bg-cover bg-center" style={{ backgroundImage: `url(${p.image})` }} />
              </button>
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
        <Choice label="Links" value={theme.layout.linkStyle === 'buttons' ? 'buttons' : 'icons'} options={{ icons: 'Icons', buttons: 'Buttons' }} onChange={(linkStyle) => layout({ linkStyle })} />
        <Choice label="Alignment" value={theme.layout.align} options={{ left: 'Left', center: 'Center', right: 'Right' }} onChange={(align) => layout({ align })} />
      </div>
    </div>
  );
}
