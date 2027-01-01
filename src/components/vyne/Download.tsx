'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PLATFORMS } from './downloads';

const Icon = ({ path }: { path: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={path} /></svg>;

const never = () => () => {};
function device(): string {
  const ua = navigator.userAgent;
  if (/Android/.test(ua)) return 'android';
  // An iPad says it is a Mac, but a Mac has no touch screen.
  return /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : 'windows';
}

/** The button for the device you are on, and a menu with every other one. */
export function Download() {
  const box = useRef<HTMLDivElement>(null);
  const mine = useSyncExternalStore(never, device, () => 'windows');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    box.current!.querySelector('ul')!.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // whole menu on a short screen
    const away = (e: PointerEvent) => { if (!box.current!.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current!.querySelector('button')!.focus(); } };
    addEventListener('pointerdown', away);
    addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key); };
  }, [open]);
  const own = PLATFORMS.find((p) => p.id === mine)!;
  return (
    <div className="grab" ref={box}>
      <a className="btn big" href={own.url}><Icon path={own.icon} />Download for {own.name}</a>
      <button type="button" className="btn big" aria-label="Other devices" aria-expanded={open} aria-controls="vyne-devices" onClick={() => setOpen(!open)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500h12L12 16z" /></svg></button>
      <ul id="vyne-devices" hidden={!open}>
        {PLATFORMS.map((p) => (
          <li key={p.id}><a href={p.url} aria-current={p.id === mine || undefined} onClick={() => setOpen(false)}><Icon path={p.icon} /><span>{p.menu}</span><small>{p.file}</small></a></li>
        ))}
      </ul>
    </div>
  );
}
