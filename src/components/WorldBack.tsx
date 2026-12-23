'use client';

import type { World } from '@/lib/site/options';
import { LOOKS, type LookKey } from '@/templates/themes';
import { WorldCanvas } from '@/templates/space/WorldCanvas';

/** One of the moving worlds behind a page of our own. */
export function WorldBack({ world, look = 'sakura', className = '' }: { world: World; look?: LookKey; className?: string }) {
  const { gradient: [from, to], colors } = LOOKS[look];
  return (
    <div aria-hidden="true" className={`world-back ${className}`} style={{ background: `linear-gradient(${from}, ${to})` }}>
      <WorldCanvas world={world} from={from} to={to} accent={colors.accent} speed={0.8} still={false} />
    </div>
  );
}
