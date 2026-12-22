// ASCII helpers in plain canvas 2D: pictures turned into text, and the footer wordmark.
{
const MONO = '"Geist Mono",Consolas,monospace', RAMP = ' .:-=+*o#%@';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* a picture as coloured text. Returns a canvas, or null if the browser won't let us read the pixels (file://) */
function picture(img, W, H, cw = 7) {
  const ch = cw * 1.6, cols = Math.ceil(W / cw), rows = Math.ceil(H / ch), s = document.createElement('canvas'); s.width = cols; s.height = rows;
  const sx = s.getContext('2d', { willReadFrequently: true }), iw = img.naturalWidth || W, ih = img.naturalHeight || H, k = Math.max(W / iw, H / ih);
  sx.imageSmoothingQuality = 'high'; sx.drawImage(img, (cols - iw * k / cw) / 2, (rows - ih * k / ch) / 2, iw * k / cw, ih * k / ch);
  let d; try { d = sx.getImageData(0, 0, cols, rows).data; } catch { return null; }
  const dpr = Math.min(devicePixelRatio || 1, 2), c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr;
  const x = c.getContext('2d'); x.scale(dpr, dpr); x.fillStyle = '#07080f'; x.fillRect(0, 0, W, H); x.font = `500 ${ch * .95}px ${MONO}`; x.textBaseline = 'middle'; x.textAlign = 'center';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = (j * cols + i) * 4, r = d[p], g = d[p + 1], b = d[p + 2], l = Math.pow((r * .3 + g * .59 + b * .11) / 255, .6), q = RAMP[Math.min(RAMP.length - 1, l * RAMP.length | 0)];
    if (q === ' ') continue;
    x.fillStyle = `rgb(${[r, g, b].map(v => Math.min(255, v * 1.4 + 30 | 0))})`; x.fillText(q, (i + .5) * cw, (j + .5) * ch);
  }
  return c;
}

/* extruded lettering made of characters. words share one grid, so one can turn into the next cell by cell */
const FONT = '600 100px "Host Grotesk",system-ui,sans-serif', FACE = '08#%@8&$';
function letters(cv, words, { face, side, fit }) {
  const x = cv.getContext('2d'), SIDE = innerWidth < 820 ? '/=:.' : '//=:-.', DEPTH = SIDE.length, set = FACE + SIDE;
  let cols = 0, rows, cw, ch, masks, sheet, dpr;
  function build() {
    const m = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), type = () => { m.font = FONT; m.letterSpacing = '5px'; }; type();
    const size = words.map(w => m.measureText(w)), wide = size.map(b => b.actualBoundingBoxLeft + b.actualBoundingBoxRight), high = size.map(b => b.actualBoundingBoxAscent + b.actualBoundingBoxDescent);
    const box = fit(wide, high); if (!box) return; const { W, H } = box; cw = box.cw; ch = cw * 1.6; dpr = Math.min(devicePixelRatio || 1, 2); cols = Math.floor(W / cw); rows = Math.ceil(H / ch);
    m.canvas.width = cols; m.canvas.height = rows;
    masks = words.map((w, n) => {
      const padX = DEPTH * cw, padY = DEPTH * .55 * ch, k = Math.min((W - padX * 2) / wide[n], (H - padY * 2) / high[n]);
      m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, cols, rows); m.setTransform(k / cw, 0, 0, k / ch, 0, 0); type();
      m.fillText(w, (W / k - wide[n]) / 2 + size[n].actualBoundingBoxLeft, (H / k - high[n]) / 2 + size[n].actualBoundingBoxAscent);
      const d = m.getImageData(0, 0, cols, rows).data, a = new Uint8Array(cols * rows); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 110; return a;
    });
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    // glyph sheet, so a frame is image copies and not thousands of text calls
    const gw = Math.ceil(cw * dpr), gh = Math.ceil(ch * dpr); sheet = document.createElement('canvas'); sheet.width = gw * set.length; sheet.height = gh; sheet.gw = gw; sheet.gh = gh;
    const s = sheet.getContext('2d'); s.font = `500 ${ch * dpr * 1.02}px ${MONO}`; s.textAlign = 'center'; s.textBaseline = 'middle';
    [...set].forEach((c, i) => { s.fillStyle = i < FACE.length ? face : side; s.fillText(c, (i + .5) * gw, gh / 2); });
  }
  function paint(now, lx, ly, f = 0) {
    if (!cols) return; x.clearRect(0, 0, cv.width, cv.height); const { gw, gh } = sheet, step = now / 160 | 0, a = Math.min(masks.length - 1, Math.floor(f)), b = Math.min(masks.length - 1, a + 1), t = (f - a) * 997;
    const inside = (i, j) => i >= 0 && j >= 0 && i < cols && j < rows && masks[t > (i * 5273 + j * 3571) % 997 ? b : a][j * cols + i];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let g = -1;
      if (inside(i, j)) { const n = (i * 7349 + j * 9151) % 997; g = (n + Math.floor((step + n) / 23)) % FACE.length; }
      else for (let k = 1; k <= DEPTH; k++) if (inside(Math.round(i - lx * k), Math.round(j - ly * k))) { g = FACE.length + k - 1; break; }
      if (g >= 0) x.drawImage(sheet, g * gw, 0, gw, gh, Math.round(i * cw * dpr), Math.round(j * ch * dpr), gw, gh);
    }
  }
  return { build, paint };
}

