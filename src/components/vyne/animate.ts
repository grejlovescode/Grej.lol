import { between, blank, clamp } from './draw';
import { equaliser } from './equaliser';
import { glow } from './glow';
import { songs, verses, type Song } from './songs';

type Scene = { el: Element; draw(t: number, dt: number): void };
/** Which song each recording plays, from which second. */
const HEARD = { wide: [[4.4, 2], [0.9, 1], [0, 2]], narrow: [[9.7, 3], [6.5, 2], [0.9, 1], [0, 2]] } as const;

const row = ({ title, artist, cover }: Song, note = '') => `<div class="song"><img src="${cover}" alt="" width="60" height="60"><p><b>${title}</b><span>${artist}</span></p><em>${note}</em></div>`;

/** Runs every moving part of the page inside `root`, and returns what stops it. With reduced motion each part is drawn once. */
export function start(root: HTMLElement): () => void {
  const one = <T extends Element = HTMLElement>(query: string) => root.querySelector<T>(query)!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop = new AbortController(), { signal } = stop;
  const observers: { disconnect(): void }[] = [];

  // ---- the opening plays once per visit; any wheel, key or tap skips it
  let curtain = 0; // seconds until the first screen can be seen
  {
    const opening = one('.opening');
    const open = () => { curtain = 0; root.classList.add('opened'); try { sessionStorage.vyne = '1'; } catch { /* storage is off: it plays again next time */ } };
    let seen = still || location.hash !== '';
    try { seen ||= Boolean(sessionStorage.vyne); } catch { /* as above */ }
    if (seen || getComputedStyle(opening).display === 'none') open();
    else {
      curtain = Math.max(0, 2.2 - Number(opening.getAnimations()[0]?.currentTime ?? 0) / 1000);
      opening.addEventListener('animationend', (e) => { if (e.target === opening) open(); }, { signal });
      for (const way of ['wheel', 'keydown', 'pointerdown']) addEventListener(way, open, { signal, once: true });
    }
  }

  // ---- colour: the page wears the song of whatever is in the middle of the screen
  const back = glow(one<HTMLCanvasElement>('.sea'));
  let worn: Song | null = null, clock = 30;
  function wear(song: Song) {
    if (worn === song) return;
    worn = song;
    ['--shade', '--body', '--tint'].forEach((name, i) => root.style.setProperty(name, song.colours[i]!));
    back?.wear(song.colours);
    if (still) back?.paint(clock, 0, 1);
  }
  let here: Element = one('.hero');
  const middle = new IntersectionObserver((seen) => {
    for (const { isIntersecting, target } of seen) {
      if (!isIntersecting) continue;
      here = target;
      const song = songs[Number((target as HTMLElement).dataset.song)];
      if (song) wear(song);
    }
  }, { rootMargin: '-50% 0px' });
  root.querySelectorAll('.hero, .stage, [data-song]').forEach((el) => middle.observe(el));
  observers.push(middle);

  // ---- the wheel of covers
  function wheel(): Scene {
    const el = one('.wheel'), label = one('.now'), step = Math.PI * 2 / songs.length;
    let angle = -5 * step, speed = 0, target: number | null = null, grip: number | null = null, moved = 0, arrived = still ? 1 : 0, front = -1;
    const cards = songs.map((song, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.setAttribute('aria-label', `${song.title}, ${song.artist}`);
      card.innerHTML = `<img src="${song.cover}" alt="" draggable="false">`;
      card.onclick = () => {
        if (moved > 8) return;
        const away = Math.atan2(Math.sin(-i * step - angle), Math.cos(-i * step - angle)); // the short way round
        target = angle + away;
        if (still) { angle = target; draw(0, 0); }
      };
      return card;
    });
    el.replaceChildren(...cards);
    el.onpointerdown = (e) => { grip = e.clientX; moved = 0; target = null; };
    addEventListener('pointermove', (e) => {
      if (grip === null) return;
      const by = (e.clientX - grip) / 260;
      grip = e.clientX; moved += Math.abs(by) * 260; angle += by; speed = by * 60;
      if (still) draw(0, 0);
    }, { signal });
    for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { grip = null; }, { signal });

    function draw(_: number, dt: number) {
      if (curtain > 0) curtain -= dt; else arrived = Math.min(1, arrived + dt / 1.7);
      if (target !== null) { angle += (target - angle) * (1 - Math.exp(-dt * 8)); if (Math.abs(target - angle) < 0.002) target = null; }
      else if (grip === null) { angle += (speed - 0.15) * dt; speed *= Math.exp(-dt * 4); }
      const spread = 1 - (1 - arrived) ** 4, wide = Math.min(el.clientWidth * 0.46, 660) * spread, tall = el.clientHeight;
      cards.forEach((card, i) => {
        const a = angle + i * step, side = Math.sin(a), near = Math.cos(a);
        card.style.transform = `translate3d(${side * wide}px, ${(near * 0.2 - 0.07) * tall}px, ${(near - 1) * wide * 0.7}px) rotateY(${side * 40 + (1 - spread) * 200}deg) scale(${0.4 + spread * 0.6})`;
        card.style.zIndex = String(Math.round(near * 50 + 50));
        card.style.filter = `brightness(${0.72 + 0.28 * Math.max(0, near)})`;
      });
      const facing = ((Math.round(-angle / step) % songs.length) + songs.length) % songs.length, song = songs[facing]!;
      if (facing !== front) { front = facing; label.textContent = `${song.title}, ${song.artist}`; }
      if (here.classList.contains('hero')) wear(song);
    }
    return { el, draw };
  }

  // ---- scattered covers fall together, burst, and the logo is drawn where they met
  function gather(): Scene {
    const el = one('.gather'), wave = one('.wave'), logo = one<SVGPathElement>('.logo path'), before = one('.first'), after = one('.then'), bits = one('.bits');
    const loose = Array.from({ length: 24 }, (_, i) => { const bit = document.createElement('i'); bit.style.backgroundImage = `url(${songs[i % songs.length]!.cover})`; return bit; });
    bits.replaceChildren(...loose);
    return { el, draw(t) {
      if (still) return;
      const { top, height } = el.getBoundingClientRect(), at = between(-top, 0, height - innerHeight);
      const fall = between(at, 0.18, 0.56) ** 2, burst = between(at, 0.54, 0.8), told = between(at, 0.66, 0.8);
      loose.forEach((bit, i) => {
        const late = (i % 6) * 0.05, home = between(fall, late, 0.75 + late), away = 1 - home;
        const a = i * 2.4 + home * 3.4 + t * 0.05, far = (0.2 + ((i * 7) % 24) / 40) * away;
        const x = Math.cos(a) * far * innerWidth * 0.8, y = Math.sin(a) * far * innerHeight * 0.85 + Math.sin(t + i) * 12 * away, z = (((i * 5) % 9) - 6) * 90 * away;
        bit.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotate3d(${i % 2}, 1, .4, ${((i * 47) % 80 - 40) * away + home * 360}deg) scale(${1 - home * 0.75})`;
        bit.style.opacity = home < 1 ? '1' : '0';
      });
      wave.style.transform = `scale(${0.1 + (1 - (1 - burst) ** 3) * 3.4})`;
      wave.style.opacity = String(burst && 1 - burst);
      logo.style.opacity = at > 0.55 ? '1' : '0';
      logo.style.strokeDashoffset = String(1 - between(at, 0.55, 0.74));
      before.style.opacity = String(1 - between(at, 0.3, 0.45));
      before.style.transform = `scale(${1 - fall * 0.5})`;
      after.style.opacity = String(told);
      after.style.transform = `translateY(${(1 - told) ** 3 * 90}px)`;
    } };
  }

  // ---- the recording stands up as it comes in, and plays only while it can be seen
  function stage(): Scene {
    const el = one('.stage'), frame = one('.window'), film = one<HTMLVideoElement>('.window video'), button = one<HTMLButtonElement>('.window button');
    const cues = () => (film.currentSrc.includes('phone') ? HEARD.narrow : HEARD.wide);
    let wanted = !still, visible = false;
    const sync = () => {
      if (wanted && visible) film.play().catch(() => { wanted = false; sync(); }); else film.pause();
      button.setAttribute('aria-label', wanted ? 'Pause the video' : 'Play the video');
      button.querySelector('path')!.setAttribute('d', wanted ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5v15l13-7.5z');
    };
    const sight = new IntersectionObserver(([seen]) => { visible = seen!.isIntersecting; sync(); }, { threshold: 0.15 });
    sight.observe(film);
    observers.push(sight);
    button.onclick = () => { wanted = !wanted; sync(); };
    film.ontimeupdate = () => { if (here === el) wear(songs[cues().find(([from]) => film.currentTime >= from)![1]]!); };
    return { el, draw() {
      if (here === el && !worn) wear(songs[1]!);
      const up = still ? 1 : between(innerHeight - el.getBoundingClientRect().top - frame.offsetTop, 0, innerHeight * 0.8);
      frame.style.transform = up < 1 ? `perspective(1400px) rotateX(${(1 - up) * 32}deg) scale(${0.85 + up * 0.15})` : '';
    } };
  }

  // ---- two lines of big type, pushed along by the scroll
  function band(): Scene {
    const el = one('.band'), lines = [...el.children] as HTMLElement[];
    return { el, draw() {
      const { top, height } = el.getBoundingClientRect(), at = still ? 0.5 : between(innerHeight - top, 0, innerHeight + height);
      lines.forEach((line, i) => { line.style.transform = `translateX(${(innerWidth - line.offsetWidth) * (i % 2 ? 1 - at : at)}px)`; });
    } };
  }

  // ---- a search that is refused in one place and answered in another
  function search(): Scene {
    const el = one('.find'), typed = one('.find .ask b'), song = songs[3]!, words = song.title.toLowerCase();
    one('.find .hits').innerHTML = row(song, 'YouTube Music') + row(song, 'SoundCloud') + row(song, 'YouTube');
    const [refused, found] = [...el.querySelectorAll('.song')] as [Element, Element];
    const say = (hit: Element, name: string, on: boolean, yes: string, no: string) => { hit.classList.toggle(name, on); hit.querySelector('em')!.textContent = on ? yes : no; };
    return { el, draw(t) {
      const at = still ? 8 : t % 8.5;
      typed.textContent = words.slice(0, Math.floor(at * 8));
      say(refused, 'no', at > 2.8, 'Refused', 'YouTube Music');
      say(found, 'yes', at > 3.7, 'From SoundCloud', 'SoundCloud');
    } };
  }

  // ---- lyrics
  function lyrics(): Scene {
    const el = one('.words'), sheet = one('.words > div'), EACH = 2.8;
    const lines = verses.map((words) => { const p = document.createElement('p'); p.textContent = words; return p; });
    sheet.replaceChildren(...lines);
    let y: number | null = null;
    return { el, draw(t, dt) {
      const at = (t / EACH + 2) % lines.length, current = Math.floor(at), line = lines[current]!;
      lines.forEach((p, i) => p.classList.toggle('on', i === current));
      line.style.setProperty('--sung', `${Math.min(1, (at - current) * 1.3) * 100}%`);
      const goal = el.clientHeight / 2 - line.offsetTop - line.offsetHeight / 2;
      y = y === null || still ? goal : y + (goal - y) * (1 - Math.exp(-dt * 6));
      sheet.style.transform = `translateY(${y}px)`;
    } };
  }

  // ---- playlists travel along threads into one list
  function playlists(): Scene {
    const el = one('.bring'), canvas = one<HTMLCanvasElement>('.bring canvas'), list = one('.bring .list'), services = [...el.querySelectorAll('li')];
    list.innerHTML = '<b>Night drive</b>' + [3, 4, 7, 8, 9].map((i) => row(songs[i]!)).join('');
    return { el, draw(t) {
      const { pen } = blank(canvas), box = el.getBoundingClientRect(), into = list.getBoundingClientRect();
      services.forEach((service, i) => {
        const r = service.getBoundingClientRect(), x = r.right - box.left, y = r.top + r.height / 2 - box.top;
        const dx = into.left - box.left - x, dy = into.top - box.top + into.height * (0.22 + i * 0.11) - y;
        pen.strokeStyle = 'rgb(255 255 255 / .34)'; pen.lineWidth = 2;
        pen.beginPath(); pen.moveTo(x, y); pen.bezierCurveTo(x + dx / 2, y, x + dx / 2, y + dy, x + dx, y + dy); pen.stroke();
        if (still) return;
        pen.fillStyle = '#fff';
        for (const lag of [0, 0.5]) {
          // the same curve, written out: across it is 1.5u(1-u) + u³, down it is a smoothstep
          const u = (t * 0.36 + i * 0.21 + lag) % 1;
          pen.beginPath(); pen.arc(x + dx * (1.5 * u * (1 - u) + u ** 3), y + dy * u * u * (3 - 2 * u), 4.5, 0, Math.PI * 2); pen.fill();
        }
      });
    } };
  }

  // ---- Discord and the lock screen show the same song
  function shared(): Scene {
    const el = one('.both'), time = one('.both time'), slots = [...el.querySelectorAll('[data-slot]')], bars = [...el.querySelectorAll<HTMLElement>('.run i')], EACH = 7;
    let shown: Song | null = null;
    return { el, draw(t) {
      const song = songs[[5, 2, 9][Math.floor(t / EACH) % 3]!]!;
      if (song !== shown) { shown = song; slots.forEach((slot) => { slot.innerHTML = row(song); }); if (el.contains(here) || here.contains(el)) wear(song); }
      bars.forEach((bar) => { bar.style.transform = `scaleX(${0.2 + (t % EACH) / EACH * 0.7})`; });
      time.textContent = new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
    } };
  }

  // ---- headlines wait for their turn
  root.classList.toggle('moving', !still);
  const heard = new IntersectionObserver((seen) => { for (const { isIntersecting, target } of seen) if (isIntersecting) { target.classList.add('seen'); heard.unobserve(target); } }, { rootMargin: '0px 0px -12%' });
  root.querySelectorAll('[data-say]').forEach((el) => heard.observe(el));
  observers.push(heard);

  // ---- a mouse wheel moves a page in jumps; here it sets a goal and the page glides there. Touch, keys and the scrollbar stay the browser's own
  let goal: number | null = null, spot = 0;
  if (!still) {
    root.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.shiftKey || !e.deltaY) return;
      e.preventDefault();
      if (goal === null) goal = spot = scrollY;
      goal = clamp(goal + e.deltaY * [1, 32, innerHeight][e.deltaMode]!, 0, document.documentElement.scrollHeight - innerHeight);
    }, { signal, passive: false });
    for (const other of ['pointerdown', 'keydown']) addEventListener(other, () => { goal = null; }, { signal });
  }
  function glide(dt: number) {
    if (goal === null) return;
    if (Math.abs(scrollY - spot) > 2) { goal = null; return; } // something else scrolled the page
    spot += (goal - spot) * (1 - Math.exp(-dt * 7));
    if (Math.abs(goal - spot) < 0.5) spot = goal;
    scrollTo({ top: spot, behavior: 'instant' });
    if (spot === goal) goal = null;
  }

  // ---- only what is on the screen gets drawn
  const eq = equaliser(root, still);
  const scenes: Scene[] = [wheel(), gather(), stage(), band(), search(), lyrics(), { el: eq.area, draw: eq.draw }, playlists(), shared()];
  const visible = new Set<Element>();
  const sight = new IntersectionObserver((seen) => { for (const { isIntersecting, target } of seen) visible[isIntersecting ? 'add' : 'delete'](target); });
  for (const { el, draw } of scenes) { draw(0, 0); sight.observe(el); }
  const resized = new ResizeObserver(() => { if (still) for (const { draw } of scenes) draw(0, 0); });
  resized.observe(root);
  observers.push(sight, resized);

  let frame = 0, last = performance.now(), beat = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    glide(dt);
    beat += (eq.beat() - beat) * 0.2;
    clock += dt * (0.8 + beat * 2);
    back?.paint(clock, beat, 1 - Math.exp(-dt * 2.6));
    for (const { el, draw } of scenes) if (visible.has(el)) draw(now / 1000, dt);
  };
  if (!still) frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    stop.abort();
    for (const observer of observers) observer.disconnect();
    eq.close();
  };
}
