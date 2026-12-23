'use client';

import type { CSSProperties } from 'react';
import { FONTS, type FontKey } from '@/lib/site/options';
import { useName } from './Claim';

const ROWS: FontKey[][] = [['anton', 'instrument-serif', 'unbounded'], ['pixelify', 'cormorant', 'syne'], ['dm-mono', 'dm-serif', 'bricolage']];

/** The visitor's own name in other people's handwriting. It follows the field right below it. */
export function NameWall() {
  const { name } = useName();
  return (
    <div className="names" aria-hidden="true">
      {ROWS.map((row, i) => (
        <p key={i} style={{ '--way': i % 2 ? 1 : -1 } as CSSProperties}>
          {[...row, ...row].map((f, n) => <span key={n} style={{ fontFamily: FONTS[f].css }}>{name || 'yourname'}<i>/</i></span>)}
        </p>
      ))}
    </div>
  );
}
