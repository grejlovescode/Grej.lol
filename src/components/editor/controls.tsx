'use client';

import { Reorder, useDragControls } from 'framer-motion';
import { useId, useRef, useState, type ReactNode } from 'react';
import { ACCEPT, uploadMedia, type MediaKind } from '@/lib/upload';
import { Button } from '../ui/Button';
import { TextField } from '../ui/fields';
import { Icon, type IconName } from '../ui/icons';

export function IconButton({ icon, label, danger, ...props }: { icon: IconName; label: string; danger?: boolean } & React.ComponentProps<'button'>) {
  return (
    <button type="button" aria-label={label} title={label} {...props}
      className={`grid size-9 shrink-0 place-items-center rounded-sm text-smoke transition-colors hover:bg-line disabled:pointer-events-none disabled:opacity-35 aria-pressed:bg-bone aria-pressed:text-void ${danger ? 'hover:text-alarm' : 'hover:text-bone'}`}>
      <Icon name={icon} />
    </button>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const type = (text: string) => {
    const hex = `#${text.replace(/[^0-9a-f]/gi, '').slice(0, 6)}`;
    setDraft(hex);
    const full = /^#[0-9a-f]{3}$/i.test(hex) ? null : hex;
    if (full && /^#[0-9a-f]{6}$/i.test(full)) onChange(full.toLowerCase());
  };
  return (
    <div className="flex items-center gap-3">
      <input type="color" value={value} aria-label={`${label} picker`} onChange={(e) => { setDraft(null); onChange(e.target.value); }}
        className="size-10 shrink-0 cursor-pointer appearance-none rounded-sm border border-line bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0" />
      <label htmlFor={id} className="flex-1 text-sm font-medium">{label}</label>
      <input id={id} value={draft ?? value} onChange={(e) => type(e.target.value)} onBlur={() => setDraft(null)} spellCheck={false}
        className="h-9 w-24 rounded-sm border border-transparent bg-ash px-2.5 text-sm tabular-nums hover:border-line focus:border-sakura focus:outline-none" />
    </div>
  );
}

/** Holds what is being typed and only passes on addresses that work. */
export function UrlField({ label, value, placeholder, hint, normalize, onChange, invalid }: {
  label: string; value: string; placeholder?: string; hint?: string; normalize: (v: string) => string | null; onChange: (v: string) => void; invalid: string;
}) {
  const [draft, setDraft] = useState<{ text: string; from: string } | null>(null);
  // An undo, or any change from elsewhere, replaces what was typed here.
  const live = draft && draft.from === value ? draft.text : null;
  const text = live ?? value.replace(/^mailto:/i, '');
  const bad = live !== null && normalize(live) === null;
  return (
    <TextField
      label={label} value={text} placeholder={placeholder} hint={hint} inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false}
      error={bad ? invalid : null}
      onChange={(e) => {
        const result = normalize(e.target.value);
        setDraft({ text: e.target.value, from: result ?? value });
        if (result !== null && result !== value) onChange(result);
      }}
      onBlur={() => !bad && setDraft(null)}
    />
  );
}

export function MediaField({ label, value, onChange, profileId, kind = 'image', shape = 'wide' }: {
  label: string; value: string; onChange: (url: string) => void; profileId: string; kind?: MediaKind; shape?: 'square' | 'wide';
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const result = await uploadMedia(file, profileId, kind);
    setBusy(false);
    if (result.ok) onChange(result.data); else setError(result.error);
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-sm bg-ash p-2.5"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void upload(e.dataTransfer.files[0]); }}
      >
        {value && (kind === 'image' || kind === 'cursor') && <img src={value} alt="" className={`h-14 shrink-0 object-cover ${shape === 'square' ? 'w-14' : 'w-20'}`} />}
        {value && kind === 'video' && <video src={value} muted className="h-14 w-20 shrink-0 object-cover" />}
        {value && kind === 'audio' && <audio src={value} controls preload="none" className="h-9 min-w-0 flex-1" />}
        <Button size="sm" look="plain" className="bg-line text-bone" busy={busy} onClick={() => input.current?.click()}>
          {busy ? 'Uploading' : value ? 'Replace' : `Upload ${kind === 'cursor' ? 'image' : kind}`}
        </Button>
        {value && !busy && <Button size="sm" look="plain" onClick={() => onChange('')}>Remove</Button>}
        <input ref={input} type="file" hidden aria-label={label} accept={ACCEPT[kind]}
          onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {error && <p role="alert" className="mt-1.5 text-sm text-alarm">{error}</p>}
    </div>
  );
}

export type Uploaded = { id: string; name: string; url: string };

/** Several files at once. What worked is kept, and every file that did not is named. */
export function UploadMany({ kind, label, room, profileId, onDone }: { kind: MediaKind; label: string; room: number; profileId: string; onDone: (files: Uploaded[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [left, setLeft] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  const upload = async (list: FileList) => {
    const files = [...list].slice(0, room);
    const problems = list.length > room ? [`Only ${room} more fit, so the rest were left out.`] : [];
    const done: Uploaded[] = [];
    setErrors([]);
    for (const [i, file] of files.entries()) {
      setLeft(files.length - i);
      const result = await uploadMedia(file, profileId, kind);
      if (result.ok) done.push({ id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, ''), url: result.data });
      else problems.push(files.length > 1 ? `${file.name}: ${result.error}` : result.error);
    }
    setLeft(0);
    setErrors(problems);
    if (done.length) onDone(done);
  };
  if (room <= 0) return <p className="text-sm text-smoke">This is full. Remove one to add another.</p>;
  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!left && e.dataTransfer.files.length) void upload(e.dataTransfer.files); }}>
      <Button size="sm" look="plain" className="w-full bg-line text-bone" busy={left > 0} onClick={() => input.current?.click()}>{left > 0 ? `Uploading, ${left} left` : label}</Button>
      <input ref={input} type="file" multiple hidden aria-label={label} accept={ACCEPT[kind]} onChange={(e) => { const { files } = e.target; if (files?.length) void upload(files).finally(() => { if (input.current) input.current.value = ''; }); }} />
      {errors.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-alarm">{text}</p>)}
    </div>
  );
}

