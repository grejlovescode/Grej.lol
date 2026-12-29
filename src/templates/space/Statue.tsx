'use client';

import { useEffect, useRef, useState } from 'react';
import type { Tint } from './statueScene';

/**
 * A stone figure the camera moves around while the visitor scrolls. The picture underneath is the same
 * scene, held still: it shows while the model loads, in thumbnails, for people who asked for less
 * motion, and without WebGL. The 3D library is only fetched by pages that use this.
 */
export function Statue({ to, accent, speed, still }: Tint & { speed: number; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ to, accent, speed });
  const [ready, setReady] = useState<'intro' | 'plain'>();
  useEffect(() => { live.current = { to, accent, speed }; });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = canvas.closest<HTMLElement>('.site');
    const asked = performance.now();
    let gone = false, stop = () => {};
    import('./statueScene').then(({ openStatue }) => (gone ? null : openStatue(canvas))).then((scene) => {
      if (!scene) return;
      if (gone) return scene.close();
      let ratio = Math.min(devicePixelRatio, 1.75), frame = 0, last = 0, time = 14, slow = 0;
      const view = { x: 0, y: 0, beat: 0, scroll: 0, intro: Infinity };
      // card.css shows the page after five seconds without a statue. Past that, or further down the page, an intro would only interrupt.
      const opens = root?.dataset.mode === 'live' && scrollY < 40 && performance.now() - asked < 4500;
      if (opens) view.intro = 0;
      const size = () => scene.resize(canvas.offsetWidth, canvas.offsetHeight, ratio);
      const loop = (now: number) => {
        const dt = Math.min(100, now - last);
        last = now;
        time += (dt / 1000) * live.current.speed;
        const want = (name: string) => Number(root?.style.getPropertyValue(name)) || 0;
        const box = canvas.getBoundingClientRect();
        const passed = root ? Math.max(0, (box.top - root.getBoundingClientRect().top) / Math.max(1, box.height)) : 0;
        const ease = 1 - Math.exp(-dt / 170);
        view.x += (want('--sx') - view.x) * ease * 0.5;
        view.y += (-want('--sy') - view.y) * ease * 0.5;
        view.scroll += (passed - view.scroll) * ease;
        view.beat = want('--beat');
        view.intro += (dt / 1000) * (passed > 0.03 ? 5 : 1); // scrolling hurries it along
        scene.draw(live.current, time, view);
        // Thirty slow frames in a row: draw fewer pixels.
        slow = dt > 27 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 30 && ratio > 0.5) { ratio *= 0.8; slow = 0; size(); }
        frame = requestAnimationFrame(loop);
      };
      const resize = new ResizeObserver(size);
      resize.observe(canvas);
      const seen = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(frame);
        if (e?.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(loop); }
      });
      seen.observe(canvas);
      size();
      setReady(opens ? 'intro' : 'plain');
      stop = () => { cancelAnimationFrame(frame); resize.disconnect(); seen.disconnect(); scene.close(); };
    }).catch((error) => console.error('[statue]', error)); // the picture stays
    return () => { gone = true; stop(); };
  }, [still]);

  return (
    <div className="s-statue" data-world="statue" data-ready={ready}>
      <img src="/samples/statue/still.webp" alt="" />
      {!still && <canvas ref={ref} />}
    </div>
  );
}
