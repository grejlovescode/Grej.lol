{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const small = () => innerWidth <= 820;
document.documentElement.classList.add('js');

/* ---------- details from config.js ---------- */
for (const e of document.querySelectorAll('[data-name]')) e.textContent = CONFIG.name;
document.title = CONFIG.name[0].toUpperCase() + CONFIG.name.slice(1) + ' portfolio';
$('yr').textContent = new Date().getFullYear();
$('word').textContent = CONFIG.wordmark;
const open = (a, url) => { a.href = url; if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; } };
for (const l of CONFIG.links.filter(l => l.text || l.url)) {
  const li = document.createElement('li'), a = document.createElement(l.url ? 'a' : 'div');
  if (l.url) open(a, l.url);
  for (const t of [l.label, l.text || l.url]) { const s = document.createElement('span'); s.textContent = t; a.append(s); }
  li.append(a); $('links').append(li);
}
if (CONFIG.projects.length) {
  $('work').hidden = $('navWork').hidden = false;
  for (const p of CONFIG.projects) {
    const a = document.createElement(p.url ? 'a' : 'div'), info = document.createElement('div'); if (p.url) open(a, p.url);
    for (const [tag, t, c] of [['span', p.kind, 'kind'], ['h3', p.title], ['p', p.text]]) { const e = document.createElement(tag); e.textContent = t || ''; if (c) e.className = c; info.append(e); }
    if (p.url) { const v = document.createElement('span'); v.className = 'pill'; v.textContent = 'Visit ' + new URL(p.url).hostname.replace(/^www\./, ''); info.append(v); }
    a.append(info);
    if (p.image) { const f = document.createElement('figure'), i = new Image(); i.src = p.image; i.alt = 'Screenshot of ' + p.title; i.loading = 'lazy'; f.append(i); a.append(f); }
    $('projects').append(a);
  }
}

