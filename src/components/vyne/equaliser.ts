import { blank, clamp } from './draw';

const HERTZ = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const MOST = 12, MIDDLE = 0.44, REACH = 0.36;
const PRESETS = [
  { name: 'Straight', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], speed: 1 },
  { name: 'Slowed', gains: [5, 5, 4, 2, 1, 0, -1, -1, -3, -4], speed: 0.8 },
  { name: 'Nightcore', gains: [-2, -1, 0, 0, 1, 2, 3, 4, 4, 3], speed: 1.3 },
  { name: 'Low end', gains: [9, 8, 6, 3, 1, 0, -1, 0, 1, 2], speed: 1 },
  { name: 'Voices', gains: [-6, -4, -2, 0, 3, 5, 5, 3, 1, 0], speed: 1 },
];
/** The file holds a little more than this many seconds, so the seam is never heard. */
const LOOP = 64 / 3, LEAD = 0.2;
const ICONS = { play: 'M7 4.5v15l13-7.5z', pause: 'M6 5h4v14H6zM14 5h4v14h-4z' };

/** Ten bands you can drag, over a loop that really runs through them. */
export function equaliser(root: HTMLElement, still: boolean) {
  const area = root.querySelector<HTMLElement>('.eq')!, canvas = area.querySelector('canvas')!;
  const button = root.querySelector<HTMLButtonElement>('.play')!, choices = root.querySelector<HTMLElement>('.presets')!;
  let gains = [...PRESETS[3]!.gains], speed = 1, playing = false;
  const drawn = still ? gains : gains.map(() => 0);
  let deck: { context: AudioContext; source: AudioBufferSourceNode; bands: BiquadFilterNode[]; meter: AnalyserNode; levels: Uint8Array<ArrayBuffer> } | null = null;

  const chips = PRESETS.map((preset, i) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.textContent = preset.name;
    chip.onclick = () => { gains = [...preset.gains]; speed = preset.speed; apply(i); };
    return chip;
  });
  choices.replaceChildren(...chips);

  const sliders = HERTZ.map((hertz, i) => {
    const slider = document.createElement('div');
    slider.textContent = hertz < 1000 ? String(hertz) : `${hertz / 1000}k`;
    const about = { role: 'slider', tabindex: '0', 'aria-label': `${hertz} hertz`, 'aria-orientation': 'vertical', 'aria-valuemin': String(-MOST), 'aria-valuemax': String(MOST) };
    Object.entries(about).forEach(([name, value]) => slider.setAttribute(name, value));
    const set = (gain: number) => { gains[i] = clamp(Math.round(gain), -MOST, MOST); apply(); };
    const follow = (e: PointerEvent) => { const { top, height } = area.getBoundingClientRect(); set((MIDDLE - (e.clientY - top) / height) / REACH * MOST); };
    slider.onpointerdown = (e) => { slider.setPointerCapture(e.pointerId); follow(e); };
    slider.onpointermove = (e) => { if (slider.hasPointerCapture(e.pointerId)) follow(e); };
    slider.onkeydown = (e) => {
      const step = ['ArrowUp', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowDown', 'ArrowLeft'].includes(e.key) ? -1 : 0;
      if (step) { e.preventDefault(); set(gains[i]! + step); }
    };
    return slider;
  });
  area.replaceChildren(canvas, ...sliders);

  function apply(chosen = -1) {
    chips.forEach((chip, i) => chip.setAttribute('aria-pressed', String(i === chosen)));
    sliders.forEach((slider, i) => slider.setAttribute('aria-valuenow', String(gains[i])));
    if (deck) {
      const { context, bands, source } = deck;
      bands.forEach((band, i) => band.gain.setTargetAtTime(gains[i]!, context.currentTime, 0.04));
      source.playbackRate.setTargetAtTime(speed, context.currentTime, 0.08);
    }
    if (still) draw(0);
  }

  function show(on: boolean) {
    playing = on;
    button.setAttribute('aria-label', on ? 'Pause the sample' : 'Play the sample');
    button.querySelector('path')!.setAttribute('d', on ? ICONS.pause : ICONS.play);
  }

  async function open() {
    const context = new AudioContext();
    const file = await fetch('/vyne/loop.mp3');
    if (!file.ok) throw new Error(`The sample answered ${file.status}`);
    const buffer = await context.decodeAudioData(await file.arrayBuffer());
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + LOOP });
    const bands = HERTZ.map((frequency, i) => new BiquadFilterNode(context, { frequency, Q: 1.1, type: i === 0 ? 'lowshelf' : i === 9 ? 'highshelf' : 'peaking' }));
    // Room for +12 dB, and a limiter for what still goes over.
    const chain: AudioNode[] = [source, ...bands, new GainNode(context, { gain: 0.5 }), new DynamicsCompressorNode(context, { threshold: -4, ratio: 16 })];
    const meter = new AnalyserNode(context, { fftSize: 4096, maxDecibels: -14 });
    [...chain, meter, context.destination].reduce((from, to) => from.connect(to));
    source.start();
    deck = { context, source, bands, meter, levels: new Uint8Array(meter.frequencyBinCount) };
    apply(chips.findIndex((chip) => chip.ariaPressed === 'true'));
  }

  button.onclick = async () => {
    if (playing) { show(false); await deck?.context.suspend(); return; }
    show(true);
    try {
      if (!deck) await open(); else await deck.context.resume();
    } catch (error) { console.error('[vyne]', error); show(false); }
  };

  /** A band's own place on the logarithmic scale, 0 to 1 from left to right. */
  const level = (across: number, t: number) => {
    if (!deck || !playing) return 0.2 + 0.11 * Math.sin(across * 46 + t * 2.1) * Math.sin(across * 13 - t * 1.3);
    const hertz = 31 * 2 ** (across * 10 - 0.5);
    return deck.levels[Math.min(deck.levels.length - 1, Math.round(hertz / deck.context.sampleRate * deck.meter.fftSize))]! / 255;
  };

  function draw(t: number) {
    const { pen, width, height } = blank(canvas), floor = height - 28;
    if (playing) deck?.meter.getByteFrequencyData(deck.levels);
    pen.fillStyle = pen.strokeStyle = getComputedStyle(root).getPropertyValue('--tint');
    pen.globalAlpha = 0.26;
    const count = Math.floor(width / 10);
    for (let i = 0; i < count; i++) {
      const tall = Math.max(3, level(i / count, t) * floor * 0.72);
      pen.beginPath(); pen.roundRect(i * 10 + 2, floor - tall, 6, tall, 3); pen.fill();
    }
    pen.globalAlpha = 1;
    const dots = gains.map((gain, i) => {
      drawn[i] = still ? gain : drawn[i]! + (gain - drawn[i]!) * 0.14;
      return { x: (i + 0.5) * width / 10, y: height * (MIDDLE - drawn[i]! / MOST * REACH) };
    });
    pen.lineWidth = 3;
    pen.beginPath(); pen.moveTo(0, dots[0]!.y); pen.lineTo(dots[0]!.x, dots[0]!.y);
    dots.slice(1).forEach((dot, i) => { const last = dots[i]!, half = (last.x + dot.x) / 2; pen.bezierCurveTo(half, last.y, half, dot.y, dot.x, dot.y); });
    pen.lineTo(width, dots[9]!.y); pen.stroke();
    pen.fillStyle = '#fff';
    for (const { x, y } of dots) { pen.beginPath(); pen.arc(x, y, 7, 0, Math.PI * 2); pen.fill(); }
  }

  apply(3);
  return {
    area, draw,
    /** Loudness of the kick drum, 0 to 1. */
    beat: () => (deck && playing ? (deck.levels[4]! + deck.levels[6]!) / 510 : 0),
    close() { show(false); void deck?.context.close(); deck = null; },
  };
}
