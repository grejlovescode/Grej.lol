'use client';

import { useActionState, useState, useSyncExternalStore } from 'react';
import { claim } from '@/lib/actions/site';
import { keepLook, readLook, subscribeLook } from '@/lib/site/look';
import { starterSite } from '@/lib/site/starter';
import { SitePreview } from './SitePreview';
import { Button } from './ui/Button';
import { Note, TextField } from './ui/fields';
import { NAME_NOTES, useUsername } from './useUsername';

/** One step: a username and a name. The card next to it is the page they are about to get. */
export function ClaimForm({ host, initial, current }: { host: string; initial: string; current?: string }) {
  const { name, status, set } = useUsername(initial, current);
  const [display, setDisplay] = useState<string | null>(null);
  const [state, action, busy] = useActionState(claim, null);
  const look = useSyncExternalStore(subscribeLook, readLook, () => null);
  const shown = display ?? name;
  const bad = status === 'taken' || status === 'reserved' || (status === 'invalid' && name.length > 2);
  return (
    <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.15fr]">
      <form action={action}>
        <h1 className="display text-[clamp(38px,4.8vw,72px)]">Claim your username</h1>
        <label className="display mt-9 flex items-baseline border-b-2 border-bone/35 pb-2 text-[clamp(22px,2.6vw,32px)] focus-within:border-sakura">
          <span className="text-smoke">{host}<span className="text-sakura">/</span></span>
          <input name="username" value={name} onChange={(e) => set(e.target.value)} aria-label="Username" aria-describedby="name-note" aria-invalid={bad || undefined} autoFocus required placeholder="yourname"
            autoComplete="off" autoCapitalize="none" spellCheck={false} className="w-full min-w-0 flex-1 bg-transparent placeholder:text-bone/35 focus:outline-none" />
        </label>
        <p id="name-note" role="status" className={`mt-2.5 text-sm ${bad ? 'text-alarm' : status === 'available' ? 'text-moss' : 'text-smoke'}`}>{NAME_NOTES[status]}</p>
        <div className="mt-7"><TextField label="Name on your card" name="displayName" value={shown} maxLength={60} onChange={(e) => setDisplay(e.target.value)} hint="Change it whenever you like." /></div>
        {look && (
          <p className="mt-6 text-[15px] text-smoke">
            <input type="hidden" name="look" value={JSON.stringify(look)} />
            Starting from the design you picked. <button type="button" onClick={() => keepLook(null)} className="font-medium text-bone underline decoration-line underline-offset-4 hover:decoration-sakura">Use the plain one</button>
          </p>
        )}
        {state && !state.ok && <div className="mt-6"><Note tone="error">{state.error}</Note></div>}
        <Button type="submit" look="primary" size="lg" className="mt-9" busy={busy} disabled={bad || name === ''}>{busy ? 'Claiming' : 'Claim and customize'}</Button>
      </form>
      <SitePreview site={starterSite(shown || 'yourname', look)} frame={{ width: 860, height: 900 }} style={{ aspectRatio: '860 / 900' }} className="cut" motion="moving" label="Your first card" />
    </div>
  );
}
