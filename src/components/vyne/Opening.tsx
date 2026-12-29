import type { CSSProperties } from 'react';
import { PlatformIcon } from '@/templates/PlatformIcon';

// Runs before the first paint, so somebody who has seen the opening, or follows a link to a part of the page, never sees it flash by.
const SEEN = `try{if(sessionStorage.vyne||location.hash)document.head.insertAdjacentHTML('beforeend','<style>.vyne{--after:0s!important}.opening{display:none!important}</style>')}catch{}`;
const SLICES = 12;
const rim = (turn: number) => `${50 + 80 * Math.sin(turn * Math.PI * 2)}% ${50 - 80 * Math.cos(turn * Math.PI * 2)}%`;

/** The first three seconds. All of it is CSS, so it also ends without scripts; animate.ts lets people skip it. */
export function Opening() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SEEN }} />
      <div className="opening">
        <div className="sheet" aria-hidden="true" />
        <div className="act" aria-hidden="true">
          <p>{['Still', 'paying', 'for', 'Spotify?'].map((w, i) => <span key={w}><span style={{ '--i': i } as CSSProperties}>{w}</span> </span>)}</p>
          <div className="slips">{[0, 1, 2].map((i) => <div key={i} style={{ '--i': i } as CSSProperties}><span>Subscription renewed</span><b>Paid again</b></div>)}</div>
          <i className="ring" />
          <div className="coin">
            {Array.from({ length: SLICES }, (_, i) => {
              const a = (i + 0.5) / SLICES * Math.PI * 2;
              return <i key={i} style={{ clipPath: `polygon(50% 50%, ${rim(i / SLICES)}, ${rim((i + 1) / SLICES)})`, '--x': Math.sin(a).toFixed(3), '--y': (-Math.cos(a)).toFixed(3), '--r': `${(i * 137) % 360 - 180}deg` } as CSSProperties} />;
            })}
            <div className="face"><PlatformIcon platform="spotify" /></div>
            <svg className="hand" viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6.8 3.7 7-2.7 1.4-3.6-7.1L4 20.3z" /></svg>
          </div>
        </div>
        <button type="button">Skip intro</button>
      </div>
    </>
  );
}
