import type { CSSProperties } from 'react';
import type { SiteMeta } from '@/lib/site/badges';
import type { SiteDoc } from '@/lib/site/types';
import { SiteRenderer } from '@/templates/SiteRenderer';

export const DEVICES = {
  desktop: { name: 'Desktop', width: 1280, height: 800 },
  tablet: { name: 'Tablet', width: 820, height: 1100 },
  mobile: { name: 'Mobile', width: 390, height: 800 },
} as const;
export type Device = keyof typeof DEVICES;

/** A still, scaled-down render of a real site. The caller sets the size of the box. */
export function SitePreview({ site, device = 'desktop', className = '', style, label, meta, frame }: {
  site: SiteDoc; device?: Device; className?: string; style?: CSSProperties; label?: string; meta?: SiteMeta; frame?: { width: number; height: number };
}) {
  const { width, height } = frame ?? DEVICES[device];
  return (
    <div className={`preview ${className}`} style={{ ...style, '--w': width } as CSSProperties} role="img" aria-label={label ?? `Preview of ${site.profile.displayName || 'a site'}`}>
      <div inert><SiteRenderer site={site} mode="still" meta={meta} screen={`${height}px`} /></div>
    </div>
  );
}
