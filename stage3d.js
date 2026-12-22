// The WebGL objects: a gyroscope of the four privilege rings (hero), the same rings stacked as a
// shaft (kernel) and the logo in solid metal (contact). One renderer draws all three.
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
const chrome = (o = {}) => new T.MeshStandardMaterial({ color: '#eef0f6', metalness: 1, roughness: .16, ...o });
// a flat band with rounded edges, spun into a ring
function band(r, w, d) {
  const pts = [], b = Math.min(w, d) * .32;
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => {
    for (let i = 0; i <= 5; i++) { const a = (q + i / 5) * Math.PI / 2; pts.push(new T.Vector2(r + sx * (d / 2 - b) + Math.cos(a) * b, sy * (w / 2 - b) + Math.sin(a) * b)); }
  });
  pts.push(pts[0].clone());
  return new T.LatheGeometry(pts, 160);
}
// lettering engraved around the outside of a ring
function engraving(text, r, w) {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 96;
  const x = c.getContext('2d'); x.font = '500 58px "Geist Mono",Consolas,monospace'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  const n = Math.max(1, Math.floor(4096 / x.measureText(text + '   ').width));
  for (let i = 0; i < n; i++) x.fillText(text, i * 4096 / n, 52);
  for (let i = 0; i < 256; i++) x.fillRect(i * 16, 0, 3, i % 8 ? 7 : 14);
  const t = new T.CanvasTexture(c); t.anisotropy = 8;
  return new T.Mesh(new T.CylinderGeometry(r, r, w, 160, 1, true), new T.MeshBasicMaterial({ alphaMap: t, color: '#070a1c', transparent: true, depthWrite: false }));
}
const SPEC = [['RING 3 / USER MODE', 2, .46], ['RING 2 / UNUSED', 1.58, .34], ['RING 1 / UNUSED', 1.2, .3], ['RING 0 / KERNEL MODE', .84, .26]];
const rings = () => SPEC.map(([t, r, w]) => {
  const g = new T.Group(), m = new T.Mesh(band(r, w, .17), chrome());
  g.add(m, engraving(t, r + .087, w * .8)); g.mat = m.material; g.r = r; return g;
});
const dummy = new T.Object3D();
function bits(n, r0, r1, flat) {   // loose cubes drifting around the object
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), chrome({ roughness: .3 }), n);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r = r0 + (r1 - r0) * ((i * .618) % 1), s = .022 + .05 * Math.pow((i * .37) % 1, 3);
    dummy.position.set(Math.cos(a) * r, (((i * .7548) % 1) - .5) * flat, Math.sin(a) * r); dummy.rotation.set(i, i * 2, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
  }
  return m;
}
const scene = () => { const s = new T.Scene(); s.environment = env; const k = new T.DirectionalLight('#fff', 1.5); k.position.set(-3, 5, 4); s.add(k); return s; };