/* ---------- fallback for browsers without WebGL: a halftone field of rippling rings (stage3d.js has the real thing) ---------- */
const mouse = { x: 0, y: 0, sx: 0, sy: 0, cx: -1e4, cy: -1e4 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; mouse.cx = e.clientX; mouse.cy = e.clientY; }, { passive: true });
document.addEventListener('pointerleave', () => { mouse.cx = mouse.cy = -1e4; });
// Ring radii, in units of s, outside in: ring 3, ring 2, ring 1, ring 0, the driver.
const RINGS = [1, .8, .62, .42, .18];
function Field(canvas, { dark = false }) {
  const ctx = canvas.getContext('2d');
  let seen = false; new IntersectionObserver(e => seen = e[0].isIntersecting).observe(canvas);
  // three brightness levels plus the highlighted ring, each filled as one path
  const col = dark ? ['#262a40', '#787f9a', '#e8ebf6', '#d3ff3d'] : ['rgba(255,255,255,.28)', 'rgba(213,220,255,.6)', '#ffffff', '#ffffff'];
  const paths = [0, 0, 0, 0];
  return { get seen() { return seen; }, draw(now, { c, s, hot = -1, dim = [], ball = null }) {
    const W = canvas.clientWidth, H = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const g = W < 820 ? 15 : 17, cx = c[0] * W, cy = c[1] * H, t = calm ? 0 : now * .0016;
    const box = canvas.getBoundingClientRect(), mx = mouse.cx - box.left, my = mouse.cy - box.top, reach = Math.max(110, s * .7);
    const hr = hot >= 0 ? RINGS[hot] : -9;
    for (let i = 0; i < 4; i++) paths[i] = new Path2D();
    const x0 = (cx % g) - g, y0 = (cy % g) - g;
    for (let y = y0; y < H + g; y += g) for (let x = x0; x < W + g; x += g) {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy) / s;
      const fall = (1 - d / 3.4) * (W < 820 ? 1 : clamp((x - W * .3) / (W * .28))); if (fall <= 0) continue;   // keep the text side clear
      let w = .5 + .5 * Math.sin(d * 15 - t * 3);          // ripples running outward
      w = w * w * fall;
      // the rings themselves are drawn as fixed bands the ripples pass through
      let band = -1;
      for (let k = 0; k < RINGS.length; k++) if (Math.abs(d - RINGS[k]) < .045) { band = k; break; }
      if (band >= 0) w = Math.max(w, dim.includes(band) ? .22 : .5);
      const mdx = x - mx, mdy = y - my, m = Math.exp(-(mdx * mdx + mdy * mdy) / (reach * reach));
      w = Math.min(1, w + m * .7);
      const r = g * .46 * w; if (r < .6) continue;
      const lvl = band >= 0 && band === hot ? 3 : w > .62 ? 2 : w > .3 ? 1 : 0;
      paths[lvl].moveTo(x + r, y); paths[lvl].arc(x, y, r, 0, 6.2832);
    }
    for (let i = 0; i < 4; i++) { ctx.fillStyle = col[i]; ctx.fill(paths[i]); }
    // core glow
    const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * .5);
    gl.addColorStop(0, dark ? 'rgba(43,70,255,.55)' : 'rgba(230,235,255,.55)'); gl.addColorStop(1, 'rgba(43,70,255,0)');
    ctx.fillStyle = gl; ctx.fillRect(cx - s * .5, cy - s * .5, s, s);
    if (ball) {   // the request, travelling inward
      const [bx, by, label] = ball, px = cx + bx * s, py = cy + by * s, r = 8;
      const bg = ctx.createRadialGradient(px, py, 0, px, py, r * 6); bg.addColorStop(0, 'rgba(211,255,61,.6)'); bg.addColorStop(1, 'rgba(43,70,255,0)');
      ctx.fillStyle = bg; ctx.fillRect(px - r * 6, py - r * 6, r * 12, r * 12);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
      ctx.font = '500 13px "Geist Mono",Consolas,monospace'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(label).width + 16; ctx.fillStyle = '#d3ff3d'; ctx.beginPath(); ctx.roundRect(px + r + 8, py - 12, tw, 24, 7); ctx.fill();
      ctx.fillStyle = '#07080f'; ctx.fillText(label, px + r + 16, py + 1);
    }
  } };
}
const S3 = window.STAGE3D;
const A = S3 ? S3.view($('gyroA'), { kind: 'gyro' }) : Field($('gyroA'), {});
const B = S3 ? S3.view($('gyroB'), { kind: 'shaft', tint: 1 }) : Field($('gyroB'), { dark: true });
const C = S3 ? S3.view($('gyroC'), { kind: 'logo' }) : Field($('gyroC'), {});

