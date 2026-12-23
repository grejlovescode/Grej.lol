'use client';

import { useState } from 'react';
import { Button } from './ui/Button';

/** Uses the device's share sheet when there is one, and copies the link otherwise. */
export function ShareLink({ host, username, live }: { host: string; username: string; live: boolean }) {
  const [done, setDone] = useState<string | null>(null);
  const share = async () => {
    const url = new URL(`/${username}`, location.origin).href;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ url });
      await navigator.clipboard.writeText(url);
      setDone('Link copied');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setDone('Copy it from the address bar instead');
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <a href={live ? `/${username}` : undefined} target="_blank" className={`min-w-0 text-[15px] font-medium break-all ${live ? 'underline decoration-line underline-offset-4 hover:decoration-sakura' : 'text-smoke'}`}>{host}/{username}</a>
      {live && <Button size="sm" onClick={share}>Share</Button>}
      <span role="status" className="text-sm text-moss">{done}</span>
    </div>
  );
}
