'use client';

import { useState, useTransition } from 'react';
import { publishSite, unpublishSite } from '@/lib/actions/site';
import { Button } from '../ui/Button';

export function PublishControls({ live, upToDate, suspended }: { live: boolean; upToDate: boolean; suspended: boolean }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: typeof publishSite | typeof unpublishSite) => start(async () => {
    const result = await action().catch(() => ({ ok: false as const, error: 'Could not reach the server. Try again in a moment.' }));
    setError(result.ok ? null : result.error);
  });
  return (
    <>
      {!suspended && !(live && upToDate) && <Button look="primary" busy={busy} onClick={() => run(publishSite)}>{live ? 'Publish changes' : 'Publish'}</Button>}
      {live && <Button look="plain" busy={busy} onClick={() => run(unpublishSite)}>Unpublish</Button>}
      {error && <p role="alert" className="w-full text-[15px] text-alarm">{error}</p>}
    </>
  );
}