/* the footer wordmark; its depth leans away from the pointer */
function wordmark(el) {
  const text = el.textContent, cv = document.createElement('canvas'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', text); el.replaceChildren(cv); el.classList.add('ascii');
  let seen = false, lx = .7, ly = .55, tx = .7, ty = .55, then = 0;
  const art = letters(cv, [text], { face: '#07080f', side: '#2b46ff', fit([w], [h]) { const W = el.clientWidth, cw = Math.max(3, W / 220), d = innerWidth < 820 ? 4 : 6; return W && { W, cw, H: (W - d * 2 * cw) / w * h + d * 1.1 * cw * 1.6 }; } });
  const build = () => { art.build(); art.paint(0, lx, ly); };
  build(); document.fonts?.ready.then(build);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(build, 120); });
  if (calm) return;
  const lim = (v, m) => Math.max(-m, Math.min(m, v));
  addEventListener('pointermove', e => { if (!seen) return; const r = el.getBoundingClientRect(); tx = lim((r.left + r.width / 2 - e.clientX) / r.width * 2, 1); ty = lim((r.top + r.height / 2 - e.clientY) / r.height, .55); }, { passive: true });
  new IntersectionObserver(e => { const was = seen; seen = e[0].isIntersecting; if (seen && !was) requestAnimationFrame(tick); }).observe(el);
  function tick(now) { if (!seen) return; if (now - then > 40) { then = now; lx += (tx - lx) * .16; ly += (ty - ly) * .16; art.paint(now, lx, ly); } requestAnimationFrame(tick); }
}

/* big words for the kernel section. draw(now, f, mx, my): f moves through the words as the page scrolls */
function sequence(cv, words) {
  let then = -99, key = '';
  const art = letters(cv, words, { face: '#d3ff3d', side: '#5b73ff', fit() { const p = cv.parentElement, W = p.clientWidth, m = W < 820; return W && { W, H: p.clientHeight * (m ? .5 : .58), cw: m ? W / 92 : W / 170 }; } });
  const build = () => { art.build(); key = ''; }; build(); document.fonts?.ready.then(build);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(build, 120); });
  return { draw(now, f, mx, my) { if (calm) { if (key === f.toFixed(2)) return; key = f.toFixed(2); mx = my = 0; } else if (now - then < 33) return; then = now; art.paint(calm ? 0 : now, .5 - mx * .5, .5 - my * .45, f); } };
}
window.ASCII = { picture, wordmark, sequence };
}
