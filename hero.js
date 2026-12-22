// The characters (hero and contact), drawn with one small WebGL shader: the artwork, a solid edge behind it that
// leans away from the pointer, an optional sun, and an ASCII pass that turns everything below a moving line into text.
// Without WebGL, window.HERO stays undefined and main.js shows the plain picture.
{
const RAMP = ' .:-=+*o#%@', GW = 40, GH = 64;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VS = '#version 300 es\nin vec2 p; out vec2 v; void main(){ v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }';
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D art, atl; uniform vec2 res, cell, lean; uniform vec4 box; uniform float split, time, lod; uniform vec3 lime, deep, chars, sun; uniform float dark;
const vec3 PINK = vec3(1., .718, .792);
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec4 pic(vec2 px, float l){   // premultiplied. The upper body sways a little
  vec2 q = (px - box.xy) / box.zw; float up = smoothstep(.65, 0., q.y); q.x -= sin(time * 1.1 - q.y * 2.) * .009 * up; q.y -= sin(time * 1.7) * .003 * up;
  return q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ? vec4(0.) : textureLod(art, q, l);
}
const float N = 26.;
vec2 edge(vec2 px, float l){   // (coverage, depth 0..1) of the solid side
  for (float i = 1.; i <= N; i++) { float a = pic(px - lean * i / N, l).a; if (a > .5) return vec2(1., i / N); } return vec2(0.);
}
void main(){
  vec2 px = v * res, id = floor(px / cell), at = (id + .5) * cell; float x = at.x / res.x;
  float line = split - .14 * (x - .7) + .02 * sin(x * 16. + time * .8) + .012 * sin(x * 37. - time);
  bool text = hash(id) < smoothstep(line - .05, line + .05, at.y / res.y);
  if (!text) { vec4 c = pic(px, 0.); vec2 e = edge(px, 0.); vec4 b = vec4(e.y < .1 ? vec3(.03, .035, .07) : mix(lime, deep, e.y * .75), 1.) * e.x; o = c + b * (1. - c.a); o += vec4(PINK, 1.) * smoothstep(1., -1., distance(px, sun.xy) - sun.z) * (1. - o.a); return; }
  vec4 c = pic(at, lod); vec2 e = edge(at, 0.); float l; vec3 ink;
  if (c.a > .4) { l = dot(c.rgb / c.a, vec3(.3, .59, .11)); l = mix(.14 + l * .8, .95 - l * .7, dark);   // dark ink on a light panel is the other way round
    ink = chars; } else if (e.x > 0.) { l = .62 - e.y * .3; ink = lime; }
  else if (distance(at, sun.xy) < sun.z) { l = mix(.72, .2, clamp((at.y / res.y - line) * 3.2, 0., 1.)) + (hash(id + 7.) - .5) * .12; ink = PINK; } else { o = vec4(0.); return; }
  float n = ${RAMP.length}., g = min(floor(l * n), n - 1.), k = texture(atl, vec2((g + fract(px.x / cell.x)) / n, fract(px.y / cell.y))).r;
  o = vec4(ink, 1.) * k * (.65 + .35 * l);
}`;
function view(canvas, src, { edge = [.827, 1, .239], deep = [.45, .62, .02], text = [1, 1, 1], dark = 0 } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(prog, h); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(prog, n), U = Object.fromEntries(['art', 'atl', 'res', 'cell', 'lean', 'box', 'split', 'time', 'lod'].map(n => [n, u(n)])); gl.uniform1i(U.art, 0); gl.uniform1i(U.atl, 1); gl.uniform3fv(u('lime'), edge); gl.uniform3fv(u('deep'), deep); gl.uniform3fv(u('chars'), text); gl.uniform1f(u('dark'), dark); const sunAt = u('sun');
  const load = (unit, source, mip) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const glyphs = () => {
    const c = document.createElement('canvas'); c.width = GW * RAMP.length; c.height = GH; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, GH); x.fillStyle = '#fff'; x.font = '500 58px "Geist Mono",Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [...RAMP].forEach((g, i) => x.fillText(g, (i + .5) * GW, GH / 2 + 2)); load(1, c); last = '';
  };
  let ratio = 0, seen = true, last = '', slow = 0, prev = 0, quality = Math.min(devicePixelRatio || 1, 2);
  glyphs(); document.fonts?.load('500 58px "Geist Mono"').then(glyphs, () => {});
  const img = new Image(); let tall = 1; img.onload = () => { load(0, img, true); ratio = img.width / img.height; tall = img.height; last = ''; }; img.src = src;
  new IntersectionObserver(e => seen = e[0].isIntersecting).observe(canvas);
  // x: centre, top and height of the figure in page pixels, mx / my: pointer -1..1, split: where the text begins, 0..1
  return { get seen() { return seen; }, draw(now, { x, top, height, mx, my, split, sun = [0, 0, 0] }) {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!ratio || !W) return;
    const gap = now - prev; prev = now; if (gap > 34 && gap < 300) { if (++slow > 50 && quality > 1) quality = 1, slow = 0; } else if (slow) slow--;   // ease off if the machine can't keep up
    const w = Math.round(W * quality), h = Math.round(H * quality); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; last = ''; }
    if (calm) { mx = my = 0; const k = [w, h, x, top, height, split].join(); if (k === last) return; last = k; }
    const cw = W < 820 ? 6 : 8, d = height * .05; gl.viewport(0, 0, w, h);
    gl.uniform2f(U.res, W, H); gl.uniform2f(U.cell, cw, cw * 1.6); gl.uniform2f(U.lean, d * (-.75 - mx * .9), d * (.35 - my * .5)); gl.uniform4f(U.box, x - height * ratio / 2 + mx * 8, top + my * 5, height * ratio, height);
    gl.uniform1f(U.split, split); gl.uniform3fv(sunAt, sun); gl.uniform1f(U.time, calm ? 0 : now * .001); gl.uniform1f(U.lod, Math.max(0, Math.log2(cw * tall / height))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } };
}
window.HERO = { view };
}