/* ---------- the three scenes. Each update() gets the time in seconds and the view options ---------- */
function gyro() {
  const s = scene(), root = new T.Group(), R = rings(), pin = new T.CylinderGeometry(.05, .05, 1, 20);
  s.add(root); let at = root;
  R.forEach((g, i) => {   // each ring hangs from the one outside it, on a pair of pins, like a real gimbal
    at.add(g); at = g;
    if (R[i + 1]) for (const d of [-1, 1]) {
      const p = new T.Mesh(pin, chrome({ roughness: .3 })), a = g.r - .08, b = R[i + 1].r + .08; p.scale.y = a - b;
      if (i % 2) { p.rotation.x = Math.PI / 2; p.position.z = d * (a + b) / 2; } else { p.rotation.z = Math.PI / 2; p.position.x = d * (a + b) / 2; }
      g.add(p);
    }
  });
  const core = new T.Mesh(new T.IcosahedronGeometry(.44, 0), chrome({ color: '#d3ff3d', roughness: .25, flatShading: true, emissive: '#a8e000', emissiveIntensity: .35 }));
  const dust = bits(150, 2.3, 4.2, 2.2); root.add(core, dust);
  return { s, update(t, { mx, my }) {
    root.rotation.set(.95 + my * .22 + Math.sin(t * .3) * .08, 0, -.38 + mx * .16);
    R[0].rotation.y = t * .12;
    R[1].rotation.x = .62 + t * .31; R[2].rotation.z = .8 + t * .42; R[3].rotation.x = 1.1 + t * .6;
    core.rotation.set(t * .5, t * .7, 0); dust.rotation.y = t * .05;
  } };
}
function shaft() {
  const s = scene(), root = new T.Group(), R = rings(), Y = [1.25, .5, -.2, -.95], hot = new T.Color('#d3ff3d'), cold = new T.Color('#eef0f6'), off = new T.Color('#5d6275');
  R.forEach((g, i) => { g.position.y = Y[i]; root.add(g); });
  const core = new T.Mesh(new T.IcosahedronGeometry(.4, 0), chrome({ color: '#d3ff3d', roughness: .25, flatShading: true, emissive: '#a8e000', emissiveIntensity: .5 })); core.position.y = -1.75;
  const ball = new T.Mesh(new T.SphereGeometry(.11, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(4, 3.6, 3.4) })), dust = bits(90, 2.3, 4, 4);
  root.add(core, ball, dust); s.add(root);
  const P = [[2.5, 1.9], [1.8, 1.1], [.62, -.85], [0, -1.28]];   // where the request rests at each step: radius, height
  return { s, ball, update(t, { f, mx, my }) {
    root.rotation.set(.66 + my * .1, 0, -.2 + mx * .08);
    R.forEach((g, i) => {
      g.rotation.y = t * (.1 + i * .05) * (i % 2 ? -1 : 1);
      const k = i === 0 ? clamp(1 - f * 2) : i === 3 ? clamp(1 - Math.abs(f - 2) * 2) : 0; g.mat.color.copy(i === 1 || i === 2 ? off : cold).lerp(hot, k);
    });
    const i = Math.min(2, Math.floor(f)), k = f - i, r = P[i][0] + (P[i + 1][0] - P[i][0]) * k, y = P[i][1] + (P[i + 1][1] - P[i][1]) * k, a = f * 2.1 + .5 + t * .25;
    ball.position.set(Math.cos(a) * r, y, Math.sin(a) * r); ball.visible = f > .15;
    core.rotation.set(t * .4, t * .6, 0); core.scale.setScalar(1 + clamp(f - 2) * .3); dust.rotation.y = t * .06;
  } };
}
function logo() {
  const s = scene(), g = new T.Shape(), a = Math.PI / 4;   // the G from the icon, as a solid
  g.absarc(0, 0, 9.8, a, TAU + Math.asin(1.8 / 9.8), false); g.lineTo(-1.3, 1.8); g.lineTo(-1.3, -1.8);
  g.absarc(0, 0, 6.2, TAU - Math.asin(1.8 / 6.2), a, true); g.closePath();
  const geo = new T.ExtrudeGeometry(g, { depth: 4, bevelEnabled: true, bevelThickness: .55, bevelSize: .5, bevelSegments: 5, curveSegments: 72 }); geo.center(); geo.scale(.19, .19, .19);
  const m = new T.Mesh(geo, chrome({ roughness: .2 })), dust = bits(120, 2.3, 4, 3); s.add(m, dust);
  return { s, update(t, { mx, my }) { m.rotation.set(-.12 + my * .25, Math.sin(t * .45) * .75 + mx * .35, .06); dust.rotation.set(.4, t * .06, 0); } };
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
  uniforms: { tex: { value: rt.texture }, atl: { value: glyphs }, res: { value: new T.Vector2() }, cell: { value: new T.Vector2() }, lod: { value: 3 }, split: { value: .5 }, slope: { value: 0 }, tint: { value: 0 }, time: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
  varying vec2 v; uniform sampler2D tex, atl; uniform vec2 res, cell; uniform float lod, split, slope, tint, time;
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
    k *= .55 + .45 * l;
    gl_FragColor = mix(solid, vec4(min(col, 1.) * k, k), on);
  }` });
const quad = new T.Scene(), qm = new T.Mesh(new T.PlaneGeometry(2, 2), pass); qm.frustumCulled = false; quad.add(qm);
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), cam = new T.PerspectiveCamera(FOV, 1, .1, 60), tan = Math.tan(FOV * Math.PI / 360), v3 = new T.Vector3();

let quality = Math.min(devicePixelRatio || 1, 1.75), slow = 0, prev = 0, stamp = 0;
document.fonts?.load('500 58px "Geist Mono"').then(() => { ink(); stamp++; }, () => {});
const builders = { gyro, shaft, logo };
function view(canvas, { kind, tint = 0 }) {
  const ctx = canvas.getContext('2d'); let seen = false, sc = null, key = '';
  new IntersectionObserver(e => seen = e[0].isIntersecting).observe(canvas);
  return { get seen() { return seen; }, draw(now, o) {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
    sc ??= builders[kind]();
    // drop resolution once if the machine can't keep up
    const gap = now - prev; prev = now; if (gap > 34 && gap < 300) { if (++slow > 50 && quality > 1) { quality = 1; slow = 0; } } else if (slow) slow--;
    const w = Math.round(W * quality), h = Math.round(H * quality);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; key = ''; }
    // reduced motion: only redraw when something other than time changed
    if (calm) { const sig = [w, h, o.f, o.split, o.s, ...o.c, stamp].join(); if (sig === key) return; key = sig; }
    if (gl.domElement.width !== w || gl.domElement.height !== h) { gl.setSize(w, h, false); rt.setSize(w, h); }
    const t = calm ? 3 : now * .001;
    sc.update(t, { f: o.f || 0, mx: calm ? 0 : o.mx || 0, my: calm ? 0 : o.my || 0 });
    cam.aspect = W / H; cam.position.z = H / (tan * o.s);   // the outer ring comes out s pixels in radius
    cam.setViewOffset(W, H, (.5 - o.c[0]) * W, (.5 - o.c[1]) * H, W, H);
    const u = pass.uniforms, cw = W < 820 ? 6.5 : 8; u.res.value.set(W, H); u.cell.value.set(cw, cw * 1.6); u.lod.value = Math.log2(cw * 1.2 * quality);
    u.split.value = o.split; u.slope.value = o.slope || 0; u.tint.value = tint; u.time.value = t;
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
