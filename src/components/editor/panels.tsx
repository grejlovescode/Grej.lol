'use client';

import { useState, useSyncExternalStore } from 'react';
import { contrast } from '@/lib/site/color';
import { FONTS, FONT_KEYS, fontCss, LIMITS, PLATFORMS, SECTION_TYPES, TEMPLATE_SLUGS, WORLDS, WORLD_KEYS, type AnyFont, type Platform, type TemplateSlug, type World } from '@/lib/site/options';
import type { Background, Colors, Effects, Layout, Project, Section, SectionType, SiteDoc, SiteProfile, SocialLink, Track, Typography } from '@/lib/site/types';
import { readLook, subscribeLook, surprise } from '@/lib/site/look';
import { MAX_MB } from '@/lib/upload';
import { WorldCanvas } from '@/templates/space/WorldCanvas';
import { embedFor, normalizeLink, normalizeUrl } from '@/lib/site/urls';
import { BADGES, BADGE_KEYS, type Badge } from '@/lib/site/badges';
import { BadgeIcon } from '@/templates/Badges';
import { applyLook, LAYOUTS, LOOK_KEYS, LOOKS, SCENES } from '@/templates/themes';
import { Button } from '../ui/Button';
import { Choice, RangeField, Switch, TextArea, TextField } from '../ui/fields';
import { ColorField, Group, IconButton, MediaField, SortList, UploadMany, UrlField } from './controls';
import type { Edit } from './useEditor';

export type PanelProps = { doc: SiteDoc; edit: Edit; profileId: string };

export const useParts = ({ doc, edit }: PanelProps) => ({
  profile: (patch: Partial<SiteProfile>) => edit((d) => ({ ...d, profile: { ...d.profile, ...patch } }), `profile.${Object.keys(patch)}`),
  colors: (patch: Partial<Colors>) => edit((d) => ({ ...d, theme: { ...d.theme, colors: { ...d.theme.colors, ...patch } } }), `colors.${Object.keys(patch)}`),
  type: (patch: Partial<Typography>) => edit((d) => ({ ...d, theme: { ...d.theme, typography: { ...d.theme.typography, ...patch } } }), `type.${Object.keys(patch)}`),
  background: (patch: Partial<Background>) => edit((d) => ({ ...d, theme: { ...d.theme, background: { ...d.theme.background, ...patch } } }), `bg.${Object.keys(patch)}`),
  effects: (patch: Partial<Effects>) => edit((d) => ({ ...d, theme: { ...d.theme, effects: { ...d.theme.effects, ...patch } } }), `effects.${Object.keys(patch)}`),
  layout: (patch: Partial<Layout>) => edit((d) => ({ ...d, theme: { ...d.theme, layout: { ...d.theme.layout, ...patch } } }), `layout.${Object.keys(patch)}`),
  theme: doc.theme,
});

const percent = (v: number) => `${Math.round(v * 100)}%`;
const px = (v: number) => `${v}px`;

export function ProfilePanel(props: PanelProps) {
  const { profile: set } = useParts(props);
  const { profile } = props.doc;
  return (
    <Group>
      <MediaField label="Avatar" shape="square" value={profile.avatarUrl} onChange={(avatarUrl) => set({ avatarUrl })} profileId={props.profileId} />
      {props.doc.template === 'banner' && <MediaField label="Cover image" value={profile.coverUrl} onChange={(coverUrl) => set({ coverUrl })} profileId={props.profileId} />}
      <TextField label="Display name" value={profile.displayName} maxLength={60} onChange={(e) => set({ displayName: e.target.value })} />
      <TextArea label="Bio" value={profile.bio} maxLength={600} hint="With the typewriter effect, each line is typed in turn." onChange={(e) => set({ bio: e.target.value })} />
      <TextField label="Status" value={profile.status} maxLength={80} placeholder="Open to work" onChange={(e) => set({ status: e.target.value })} />
      <TextField label="Location" value={profile.location} maxLength={60} hint="Optional. A city is plenty." onChange={(e) => set({ location: e.target.value })} />
    </Group>
  );
}

const LAYOUT_NAMES = Object.fromEntries(TEMPLATE_SLUGS.map((s) => [s, LAYOUTS[s].name])) as Record<TemplateSlug, string>;

/** A design taken from someone's page or made on the front page. */
function Saved({ edit }: { edit: Edit }) {
  const look = useSyncExternalStore(subscribeLook, readLook, () => null);
  if (!look) return null;
  return (
    <Group title="Design you picked up">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-end justify-end rounded-sm p-1.5" style={{ background: `linear-gradient(${look.theme.background.gradientFrom}, ${look.theme.background.gradientTo})` }}>
          <i className="size-3.5 rounded-full" style={{ background: look.theme.colors.accent }} />
        </span>
        <span className="flex-1 text-[15px]">{LAYOUTS[look.template].name}</span>
        <Button size="sm" onClick={() => edit((d) => ({ ...d, template: look.template, theme: { ...look.theme, effects: { ...look.theme.effects, tracks: d.theme.effects.tracks, enter: d.theme.effects.enter, enterText: d.theme.effects.enterText, volume: d.theme.effects.volume, showPlayer: d.theme.effects.showPlayer, discordId: d.theme.effects.discordId }, typography: { ...look.theme.typography, customFonts: d.theme.typography.customFonts } } }))}>Use it</Button>
      </div>
    </Group>
  );
}

