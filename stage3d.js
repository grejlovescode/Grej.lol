// The WebGL objects: a graphics card with a character beside it (hero), a processor that comes apart (kernel) and four mechanical
// keys (contact), all built from code. One renderer draws all three.
// Every frame goes through an ASCII pass that swaps part of the picture for live text.
// If WebGL is missing, window.STAGE3D stays undefined and main.js falls back to its dot field.
{
const RAMP = ' .:-=+*o#%@';
const TAU = Math.PI * 2, FOV = 28;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const T = window.THREE;
let gl = null;
try { if (T) gl = new T.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' }); } catch { gl = null; }

if (gl) {
gl.setClearColor(0, 0);

/* ---------- studio lighting: a dark room with softboxes, baked into an environment map ---------- */
const env = (() => {
  const room = new T.Scene(), box = (w, h, x, y, z, c, k) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#04061a', side: T.BackSide })));
  box(12, 5, 0, 10, 3, '#ffffff', 9);
  box(3, 14, -10, 2, 5, '#eef1ff', 6);
  box(1.4, 12, 9, 3, 7, '#ffffff', 10);
  box(9, 2, 3, -2, 12, '#ccd6ff', 2.5);
  box(11, 7, -4, 5, 12, '#eaeeff', 1.7);
  box(14, 6, 0, -10, 0, '#2b46ff', 4);
  box(5, 9, 10, -3, -6, '#2b46ff', 6);
  const p = new T.PMREMGenerator(gl), t = p.fromScene(room, .02).texture; p.dispose(); return t;
})();

/* ---------- parts ---------- */
const chrome = (o = {}) => new T.MeshStandardMaterial({ color: '#eef0f6', metalness: 1, roughness: .2, ...o });
const dark = (o = {}) => new T.MeshStandardMaterial({ color: '#0d101c', metalness: .4, roughness: .5, envMapIntensity: .55, ...o });
const glow = (c = '#d3ff3d', k = 1.6) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });
const GOLD = { color: '#ffc65c', roughness: .25 };
const add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
const roundRect = (w, h, r, s = new T.Shape()) => {
  const x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s;
};
const solid = (shape, d, b = .03) => { const g = new T.ExtrudeGeometry(shape, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 40 }); g.translate(0, 0, b - d / 2); return g; };
// a slab lying flat: w along x, d along z, h thick
const slab = (w, d, h, r = .08, b = .03) => solid(roundRect(w, d, r), h, b).rotateX(-Math.PI / 2);
// many copies of one box. at(i) returns [x, y, z, sx, sy, sz]
const dummy = new T.Object3D();
function many(to, n, mat, at) {
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, n);
  for (let i = 0; i < n; i++) { const [x, y, z, a, b, c] = at(i); dummy.position.set(x, y, z); dummy.scale.set(a, b, c); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
  to.add(m); return m;
}
// a drawn surface: paint(ctx, w, h) on a canvas, laid on a plane
function decal(to, w, h, px, paint, lying) {
  const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; paint(c.getContext('2d'), c.width, c.height);
  const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 8;
  const g = new T.PlaneGeometry(w, h); if (lying) g.rotateX(-Math.PI / 2);
  return add(to, g, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}
const MONO = '"Geist Mono",Consolas,monospace', SANS = '"Host Grotesk",system-ui,sans-serif';
const rnd = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const scene = () => { const s = new T.Scene(); s.environment = env; const k = new T.DirectionalLight('#fff', 2); k.position.set(-3, 5, 5); s.add(k); return s; };

/* ---------- the character: flat artwork standing in the 3D scene ---------- */
// The ASCII pass applies a film curve to everything, so the shader undoes it first and her colours stay exactly as drawn.
function character(src, height) {
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { map: { value: null }, t: { value: 0 } },
    vertexShader: `varying vec2 v; uniform float t; void main(){ v = uv; vec3 p = position; float up = smoothstep(.35, 1., uv.y);
      p.x += sin(t * 1.1 + uv.y * 2.) * .022 * up; p.y += sin(t * 1.7) * .012 * up; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 v; uniform sampler2D map; void main(){ vec4 s = texture2D(map, v); vec3 y = pow(s.rgb, vec3(2.2)) * .985;
      vec3 a = 2.51 - 2.43 * y, b = .59 * y - .03; gl_FragColor = vec4((b + sqrt(b * b + .56 * y * a)) / (2. * a) / .82, s.a); }` });
  const m = new T.Mesh(new T.PlaneGeometry(1, 1, 8, 40), mat), img = new Image(); m.visible = false; m.renderOrder = 5; m.mat = mat;
  img.onload = () => { const t = new T.CanvasTexture(img); t.anisotropy = 8; mat.uniforms.map.value = t; m.scale.set(height * img.width / img.height, height, 1); m.visible = true; stamp++; }; img.src = src;
  return m;
}

