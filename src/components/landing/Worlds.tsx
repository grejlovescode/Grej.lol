'use client';

import { useState } from 'react';
import { WORLDS, type World } from '@/lib/site/options';
import { LOOKS, type LookKey } from '@/templates/themes';
import { WorldCanvas } from '@/templates/space/WorldCanvas';

const SHOWN: [World, LookKey][] = [['vortex', 'sakura'], ['shards', 'rain'], ['mercury', 'ember'], ['tide', 'moss'], ['hall', 'crimson'], ['silk', 'dusk']];

/** All six moving backgrounds side by side. The open one moves, the others hold a frame. */
export function Worlds() {
  const [open, setOpen] = useState<World>('vortex');
  return (
    <div className="worlds" role="group" aria-label="Moving backgrounds">
      {SHOWN.map(([world, look]) => {
        const { gradient: [from, to], colors } = LOOKS[look];
        const props = { world, from, to, accent: colors.accent, speed: 1 };
        return (
          <button key={world} type="button" aria-pressed={open === world} onClick={() => setOpen(world)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(world); }}>
            <span className="worlds-view"><WorldCanvas {...props} still />{open === world && <WorldCanvas {...props} still={false} />}</span>
            <span className="worlds-name display">{WORLDS[world]}</span>
          </button>
        );
      })}
    </div>
  );
}
