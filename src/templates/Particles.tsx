'use client';

import { useEffect, useRef } from 'react';

type Kind = 'snow' | 'rain' | 'stars';
const DENSITY: Record<Kind, number> = { snow: 1 / 9000, rain: 1 / 7000, stars: 1 / 5000 };

/** Snow, rain or stars on one small canvas. Paused off screen and drawn once for reduced motion. */
export function Particles({ kind, still }: { kind: Kind; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const calm = still || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const color = getComputedStyle(canvas).color;
    let dots: { x: number; y: number; z: number; p: number }[] = [];
    let w = 0, h = 0, frame = 0, last = 0;

    const draw = (time: number) => {
      const dt = Math.min(50, time - last) / 1000;
      last = time;
      g.clearRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = color;
      for (const d of dots) {
        const depth = 0.35 + d.z * 0.65;
        if (kind === 'stars') {
          g.globalAlpha = depth * (calm ? 0.7 : 0.45 + 0.4 * Math.sin(time / 1400 + d.p));
          g.beginPath(); g.arc(d.x, d.y, 0.5 + d.z, 0, 7); g.fill();
        } else if (kind === 'snow') {
          d.y += dt * (22 + 46 * d.z); d.x += dt * Math.sin(time / 1700 + d.p) * 14;
          g.globalAlpha = depth * 0.75;
          g.beginPath(); g.arc(d.x, d.y, 1 + d.z * 2, 0, 7); g.fill();
        } else {
          d.y += dt * (620 + 520 * d.z); d.x -= dt * (620 + 520 * d.z) * 0.12;
          g.globalAlpha = depth * 0.3; g.lineWidth = 1;
          g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + 2.4, d.y - 14 - 12 * d.z); g.stroke();
        }
        if (d.y > h + 20) { d.y = -20; d.x = Math.random() * (w + 60); }
      }
      if (!calm) frame = requestAnimationFrame(draw);
    };
    const size = new ResizeObserver(() => {
      w = canvas.offsetWidth; h = canvas.offsetHeight;
      const ratio = Math.min(2, devicePixelRatio);
      canvas.width = w * ratio; canvas.height = h * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      dots = Array.from({ length: Math.min(320, Math.round(w * h * DENSITY[kind])) }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), p: Math.random() * 6.3 }));
      if (calm) draw(0);
    });
    size.observe(canvas);
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e?.isIntersecting && !calm) { last = performance.now(); frame = requestAnimationFrame(draw); }
    });
    seen.observe(canvas);
    return () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); };
  }, [kind, still]);

  return <canvas ref={ref} data-particles={kind} style={{ color: 'var(--text)' }} />;
}