/* ---------- the three objects. Each update() gets the time in seconds and the view options ---------- */
function card() {   // hero: a triple-fan graphics card
  const s = scene(), root = new T.Group(); s.add(root);
  const FX = [-1.5, 0, 1.5], R = .68, o = new T.Shape();
  // shroud: one plate with cut corners and three openings
  [[-2.3, -.95], [-.95, -.95], [-.8, -.86], [.8, -.86], [.95, -.95], [2.15, -.95], [2.42, -.68], [2.42, .8], [2.27, .95], [.95, .95], [.8, .86], [-.8, .86], [-.95, .95], [-2.15, .95], [-2.42, .68], [-2.42, -.83]].forEach(([x, y], i) => i ? o.lineTo(x, y) : o.moveTo(x, y)); o.closePath();
  for (const x of FX) { const h = new T.Path(); h.absarc(x, 0, R + .03, 0, TAU, true); o.holes.push(h); }
  add(root, solid(o, .3, .05), chrome({ color: '#ffffff', roughness: .34, metalness: .75 }), 0, 0, .3);
  // cooler: fins and copper pipes
  many(root, 92, chrome({ color: '#b9bfd2', roughness: .35 }), i => [-2.26 + i * .0497, 0, -.12, .014, 1.66, .46]);
  for (const y of [.62, .3, -.3, -.62]) add(root, new T.TubeGeometry(new T.CatmullRomCurve3([[-2.2, y, -.05], [2.25, y, -.05], [2.47, y, -.12], [2.47, y, -.24], [2.2, y, -.3]].map(p => new T.Vector3(...p))), 50, .055, 12), chrome({ color: '#ff9c66', roughness: .22 }));
  // board, backplate, edge connector, bracket, power socket
  add(root, solid(roundRect(4.7, 1.86, .06), .06, .012), dark({ color: '#0a1140' }), 0, 0, -.42);
  add(root, solid(roundRect(4.76, 1.9, .08), .05, .015), chrome({ color: '#8b92aa', roughness: .4 }), 0, 0, -.5);
  add(root, new T.BoxGeometry(2, .24, .05), dark({ color: '#0a1140' }), -.95, -1.02, -.42);
  many(root, 34, chrome(GOLD), i => [-1.9 + i * .056 + (i > 7 ? .06 : 0), -1.05, -.392, .034, .17, .012]);
  add(root, new T.BoxGeometry(.05, 2.35, .92), chrome({ roughness: .32 }), -2.5, -.06, -.06);
  many(root, 3, dark(), i => [-2.53, .55 - i * .5, -.05, .02, .34, .2]);
  add(root, new T.BoxGeometry(.62, .16, .26), dark(), .3, .97, -.24); many(root, 8, chrome(GOLD), i => [.07 + (i % 4) * .15, 1.055, -.3 + (i > 3 ? .12 : 0), .06, .02, .05]);
  // light bars and lettering
  add(root, new T.BoxGeometry(.9, .035, .03), glow(), 0, .8, .455); add(root, new T.BoxGeometry(.9, .035, .03), glow(), 0, -.8, .455);
  const top = decal(root, 1.6, .2, 400, (x, w, h) => { x.fillStyle = '#0b0f2a'; x.font = `600 ${h * .8}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('grej graphics', w / 2, h * .5); }); top.rotation.x = -Math.PI / 2; top.position.set(-1.5, .957, .3);
  // fans
  const blade = new T.Shape(); blade.moveTo(.18, -.07); blade.quadraticCurveTo(.42, -.2, .655, -.02); blade.quadraticCurveTo(.67, .1, .62, .22); blade.quadraticCurveTo(.4, .06, .18, .1); blade.closePath();
  const bg = solid(blade, .03, .008).rotateX(.42), rim = new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => new T.Vector3(Math.cos(i / 40 * TAU) * R, Math.sin(i / 40 * TAU) * R, 0)), true), 90, .022, 10, true);
  const fans = FX.map(x => {
    const f = new T.Group(); f.position.set(x, 0, .3); root.add(f); const m = dark({ color: '#151a30', roughness: .35 });
    for (let i = 0; i < 11; i++) add(f, bg, m).rotation.z = i / 11 * TAU;
    add(f, rim, m); add(f, new T.CylinderGeometry(.2, .22, .16, 40).rotateX(Math.PI / 2), chrome({ color: '#c9cee0' }), 0, 0, .03);
    decal(f, .3, .3, 500, (c, w) => { c.fillStyle = '#2b46ff'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = w * .1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(w / 2, w / 2, w * .24, 0, -Math.PI / 4); c.moveTo(w * .74, w / 2); c.lineTo(w * .54, w / 2); c.stroke(); }).position.z = .115;
    return f;
  });
  const girl = window.CHARACTER && character(window.CHARACTER, 4.55); if (girl) s.add(girl);
  return { s, update(t, { mx, my, m }) {
    if (girl) { girl.mat.uniforms.t.value = calm ? 0 : t; girl.position.set((m ? 1.35 : 1.95) + mx * .07, m ? 1.15 : .08, 1.15); girl.rotation.y = mx * .16; }
    root.rotation.set(.24 + my * .2 + Math.sin(t * .5) * .05, -.38 + mx * .3 + Math.sin(t * .37) * .12, .07); root.position.y = Math.sin(t * .8) * .05;
    fans.forEach((f, i) => f.rotation.z = -t * (2.6 + i * .15) - i);
  } };
}
function chip() {   // kernel: a processor, pulled apart as you scroll
  const s = scene(), root = new T.Group(); s.add(root);
  const L = [0, 1, 2, 3].map(() => { const g = new T.Group(); root.add(g); return g; }), hot = new T.Color('#d3ff3d'), white = new T.Color('#eef0f6');
  // 0: the metal lid
  const lid = chrome({ roughness: .3 }); add(L[0], slab(2.5, 2.5, .1, .16), lid, 0, -.08); add(L[0], slab(2.1, 2.1, .16, .14, .05), lid);
  decal(L[0], 1.8, 1.8, 420, (x, w, h) => {
    x.fillStyle = '#0a0d1c'; x.font = `600 ${h * .2}px ${SANS}`; x.fillText('GREJ', w * .06, h * .24); x.font = `500 ${h * .066}px ${MONO}`;
    ['RING 3', 'USER MODE', 'IOCTL IN, IRP OUT'].forEach((l, i) => x.fillText(l, w * .065, h * (.42 + i * .1))); for (let i = 0; i < 100; i++) if (rnd(i) > .45) x.fillRect(w * .7 + (i % 10) * w * .024, h * .7 + (i / 10 | 0) * h * .024, w * .024, h * .024);
  }, true).position.y = .085;
  // 1: the silicon
  const rimMat = chrome({ color: '#39406a', roughness: .25 }); add(L[1], slab(1.5, 1.5, .09, .04, .015), rimMat);
  const die = decal(L[1], 1.44, 1.44, 520, (x, w, h) => {
    x.fillStyle = '#0a1250'; x.fillRect(0, 0, w, h); const tone = ['#2b46ff', '#1c2fc0', '#5b73ff', '#13208a', '#8fa0ff'];
    const cell = (a, b, c, d, n) => {   // split the die into blocks, then fill each with fine cells
      if (n < 5 && (n < 2 || rnd(a + b * 3 + n) > .25)) { const k = .35 + rnd(a * 7 + b + n) * .3; if (c > d) { cell(a, b, c * k, d, n + 1); cell(a + c * k, b, c * (1 - k), d, n + 1); } else { cell(a, b, c, d * k, n + 1); cell(a, b + d * k, c, d * (1 - k), n + 1); } return; }
      const q = rnd(a * 3 + b * 5), g = 7 + (q * 8 | 0); x.fillStyle = q > .88 ? '#d3ff3d' : tone[q * 5 | 0]; x.globalAlpha = .55; x.fillRect(a + 3, b + 3, c - 6, d - 6); x.globalAlpha = .75;
      for (let i = a + 6; i < a + c - 8; i += g) for (let j = b + 6; j < b + d - 8; j += g) if (rnd(i * 1.3 + j * 2.1) > .4) x.fillRect(i, j, g - 3, g - 3); x.globalAlpha = 1;
    }; cell(0, 0, w, h, 0);
  }, true); die.position.y = .05;
  // 2: the green-free substrate with capacitors and gold pads
  add(L[2], slab(2.6, 2.6, .1, .08, .015), dark({ color: '#13206e', metalness: .3 })); add(L[2], slab(1.56, 1.56, .02, .04, .005), chrome(GOLD), 0, .055);
  many(L[2], 56, chrome({ color: '#c8b08a', roughness: .4 }), i => { const e = i % 4, k = -.98 + (i / 4 | 0) * .15, d = 1.0 + (i % 8 > 3 ? .13 : 0); return e < 2 ? [k, .08, e ? d : -d, .07, .06, .04] : [e > 2 ? d : -d, .08, k, .04, .06, .07]; });
  many(L[2], 324, chrome(GOLD), i => [-1.19 + (i % 18) * .14, -.056, -1.19 + (i / 18 | 0) * .14, .09, .012, .09]);
  // 3: socket and a piece of the board
  add(L[3], slab(3.5, 3.5, .1, .1, .02), dark({ color: '#0b0f22', metalness: .3 }), 0, -.12);
  decal(L[3], 3.4, 3.4, 300, (x, w) => { x.strokeStyle = '#4a62ff'; x.lineWidth = 3; for (let i = 0; i < 44; i++) { const e = i % 4, k = w * (.2 + (i / 4 | 0) * .058), a = w * .16, b = w * (.02 + rnd(i) * .05); x.save(); x.translate(w / 2, w / 2); x.rotate(e * Math.PI / 2); x.translate(-w / 2, -w / 2); x.beginPath(); x.moveTo(k, a); x.lineTo(k, a - w * .04); x.lineTo(k + w * .03, a - w * .07); x.lineTo(k + w * .03, b); x.stroke(); x.fillStyle = '#d3ff3d'; x.beginPath(); x.arc(k + w * .03, b, 6, 0, 7); x.fill(); x.restore(); } }, true).position.y = -.066;
  const frame = roundRect(2.9, 2.9, .1); frame.holes.push(roundRect(2.62, 2.62, .06, new T.Path())); const sock = chrome({ color: '#9aa2ba', roughness: .3 }); add(L[3], solid(frame, .16, .02).rotateX(-Math.PI / 2), sock);
  many(L[3], 324, chrome(GOLD), i => [-1.19 + (i % 18) * .14, -.02, -1.19 + (i / 18 | 0) * .14, .035, .1, .035]);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(L[3], new T.CylinderGeometry(.09, .09, .06, 6), chrome(), x * 1.58, -.05, z * 1.58);
  const ball = add(root, new T.SphereGeometry(.07, 24, 16), glow('#ffffff', 4)), wire = add(root, new T.CylinderGeometry(.008, .008, 1, 8), glow());
  return { s, ball, update(t, { f, mx, my }) {
    const open = .3 + .7 * clamp(f / .9); const Y = [1.5, .42, -.32, -1.3].map(y => y * open);
    L.forEach((g, i) => g.position.y = Y[i] + Math.sin(t * .9 - i * .7) * .025);
    root.rotation.set(.62 + my * .12, .72 + t * .07 + mx * .25, 0); if (calm) root.rotation.y = .72;
    lid.color.copy(white).lerp(hot, clamp(1 - f * 1.6)); rimMat.color.set('#39406a').lerp(hot, clamp(1 - Math.abs(f - 2) * 1.6)); sock.color.set('#9aa2ba').lerp(hot, clamp((f - 2.3) * 1.6));
    die.material.color.setScalar(1 + clamp(1 - Math.abs(f - 2)) * 1.2);
    const stops = [2.5, 1.0, .56, -1.12], i = Math.min(2, Math.floor(f)), y = stops[i] + (stops[i + 1] - stops[i]) * (f - i); ball.position.y = y; ball.visible = f > .15;
    wire.visible = ball.visible; wire.scale.y = 2.5 - y + .01; wire.position.y = (2.5 + y) / 2;
  } };
}
function keys() {   // contact: four mechanical keys that spell the name
  const s = scene(), root = new T.Group(); s.add(root); const N = 'GREJ', hit = {};
  add(root, slab(4.9, 1.62, .34, .2, .05), chrome({ color: '#b9bfd0', roughness: .3 }), 0, -.62); add(root, slab(4.6, 1.32, .06, .1, .01), dark(), 0, -.43);
  const cap = slab(1.02, 1.02, .62, .14, .07), p = cap.attributes.position;   // narrower at the top, with a shallow dish
  for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + .31) / .62; p.setX(i, p.getX(i) * (1 - k * .24)); p.setZ(i, p.getZ(i) * (1 - k * .24) - k * .03); } cap.computeVertexNormals();
  const look = [['#12162a', '#d3ff3d'], ['#f3f4fa', '#12162a'], ['#2b46ff', '#ffffff'], ['#12162a', '#d3ff3d']];
  const K = [...N].map((c, i) => {
    const g = new T.Group(), x = (i - 1.5) * 1.12; g.position.x = x; root.add(g);
    add(root, slab(.7, .7, .16, .05, .02), dark({ color: '#d3ff3d', metalness: 0 }), x, -.34);   // the switch under it
    add(g, cap, new T.MeshStandardMaterial({ color: look[i][0], roughness: .6, metalness: 0, envMapIntensity: i === 1 ? .8 : .45 }), 0, .12);
    decal(g, .7, .7, 400, (k, w) => { k.fillStyle = look[i][1]; k.font = `600 ${w * .62}px ${SANS}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(c, w / 2, w * .54); }, true).position.set(0, .435, -.03);
    return g;
  });
  addEventListener('keydown', e => { hit[e.key.toUpperCase()] = performance.now(); });   // press the real key and this one goes down too
  return { s, update(t, { mx, my }) {
    root.rotation.set(.82 + my * .2, -.3 + mx * .35 + Math.sin(t * .4) * .08, .05);
    K.forEach((g, i) => { const w = (t * .9 - i * .32) % 4.2, tap = w > 0 && w < .3 ? Math.sin(w / .3 * Math.PI) : 0, h = hit[N[i]] ? clamp(1 - (performance.now() - hit[N[i]]) / 260) : 0; g.position.y = -.17 * Math.max(calm ? 0 : tap, h); });
  } };
}

