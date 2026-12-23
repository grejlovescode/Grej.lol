'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Mark } from '@/components/Brand';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap flex min-h-svh flex-col py-7">
      <Mark />
      <main className="my-auto py-16">
        <h1 className="display max-w-[14ch] text-[clamp(38px,6vw,88px)]">That did not load</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-smoke">Something failed on our side. Nothing you saved is lost.</p>
        <Button look="primary" size="lg" className="mt-10" onClick={reset}>Try again</Button>
        {error.digest && <p className="mt-8 text-sm text-smoke">Reference {error.digest}</p>}
      </main>
    </div>
  );
}