/** Reorder by dragging the handle, or with the arrow buttons. */
export function SortList<T extends { id: string }>({ items, onChange, render }: { items: T[]; onChange: (items: T[]) => void; render: (item: T, tools: ReactNode) => ReactNode }) {
  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <Reorder.Group axis="y" values={items} onReorder={onChange} className="grid gap-2">
      {items.map((item, i) => (
        <SortItem key={item.id} item={item} render={render} up={i > 0 ? () => move(i, i - 1) : undefined} down={i < items.length - 1 ? () => move(i, i + 1) : undefined} />
      ))}
    </Reorder.Group>
  );
}

function SortItem<T extends { id: string }>({ item, render, up, down }: { item: T; render: (item: T, tools: ReactNode) => ReactNode; up?: () => void; down?: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={item} dragListener={false} dragControls={controls} className="relative rounded-sm bg-ash">
      {render(item, (
        <>
          <span className="grid size-9 cursor-grab touch-none place-items-center text-smoke hover:text-bone active:cursor-grabbing" title="Drag to reorder" aria-hidden="true" onPointerDown={(e) => controls.start(e)}><Icon name="grip" /></span>
          <span className="flex">
            <IconButton icon="up" label="Move up" disabled={!up} onClick={up} />
            <IconButton icon="down" label="Move down" disabled={!down} onClick={down} />
          </span>
        </>
      ))}
    </Reorder.Item>
  );
}

export const Group = ({ title, children }: { title?: string; children: ReactNode }) => (
  <div className="grid gap-4 border-b border-ash py-6 first:pt-0 last:border-0">
    {title && <h3 className="text-[15px] font-semibold">{title}</h3>}
    {children}
  </div>
);
