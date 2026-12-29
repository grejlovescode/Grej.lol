'use client';

import { useEffect, useRef } from 'react';
import type { World } from '@/lib/site/options';
import { SHADERS, type Drawn } from './worlds';
import { Statue } from './Statue';

type Props = { world: World; from: string; to: string; accent: string; speed: number; still: boolean };
type Uniforms = Record<'R' | 'M' | 'T' | 'P' | 'A' | 'B' | 'C', WebGLUniformLocation | null>;
type Stage = { canvas: HTMLCanvasElement; gl: WebGLRenderingContext; programs: Map<Drawn, { program: WebGLProgram; at: Uniforms }> };

const rgb = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 1.35) as [number, number, number];

function open(canvas: HTMLCanvasElement): Stage | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  if (!gl) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return { canvas, gl, programs: new Map() };
}

function draw({ gl, canvas, programs }: Stage, p: Omit<Props, 'speed' | 'still'> & { world: Drawn }, time: number, mouse: [number, number], beat: number): boolean {
  let entry = programs.get(p.world);
  if (!entry) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [gl.FRAGMENT_SHADER, SHADERS[p.world]]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.error('[world]', p.world, gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join('\n'));
      return false;
    }
    entry = { program, at: Object.fromEntries((['R', 'M', 'T', 'P', 'A', 'B', 'C'] as const).map((n) => [n, gl.getUniformLocation(program, n)])) as Uniforms };
    programs.set(p.world, entry);
  }
  const { program, at } = entry;
  gl.useProgram(program);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(at.R, canvas.width, canvas.height);
  gl.uniform2f(at.M, ...mouse);
  gl.uniform1f(at.T, time);
  gl.uniform1f(at.P, beat);
  gl.uniform3f(at.A, ...rgb(p.from));
  gl.uniform3f(at.B, ...rgb(p.to));
  gl.uniform3f(at.C, ...rgb(p.accent));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return true;
}

/** Browsers allow about sixteen live contexts, so every thumbnail on a page shares this one. */
let shared: Stage | null | undefined;

/**
 * A moving 3D background. It pauses off screen, lowers its own resolution on slow
 * devices, and holds one frame for thumbnails and for people who asked for less motion.
 * Without WebGL the gradient underneath stays visible.
 */
export function WorldCanvas({ world, ...rest }: Props) {
  return world === 'statue' ? <Statue to={rest.to} accent={rest.accent} speed={rest.speed} still={rest.still} /> : <Shader world={world} {...rest} />;
}

function Shader({ world, from, to, accent, speed, still }: Props & { world: Drawn }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ world, from, to, accent, speed });
  useEffect(() => { live.current = { world, from, to, accent, speed }; });

  // One frame, copied into a plain canvas. Redrawn when a setting changes.
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !(still || matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const paint = () => {
      const g = canvas.getContext('2d');
      shared ??= open(document.createElement('canvas'));
      if (!g || !shared) return;
      const scale = Math.min(1, 760 / Math.max(canvas.offsetWidth, canvas.offsetHeight, 1));
      shared.canvas.width = canvas.width = Math.max(1, Math.round(canvas.offsetWidth * scale));
      shared.canvas.height = canvas.height = Math.max(1, Math.round(canvas.offsetHeight * scale));
      if (draw(shared, { world, from, to, accent }, 14, [0, 0], 0)) { g.drawImage(shared.canvas, 0, 0); canvas.style.opacity = '1'; }
    };
    const size = new ResizeObserver(paint);
    size.observe(canvas);
    return () => size.disconnect();
  }, [still, world, from, to, accent]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stage = open(canvas);
    if (!stage) return;
    const root = canvas.closest<HTMLElement>('.site');
    let quality = 0.62, frame = 0, last = 0, time = 14, slow = 0;
    const mouse: [number, number] = [0, 0];
    const size = () => {
      canvas.width = Math.max(1, Math.round(Math.min(1500, canvas.offsetWidth) * quality));
      canvas.height = Math.max(1, Math.round(canvas.width * canvas.offsetHeight / Math.max(1, canvas.offsetWidth)));
    };
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      time += (dt / 1000) * live.current.speed;
      const want = (name: string) => Number(root?.style.getPropertyValue(name)) || 0;
      mouse[0] += (want('--sx') - mouse[0]) * 0.05;
      mouse[1] += (-want('--sy') - mouse[1]) * 0.05;
      if (!draw(stage, live.current, time, mouse, want('--beat'))) return;
      canvas.style.opacity = '1';
      // Thirty slow frames in a row: draw fewer pixels.
      slow = dt > 27 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 30 && quality > 0.2) { quality *= 0.75; slow = 0; size(); }
      frame = requestAnimationFrame(loop);
    };
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e?.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(loop); }
    });
    seen.observe(canvas);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); seen.disconnect(); };
  }, [still]);

  // Black until the first frame is drawn, so the gradient shows until then.
  return <canvas ref={ref} data-world={world} style={{ opacity: 0, transition: 'opacity 0.6s' }} />;
}
