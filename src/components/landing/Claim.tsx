'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { cleanUsername } from '@/lib/username';
import { Button } from '../ui/Button';

const NameContext = createContext<{ name: string; setName: (v: string) => void }>({ name: '', setName: () => {} });
export const useName = () => useContext(NameContext);

/** One name for the whole page: type it once and every card and every font below wears it. */
export function NameProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState('');
  return <NameContext value={{ name, setName }}>{children}</NameContext>;
}

export function Claim({ host, large = false }: { host: string; large?: boolean }) {
  const { name, setName } = useName();
  return (
    <form action="/register" className={`flex flex-wrap items-end gap-x-6 gap-y-5 ${large ? 'justify-between' : ''}`}>
      <label className={`flex min-w-0 flex-1 basis-72 items-baseline border-b-2 border-bone/35 pb-2 font-semibold transition-colors focus-within:border-sakura ${large ? 'display text-[clamp(28px,8vw,128px)]' : 'display text-[clamp(22px,2.3vw,34px)]'}`}>
        <span className={large ? 'text-smoke' : 'text-bone/70'}>{host}<span className="text-sakura">/</span></span>
        <input
          name="username" value={name} onChange={(e) => setName(cleanUsername(e.target.value))} aria-label="Choose a username" placeholder="yourname"
          autoComplete="off" autoCapitalize="none" spellCheck={false} className="w-full min-w-0 flex-1 bg-transparent placeholder:text-bone/35 focus:outline-none"
        />
      </label>
      <Button type="submit" look="primary" size="lg" className="uppercase">Create your space</Button>
    </form>
  );
}