/* ---------- ASCII pass ---------- */
const GW = 40, GH = 64, atlas = document.createElement('canvas'); atlas.width = GW * RAMP.length; atlas.height = GH;
const glyphs = new T.CanvasTexture(atlas); glyphs.minFilter = T.LinearFilter; glyphs.generateMipmaps = false;
const ink = () => {
  const x = atlas.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, atlas.width, GH); x.fillStyle = '#fff'; x.font = '500 58px "Geist Mono",Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  [...RAMP].forEach((c, i) => x.fillText(c, (i + .5) * GW, GH / 2 + 2)); glyphs.needsUpdate = true;
};
ink();
const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
const pass = new T.ShaderMaterial({
  blending: T.NoBlending, depthTest: false, depthWrite: false,
  uniforms: { tex: { value: rt.texture }, atl: { value: glyphs }, res: { value: new T.Vector2() }, cell: { value: new T.Vector2() }, lod: { value: 3 }, split: { value: .5 }, slope: { value: 0 }, tint: { value: 0 }, inked: { value: 0 }, time: { value: 0 }, lift: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
  varying vec2 v; uniform sampler2D tex, atl; uniform vec2 res, cell; uniform float lod, split, slope, tint, inked, time, lift;
  float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec3 film(vec3 c){ c *= .82; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); return pow(c, vec3(1. / 2.2)); }
  void main(){
    vec2 px = v * res, id = floor(px / cell), at = (id + .5) * cell / res;
    float edge = split + slope * (at.x - .5) + .025 * sin(at.x * 14. + time * .8) + .015 * sin(at.x * 31. - time);
    float on = step(hash(id), smoothstep(edge - .05, edge + .05, 1. - at.y));   // cells flip over one at a time
    vec4 s = textureLod(tex, v, 0.);
    vec4 solid = vec4(film(s.rgb / max(s.a, .001)) * s.a, s.a);
    vec4 q = textureLod(tex, at, lod);
    vec3 c = film(q.rgb / max(q.a, .001));
    float l = clamp(dot(c, vec3(.3, .55, .15)) * 1.05 + .1, 0., 1.) * smoothstep(.05, .5, q.a);
    l = max(l, lift * smoothstep(.1, .5, q.a));   // keep dark clothes readable as text
    float n = ${RAMP.length}.; float g = min(floor(l * n), n - 1.);
    float k = texture2D(atl, vec2((g + fract(px.x / cell.x)) / n, fract(px.y / cell.y))).r;
    vec3 col = mix(vec3(.8, .86, 1.) + l * vec3(.2, .14, 0.), c * 1.35 + .12, tint);
    col = mix(col, vec3(.03, .035, .07), inked); k *= mix(.55 + .45 * l, 1., inked);
    gl_FragColor = mix(solid, vec4(min(col, 1.) * k, k), on);
  }` });
const quad = new T.Scene(), qm = new T.Mesh(new T.PlaneGeometry(2, 2), pass); qm.frustumCulled = false; quad.add(qm);
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), cam = new T.PerspectiveCamera(FOV, 1, .1, 60), tan = Math.tan(FOV * Math.PI / 360), v3 = new T.Vector3();

let quality = Math.min(devicePixelRatio || 1, 1.75), slow = 0, prev = 0, stamp = 0, ready = false;
// the lettering on the objects is painted once, so wait for the fonts, but not for long
const go = () => { if (ready) return; ready = true; ink(); stamp++; };
if (document.fonts) Promise.all([document.fonts.load('500 58px "Geist Mono"'), document.fonts.load('600 58px "Host Grotesk"')]).then(go, go); else go();
setTimeout(go, 1200);
const builders = { card, chip, keys };
function view(canvas, { kind, tint = 0, ink: inked = 0 }) {
  const ctx = canvas.getContext('2d'); let seen = false, sc = null, key = '';
  new IntersectionObserver(e => seen = e[0].isIntersecting).observe(canvas);
  return { get seen() { return seen; }, draw(now, o) {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
    if (!sc) { if (!ready) return; sc = builders[kind](); }
    // drop resolution once if the machine can't keep up
    const gap = now - prev; prev = now; if (gap > 34 && gap < 300) { if (++slow > 50 && quality > 1) { quality = 1; slow = 0; } } else if (slow) slow--;
    const w = Math.round(W * quality), h = Math.round(H * quality);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; key = ''; }
    // reduced motion: only redraw when something other than time changed
    if (calm) { const sig = [w, h, o.f, o.split, o.s, ...o.c, stamp].join(); if (sig === key) return; key = sig; }
    if (gl.domElement.width !== w || gl.domElement.height !== h) { gl.setSize(w, h, false); rt.setSize(w, h); }
    const t = calm ? 3 : now * .001;
    sc.update(t, { f: o.f || 0, mx: calm ? 0 : o.mx || 0, my: calm ? 0 : o.my || 0, m: W < 820 });
    cam.aspect = W / H; cam.position.z = H / (tan * o.s);   // two units of the scene come out s pixels long
    cam.setViewOffset(W, H, (.5 - o.c[0]) * W, (.5 - o.c[1]) * H, W, H);
    const u = pass.uniforms, cw = W < 820 ? 6.5 : 8; u.res.value.set(W, H); u.cell.value.set(cw, cw * 1.6); u.lod.value = Math.log2(cw * 1.2 * quality);
    u.split.value = o.split; u.slope.value = o.slope || 0; u.tint.value = tint; u.inked.value = inked; u.lift.value = kind === 'card' ? .3 : 0; u.time.value = t;
    gl.setRenderTarget(rt); gl.clear(); gl.render(sc.s, cam); gl.setRenderTarget(null); gl.render(quad, flat);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.drawImage(gl.domElement, 0, 0);
    if (sc.ball?.visible && o.label) {   // name the request as it travels
      sc.ball.getWorldPosition(v3).project(cam); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H;
      ctx.setTransform(quality, 0, 0, quality, 0, 0); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
      ctx.font = '500 13px "Geist Mono",Consolas,monospace'; ctx.textBaseline = 'middle'; const tw = ctx.measureText(o.label).width + 16;
      ctx.fillStyle = '#d3ff3d'; ctx.beginPath(); ctx.roundRect(x + 16, y - 12, tw, 24, 7); ctx.fill(); ctx.fillStyle = '#07080f'; ctx.fillText(o.label, x + 24, y + 1);
    }
  } };
}
window.STAGE3D = { view };
}
}
