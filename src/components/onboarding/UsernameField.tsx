'use client';

import { useEffect, useState } from 'react';
import { checkUsername, type NameStatus } from '@/lib/actions/site';
import { cleanUsername, usernameSchema } from '@/lib/username';

export type NameState = NameStatus | 'empty' | 'checking' | 'unknown';

/** Checks a username while it is typed. The database has the final say when it is saved. */
export function useUsername(initial: string, current?: string) {
  const [name, setName] = useState(initial);
  const [checked, setChecked] = useState<{ name: string; status: NameState }>({ name: '', status: 'empty' });
  const short = !usernameSchema.safeParse(name).success;

  useEffect(() => {
    if (short || name === current) return;
    let live = true;
    const timer = setTimeout(async () => {
      const result = await checkUsername(name).catch(() => null);
      if (live) setChecked({ name, status: result?.ok ? result.data : 'unknown' });
    }, 350);
    return () => { live = false; clearTimeout(timer); };
  }, [name, short, current]);

  const status: NameState = name === '' ? 'empty' : short ? 'invalid' : name === current ? 'available' : checked.name === name ? checked.status : 'checking';
  return { name, status, set: (v: string) => setName(cleanUsername(v)) };
}

export const NAME_NOTES: Record<NameState, string> = {
  empty: '3 to 30 letters, numbers, hyphens or underscores.',
  invalid: '3 to 30 characters. Start and end with a letter or number.',
  checking: 'Checking.',
  available: 'This one is yours if you want it.',
  taken: 'Someone already lives there.',
  reserved: 'That name is reserved.',
  unknown: 'Could not check that name. You can still try it.',
};
