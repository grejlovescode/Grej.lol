'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import type { Layout } from '@/lib/site/types';

const CALM = '(prefers-reduced-motion: reduce)';

/**
 * Where the visitor is looking from, as --sx and --sy between -1 and 1 on the page root.
 * Follows the mouse, or the phone in someone's hand, and drifts slowly when neither moves.
 * iPhones only report motion after a permission prompt. We do not show visitors one, so there it drifts.
 */
export function useViewpoint(root: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || !on || matchMedia(CALM).matches) return;
    const want = { x: 0, y: 0, until: 0 };
    let x = 0, y = 0, frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      const height = Math.min(innerHeight, box.height);
      want.x = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1));
      want.y = Math.max(-1, Math.min(1, ((e.clientY - Math.max(0, box.top)) / height) * 2 - 1));
      want.until = performance.now() + 4000;
    };
    const turn = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      want.x = Math.max(-1, Math.min(1, e.gamma / 28));
      want.y = Math.max(-1, Math.min(1, (e.beta - 42) / 28));
      want.until = performance.now() + 1500;
    };
    const loop = (now: number) => {
      const idle = now > want.until;
      const tx = idle ? Math.sin(now / 2300) * 0.55 : want.x;
      const ty = idle ? Math.sin(now / 3100 + 1) * 0.35 : want.y;
      x += (tx - x) * (idle ? 0.02 : 0.09);
      y += (ty - y) * (idle ? 0.02 : 0.09);
      el.style.setProperty('--sx', x.toFixed(4));
      el.style.setProperty('--sy', y.toFixed(4));
      frame = requestAnimationFrame(loop);
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e?.isIntersecting) frame = requestAnimationFrame(loop);
    });
    seen.observe(el);
    const area: Window | HTMLElement = el.dataset.mode === 'edit' ? el : window;
    area.addEventListener('pointermove', move as EventListener);
    addEventListener('deviceorientation', turn);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      area.removeEventListener('pointermove', move as EventListener);
      removeEventListener('deviceorientation', turn);
      el.style.removeProperty('--sx');
      el.style.removeProperty('--sy');
    };
  }, [root, on]);
}

const EDGES = [1, 2, 3, 4, 5, 6, 7, 8];

/** One piece of glass with real thickness. What is inside floats above it at different heights. */
export function Slab({ layout, bare, before, children }: { layout: Layout; bare: boolean; before?: ReactNode; children: ReactNode }) {
  return (
    <div className="c-slab">
      {!bare && layout.thickness > 0 && EDGES.map((k) => <i key={k} className="c-edge" style={{ '--k': k / EDGES.length } as CSSProperties} aria-hidden="true" />)}
      {!bare && <i className="c-glass" aria-hidden="true" />}
      {!bare && layout.finish !== 'none' && <i className="c-foil" data-finish={layout.finish} aria-hidden="true" />}
      {before}
      <div className="c-inside">{children}</div>
    </div>
  );
}

export type Face = { id: string; name: string; node: ReactNode };

/** Several slabs in one space: the sides of a solid, or a row that runs into the distance. Drag, swipe or use the buttons. */
export function Turntable({ kind, faces, blanks, focus }: { kind: 'prism' | 'tunnel'; faces: Face[]; blanks: ReactNode; focus?: string | null }) {
  // Counts on past the end, so a solid always turns the short way round.
  const [at, setAt] = useState(0);
  const [seenFocus, setSeenFocus] = useState(focus);
  const ring = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const total = Math.max(3, faces.length);
  const mod = (v: number, n: number) => ((v % n) + n) % n;
  const current = mod(at, total);

  const goTo = (index: number) => setAt((a) => {
    const step = mod(index - a, total);
    return a + (step > total / 2 ? step - total : step);
  });
  const step = (by: 1 | -1) => goTo(mod(Math.min(current, faces.length - (by > 0 ? 1 : 0)) + by, faces.length));

  // The editor asks for the side that is being edited.
  if (focus !== seenFocus) {
    setSeenFocus(focus);
    const index = faces.findIndex((f) => f.id === focus);
    if (index >= 0) goTo(index);
  }

  const pull = (dx: number | null) => {
    const el = ring.current;
    if (!el) return;
    el.toggleAttribute('data-held', dx !== null);
    el.style.setProperty('--pull', String(dx === null ? 0 : dx / el.offsetWidth));
  };
  const end = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    pull(null);
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40 && faces.length > 1) step(dx < 0 ? 1 : -1);
  };

  return (
    <div className="c-table rv">
      <div
        className="c-scene" data-many={faces.length > 1 || undefined}
        onPointerDown={(e) => { if (e.button === 0) drag.current = { x: e.clientX, id: e.pointerId, moved: false }; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) > 8) { d.moved = true; e.currentTarget.setPointerCapture(d.id); }
          if (d.moved) pull(dx);
        }}
        onPointerUp={end} onPointerCancel={end} onDragStart={(e) => e.preventDefault()}
      >
        <div className="c-tilt">
          <div ref={ring} className={`c-ring c-ring-${kind}`} style={{ '--n': total, '--at': at, '--apothem': 0.5 / Math.tan(Math.PI / total) } as CSSProperties}>
            {Array.from({ length: total }, (_, i) => {
              const face = faces[i];
              const ahead = mod(i - at, total);
              return (
                <div key={face?.id ?? `blank-${i}`} className="c-face" data-near={Math.min(ahead, total - ahead)} style={{ '--i': i, '--o': ahead } as CSSProperties}
                  inert={ahead !== 0 || undefined} aria-hidden={!face || undefined}>
                  {face?.node ?? blanks}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {faces.length > 1 && (
        <nav className="c-steps" aria-label="Sides of this page">
          <button type="button" aria-label="Previous" onClick={() => step(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
          {faces.map((f, i) => <button key={f.id} type="button" className="c-dot" aria-label={f.name} title={f.name} aria-current={i === current ? 'true' : undefined} onClick={() => goTo(i)} />)}
          <button type="button" aria-label="Next" onClick={() => step(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button>
        </nav>
      )}
    </div>
  );
}
