// Extra motion, in the spirit of the React Bits Pro catalog, written from scratch in plain JS.
// Cipher Reveal (headings), Smooth Cursor with labels, Pixel Reveal (project shots),
// Elastic Lettering (footer wordmark) and magnetic buttons. All of it is skipped under reduced motion.
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const GLYPHS = '01<>/\\[]{}#$%&*+=?!ABCDEF0123456789';
const pick = () => GLYPHS[Math.random() * GLYPHS.length | 0];
const ptr = { x: -999, y: -999 };
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });

if (!calm) {
  /* ---------- Cipher Reveal: headings decode from hex noise when they scroll in ---------- */
  // Each letter keeps its real glyph for layout (made transparent) and draws the noise on top,
  // so the line never reflows while it decodes. Screen readers get the plain text.
  const split = h => {
    const text = h.textContent; h.setAttribute('aria-label', text); h.classList.add('dc');
    const chars = [];
    h.replaceChildren(...text.split(/(\s+)/).map(w => {
      if (/^\s+$/.test(w) || !w) return document.createTextNode(w);
      const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true');
      for (const c of w) { const i = document.createElement('i'); i.textContent = c; s.append(i); chars.push(i); }
      return s;
    }));
    return chars;
  };
  const decode = chars => {
    const start = performance.now(), n = chars.length;
    chars.forEach(c => c.dataset.g = pick());
    const tick = now => {
      const t = now - start; let busy = false;
      chars.forEach((c, i) => {
        const at = 180 + i * (700 / n) + Math.random() * 60;   // left to right, about a second overall
        if (t >= at) { if (c.dataset.g !== undefined) delete c.dataset.g; }
        else { busy = true; if (Math.random() < .35) c.dataset.g = pick(); }
      });
      if (busy) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target); decode(e.target._chars);
  }), { threshold: .6 });
  for (const h of document.querySelectorAll('.top h2, .work > h2, .contact h2')) { h._chars = split(h); h._chars.forEach(c => c.dataset.g = pick()); io.observe(h); }

  /* ---------- Pixel Reveal: project screenshots resolve block by block ---------- */
  for (const fig of document.querySelectorAll('#projects figure')) {
    const img = fig.querySelector('img'), shot = document.createElement('div'), cv = document.createElement('canvas');
    shot.className = 'shot'; cv.setAttribute('aria-hidden', 'true'); fig.replaceChildren(shot); shot.append(img, cv);
    const ctx = cv.getContext('2d');
    const run = () => {
      const W = shot.clientWidth, H = shot.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), size = Math.max(18, W / 26);
      cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
      const cols = Math.ceil(W / size), rows = Math.ceil(H / size), cells = [];
      // a diagonal sweep with noise, so it reads as a wipe and not static
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ x, y, at: (x / cols * .55 + y / rows * .25 + Math.random() * .35) * 1100 });
      const t0 = performance.now();
      const draw = now => {
        const t = now - t0; ctx.clearRect(0, 0, W, H); let left = 0;
        for (const c of cells) {
          const k = (t - c.at) / 160;   // 0..1: ink -> red flash -> gone
          if (k >= 1) continue; left++;
          ctx.fillStyle = k < 0 ? '#0b0a09' : `rgba(255,58,18,${1 - k})`;
          ctx.fillRect(c.x * size, c.y * size, size + .5, size + .5);
        }
        if (left) requestAnimationFrame(draw); else cv.remove();
      };
      requestAnimationFrame(draw);
    };
    const pio = new IntersectionObserver(es => { if (es[0].isIntersecting) { pio.disconnect(); (img.complete ? run() : img.addEventListener('load', run, { once: true })); } }, { threshold: .35 });
    pio.observe(shot);
  }
}

