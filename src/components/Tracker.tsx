'use client';

import { useEffect } from 'react';

/** Counts a view, and clicks on links and projects. No cookies, nothing stored on the device. */
export function Tracker({ username }: { username: string }) {
  useEffect(() => {
    const send = (event: string, target = '') => navigator.sendBeacon('/api/track', JSON.stringify({ username, event, target }));
    send('view');
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-track]');
      if (el?.dataset.track) send(el.dataset.track, el.dataset.target);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('auxclick', onClick);
    return () => { document.removeEventListener('click', onClick); document.removeEventListener('auxclick', onClick); };
  }, [username]);
  return null;
}
