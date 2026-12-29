/** Clears a canvas that fills its box, sharp on any screen, and hands back its pen and size in CSS pixels. */
export function blank(canvas: HTMLCanvasElement) {
  const width = canvas.clientWidth, height = canvas.clientHeight, sharp = Math.min(devicePixelRatio, 2);
  canvas.width = width * sharp; // setting the size also clears it
  canvas.height = height * sharp;
  const pen = canvas.getContext('2d')!;
  pen.scale(sharp, sharp);
  return { pen, width, height };
}
export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
/** How far `v` is on its way from `from` to `to`, 0 to 1. */
export const between = (v: number, from: number, to: number) => clamp((v - from) / (to - from));