if (!calm && fine) {
  /* ---------- Smooth Cursor: a dot plus a lagging ring that labels what you can do ---------- */
  const cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<i class="ring"><b></b></i><i class="dot"></i>';
  document.body.append(cur); document.documentElement.classList.add('cur-on');
  const ring = cur.firstElementChild, label = ring.firstElementChild, dot = cur.lastElementChild;
  cur._n = 0; const r = { x: ptr.x, y: ptr.y }; let shown = false, mode = '';
  addEventListener('pointerdown', () => cur.classList.add('press'));
  addEventListener('pointerup', () => cur.classList.remove('press'));
  document.addEventListener('pointerleave', () => { cur.classList.remove('show'); shown = false; });
  const moveCur = () => {
    if (ptr.x > -999) {
      if (!shown) { r.x = ptr.x; r.y = ptr.y; shown = true; cur.classList.add('show'); }
      r.x += (ptr.x - r.x) * .2; r.y += (ptr.y - r.y) * .2;
      dot.style.transform = `translate(${ptr.x}px,${ptr.y}px)`;
      ring.style.transform = `translate(${r.x}px,${r.y}px)`;
      const el = (ptr.x !== cur._x || ptr.y !== cur._y || !(cur._n++ % 10)) ? (cur._x = ptr.x, cur._y = ptr.y, cur._el = document.elementFromPoint(ptr.x, ptr.y)) : cur._el;
      const m = !el ? '' : el.closest('.play') ? 'Play' : el.closest('#stage') && !el.closest('.sw') ? 'Drag' : el.closest('a,button,.sw') ? 'link' : '';
      if (m !== mode) { mode = m; cur.dataset.m = m; label.textContent = m === 'link' ? '' : m; }
      cur.classList.toggle('lite', !!el?.closest('.panel,.android,.kernel,.nav,#projects>*,.card:not(.c-pick):not(.c-web)'));
    }
    requestAnimationFrame(moveCur);
  };
  requestAnimationFrame(moveCur);

  /* ---------- Magnetic buttons ---------- */
  const mags = [...document.querySelectorAll('.pill.big, .nav .pill')];
  const pull = () => {
    for (const b of mags) {
      const q = b.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2, dx = ptr.x - cx, dy = ptr.y - cy;
      const inside = Math.abs(dx) < q.width / 2 + 30 && Math.abs(dy) < q.height / 2 + 30;
      b.style.translate = inside ? `${dx * .22}px ${dy * .3}px` : '';
    }
  };
  addEventListener('pointermove', pull, { passive: true });
}

if (!calm) {
  /* ---------- Elastic Lettering: the footer wordmark bulges toward the pointer ---------- */
  const word = document.getElementById('word'), text = word.textContent;
  word.setAttribute('aria-label', text);
  word.replaceChildren(...[...text].map(c => { const s = document.createElement('span'); s.textContent = c; s.setAttribute('aria-hidden', 'true'); return s; }));
  const ls = [...word.children].map(el => ({ el, y: 0, v: 0, s: 1, sv: 0, mid: 0 }));
  const measure = () => ls.forEach(l => l.mid = l.el.offsetLeft + l.el.offsetWidth / 2);   // layout read once, not per frame
  measure(); addEventListener('resize', () => setTimeout(measure, 50)); document.fonts?.ready.then(() => setTimeout(measure, 50));
  let near = false; new IntersectionObserver(e => near = e[0].isIntersecting).observe(word);
  let last = 0;
  const spring = now => {
    const dt = Math.min(now - (last || now), 40) / 16; last = now;
    if (near) {
      const fs = parseFloat(word.style.fontSize) || 200, box = word.getBoundingClientRect(), cy = box.top + box.height / 2;
      const fy = clamp(1 - Math.abs(ptr.y - cy) / (fs * 1.2));
      for (const l of ls) {
        const dx = ptr.x - (box.left + l.mid), f = fy && Math.exp(-(dx * dx) / (fs * fs * .5)) * fy;
        const ty = -f * fs * .12, ts = 1 + f * .18;
        l.v += ((ty - l.y) * .12 - l.v * .28) * dt; l.y += l.v * dt;      // under-damped: it wobbles back
        l.sv += ((ts - l.s) * .12 - l.sv * .28) * dt; l.s += l.sv * dt;
        const tf = `translateY(${l.y.toFixed(1)}px) scaleY(${l.s.toFixed(3)})`, c = f > .55 ? 'var(--red)' : '';
        if (l.tf !== tf) { l.el.style.transform = l.tf = tf; } if (l.c !== c) { l.el.style.color = l.c = c; }
      }
    }
    requestAnimationFrame(spring);
  };
  requestAnimationFrame(spring);
}
}
