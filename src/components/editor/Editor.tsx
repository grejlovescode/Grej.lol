'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SiteMeta } from '@/lib/site/badges';
import type { Account } from '@/lib/data/account';
import { SiteRenderer } from '@/templates/SiteRenderer';
import { DEVICES, type Device } from '../SitePreview';
import { Button, ButtonLink } from '../ui/Button';
import { Note } from '../ui/fields';
import { Icon } from '../ui/icons';
import { IconButton } from './controls';
import { BackgroundPanel, BadgesPanel, ColorsPanel, DesignPanel, EffectsPanel, LinksPanel, MusicPanel, ProfilePanel, ProjectsPanel, SectionsPanel, TypographyPanel } from './panels';
import { DiscordPanel } from './DiscordPanel';
import { SettingsPanel } from './SettingsPanel';
import { useEditor, type SaveState } from './useEditor';

const PANELS = {
  profile: 'Profile', links: 'Links', design: 'Design', background: 'Background', typography: 'Text', colors: 'Colors',
  effects: 'Effects', music: 'Music', discord: 'Discord', badges: 'Badges', sections: 'Sections', projects: 'Projects', settings: 'Settings',
} as const;
export type PanelKey = keyof typeof PANELS;

const SAVE_TEXT: Record<SaveState, string> = { saved: 'Saved', unsaved: 'Unsaved changes', saving: 'Saving', error: 'Not saved', conflict: 'Changed elsewhere' };

export function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  return (
    <div className="flex items-center gap-2 text-sm" data-save={state}>
      <span role="status" className={state === 'error' || state === 'conflict' ? 'text-alarm' : state === 'saved' ? 'text-smoke' : 'text-bone'}>{SAVE_TEXT[state]}</span>
      {state === 'error' && <Button size="sm" onClick={onRetry}>Retry</Button>}
      {state === 'conflict' && <Button size="sm" onClick={() => location.reload()}>Load latest</Button>}
    </div>
  );
}

