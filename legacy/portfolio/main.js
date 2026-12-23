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
/* ---------- projects: a list beside one preview. On a phone each row opens in place ---------- */
if (CONFIG.projects.length) {
  $('work').hidden = $('navWork').hidden = false;
  const box = $('projects'), items = [], make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const pick = n => items.forEach(([b, d], i) => { b.setAttribute('aria-expanded', i === n); d.classList.toggle('on', i === n); });
  CONFIG.projects.forEach((p, n) => {
    const b = make('button', 'pick'), d = make('div', 'view'), info = make('div', 'info'); b.type = 'button'; d.id = 'project' + n; b.setAttribute('aria-controls', d.id); b.style.gridRow = n + 1; d.style.gridRow = `1 / span ${CONFIG.projects.length}`;
    b.append(make('span', 'name', p.title), make('span', 'kind', p.kind));
    if (p.image) { const f = make('figure'), i = new Image(); i.src = p.image; i.alt = 'Screenshot of ' + p.title; f.append(i); d.append(f); }
    info.append(make('p', '', p.text)); if (p.url) { const a = make('a', 'btn', /github\.com/.test(p.url) ? 'View on GitHub' : 'Visit ' + new URL(p.url).hostname.replace(/^www\./, '')); open(a, p.url); info.append(a); }
    d.append(info); box.append(b, d); items.push([b, d]);
    b.onclick = () => { const y = b.getBoundingClientRect().top; pick(n); scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' }); };   // keep the row under the thumb
  });
  pick(0);
} else { $('heroWork').href = '#interfaces'; }

/* ---------- pointer, and the character in the hero ---------- */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
const figure = (id, src, look) => { const v = window.HERO?.view($(id), src, look); if (!v) { const i = new Image(); i.src = src; i.alt = ''; i.id = id; $(id).replaceWith(i); } return v; };
const edge = [.94, .37, .54], deep = [.4, .1, .2], hero = figure('girl', CHARACTERS.hero, { edge, deep }), guide = figure('girl2', CHARACTERS.contact, { edge, deep, text: [.05, .04, .045], dark: 1 });

/* ---------- recorded menus ---------- */
// Real menus, recorded on YouTube. Thumbnails load from YouTube; the card still looks finished if they can't.
const grid = $('tiles');
grid.innerHTML = [['HTfExwUBw7I', 'Hornet', 'An injector UI that feels alive'], ['z6Zhb8uZ87E', 'Sentence menu', 'A menu you can read'], ['AefRXtXSYuQ', 'Gravity', 'A space-themed loader']].map(([id, title, line]) =>
  `<article class="tile"><div class="thumb"><img src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><i class="pi"></i></div><h3>${title}</h3><p>${line}</p><button class="play" data-yt="${id}" aria-label="Play ${title}: ${line}"></button></article>`).join('');
const dlg = $('player');
grid.addEventListener('click', e => { const v = e.target.closest('[data-yt]'); if (v) play(v.dataset.yt, v.getAttribute('aria-label').replace(/^Play /, '')); });
function play(id, title) {
  $('pTitle').textContent = title; $('pLink').href = 'https://www.youtube.com/watch?v=' + id;
  const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`; f.title = title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; $('pFrame').replaceChildren(f); dlg.showModal();
}
dlg.addEventListener('close', () => $('pFrame').replaceChildren());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ---------- android: one value, seen at four depths. The button really changes all of them ---------- */
$('trace').innerHTML = [
  [`<img src="shots/blood-strike.webp" alt=""><div class="hp"><i><b></b></i><span data-hp></span></div>`, 'On screen', 'A red bar. Something in the app decided how long it is.'],
  [`<pre>.method <em>onHit</em>(I)V
  <b>invoke-static</b>
  <b>  {v0, v1, p1},</b>
  <b>  takeDamage(JI)Z</b>
  move-result v0
  if-eqz v0, :alive</pre>`, 'classes.dex', 'The Java side only passes the hit on to a native library.'],
  [`<pre><em>takeDamage:</em>
ldr  w8, [x0, <b>#0x18</b>]
subs w8, w8, w1
csel w8, w8, wzr, gt
str  w8, [x0, <b>#0x18</b>]
<em>// w8 = <span data-hp></span></em></pre>`, 'libgame.so', 'Load health, subtract the hit, stop at zero, store it at 0x18.'],
  [`<pre><em>player + 0x18</em>
+0C  00 00 00 00
+12  80 3F 00 00
+18  <b data-hex></b>
+1E  00 00 03 00
<em>int32 = <span data-hp></span></em></pre>`, 'In memory', 'Four bytes. The bar was an integer all along.'],
].map(([v, h, p]) => `<li><div class="vis">${v}</div><h3>${h}</h3><p>${p}</p></li>`).join('');
{
  let hp = 100; const steps = [...$('trace').children], btn = $('hit');
  const show = (el, v) => {
    el.querySelectorAll('[data-hp]').forEach(e => e.textContent = v); el.querySelectorAll('[data-hex]').forEach(e => e.textContent = v.toString(16).padStart(2, '0').toUpperCase() + ' 00 00 00');
    const bar = el.querySelector('.hp b'); if (bar) bar.style.width = v + '%';
  };
  steps.forEach(s => show(s, hp));
  // the hit goes in through the code, lands in memory, and only then does the bar move
  btn.onclick = () => {
    hp = hp ? hp - 25 : 100; const v = hp; btn.textContent = hp ? 'Take a hit' : 'Respawn'; $('hitSay').textContent = 'Health is now ' + hp;
    [1, 2, 3, 0].forEach((s, i) => setTimeout(() => { show(steps[s], v); if (!calm) steps[s].firstElementChild.animate([{ boxShadow: '0 0 0 4px #ffb7ca' }, { boxShadow: '0 0 0 4px #ffb7ca00' }], { duration: 700, easing: 'ease-out' }); }, calm ? 0 : i * 170));
  };
}

/* ---------- kernel: four steps, each with its word. Moves on by itself until you pick one ---------- */
const shout = ASCII.sequence($('kAscii'), ['ring\u20093', 'syscall', 'ring\u20090', 'driver']);
$('rings').innerHTML = [
  ['Ring 3', 'Every app starts here. It can only ask, by handing a driver a control code and two buffers.'],
  ['syscall', 'One instruction crosses over. From here on, nothing the app sent can be trusted.'],
  ['Ring 0', 'The I/O manager wraps the request in an IRP and passes it to the driver.'],
  ['Driver', 'Is the length checked? Who may open the device? This is the part I research.'],
].map(([h, p]) => `<button type="button"><strong>${h}</strong><span>${p}</span></button>`).join('');
const rings = [...$('rings').children], K = { at: 0, from: 0, t0: -9999, f: 0, next: 0, auto: !calm };
function ring(n, now) { K.from = K.f; K.at = n; K.t0 = now; K.next = now + 4500; rings.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); }
rings.forEach((b, i) => b.onclick = () => { K.auto = false; ring(i, performance.now()); }); ring(0, 0);
$('rings').addEventListener('pointerenter', () => K.auto = false);
function ring0(now) {
  if (K.auto && now > K.next) ring((K.at + 1) % 4, now);
  K.f = calm ? K.at : mix(K.from, K.at, ease(clamp((now - K.t0) / 900))); shout.draw(now, K.f, mouse.sx, mouse.sy);
}

/* ---------- loop ---------- */
ASCII.wordmark($('word'));
const near = id => { const r = $(id).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
const navs = [...document.querySelectorAll('.nav nav a')], pill = $('pill'); let last = 0, here = null;
addEventListener('resize', () => here = null);
function frame(now) {
  mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
  const W = innerWidth, H = innerHeight, m = small();
  if (hero?.seen) {
    const out = clamp(scrollY / H), in0 = calm ? 1 : 1 - Math.pow(1 - clamp(now / 2200), 4);
    // she grows past the bottom edge; the line where she turns to text rises as you scroll away
    const side = Math.min(W, 1240) / 2, x = m ? W * .69 : W / 2 + side * .5;
    hero.draw(now, { x, top: m ? H * .15 : 92, height: m ? H * .62 : H * 1.02, mx: mouse.sx, my: mouse.sy, split: mix(1.15, (m ? .5 : .72) + mouse.sy * .05, in0) - out * .7, sun: m ? [x, H * .36, W * .37] : [x - mouse.sx * 10, H * .54, Math.min(H * .385, W * .225)] });
  }
  if (guide?.seen) {   // on a phone she stands in the gap between the text and the links
    const c = $('girl2').parentElement, w = c.clientWidth, h = c.offsetHeight, l = $('links').offsetTop; $('girl2').style.setProperty('--l', l + 'px');
    guide.draw(now, m ? { x: w * .5, top: l - 330, height: 620, mx: mouse.sx, my: mouse.sy, split: (l - 90) / h } : { x: w * .79, top: 44, height: h * 1.42, mx: mouse.sx, my: mouse.sy, split: (l - 70) / h + mouse.sy * .03 });
  }
  if (near('kernel')) ring0(now);
  const on = navs.find(a => { const r = document.querySelector(a.hash).getBoundingClientRect(); return r.top < H * .5 && r.bottom > H * .5; });
  if (on !== here) { here = on; navs.forEach(a => a === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); pill.style.opacity = on ? 1 : 0; if (on) { pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft}px)`; } }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
