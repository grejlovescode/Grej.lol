// The WebGL objects: an anime girl on a graphics card (hero), a processor that comes apart (kernel) and four mechanical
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

/* ---------- the girl on the graphics card: a small cel-shaded figure, facing +z, seated at y = 0 ---------- */
function otaku() {
  const steps = document.createElement('canvas'); steps.width = 3; steps.height = 1; const sc = steps.getContext('2d'); ['#8f8f8f', '#d9d9d9', '#fff'].forEach((c, i) => { sc.fillStyle = c; sc.fillRect(i, 0, 1, 1); });
  const ramp = new T.CanvasTexture(steps); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.generateMipmaps = false;
  const toon = c => new T.MeshToonMaterial({ color: c, gradientMap: ramp }), line = new T.MeshBasicMaterial({ color: '#150a24', side: T.BackSide });
  const skin = toon('#ffdcc8'), hair = toon('#ff86bd'), tip = toon('#ffb9da'), cloth = toon('#1b2038'), lime = toon('#d3ff3d'), white = toon('#ffffff'), black = toon('#171a2b');
  // a mesh with an ink outline: the same shape again, pushed out along its normals and seen from behind
  const part = (to, geo, mat, x = 0, y = 0, z = 0, w = .014) => {
    const g = new T.Group(); g.position.set(x, y, z); g.add(new T.Mesh(geo, mat)); to.add(g);
    if (w) { const o = geo.clone(), p = o.attributes.position, n = o.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); g.add(new T.Mesh(o, line)); }
    return g;
  };
  // a tube along points whose thickness follows shape(0..1): hair, arms and legs
  const limb = (pts, shape, seg = 28, rad = 12) => {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, seg, 1, rad), p = g.attributes.position, q = new T.Vector3();
    for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const r = Math.max(.002, shape(i / seg)); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r); } }
    return g;
  };
  const strand = (pts, r) => limb(pts, t => r * Math.pow(Math.sin(Math.PI * Math.min(1, .28 + t * .72)), .8));
  const me = new T.Group(), body = new T.Group(), head = new T.Group(); me.add(body, head); head.position.y = 1.22;

  // body: an oversized hoodie, shorts, socks and trainers
  part(body, new T.LatheGeometry([[.001, 0], [.34, 0], [.4, .06], [.38, .25], [.3, .5], [.2, .7], [.1, .78], [.001, .79]].map(p => new T.Vector2(...p)), 32), cloth, 0, .02);
  part(body, new T.TubeGeometry(new T.CatmullRomCurve3([[.2, .74, .02], [.08, .69, .19], [-.08, .69, .19], [-.2, .74, .02], [-.13, .76, -.17], [.13, .76, -.17]].map(p => new T.Vector3(...p)), true), 40, .075, 10, true), cloth);
  for (const d of [-1, 1]) {
    part(body, limb([[d * .07, .67, .26], [d * .08, .55, .32], [d * .075, .44, .37]], () => .013, 10, 8), lime, 0, 0, 0, 0);
    part(body, limb([[d * .25, .62, 0], [d * .43, .42, .08], [d * .38, .3, .3], [d * .2, .34, .5]], t => .1 + t * .025), cloth);
    part(body, limb([[d * .23, .335, .47], [d * .19, .35, .53]], () => .125, 6), lime, 0, 0, 0, .012);
    part(body, new T.SphereGeometry(.085, 18, 14), skin, d * .17, .36, .59);
  }
  const legs = [-1, 1].map(d => {
    const g = new T.Group(); g.position.set(d * .17, .1, .5); body.add(g);
    part(body, limb([[d * .15, .1, .05], [d * .17, .11, .3], [d * .17, .1, .52]], () => .135), black);
    part(g, limb([[0, 0, 0], [0, -.16, .05], [0, -.34, .03]], () => .098), skin); part(g, limb([[0, -.27, .04], [0, -.45, .02], [0, -.6, .0]], () => .108), white); part(g, limb([[0, -.29, .04], [0, -.33, .035]], () => .114, 4), lime, 0, 0, 0, 0);
    const shoe = new T.SphereGeometry(.15, 24, 16).scale(.92, .72, 1.4); part(g, shoe, lime, 0, -.68, .08); part(g, new T.SphereGeometry(.15, 24, 10).scale(.98, .3, 1.46), white, 0, -.76, .08);
    return g;
  });
  // the handheld console
  const pad = new T.Group(); pad.position.set(0, .41, .63); pad.rotation.x = -.7; body.add(pad);
  part(pad, solid(roundRect(.5, .24, .09), .06, .015), white, 0, 0, 0, .01); add(pad, solid(roundRect(.25, .18, .02), .012, .003), glow('#7f95ff', 1.4), 0, 0, .034);
  for (const d of [-1, 1]) add(pad, new T.CylinderGeometry(.028, .028, .03, 14).rotateX(Math.PI / 2), glow(d < 0 ? '#2b46ff' : '#ff4f9a', 1), d * .185, .02, .035);

  // head, with a softly pointed chin
  const R = .5, form = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 - .3 * Math.pow(-y / R, 1.6) : 1; p.setXYZ(i, p.getX(i) * k * 1.02, y * .95, p.getZ(i) * k * .95); } g.computeVertexNormals(); return g; };
  part(head, form(new T.SphereGeometry(R, 48, 36)), skin);
  // the face is painted flat, then projected onto the front of the head
  const face = shut => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const d of [-1, 1]) {
      x.save(); x.translate(512 + d * 196, 590); x.scale(d, 1);
      x.fillStyle = '#ff7f9e66'; x.beginPath(); x.ellipse(62, 128, 62, 28, 0, 0, 7); x.fill();
      x.strokeStyle = '#2a1030';
      if (shut) { x.lineWidth = 17; x.beginPath(); x.moveTo(-84, 14); x.quadraticCurveTo(0, 74, 88, 10); x.stroke(); }
      else {
        x.save(); x.beginPath(); x.ellipse(0, 0, 80, 108, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); x.clip();
        const g = x.createLinearGradient(0, -100, 0, 100); g.addColorStop(0, '#0d1a80'); g.addColorStop(.5, '#2b5cff'); g.addColorStop(1, '#8ff0ff'); x.fillStyle = g; x.beginPath(); x.ellipse(-6, 8, 66, 98, 0, 0, 7); x.fill();
        x.fillStyle = '#070b38'; x.beginPath(); x.ellipse(-6, 4, 28, 46, 0, 0, 7); x.fill(); x.fillStyle = '#0a103f55'; x.fillRect(-90, -110, 180, 46); x.restore();
        x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-d * 26, -40, 23, 31, 0, 0, 7); x.fill(); x.beginPath(); x.arc(d * 24, 46, 12, 0, 7); x.fill();
        x.lineWidth = 21; x.beginPath(); x.moveTo(-82, -52); x.quadraticCurveTo(-14, -140, 84, -48); x.stroke(); x.lineWidth = 13; x.beginPath(); x.moveTo(70, -66); x.lineTo(114, -84); x.moveTo(82, -44); x.lineTo(120, -50); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(-34, 110); x.quadraticCurveTo(10, 120, 52, 90); x.stroke();
      }
      x.strokeStyle = '#b84a80'; x.lineWidth = 12; x.beginPath(); x.moveTo(-54, -168); x.quadraticCurveTo(10, -196, 76, -160); x.stroke(); x.restore();
    }
    x.strokeStyle = '#8a2f45'; x.fillStyle = '#e2566f'; x.lineWidth = 9; x.beginPath(); x.moveTo(474, 762); x.quadraticCurveTo(512, 782, 550, 762); x.quadraticCurveTo(540, 822, 512, 822); x.quadraticCurveTo(484, 822, 474, 762); x.fill(); x.stroke();
    const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 8;
    const g = form(new T.SphereGeometry(R * 1.006, 48, 36, 0, Math.PI)), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / (R * 2.04) + .5, p.getY(i) / (R * 1.92) + .5);
    return add(head, g, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  };
  const awake = face(false), blink = face(true);

  // hair: a shell over the back and crown, a fringe, side locks and two tails
  part(head, new T.SphereGeometry(.545, 40, 28, Math.PI, Math.PI, 0, 2.3), hair, 0, .02, 0); part(head, new T.SphereGeometry(.55, 40, 16, 0, TAU, 0, .82), hair, 0, .015, 0, 0);
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .29, e = a + (i % 2 ? .07 : -.05), y = .13 - Math.abs(i - 4) * .025 + (i % 2) * .05; part(head, strand([[Math.sin(a) * .16, .54, .08], [Math.sin(a) * .47, .4, Math.cos(a) * .42], [Math.sin(a) * .55, .24, Math.cos(a) * .53], [Math.sin(e) * .55, y, Math.cos(e) * .545]], .115), hair, 0, 0, 0, .01); }
  for (const d of [-1, 1]) part(head, strand([[d * .38, .42, .22], [d * .53, .16, .26], [d * .55, -.18, .24], [d * .46, -.52, .27]], .1), hair, 0, 0, 0, .01);
  part(head, strand([[0, .54, .04], [.05, .74, .05], [.2, .8, .09], [.27, .7, .12]], .045), hair, 0, 0, 0, .01);
  const tails = [-1, 1].map(d => {
    const g = new T.Group(); g.position.set(d * .47, .3, -.16); head.add(g);
    part(g, strand([[0, 0, 0], [d * .32, .1, -.03], [d * .55, -.28, 0], [d * .55, -.8, .04], [d * .4, -1.2, .1]], .2), hair); part(g, strand([[d * .1, 0, .06], [d * .42, -.02, .12], [d * .62, -.4, .14], [d * .66, -.95, .14]], .085), tip, 0, 0, 0, .01);
    part(g, new T.SphereGeometry(.1, 18, 12).scale(.75, 1.15, 1.15), lime, d * .07, .03, 0, .012); return g;
  });

  // cat-ear headphones and round glasses
  const arc = (r, a0, a1, n = 20) => new T.CatmullRomCurve3(Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0); }));
  part(head, new T.TubeGeometry(arc(.6, .05, Math.PI - .05), 40, .042, 10), black, 0, .02, -.02);
  for (const d of [-1, 1]) {
    part(head, new T.CylinderGeometry(.19, .19, .13, 32).rotateZ(Math.PI / 2), black, d * .585, .0, -.02); part(head, new T.CylinderGeometry(.13, .13, .04, 32).rotateZ(Math.PI / 2), lime, d * .665, .0, -.02, 0);
    const ear = s => { const e = new T.Shape(); e.moveTo(-.15 * s, 0); e.quadraticCurveTo(-.08 * s, .2 * s, 0, .27 * s); e.quadraticCurveTo(.08 * s, .2 * s, .15 * s, 0); e.closePath(); return e; };
    const g = part(head, solid(ear(1), .08, .02), black, d * .34, .52, -.02); g.rotation.z = -d * .5; const inner = add(g, solid(ear(.6), .02, .005), lime, 0, .03, .045);
    add(head, new T.TubeGeometry(arc(.148, 0, TAU, 30), 48, .011, 8), black, d * .19, -.07, .47).rotation.y = d * .3;
  }
  add(head, new T.CylinderGeometry(.01, .01, .1, 8).rotateZ(Math.PI / 2), black, 0, -.05, .505);

  me.update = (t, mx, my) => {
    const b = t % 3.7, s = calm ? 0 : 1; blink.visible = !calm && (b < .12 || (b > .3 && b < .4)); awake.visible = !blink.visible;
    head.rotation.set(.06 + my * .22 + Math.sin(t * 2.4) * .02 * s, mx * .5, Math.sin(t * 1.2) * .06 * s); body.scale.y = 1 + Math.sin(t * 1.8) * .012 * s;
    legs.forEach((l, i) => l.rotation.x = Math.sin(t * 2.4 + i * Math.PI) * .22 * s); tails.forEach((g, i) => g.rotation.z = Math.sin(t * 1.2 - .7 + i * .3) * .07 * s);
  };
  return me;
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
  // she sits on the far corner, turned to face the viewer
  const girl = otaku(); girl.scale.setScalar(.72); girl.position.set(1.42, .93, .12); girl.rotation.y = .3; root.add(girl); s.add(new T.HemisphereLight('#ffffff', '#c9c4ff', 1.7));
  return { s, update(t, { mx, my }) {
    girl.update(t, mx, my);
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
  uniforms: { tex: { value: rt.texture }, atl: { value: glyphs }, res: { value: new T.Vector2() }, cell: { value: new T.Vector2() }, lod: { value: 3 }, split: { value: .5 }, slope: { value: 0 }, tint: { value: 0 }, inked: { value: 0 }, time: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
  varying vec2 v; uniform sampler2D tex, atl; uniform vec2 res, cell; uniform float lod, split, slope, tint, inked, time;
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
    sc.update(t, { f: o.f || 0, mx: calm ? 0 : o.mx || 0, my: calm ? 0 : o.my || 0 });
    cam.aspect = W / H; cam.position.z = H / (tan * o.s);   // two units of the scene come out s pixels long
    cam.setViewOffset(W, H, (.5 - o.c[0]) * W, (.5 - o.c[1]) * H, W, H);
    const u = pass.uniforms, cw = W < 820 ? 6.5 : 8; u.res.value.set(W, H); u.cell.value.set(cw, cw * 1.6); u.lod.value = Math.log2(cw * 1.2 * quality);
    u.split.value = o.split; u.slope.value = o.slope || 0; u.tint.value = tint; u.inked.value = inked; u.time.value = t;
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