export function Editor({ account, host, meta, discord = null }: { account: Pick<Account, 'site' | 'revision' | 'publishedRevision' | 'profileId' | 'username' | 'suspended'>; host: string; meta: SiteMeta; discord?: string | null }) {
  const editor = useEditor(account);
  const { doc, edit, undo, redo } = editor;
  const [panel, setPanel] = useState<PanelKey>(discord ? 'discord' : 'profile');
  const [section, setSection] = useState<string | null>(null);
  const [chosen, setDevice] = useState<Device | null>(null);
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [justPublished, setJustPublished] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);
  const settings = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => entry && setRoom({ width: entry.contentRect.width, height: entry.contentRect.height }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); }
      if (key === 'y') { e.preventDefault(); redo(); }
      if (key === 's') { e.preventDefault(); void editor.save(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const open = (next: PanelKey, id: string | null = null) => {
    setPanel(next);
    setSection(id);
    setMobileView('edit');
    settings.current?.scrollTo(0, 0);
  };

  /** Clicking something in the preview opens the settings for it. */
  const pick = (e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-edit]')?.dataset.edit;
    e.preventDefault();
    if (!target) return;
    if (target === 'profile' || target === 'links') return open(target);
    const id = target.slice('section:'.length);
    if (doc.sections.find((s) => s.id === id)?.type === 'projects') return open('projects');
    open('sections', id);
  };

  // A phone opens on its own size instead of a tiny desktop.
  const device = chosen ?? (room.width > 0 && room.width < 560 ? 'mobile' : 'desktop');
  const { width, height } = DEVICES[device];
  const scale = room.width ? Math.min(1, room.width / width) : 0;
  const screen = device === 'desktop' && room.height && scale ? room.height / scale : height;
  const live = editor.live;
  // Layouts that show one card at a time turn to the one being edited.
  const focus = panel === 'sections' ? section : panel === 'projects' ? doc.sections.find((s) => s.type === 'projects')?.id : panel === 'profile' || panel === 'links' || panel === 'badges' || panel === 'discord' ? 'main' : null;
  const props = { doc, edit: (...args: Parameters<typeof edit>) => { setJustPublished(false); edit(...args); }, profileId: account.profileId };

  return (
    <div className="grid h-dvh grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden">
      <header className="flex h-14 items-center gap-2 px-3 sm:gap-3">
        <Link href="/dashboard" className="flex items-center gap-1 pr-2 text-sm font-medium text-smoke hover:text-bone"><Icon name="left" /><span className="max-sm:sr-only">Dashboard</span></Link>
        <IconButton icon="undo" label="Undo" disabled={!editor.canUndo} onClick={undo} />
        <IconButton icon="redo" label="Redo" disabled={!editor.canRedo} onClick={redo} />
        <SaveStatus state={editor.saveState} onRetry={() => void editor.save()} />
        <div className="ml-auto flex items-center gap-1 max-md:hidden" role="group" aria-label="Preview size">
          {(Object.keys(DEVICES) as Device[]).map((d) => <IconButton key={d} icon={d} label={DEVICES[d].name} aria-pressed={device === d} onClick={() => setDevice(d)} />)}
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-3">
          <ButtonLink href="/preview" target="_blank" size="sm" look="plain" className="max-sm:hidden" onClick={() => void editor.save()}>Preview</ButtonLink>
          <Button look="primary" size="sm" busy={editor.publishing} disabled={account.suspended || (live && editor.upToDate)} onClick={async () => setJustPublished(await editor.publish())}>
            {editor.publishing ? 'Publishing' : !live ? 'Publish' : editor.upToDate ? 'Published' : 'Publish changes'}
          </Button>
        </div>
      </header>

      <div>
        {(account.suspended || editor.error || justPublished) && (
          <div className="px-3 pb-3" data-banner>
            {account.suspended ? <Note tone="error">A moderator suspended this site, so it cannot be published. You can still edit and copy your content.</Note>
              : editor.error ? <Note tone="error">{editor.error}</Note>
              : <Note tone="success">Your site is live at <a className="font-semibold underline underline-offset-4" href={`/${account.username}`} target="_blank">{host}/{account.username}</a></Note>}
          </div>
        )}
        <div className="grid grid-cols-2 gap-px px-3 pb-2 lg:hidden">
          {(['edit', 'preview'] as const).map((v) => <button key={v} type="button" aria-pressed={mobileView === v} onClick={() => setMobileView(v)} className="h-10 bg-ash text-sm font-medium text-smoke capitalize aria-pressed:bg-bone aria-pressed:text-void">{v}</button>)}
        </div>
      </div>

      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[168px_minmax(0,1fr)_340px] lg:grid-rows-1">
        <nav aria-label="Editor" className={`flex gap-0.5 overflow-x-auto px-3 pb-2 lg:flex-col lg:overflow-y-auto ${mobileView === 'preview' ? 'max-lg:hidden' : ''}`}>
          {(Object.keys(PANELS) as PanelKey[]).map((key) => (
            <button key={key} type="button" aria-current={panel === key ? 'page' : undefined} onClick={() => open(key)}
              className="relative shrink-0 rounded-sm px-3 py-2 text-left text-[15px] font-medium text-smoke transition-colors hover:text-bone aria-[current]:bg-ash aria-[current]:text-bone">
              {PANELS[key]}
            </button>
          ))}
        </nav>

        <div className={`min-h-0 bg-coal lg:order-none lg:block lg:p-4 ${mobileView === 'preview' ? 'row-span-2 p-3' : 'max-lg:hidden'}`}>
          <div ref={canvas} className="h-full overflow-x-hidden overflow-y-auto overscroll-contain" data-canvas>
            {scale > 0 && (
              <div className="relative mx-auto" style={{ width: width * scale }}>
                <Scaled scale={scale} width={width}>
                  <div onClickCapture={pick} className="[&_[data-edit]]:cursor-pointer [&_[data-edit]:hover]:outline-2 [&_[data-edit]:hover]:-outline-offset-2 [&_[data-edit]:hover]:outline-sakura/70">
                    <SiteRenderer key={`${doc.template}`} site={doc} mode="edit" focus={focus} meta={meta} screen={`${screen}px`} />
                  </div>
                </Scaled>
              </div>
            )}
          </div>
        </div>

        <div ref={settings} className={`min-h-0 overflow-y-auto overscroll-contain px-4 pb-16 lg:pt-1 ${mobileView === 'preview' ? 'max-lg:hidden' : ''}`} data-settings>
          <h2 className="display sticky top-0 z-10 bg-void pt-2 pb-4 text-2xl">{PANELS[panel]}</h2>
          {panel === 'profile' && <ProfilePanel {...props} />}
          {panel === 'design' && <DesignPanel {...props} />}
          {panel === 'background' && <BackgroundPanel {...props} />}
          {panel === 'typography' && <TypographyPanel {...props} />}
          {panel === 'colors' && <ColorsPanel {...props} />}
          {panel === 'sections' && <SectionsPanel {...props} selected={section} onSelect={setSection} onGo={() => open('projects')} />}
          {panel === 'links' && <LinksPanel {...props} />}
          {panel === 'projects' && <ProjectsPanel {...props} />}
          {panel === 'music' && <MusicPanel {...props} />}
          {panel === 'discord' && <DiscordPanel {...props} outcome={discord} onSave={editor.save} />}
          {panel === 'badges' && <BadgesPanel {...props} badges={meta.badges} />}
          {panel === 'effects' && <EffectsPanel {...props} />}
          {panel === 'settings' && <SettingsPanel editor={editor} username={account.username} host={host} suspended={account.suspended} />}
        </div>
      </div>
    </div>
  );
}

/** Scales the page without lying about its height, so the canvas scrolls exactly as far as the site is long. */
function Scaled({ scale, width, children }: { scale: number; width: number; children: React.ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setHeight(el.offsetHeight));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div style={{ height: height * scale }} className="overflow-clip">
      <div ref={inner} style={{ width, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
}
