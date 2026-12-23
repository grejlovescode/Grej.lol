'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { chooseTemplate } from '@/lib/actions/site';
import type { TemplateSlug } from '@/lib/site/options';
import type { SiteDoc } from '@/lib/site/types';
import { SiteRenderer } from '@/templates/SiteRenderer';
import { DEVICES, SitePreview, type Device } from './SitePreview';
import { Button } from './ui/Button';
import { Choice, Note } from './ui/fields';
import { Icon } from './ui/icons';

export type Pick = { slug: TemplateSlug; preset: string; name: string; line: string; site: SiteDoc };

/** All templates side by side on the same device, so they can be compared like for like. */
export function TemplatePicker({ picks, current, first = false }: { picks: Pick[]; current?: TemplateSlug; first?: boolean }) {
  const [device, setDevice] = useState<Device>('desktop');
  const [open, setOpen] = useState<Pick | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  const choose = (p: Pick) => {
    setChoosing(p.slug);
    start(async () => {
      const result = await chooseTemplate(p.slug, p.preset);
      if (result && !result.ok) setError(result.error);
    });
  };
  const show = (p: Pick) => { setOpen(p); dialog.current?.showModal(); };
  const phone = device === 'mobile';

  return (
    <>
      <div className="mt-10 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="w-72"><Choice label="Compare on" value={device} onChange={setDevice} options={{ desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' }} /></div>
        {first && <Link href="/templates" className="text-smoke underline decoration-line underline-offset-4 hover:text-bone">See the full template library</Link>}
      </div>
      {error && <div className="mb-6"><Note tone="error">{error}</Note></div>}
      <ul className={`grid gap-x-6 gap-y-12 ${phone ? 'grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2'}`}>
        {picks.map((p) => (
          <li key={p.slug}>
            <button type="button" onClick={() => show(p)} aria-label={`Preview ${p.name}`} className="group block w-full text-left">
              <SitePreview site={p.site} device={device} style={{ aspectRatio: phone ? '9 / 17' : device === 'tablet' ? '4 / 5' : '16 / 10' }} className="transition-transform duration-500 ease-out group-hover:-translate-y-1.5" />
            </button>
            <div className={`mt-4 flex gap-4 ${phone ? 'flex-col' : 'items-start justify-between max-sm:flex-col'}`}>
              <div>
                <h2 className="display text-2xl">{p.name}</h2>
                <p className="mt-2 max-w-[44ch] text-[15px] text-smoke">{p.line}</p>
              </div>
              {current === p.slug
                ? <span className="flex h-11 shrink-0 items-center gap-2 text-[15px] text-moss"><Icon name="check" /> In use</span>
                : <Button look="primary" className="shrink-0" busy={busy && choosing === p.slug} disabled={busy} onClick={() => choose(p)}>{busy && choosing === p.slug ? 'Setting up' : `Use ${p.name}`}</Button>}
            </div>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} onClose={() => setOpen(null)} aria-label={open ? `${open.name} preview` : undefined} className="m-0 h-dvh max-h-none w-screen max-w-none bg-void text-bone backdrop:bg-void">
        {open && (
          <div className="flex h-full flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <p className="font-display text-lg font-semibold [font-stretch:112%]">{open.name}</p>
              <div className="w-64 max-sm:hidden"><Choice label="" value={device} onChange={setDevice} options={{ desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' }} /></div>
              <div className="flex gap-2">
                <Button onClick={() => dialog.current?.close()}>Back</Button>
                {current !== open.slug && <Button look="primary" busy={busy} onClick={() => choose(open)}>{busy ? 'Setting up' : `Use ${open.name}`}</Button>}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-coal">
              <div className="mx-auto" style={{ maxWidth: device === 'desktop' ? undefined : DEVICES[device].width }}>
                <SiteRenderer key={open.slug} site={open.site} screen="calc(100dvh - 68px)" />
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