/* ---------- interface cards ---------- */
const sw = (t, on) => `<button class="sw" aria-pressed="${on}">${t}<i></i></button>`;
const sl = (t, v) => `<div class="sl"><div><span>${t}</span><span>${v}%</span></div><i style="--v:${v}%"></i></div>`;
const hexRows = ['48 8B 05 1C 00 00', '7F 45 4C 46 02 01', '64 00 00 00 23 00', '00 18 40 B9 08 01', 'C0 03 5F D6 1F 20', '00 00 80 3F 00 00', '67 72 65 6A 00 00', 'FF FF 00 00 10 27'];
// Real menus, recorded on YouTube. Thumbnails load from YouTube; the card still looks finished if they can't.
// The thumbnail is 16:9 and the card is portrait: show all of it, over a blurred copy that fills the card.
const vid = (id, title, line) => { const src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`; return ['c-vid', title, 'Dear ImGui', `<img class="bg" src="${src}" alt="" loading="lazy" onerror="this.remove()"><div class="thumb"><img src="${src}" alt="" loading="lazy" onerror="this.remove()"><i class="pi"></i></div><button class="play" data-yt="${id}" aria-label="Play ${title}: ${line}"></button><h3>${line}</h3><span class="watch">Watch the showcase</span>`]; };
const deck = [
  vid('HTfExwUBw7I', 'Hornet', 'An injector UI that feels alive'),
  ['c-hex', 'Memory viewer', 'Dear ImGui', `<div class="hexg">${hexRows.map((r, i) => `<span>${(i * 6).toString(16).padStart(4, '0').toUpperCase()}</span>` + r.split(' ').map((b, j) => i === 2 && j < 4 ? `<b>${b}</b>` : `<span>${b}</span>`).join('')).join('')}</div><h3>int32 = 100</h3>`],
  vid('z6Zhb8uZ87E', 'Sentence menu', 'A menu you can read'),
  ['c-web', 'Landing page', 'Web UI', `<h3>Pages with some weight to them</h3><span class="pill">Start</span>`],
  vid('AefRXtXSYuQ', 'Gravity', 'A space-themed loader'),
  ['c-node', 'Node editor', 'Dear ImGui', `<svg viewBox="0 0 284 270"><g fill="none" stroke="#d3ff3d" stroke-width="3"><path d="M106 46C160 46 120 130 172 130"/><path d="M106 206C160 206 120 152 172 152"/></g>${[[2, 14, 'Texture'], [2, 174, 'Noise'], [172, 104, 'Blend']].map(([x, y, t]) => `<rect x="${x}" y="${y}" width="104" height="66" rx="13" fill="#2b2826"/><text x="${x + 14}" y="${y + 26}">${t}</text><rect x="${x + 14}" y="${y + 40}" width="56" height="8" rx="4" fill="#57524e"/>`).join('')}<g fill="#fff"><circle cx="106" cy="46" r="6"/><circle cx="106" cy="206" r="6"/><circle cx="172" cy="130" r="6"/><circle cx="172" cy="152" r="6"/></g></svg><h3>Wire it up</h3>`],
];
$('cards').innerHTML = deck.map(([c, n, k, h]) => `<article class="card ${c}"><div class="hd"><span>${n}</span><span>${k}</span></div>${h}</article>`).join('');
$('mq').innerHTML = 'Dear ImGui <b>+</b> web UI <b>+</b> '.repeat(4);
const cards = [...$('cards').children], stage = $('stage');
let spin = 0, vel = 0, rest = 0, drag = null, moved = 0, stageSeen = false, lastY = scrollY, mq = 0;
const sIO = new IntersectionObserver(e => stageSeen = e[0].isIntersecting); sIO.observe(stage);
stage.addEventListener('pointerdown', e => { drag = e.clientX; moved = 0; });
addEventListener('pointermove', e => { if (drag === null) return; const d = e.clientX - drag; drag = e.clientX; moved += Math.abs(d); if (moved > 5) stage.classList.add('drag'); spin += d * .22; vel = d * .22; });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { drag = null; stage.classList.remove('drag'); });
const dlg = $('player');
stage.addEventListener('click', e => { const v = e.target.closest('[data-yt]'); if (v && moved < 6) play(v.dataset.yt, v.getAttribute('aria-label').replace(/^Play /, '')); });
function play(id, title) {
  $('pTitle').textContent = title; $('pLink').href = 'https://www.youtube.com/watch?v=' + id;
  const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`; f.title = title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; $('pFrame').replaceChildren(f); dlg.showModal();
}
dlg.addEventListener('close', () => $('pFrame').replaceChildren());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
stage.addEventListener('click', e => { const b = e.target.closest('.sw'); if (b && moved < 6) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
stage.addEventListener('focusin', e => { const i = cards.indexOf(e.target.closest('.card')); if (i >= 0 && e.target.matches(':focus-visible')) { spin = -i * 60; vel = 0; } });
function carousel(dt) {
  const r = small() ? 300 : Math.min(430, innerWidth * .34), busy = stage.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  const dy = scrollY - lastY; lastY = scrollY;
  if (drag === null) {
    vel *= .95; spin += vel;
    // settle with a card facing the front, wait, then turn to the next one
    const home = Math.round(spin / 60) * 60; if (Math.abs(vel) < 1.2) spin += (home - spin) * (calm ? 1 : 1 - Math.exp(-dt * .006));
    rest = busy || Math.abs(vel) > .2 || stage.matches(':hover') ? 0 : rest + dt; if (!calm && rest > 3200) { rest = 0; vel = -3.05; }
  }
  cards.forEach((c, i) => {
    const a = i * 60 + spin, n = ((a + 180) % 360 + 360) % 360 - 180;
    c.style.transform = `translateZ(${-r * .82}px) rotateX(-4deg) rotateY(${a}deg) translateZ(${r}px)`;
    c.style.visibility = Math.abs(n) > 94 ? 'hidden' : ''; c.style.setProperty('--dim', clamp(Math.abs(n) / 110) * .75); c.style.pointerEvents = Math.abs(n) > 50 ? 'none' : '';
  });
  const m = $('mq'), half = m.scrollWidth / 4; if (!calm) mq = (mq + dt * .05 + dy * .6) % half;
  m.style.transform = `translateX(${-((mq % half) + half) % half}px)`;
}

/* ---------- android: one health bar through four layers ---------- */
const game = `<img class="shot" src="shots/blood-strike.webp" alt="" draggable="false"><svg class="hud" viewBox="0 0 600 294" preserveAspectRatio="xMinYMin meet"><g font-family="Host Grotesk,sans-serif" font-weight="600" fill="#fff">
 <rect x="22" y="20" width="176" height="20" rx="10" fill="#0009"/><rect x="25" y="23" width="170" height="14" rx="7" fill="#ff3a12"/><rect x="28" y="24.5" width="164" height="4.5" rx="2.25" fill="#fff" opacity=".3"/>
 <g stroke="#0005" stroke-width="1.5"><path d="M67.5 23v14M110 23v14M152.5 23v14"/></g>
 <text x="208" y="37" font-size="19" stroke="#0007" stroke-width="3" paint-order="stroke">100</text></g></svg>`;
const L = [
  [game, '', 'It starts as a red bar on screen', 'You take a hit and the number drops. Something in the app made that decision, so I start on the surface and dig.'],
  [`<div class="in two"><span class="t">GameActivity.smali</span><div>.method <em>onHit</em>(I)V
  .locals 2

  iget-wide v0, p0,
    LGame;->player:J

  <b>invoke-static {v0,v1,p1},</b>
  <b>  takeDamage(JI)Z</b></div><div>  move-result v0
  if-eqz v0, :alive
  invoke-virtual {p0},
    gameOver()V

  :alive
  return-void
.end method</div></div>`, 'classes.dex', 'The Java side only passes it on', 'The bytecode is easy to read, but it hands the real work to a native library. So I follow the call.'],
  [`<div class="in two"><span class="t">libgame.so, ARM64</span><div><em>Player::takeDamage:</em>

<b>ldr  w8, [x0, #0x18]</b>
subs w8, w8, w1
csel w8, w8, wzr, gt
str  w8, [x0, #0x18]
cmp  w8, #0
cset w0, eq
ret</div><div><em>// what it means</em>

int hp = health - amount;
health = hp > 0 ? hp : 0;
return health == 0;</div></div>`, 'libgame.so', 'Seven instructions do the work', 'Load health, subtract the hit, stop at zero, store it, report whether you died. Offset 0x18 is the field I was looking for.'],
  [`<div class="in two"><span class="t">Player object in memory</span><div><em>+00</em>  10 4C 7A 00 72 00
<em>+06</em>  00 00 00 00 80 3F
<em>+0C</em>  00 00 00 00 00 00
<em>+12</em>  80 3F 00 00 00 00
<em>+18</em>  <b>64 00 00 00</b> 64 00
<em>+1E</em>  00 00 03 00 00 00
<em>+24</em>  1E 00 00 00 00 00</div><div><em>health @ +0x18</em>

int32, little endian
64 00 00 00

<em>0x00000064 = 100</em></div></div>`, 'player + 0x18', 'Four bytes, and that is your life', 'The red bar was an integer all along. Tracing it all the way down is the part I enjoy most.'],
];
$('layers').innerHTML = L.map(l => `<div class="layer">${l[0]}</div>`).join('');
// under the surface the game itself is only text: an ASCII copy of the screenshot fades in as the stack opens
const phoneEl = $('layers').firstElementChild, shotImg = phoneEl.querySelector('.shot'), shotAscii = document.createElement('div'); shotAscii.className = 'ascii'; shotImg.after(shotAscii);
const convert = () => (document.fonts?.ready || Promise.resolve()).then(() => { const w = phoneEl.offsetWidth, c = window.ASCII?.picture(shotImg, w, phoneEl.offsetHeight, w / 120); if (c) shotAscii.replaceChildren(c); });
shotImg.complete ? convert() : shotImg.addEventListener('load', convert, { once: true });
const say = (el, list) => { $(el).innerHTML = list.map(([c, h, p]) => `<div>${c ? `<code>${c}</code><br>` : ''}<h2>${h}</h2><p>${p}</p></div>`).join(''); return [...$(el).children]; };
const aw = say('aWords', L.map(l => l.slice(1))), layers = [...$('layers').children];
const kw = say('kWords', [
  ['Ring 3', 'Every app starts out here', 'It cannot touch hardware or kernel memory. All it can do is ask, by handing a driver a control code and two buffers.'],
  ['syscall', 'One instruction crosses over', 'Windows leaves rings 2 and 1 empty, so the CPU goes straight to the middle. From here on, nothing the app sent can be trusted.'],
  ['Ring 0', 'The kernel wraps the request', 'The I/O manager packs it into an IRP and passes it to whichever driver owns the device.'],
  ['DispatchDeviceControl', 'This is the part I research', 'Is the length checked? Who was allowed to open the device? One missing check here can put the whole machine at risk, so I learn how to spot it and how to write it properly.'],
]);
function speak(els, f) {
  els.forEach((e, i) => { const d = f - i, o = clamp(1.9 - Math.abs(d) * 3.4); e.style.opacity = o; e.style.visibility = o > 0 ? 'visible' : 'hidden'; e.style.transform = calm ? '' : `translateY(${-d * 90}px)`; });
}
/* scroll position of a pinned section, 0..1, smoothed */
const damp = {};
function prog(id, dt) { const r = $(id).getBoundingClientRect(), t = clamp(-r.top / (r.height - innerHeight)); damp[id] = damp[id] === undefined || calm ? t : mix(damp[id], t, 1 - Math.exp(-dt * .009)); return damp[id]; }
const plateau = (x, n) => { const i = Math.min(Math.floor(x), n - 1); return i + ease(clamp((x - i - .3) / .4)); };   // rest on each step, then move
function phone(dt, now) {
  const p = prog('android', dt), open = ease(clamp(p / .14)), f = plateau(clamp((p - .16) / .8) * 3, 3), m = small(), h = layers[0].offsetHeight;
  speak(aw, f);
  const front = Math.round(f), sway = calm ? 0 : Math.sin(now * .0006) * 1.5;
  layers.forEach((e, i) => {
    const k = ease(open * clamp(1 - Math.abs(f - i) * 1.15));
    const x = mix((m ? 0 : h * -.3) * open, 0, k), y = mix(((i - 1.5) * h * .17 + h * .02) * open, 0, k);
    const ax = mix(54 * open, mouse.sy * -5, k), az = mix(-36 * open + sway, sway, k), ay = k * (mouse.sx * 9 - 7);
    e.style.transform = `perspective(1600px) translate3d(${x}px,${y}px,0) rotateX(${ax}deg) rotateY(${ay}deg) rotateZ(${az}deg) scale(${mix(mix(1, .74, open), 1, k)})`;
    e.style.setProperty('--d', (1 - k) * open); if (!i) shotAscii.style.opacity = (1 - k) * open;
    e.style.zIndex = i === front ? 20 : 10 - i;
    e.style.opacity = open < .02 && i ? 0 : 1; e.style.filter = `brightness(${mix(mix(1, .78, open), 1, k)})`;
  });
}

/* ---------- kernel: the request travels inward as you scroll ---------- */
// The request starts outside ring 3 and moves in, ring by ring, to the driver at the centre.
function ring0(dt, now) {
  const p = prog('kernel', dt), f = plateau(clamp((p - .04) / .9) * 3, 3), m = small(), t = calm ? 4 : now * .001;
  speak(kw, f);
  const W = innerWidth, H = innerHeight;
  const R = f < 1 ? 1.12 : f < 2 ? mix(1.12, RINGS[3], ease(f - 1)) : mix(RINGS[3], RINGS[4] * .5, ease(f - 2)), a = (calm ? 0 : t * .4) + f * 1.7 - 1.2;
  const hot = f < .5 ? 0 : f < 1.5 ? -1 : f < 2.5 ? 3 : 4;
  B?.draw(now, { ...(S3 ? { c: m ? [.5, .3] : [.7, .5 - f * .02], s: (m ? Math.min(W * .38, H * .2) : Math.min(W * .22, H * .36)) * (1 + f * .05) } : { c: m ? [.5, .33] : [.7, .5], s: m ? Math.min(W * .4, H * .24) : Math.min(W * .24, H * .4) }),
    f, mx: mouse.sx, my: mouse.sy, split: mix(1.15, -.15, clamp((f - .5) / 1.4)), slope: -.12, label: f < 1.5 ? 'IOCTL' : 'IRP',   // solid metal in user mode, raw text by ring 0
    hot, dim: [1, 2],
    ball: f > .15 ? [Math.cos(a) * R, Math.sin(a) * R, f < 1.5 ? 'IOCTL' : 'IRP'] : null });
}

/* ---------- loop ---------- */
if (window.ASCII) ASCII.wordmark($('word'));
else {
const fit = () => { const w = $('word'), b = w.parentElement; w.style.fontSize = '100px'; w.style.fontSize = 100 * (b.clientWidth - parseFloat(getComputedStyle(b).paddingLeft) * 2) / w.offsetWidth * 1.02 + 'px'; };
fit(); document.fonts?.ready.then(fit); addEventListener('resize', fit);
}
const near = id => { const r = $(id).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
const navs = [...document.querySelectorAll('.nav nav a')]; let last = 0;
function frame(now) {
  const raw = last ? now - last : 16, dt = Math.min(raw, 60); last = now;
  mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
  const t = calm ? 4 : now * .001, W = innerWidth, H = innerHeight, m = small();
  if (A?.seen) {
    const out = clamp(scrollY / H), in0 = calm ? 1 : 1 - Math.pow(1 - clamp(now / 2200), 4);
    A.draw(now, { c: m ? [.55, .555 - out * .1] : [.7, .52 - out * .14], s: (m ? Math.min(W * .4, H * .165) : Math.min(W * .27, H * .43)) * mix(.6, 1, in0) * (1 + out * .25),
      mx: mouse.sx, my: mouse.sy, split: mix(1.1, .54 + mouse.sy * .12, in0) - out * .7, slope: -.18 });
  }
  if (C?.seen) C.draw(now, { c: m ? [.6, .2] : [.78, .45], s: m ? Math.min(W * .3, H * .125) : Math.min(W * .19, H * .33), mx: mouse.sx, my: mouse.sy, split: (m ? .23 : .5) + (m ? 0 : mouse.sy * .15) + (m ? .3 : 1) * Math.sin(t * .4) * .08, slope: .3 });
  if (stageSeen) carousel(dt); else lastY = scrollY;
  if (near('android')) phone(dt, now);
  if (near('kernel')) ring0(dt, now);
  for (const a of navs) { const r = document.querySelector(a.hash).getBoundingClientRect(); a.classList.toggle('on', r.top < H * .5 && r.bottom > H * .5); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
