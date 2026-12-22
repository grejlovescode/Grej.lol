// Extra motion, in the spirit of the React Bits Pro catalog, written from scratch in plain JS.
// Cipher Reveal (headings), Smooth Cursor with labels, ASCII Reveal (project shots)
// and magnetic buttons. All of it is skipped under reduced motion.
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

  /* ---------- ASCII Reveal: screenshots arrive as text and resolve into the picture ---------- */
  // Afterwards the text stays available as a lens under the pointer, and the shot tilts in 3D.
  for (const fig of document.querySelectorAll('#projects figure')) {
    const img = fig.querySelector('img'), shot = document.createElement('div'), cv = document.createElement('canvas');
    shot.className = 'shot'; cv.setAttribute('aria-hidden', 'true'); fig.replaceChildren(shot); shot.append(img, cv);
    const ctx = cv.getContext('2d');
    const run = () => {
      const W = shot.clientWidth, H = shot.clientHeight, art = window.ASCII?.picture(img, W, H, Math.max(5, W / 130));
      if (!art) return cv.remove();
      cv.width = art.width; cv.height = art.height;
      const cols = 26, size = art.width / cols, rows = Math.ceil(art.height / size); let left = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) left.push([x * size, y * size, 350 + (x / cols * .55 + y / rows * .25 + Math.random() * .35) * 1200]);
      ctx.drawImage(art, 0, 0); const t0 = performance.now();
      const draw = now => {
        left = left.filter(([x, y, at]) => { if (now - t0 < at) return true; ctx.clearRect(x | 0, y | 0, Math.ceil(size) + 1, Math.ceil(size) + 1); return false; });
        if (left.length) return requestAnimationFrame(draw);
        shot.classList.add('lens'); ctx.drawImage(art, 0, 0);
      };
      requestAnimationFrame(draw);
    };
    const pio = new IntersectionObserver(es => { if (es[0].isIntersecting) { pio.disconnect(); (img.complete ? run() : img.addEventListener('load', run, { once: true })); } }, { threshold: .35 });
    pio.observe(shot);
    if (fine) {
      fig.addEventListener('pointermove', e => {
        const r = fig.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        shot.style.setProperty('--mx', x * 100 + '%'); shot.style.setProperty('--my', y * 100 + '%');
        shot.style.transform = `rotateY(${(x - .5) * 16}deg) rotateX(${(.5 - y) * 12}deg) translateZ(24px)`;
      });
      fig.addEventListener('pointerleave', () => shot.style.transform = '');
    }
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

}