export function DesignPanel(props: PanelProps) {
  const { layout: set, theme: { layout } } = useParts(props);
  const { doc, edit } = props;
  return (
    <>
      <Saved edit={edit} />
      <Group title="Looks">
        <Button look="solid" onClick={() => edit((d) => ({ ...d, ...surprise(d.theme) }))}>Surprise me</Button>
        <div className="grid grid-cols-4 gap-2">
          {LOOK_KEYS.map((key) => (
            <button key={key} type="button" onClick={() => edit((d) => ({ ...d, theme: applyLook(d.theme, key) }))} className="group text-left text-[13px] font-medium text-smoke hover:text-bone">
              <span className="relative block aspect-square rounded-sm bg-cover bg-center" style={{ backgroundImage: `url(${LOOKS[key].image})` }}>
                <i className="absolute right-1.5 bottom-1.5 size-3.5 rounded-full border-2 border-void" style={{ background: LOOKS[key].colors.accent }} />
              </span>
              <span className="mt-1 block truncate">{LOOKS[key].name}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-smoke">A look changes colors, font, background and effects together. Surprise me also changes the layout. Your own background, songs and text stay, and Undo brings everything back.</p>
      </Group>
      <Group title="Layout">
        <Choice label="Card layout" columns={2} value={doc.template} options={LAYOUT_NAMES}
          onChange={(template) => edit((d) => ({ ...d, template, theme: { ...d.theme, layout: { ...d.theme.layout, ...LAYOUTS[template].layout } } }))} />
        <p className="text-sm text-smoke">{LAYOUTS[doc.template].line}{(doc.template === 'prism' || doc.template === 'tunnel') && ' Drag it, or use the dots.'}</p>
        <Choice label="Alignment" value={layout.align} options={{ left: 'Left', center: 'Center', right: 'Right' }} onChange={(align) => set({ align })} />
        <RangeField label="Spacing" min={0.5} max={1.8} step={0.05} value={layout.spacing} format={percent} onChange={(spacing) => set({ spacing })} />
      </Group>
      <Group title="Card">
        {doc.template !== 'bare' && doc.template !== 'poster' ? (
          <>
            <RangeField label="Opacity" min={0} max={1} step={0.05} value={layout.cardOpacity} format={percent} onChange={(cardOpacity) => set({ cardOpacity })} />
            <RangeField label="Blur behind" min={0} max={40} step={1} value={layout.cardBlur} format={px} onChange={(cardBlur) => set({ cardBlur })} />
          </>
        ) : <p className="text-sm text-smoke">This layout has no card to fade or blur. Rounded corners still shape your buttons and images.</p>}
        <RangeField label="Rounded corners" min={0} max={40} step={1} value={layout.cardRadius} format={px} onChange={(cardRadius) => set({ cardRadius })} />
        <RangeField label="Width" min={320} max={900} step={10} value={layout.cardWidth} format={px} onChange={(cardWidth) => set({ cardWidth })} />
      </Group>
      {doc.template !== 'poster' && <Group title="3D">
        <RangeField label="Movement" min={0} max={2} step={0.1} value={layout.motion} format={(v) => (v === 0 ? 'Off' : percent(v))} onChange={(motion) => set({ motion })} />
        <RangeField label="Depth" min={0} max={1.5} step={0.1} value={layout.depth} format={(v) => (v === 0 ? 'Flat' : percent(v))} onChange={(depth) => set({ depth })} />
        {doc.template !== 'bare' && (
          <>
            <RangeField label="Glass thickness" min={0} max={60} step={2} value={layout.thickness} format={px} onChange={(thickness) => set({ thickness })} />
            <Choice label="Finish" columns={3} value={layout.finish} options={{ none: 'Clear', gloss: 'Gloss', holo: 'Hologram' }} onChange={(finish) => set({ finish })} />
          </>
        )}
        <p className="text-sm text-smoke">The page turns with the mouse. On Android phones it turns with the phone, and elsewhere it sways on its own.</p>
      </Group>}
      <Group title="Avatar">
        <Switch label="Show avatar" checked={layout.showAvatar} onChange={(showAvatar) => set({ showAvatar })} />
        {layout.showAvatar && (
          <>
            <RangeField label="Size" min={56} max={200} step={4} value={layout.avatarSize} format={px} onChange={(avatarSize) => set({ avatarSize })} />
            <RangeField label="Roundness" min={0} max={50} step={1} value={layout.avatarRadius} format={(v) => (v === 0 ? 'Square' : v === 50 ? 'Circle' : `${v * 2}%`)} onChange={(avatarRadius) => set({ avatarRadius })} />
          </>
        )}
      </Group>
      <Group title="Show on the card">
        <Switch label="Bio" checked={layout.showBio} onChange={(showBio) => set({ showBio })} />
        <Switch label="Status" checked={layout.showStatus} onChange={(showStatus) => set({ showStatus })} />
        <Switch label="Location" checked={layout.showLocation} onChange={(showLocation) => set({ showLocation })} />
        <Switch label="View count" checked={layout.showViews} onChange={(showViews) => set({ showViews })} />
        <Switch label="User number" checked={layout.showUid} onChange={(showUid) => set({ showUid })} hint="Counts up from the first person who joined." />
      </Group>
      <Group title="Sharing">
        <Switch label="Let others reuse this design" checked={layout.remix} onChange={(remix) => set({ remix })} hint="Visitors can start their page from your colors and layout. Your text, uploads, songs and links are never copied." />
      </Group>
    </>
  );
}

export function BadgesPanel({ badges, ...props }: PanelProps & { badges: Badge[] }) {
  const { layout: set, theme: { layout: { hiddenBadges } } } = useParts(props);
  const row = (b: Badge) => (
    <span className="flex items-start gap-3 text-sakura [&_svg]:size-6 [&_svg]:shrink-0">
      <BadgeIcon badge={b} />
      <span><span className="block text-[15px] font-medium text-bone">{BADGES[b].name}</span><span className="block text-sm text-smoke">{BADGES[b].how}</span></span>
    </span>
  );
  const others = BADGE_KEYS.filter((b) => !badges.includes(b));
  return (
    <>
      <Group title="Yours">
        {badges.length === 0 && <p className="text-smoke">You have no badges yet.</p>}
        {badges.map((b) => (
          <div key={b} className="grid gap-3">
            {row(b)}
            <Switch label={`Show ${BADGES[b].name}`} checked={!hiddenBadges.includes(b)} onChange={(on) => set({ hiddenBadges: on ? hiddenBadges.filter((x) => x !== b) : [...hiddenBadges, b] })} />
          </div>
        ))}
      </Group>
      {others.length > 0 && <Group title="The others"><div className="grid gap-5 opacity-75">{others.map((b) => <div key={b}>{row(b)}</div>)}</div></Group>}
      <p className="text-sm text-smoke">Badges cannot be bought or added by hand. Changes to them show on your page within a minute.</p>
    </>
  );
}

export function BackgroundPanel(props: PanelProps) {
  const { background: set, colors, theme } = useParts(props);
  const b = theme.background;
  const media = b.type === 'image' || b.type === 'video';
  const slides = b.slides.map((url, i) => ({ id: `${i}-${url}`, url }));
  return (
    <>
      <Group>
        <Choice label="Type" columns={3} value={b.type} options={{ world: '3D world', image: 'Image', video: 'Video', gradient: 'Gradient', solid: 'Solid' }} onChange={(type) => set({ type, ...(type === 'image' && !b.imageUrl && { imageUrl: SCENES[0] }) })} />
        {b.type === 'solid' && <ColorField label="Color" value={theme.colors.background} onChange={(background) => colors({ background })} />}
        {b.type === 'gradient' && (
          <>
            <ColorField label="From" value={b.gradientFrom} onChange={(gradientFrom) => set({ gradientFrom })} />
            <ColorField label="To" value={b.gradientTo} onChange={(gradientTo) => set({ gradientTo })} />
            <RangeField label="Angle" min={0} max={360} step={5} value={b.gradientAngle} format={(v) => `${v}°`} onChange={(gradientAngle) => set({ gradientAngle })} />
          </>
        )}
        {b.type === 'world' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {WORLD_KEYS.map((key: World) => (
                <button key={key} type="button" aria-pressed={b.world === key} onClick={() => set({ world: key })} className="text-left text-[13px] font-medium text-smoke outline-offset-2 hover:text-bone aria-pressed:text-bone aria-pressed:[&>span]:outline-2">
                  <span className="mb-1 block aspect-[3/2] overflow-hidden outline-sakura [&>canvas]:block [&>canvas]:size-full"><WorldCanvas world={key} from={b.gradientFrom} to={b.gradientTo} accent={theme.colors.accent} speed={1} still /></span>
                  {WORLDS[key]}
                </button>
              ))}
            </div>
            <ColorField label="Color" value={b.gradientFrom} onChange={(gradientFrom) => set({ gradientFrom })} />
            <ColorField label="Shadow" value={b.gradientTo} onChange={(gradientTo) => set({ gradientTo })} />
            <ColorField label="Light" value={theme.colors.accent} onChange={(accent) => colors({ accent })} />
            <RangeField label="Speed" min={0} max={3} step={0.1} value={b.worldSpeed} format={(v) => (v === 0 ? 'Still' : percent(v))} onChange={(worldSpeed) => set({ worldSpeed })} />
            <RangeField label="Overlay" min={0} max={1} step={0.05} value={b.dim} format={percent} onChange={(dim) => set({ dim })} />
          </>
        )}
        {b.type === 'image' && (
          <>
            <MediaField label="Your image" value={b.imageUrl} onChange={(imageUrl) => set({ imageUrl })} profileId={props.profileId} />
            <div>
              <p className="mb-1.5 text-sm font-medium">Or use one of ours</p>
              <div className="grid grid-cols-3 gap-2">
                {SCENES.map((url, i) => (
                  <button key={url} type="button" aria-label={`Background ${i + 1}`} aria-pressed={b.imageUrl === url} onClick={() => set({ imageUrl: url })} className="outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-sakura">
                    <img src={url} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
            {b.imageUrl && (
              <div className="grid gap-3">
                <div>
                  <p className="text-sm font-medium">Slideshow</p>
                  <p className="text-sm text-smoke">Add more pictures and they take turns after the first.</p>
                </div>
                <SortList items={slides} onChange={(next) => set({ slides: next.map((s) => s.url) })} render={(s, tools) => (
                  <div className="flex items-center gap-1 p-1">
                    {tools}
                    <img src={s.url} alt="" className="h-10 min-w-0 flex-1 object-cover" />
                    <IconButton icon="trash" danger label="Remove picture" onClick={() => set({ slides: slides.filter((x) => x.id !== s.id).map((x) => x.url) })} />
                  </div>
                )} />
                <UploadMany kind="image" label="Add pictures" room={LIMITS.slides - b.slides.length} profileId={props.profileId}
                  onDone={(files) => props.edit((d) => ({ ...d, theme: { ...d.theme, background: { ...d.theme.background, slides: [...d.theme.background.slides, ...files.map((f) => f.url)].slice(0, LIMITS.slides) } } }))} />
                {b.slides.length > 0 && <RangeField label="Time per picture" min={3} max={60} step={1} value={b.slideSeconds} format={(v) => `${v} s`} onChange={(slideSeconds) => set({ slideSeconds })} />}
              </div>
            )}
          </>
        )}
        {b.type === 'video' && (
          <>
            <MediaField label="Video" kind="video" value={b.videoUrl} onChange={(videoUrl) => set({ videoUrl })} profileId={props.profileId} />
            <p className="text-sm text-smoke">MP4, MOV or WebM, up to {MAX_MB.video} MB. Around 10 seconds in 720p works well. It plays muted, on a loop.</p>
          </>
        )}
        {media && (
          <>
            <Switch label="Move with the mouse" checked={b.parallax} onChange={(parallax) => set({ parallax })} />
            <RangeField label="Overlay" min={0} max={1} step={0.05} value={b.dim} format={percent} onChange={(dim) => set({ dim })} />
            <ColorField label="Overlay color" value={theme.colors.background} onChange={(background) => colors({ background })} />
            <RangeField label="Blur" min={0} max={40} step={1} value={b.blur} format={px} onChange={(blur) => set({ blur })} />
            <Choice label="Keep in view" columns={3} value={b.position} options={{ center: 'Middle', left: 'Left', right: 'Right', top: 'Top', bottom: 'Bottom' }} onChange={(position) => set({ position })} />
          </>
        )}
      </Group>
      <Group title="Pattern">
        <Choice label="Drawn over the background" columns={3} value={b.pattern} options={{ none: 'None', dots: 'Dots', grid: 'Grid', lines: 'Lines', diagonal: 'Diagonal' }} onChange={(pattern) => set({ pattern })} />
        {b.pattern !== 'none' && (
          <>
            <RangeField label="Size" min={8} max={80} step={2} value={b.patternSize} format={px} onChange={(patternSize) => set({ patternSize })} />
            <RangeField label="Strength" min={0.05} max={1} step={0.05} value={b.patternOpacity} format={percent} onChange={(patternOpacity) => set({ patternOpacity })} />
          </>
        )}
      </Group>
    </>
  );
}

function FontList({ label, value, own, onChange }: { label: string; value: AnyFont; own: Typography['customFonts']; onChange: (f: AnyFont) => void }) {
  const fonts: [AnyFont, string][] = [...own.map((f): [AnyFont, string] => [`custom-${f.id}`, f.name]), ...FONT_KEYS.map((key): [AnyFont, string] => [key, FONTS[key].name])];
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="h-56 overflow-y-auto rounded-sm bg-ash p-1">
        {fonts.map(([key, name]) => (
          <label key={key} className="flex h-11 cursor-pointer items-center rounded-sm px-3 text-lg hover:bg-line has-checked:bg-bone has-checked:text-void has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-sakura" style={{ fontFamily: fontCss(key) }}>
            <input type="radio" name={label} className="sr-only" checked={value === key} onChange={() => onChange(key)} />
            <span className="truncate">{name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function TypographyPanel(props: PanelProps) {
  const { type: set, theme: { typography: t } } = useParts(props);
  return (
    <>
      <Group title="Your fonts">
        {t.customFonts.map((f) => (
          <div key={f.id} className="flex items-center gap-2 rounded-sm bg-ash p-1 pl-3">
            <span className="min-w-0 flex-1 truncate text-lg" style={{ fontFamily: fontCss(`custom-${f.id}`) }}>{f.name}</span>
            <IconButton icon="trash" danger label={`Remove ${f.name}`} onClick={() => set({
              customFonts: t.customFonts.filter((x) => x.id !== f.id),
              ...(t.headingFont === `custom-${f.id}` && { headingFont: 'geist' as const }), ...(t.bodyFont === `custom-${f.id}` && { bodyFont: 'geist' as const }),
            })} />
          </div>
        ))}
        <UploadMany kind="font" label="Upload a font" room={LIMITS.fonts - t.customFonts.length} profileId={props.profileId}
          onDone={(files) => props.edit((d) => {
            const old = d.theme.typography;
            const added = files.map((f) => ({ id: f.id, name: f.name.replace(/[-_]+/g, ' ').slice(0, 60) || 'My font', url: f.url }));
            // Whoever uploads a font wants to see it, so the headings wear it at once.
            return { ...d, theme: { ...d.theme, typography: { ...old, customFonts: [...old.customFonts, ...added].slice(0, LIMITS.fonts), headingFont: `custom-${added[0]!.id}` } } };
          })} />
        <p className="text-sm text-smoke">WOFF2, WOFF, TTF or OTF, up to 3 MB. Only upload fonts whose license lets you use them on a website.</p>
      </Group>
      <Group title="Headings">
        <FontList label="Heading font" value={t.headingFont} own={t.customFonts} onChange={(headingFont) => set({ headingFont })} />
        <RangeField label="Name size" min={0.4} max={1.8} step={0.05} value={t.nameScale} format={percent} onChange={(nameScale) => set({ nameScale })} />
        <RangeField label="Heading size" min={0.5} max={1.6} step={0.05} value={t.headingScale} format={percent} onChange={(headingScale) => set({ headingScale })} />
        <RangeField label="Heading weight" min={300} max={900} step={50} value={t.headingWeight} format={String} onChange={(headingWeight) => set({ headingWeight })} />
        <RangeField label="Letter spacing" min={-0.08} max={0.2} step={0.005} value={t.letterSpacing} format={(v) => `${(v * 100).toFixed(1)}%`} onChange={(letterSpacing) => set({ letterSpacing })} />
        <Choice label="Capitals" columns={3} value={t.headingCase} options={{ none: 'As typed', uppercase: 'ALL CAPS', lowercase: 'lowercase' }} onChange={(headingCase) => set({ headingCase })} />
      </Group>
      <Group title="Body text">
        <FontList label="Body font" value={t.bodyFont} own={t.customFonts} onChange={(bodyFont) => set({ bodyFont })} />
        <RangeField label="Text size" min={13} max={24} step={1} value={t.bodySize} format={px} onChange={(bodySize) => set({ bodySize })} />
        <RangeField label="Text weight" min={300} max={700} step={50} value={t.bodyWeight} format={String} onChange={(bodyWeight) => set({ bodyWeight })} />
        <RangeField label="Line height" min={1.1} max={2.1} step={0.05} value={t.lineHeight} format={(v) => v.toFixed(2)} onChange={(lineHeight) => set({ lineHeight })} />
      </Group>
      <p className="text-sm text-smoke">Some fonts come in one weight only, so the weight slider has little effect on them.</p>
    </>
  );
}

export function ColorsPanel(props: PanelProps) {
  const { colors: set, theme } = useParts(props);
  const { colors: c } = theme;
  const weak = ([['Primary text', c.text], ['Secondary text', c.muted]] as const).filter(([, v]) => contrast(v, c.background) < 4.5).map(([n]) => n);
  return (
    <>
      <Group title="Colors">
        <ColorField label="Background" value={c.background} onChange={(background) => set({ background })} />
        <ColorField label="Primary text" value={c.text} onChange={(text) => set({ text })} />
        <ColorField label="Secondary text" value={c.muted} onChange={(muted) => set({ muted })} />
        <ColorField label="Accent" value={c.accent} onChange={(accent) => set({ accent })} />
        <ColorField label="Borders" value={c.border} onChange={(border) => set({ border })} />
        {weak.length > 0 && <p role="status" className="text-sm text-alarm">{weak.join(' and ')} may be hard to read on this background.</p>}
        {theme.background.type === 'gradient' && <p className="text-sm text-smoke">Your page uses a gradient. Its colors are under Background.</p>}
      </Group>
    </>
  );
}

export function EffectsPanel(props: PanelProps) {
  const { effects: set, theme: { effects: e } } = useParts(props);
  return (
    <>
      <Group>
        <Choice label="Name" columns={2} value={e.name} options={{ none: 'None', glow: 'Glow', shimmer: 'Shimmer', typewriter: 'Typewriter' }} onChange={(name) => set({ name })} />
        <Choice label="Bio effect" columns={2} value={e.bio} options={{ none: 'None', typewriter: 'Typewriter' }} onChange={(bio) => set({ bio })} />
        <Choice label="Background effect" columns={2} value={e.ambient} options={{ none: 'None', snow: 'Snow', rain: 'Rain', stars: 'Stars', petals: 'Petals', grain: 'Film grain', drift: 'Drifting light', scanlines: 'Scanlines' }} onChange={(ambient) => set({ ambient })} />
        <Choice label="Entrance" columns={2} value={e.entrance} options={{ none: 'None', fade: 'Fade', rise: 'Rise', wipe: 'Wipe' }} onChange={(entrance) => set({ entrance })} />
        <Choice label="Links on hover" columns={2} value={e.hover} options={{ none: 'None', underline: 'Underline', shift: 'Shift', invert: 'Highlight' }} onChange={(hover) => set({ hover })} />
      </Group>
      <Group title="Cursor">
        <Choice label="Style" columns={2} value={e.cursor} options={{ none: 'Normal', custom: 'Your image', spotlight: 'Spotlight', crosshair: 'Crosshair' }} onChange={(cursor) => set({ cursor })} />
        {e.cursor === 'custom' && <MediaField label="Cursor image" kind="cursor" shape="square" value={e.cursorUrl} onChange={(cursorUrl) => set({ cursorUrl })} profileId={props.profileId} />}
      </Group>
      <p className="text-sm text-smoke">Visitors who ask their device for less motion see the page without animation.</p>
    </>
  );
}

/** "Artist - Title.mp3" is how most music files are named. */
function songFrom(name: string) {
  const parts = name.replace(/_/g, ' ').replace(/^\d{1,3}[ .-]+/, '').split(' - ');
  const title = parts.length > 1 ? parts.slice(1).join(' - ') : parts[0]!;
  return { title: title.trim().slice(0, 80), artist: parts.length > 1 ? parts[0]!.trim().slice(0, 80) : '' };
}

export function MusicPanel(props: PanelProps) {
  const { effects: set, theme: { effects: e } } = useParts(props);
  const [open, setOpen] = useState<string | null>(null);
  const change = (id: string, patch: Partial<Track>) => set({ tracks: patchItem(e.tracks, id, patch) });
  return (
    <>
      <Group title="Songs">
        <SortList items={e.tracks} onChange={(tracks) => set({ tracks })} render={(t, tools) => {
          const name = t.title || 'Untitled';
          return (
            <>
              <div className="flex items-center p-1">
                {tools}
                <button type="button" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)} className="min-w-0 flex-1 truncate rounded-sm px-2 py-1.5 text-left text-[15px] font-medium hover:text-sakura">{name}</button>
                <IconButton icon="trash" danger label={`Remove ${name}`} onClick={() => set({ tracks: e.tracks.filter((x) => x.id !== t.id) })} />
              </div>
              {open === t.id && (
                <div className="grid gap-4 p-3 pt-1 [&_input:not([type=range])]:bg-line">
                  <audio src={t.url} controls preload="none" className="h-9 w-full" />
                  <TextField label="Title" value={t.title} maxLength={80} onChange={(ev) => change(t.id, { title: ev.target.value })} />
                  <TextField label="Artist" value={t.artist} maxLength={80} onChange={(ev) => change(t.id, { artist: ev.target.value })} />
                  <MediaField label="Cover" shape="square" value={t.coverUrl} onChange={(coverUrl) => change(t.id, { coverUrl })} profileId={props.profileId} />
                </div>
              )}
            </>
          );
        }} />
        <UploadMany kind="audio" label={e.tracks.length ? 'Add more songs' : 'Upload songs'} room={LIMITS.tracks - e.tracks.length} profileId={props.profileId}
          onDone={(files) => props.edit((d) => ({ ...d, theme: { ...d.theme, effects: { ...d.theme.effects, tracks: [...d.theme.effects.tracks, ...files.map((f) => ({ id: f.id, url: f.url, coverUrl: '', ...songFrom(f.name) }))].slice(0, LIMITS.tracks) } } }))} />
        <p className="text-sm text-smoke">Up to {LIMITS.tracks} songs: MP3, M4A, OGG or WAV, 20 MB each. Pick several at once. Only upload music you are allowed to use.</p>
        {e.tracks.length > 0 && (
          <>
            {e.tracks.length > 1 && <Switch label="Shuffle" checked={e.shuffle} onChange={(shuffle) => set({ shuffle })} />}
            <Switch label="Move with the beat" checked={e.pulse} onChange={(pulse) => set({ pulse })} hint="The card and 3D worlds follow the bass. See it in Preview." />
            <Switch label="Show the player" checked={e.showPlayer} onChange={(showPlayer) => set({ showPlayer })} hint="Off: visitors only get a volume control, and the song stays unnamed." />
            <RangeField label="Starting volume" min={0} max={1} step={0.05} value={e.volume} format={percent} onChange={(volume) => set({ volume })} />
            {!e.enter && <p className="text-sm text-smoke">Browsers block sound until someone clicks. {e.showPlayer ? 'Turn on the enter screen, or visitors press play themselves.' : 'Your music starts with the first click anywhere on the page.'}</p>}
          </>
        )}
      </Group>
      <Group title="Enter screen">
        <Switch label="Visitors click to enter" checked={e.enter} onChange={(enter) => set({ enter })} hint="Your music starts with that click. See it in Preview." />
        {e.enter && <TextField label="Text on the screen" value={e.enterText} maxLength={40} onChange={(ev) => set({ enterText: ev.target.value })} />}
      </Group>
    </>
  );
}

const patchItem = <T extends { id: string }>(items: T[], id: string, patch: Partial<T>) => items.map((i) => (i.id === id ? { ...i, ...patch } : i));

function Row({ title, tools, visible, onVisible, onRemove, open, onOpen, children }: {
  title: string; tools: React.ReactNode; visible: boolean; onVisible: (v: boolean) => void; onRemove: () => void; open: boolean; onOpen: () => void; children: React.ReactNode;
}) {
  return (
    <>
      <div className="flex items-center p-1">
        {tools}
        <button type="button" aria-expanded={open} onClick={onOpen} className={`min-w-0 flex-1 truncate rounded-sm px-2 py-1.5 text-left text-[15px] font-medium hover:text-sakura ${visible ? '' : 'text-smoke line-through decoration-1'}`}>{title}</button>
        <IconButton icon={visible ? 'eye' : 'eyeOff'} label={visible ? `Hide ${title}` : `Show ${title}`} onClick={() => onVisible(!visible)} />
        <IconButton icon="trash" danger label={`Remove ${title}`} onClick={onRemove} />
      </div>
      {open && <div className="grid gap-4 border-t border-line p-4">{children}</div>}
    </>
  );
}

export function LinksPanel(props: PanelProps) {
  const { doc, edit } = props;
  const { layout: style, theme: { layout } } = useParts(props);
  const [open, setOpen] = useState<string | null>(null);
  const set = (id: string, patch: Partial<SocialLink>) => edit((d) => ({ ...d, links: patchItem(d.links, id, patch) }), `link.${id}.${Object.keys(patch)}`);
  const add = (platform: Platform) => {
    const id = crypto.randomUUID();
    edit((d) => ({
      ...d,
      links: [...d.links, { id, platform, label: '', url: '', visible: true }],
    }));
    setOpen(id);
  };
  return (
    <>
      <Group>
        {doc.links.length === 0 && <p className="text-smoke">No links yet. Add the first one below.</p>}
        <SortList items={doc.links} onChange={(links) => edit((d) => ({ ...d, links }), 'links.order')} render={(l, tools) => (
          <Row title={l.label || PLATFORMS[l.platform].name} tools={tools} visible={l.visible} onVisible={(visible) => set(l.id, { visible })}
            onRemove={() => edit((d) => ({ ...d, links: d.links.filter((x) => x.id !== l.id) }))} open={open === l.id} onOpen={() => setOpen(open === l.id ? null : l.id)}>
            <UrlField label="Address" value={l.url} placeholder={PLATFORMS[l.platform].hint} normalize={(v) => normalizeLink(l.platform, v)} onChange={(url) => set(l.id, { url })}
              invalid={l.platform === 'email' ? 'Enter an email address.' : l.platform === 'discord' ? 'Enter a full link, like https://discord.gg/your-invite' : 'That is not a link yet. It is not saved.'} />
            <TextField label="Label" value={l.label} maxLength={60} placeholder={PLATFORMS[l.platform].name} onChange={(e) => set(l.id, { label: e.target.value })} />
          </Row>
        )} />
      </Group>
      {doc.links.length < LIMITS.links && (
        <Group title="Add a link">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PLATFORMS) as Platform[]).map((p) => <Button key={p} size="sm" onClick={() => add(p)}>{PLATFORMS[p].name}</Button>)}
          </div>
        </Group>
      )}
      <Group title="Style">
        <Choice label="Show as" value={layout.linkStyle} options={{ icons: 'Icons', buttons: 'Buttons' }} onChange={(linkStyle) => style({ linkStyle })} />
        <Choice label="Icon color" value={layout.linkColor} options={{ text: 'Text', accent: 'Accent', brand: 'Brand' }} onChange={(linkColor) => style({ linkColor })} />
        <Switch label="Icon glow" checked={layout.linkGlow} onChange={(linkGlow) => style({ linkGlow })} />
      </Group>
    </>
  );
}

export function ProjectsPanel({ doc, edit, profileId }: PanelProps) {
  const [open, setOpen] = useState<string | null>(null);
  const set = (id: string, patch: Partial<Project>) => edit((d) => ({ ...d, projects: patchItem(d.projects, id, patch) }), `project.${id}.${Object.keys(patch)}`);
  const add = () => {
    const id = crypto.randomUUID();
    edit((d) => ({
      ...d,
      projects: [...d.projects, { id, title: '', description: '', imageUrl: '', url: '', visible: true }],
      sections: d.sections.some((s) => s.type === 'projects') ? d.sections : [...d.sections, { id: crypto.randomUUID(), type: 'projects', visible: true, config: { title: 'Projects' } }],
    }));
    setOpen(id);
  };
  return (
    <Group>
      {doc.projects.length === 0 && <p className="text-smoke">Nothing here yet. Add something you made.</p>}
      <SortList items={doc.projects} onChange={(projects) => edit((d) => ({ ...d, projects }), 'projects.order')} render={(p, tools) => (
        <Row title={p.title || 'Untitled project'} tools={tools} visible={p.visible} onVisible={(visible) => set(p.id, { visible })}
          onRemove={() => edit((d) => ({ ...d, projects: d.projects.filter((x) => x.id !== p.id) }))} open={open === p.id} onOpen={() => setOpen(open === p.id ? null : p.id)}>
          <TextField label="Title" value={p.title} maxLength={100} onChange={(e) => set(p.id, { title: e.target.value })} hint={p.title ? undefined : 'A project needs a title to appear.'} />
          <TextArea label="Description" rows={3} value={p.description} maxLength={600} onChange={(e) => set(p.id, { description: e.target.value })} />
          <UrlField label="Link" value={p.url} placeholder="https://" normalize={normalizeUrl} onChange={(url) => set(p.id, { url })} invalid="That is not a link yet. It is not saved." />
          <MediaField label="Image" value={p.imageUrl} onChange={(imageUrl) => set(p.id, { imageUrl })} profileId={profileId} />
        </Row>
      )} />
      {doc.projects.length < LIMITS.projects ? <Button onClick={add} className="justify-self-start">Add project</Button> : <p className="text-sm text-smoke">That is the maximum of {LIMITS.projects} projects.</p>}
    </Group>
  );
}

const newSection = (type: SectionType): Section => {
  const base = { id: crypto.randomUUID(), visible: true };
  switch (type) {
    case 'text': return { ...base, type, config: { title: 'New section', body: '' } };
    case 'projects': return { ...base, type, config: { title: 'Projects' } };
    case 'list': return { ...base, type, config: { title: 'List', rows: [{ label: '', detail: '' }] } };
    case 'quote': return { ...base, type, config: { text: '', source: '' } };
    case 'gallery': return { ...base, type, config: { title: 'Gallery', images: [] } };
    case 'music': return { ...base, type, config: { title: 'Music', url: '' } };
    case 'video': return { ...base, type, config: { title: 'Video', url: '' } };
  }
};

export function SectionsPanel({ doc, edit, profileId, selected, onSelect, onGo }: PanelProps & { selected: string | null; onSelect: (id: string | null) => void; onGo: () => void }) {
  const replace = (s: Section, key: string) => edit((d) => ({ ...d, sections: d.sections.map((x) => (x.id === s.id ? s : x)) }), `section.${s.id}.${key}`);
  const add = (type: SectionType) => {
    const section = newSection(type);
    edit((d) => ({ ...d, sections: [...d.sections, section] }));
    onSelect(section.id);
  };
  const label = (s: Section) => ('title' in s.config && s.config.title) || SECTION_TYPES[s.type].name;
  return (
    <>
      <Group>
        {doc.sections.length === 0 && <p className="text-smoke">Sections are extra cards under your main one. You may not need any.</p>}
        <SortList items={doc.sections} onChange={(sections) => edit((d) => ({ ...d, sections }), 'sections.order')} render={(s, tools) => (
          <Row title={label(s)} tools={tools} visible={s.visible} onVisible={(visible) => replace({ ...s, visible }, 'visible')}
            onRemove={() => edit((d) => ({ ...d, sections: d.sections.filter((x) => x.id !== s.id) }))} open={selected === s.id} onOpen={() => onSelect(selected === s.id ? null : s.id)}>
            <SectionFields section={s} replace={replace} profileId={profileId} onGo={onGo} />
          </Row>
        )} />
      </Group>
      {doc.sections.length < LIMITS.sections && (
        <Group title="Add a section">
          <ul className="grid gap-1">
            {(Object.keys(SECTION_TYPES) as SectionType[])
              .filter((t) => !('single' in SECTION_TYPES[t] && doc.sections.some((s) => s.type === t)))
              .map((t) => (
                <li key={t}>
                  <button type="button" onClick={() => add(t)} className="w-full rounded-sm px-3 py-2 text-left hover:bg-ash">
                    <span className="block text-[15px] font-medium">{SECTION_TYPES[t].name}</span>
                    <span className="block text-sm text-smoke">{SECTION_TYPES[t].about}</span>
                  </button>
                </li>
              ))}
          </ul>
        </Group>
      )}
    </>
  );
}

function SectionFields({ section: s, replace, profileId, onGo }: { section: Section; replace: (s: Section, key: string) => void; profileId: string; onGo: () => void }) {
  const heading = 'title' in s.config && (
    <TextField label="Heading" value={s.config.title} maxLength={80} onChange={(e) => replace({ ...s, config: { ...s.config, title: e.target.value } } as Section, 'title')} />
  );
  switch (s.type) {
    case 'text':
      return <>{heading}<TextArea label="Text" rows={8} maxLength={4000} value={s.config.body} hint="Leave an empty line to start a new paragraph." onChange={(e) => replace({ ...s, config: { ...s.config, body: e.target.value } }, 'body')} /></>;
    case 'projects':
      return <>{heading}<Button className="justify-self-start" onClick={onGo}>Edit projects</Button></>;
    case 'quote':
      return (
        <>
          <TextArea label="Quote" rows={3} maxLength={300} value={s.config.text} onChange={(e) => replace({ ...s, config: { ...s.config, text: e.target.value } }, 'text')} />
          <TextField label="Source" maxLength={80} value={s.config.source} onChange={(e) => replace({ ...s, config: { ...s.config, source: e.target.value } }, 'source')} />
        </>
      );
    case 'list': {
      const rows = (next: typeof s.config.rows, key: string) => replace({ ...s, config: { ...s.config, rows: next } }, key);
      return (
        <>
          {heading}
          <div className="grid gap-3">
            {s.config.rows.map((r, i) => (
              <div key={i} className="grid grid-cols-[1fr_1.4fr_auto] items-end gap-2">
                <TextField label={i === 0 ? 'Label' : `Label ${i + 1}`} value={r.label} maxLength={80} onChange={(e) => rows(s.config.rows.map((x, n) => (n === i ? { ...x, label: e.target.value } : x)), `row${i}`)} />
                <TextField label={i === 0 ? 'Detail' : `Detail ${i + 1}`} value={r.detail} maxLength={160} onChange={(e) => rows(s.config.rows.map((x, n) => (n === i ? { ...x, detail: e.target.value } : x)), `row${i}`)} />
                <IconButton icon="close" label={`Remove row ${i + 1}`} onClick={() => rows(s.config.rows.filter((_, n) => n !== i), 'remove')} />
              </div>
            ))}
          </div>
          {s.config.rows.length < LIMITS.listRows && <Button size="sm" className="justify-self-start bg-line" onClick={() => rows([...s.config.rows, { label: '', detail: '' }], 'add')}>Add row</Button>}
        </>
      );
    }
    case 'gallery': {
      const images = (next: typeof s.config.images, key: string) => replace({ ...s, config: { ...s.config, images: next } }, key);
      return (
        <>
          {heading}
          {s.config.images.map((img, i) => (
            <div key={`${i}-${img.url}`} className="grid gap-2">
              <MediaField label={`Image ${i + 1}`} value={img.url} profileId={profileId} onChange={(url) => images(url ? s.config.images.map((x, n) => (n === i ? { ...x, url } : x)) : s.config.images.filter((_, n) => n !== i), 'images')} />
              <TextField label="Description" hint={i === 0 ? 'Read aloud to people who cannot see the image.' : undefined} value={img.alt} maxLength={160} onChange={(e) => images(s.config.images.map((x, n) => (n === i ? { ...x, alt: e.target.value } : x)), `alt${i}`)} />
            </div>
          ))}
          <UploadMany kind="image" label="Add images" room={LIMITS.gallery - s.config.images.length} profileId={profileId} onDone={(files) => images([...s.config.images, ...files.map((f) => ({ url: f.url, alt: '' }))], 'add')} />
        </>
      );
    }
    case 'music':
    case 'video': {
      const music = s.type === 'music';
      return (
        <>
          {heading}
          <UrlField
            label={music ? 'Track, album or playlist' : 'Video'} value={s.config.url} placeholder={music ? 'https://open.spotify.com/track/' : 'https://youtube.com/watch?v='}
            hint={music ? 'Spotify, SoundCloud, Apple Music or YouTube.' : 'YouTube or Vimeo.'}
            normalize={(v) => { const url = normalizeUrl(v); return url === '' || (url && embedFor(url)) ? url : null; }}
            onChange={(url) => replace({ ...s, config: { ...s.config, url } }, 'url')} invalid="That link cannot be played here. It is not saved."
          />
        </>
      );
    }
  }
}
