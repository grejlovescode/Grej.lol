type Colour = [number, number, number];
const rgb = (hex: string): Colour => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Colour;

const VERTEX = 'attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }';
// Noise that bends more noise: slow smoke in the three colours of a song.
const FRAGMENT = `precision highp float;
uniform vec2 size; uniform float clock, beat; uniform vec3 shade, body, light;
float speck(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float grain(vec2 p) {
  vec2 cell = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(speck(cell), speck(cell + vec2(1, 0)), f.x), mix(speck(cell + vec2(0, 1)), speck(cell + vec2(1, 1)), f.x), f.y);
}
float smoke(vec2 p) { return 0.55 * grain(p) + 0.3 * grain(p * 2.1 + 7.0) + 0.15 * grain(p * 4.3 + 19.0); }
void main() {
  vec2 p = gl_FragCoord.xy / size.y * 1.5;
  vec2 bend = vec2(smoke(p + clock * 0.11), smoke(p + 11.0 - clock * 0.09));
  float body_ = smoothstep(0.3, 0.72, smoke(p * 0.8 + bend * 2.4)), glint = smoothstep(0.56, 0.9, smoke(p * 0.9 - bend * 1.9 + 4.0));
  vec3 colour = mix(mix(shade, body, body_), light, glint * 0.4);
  gl_FragColor = vec4(colour * (0.84 + 0.4 * beat), 1.0);
}`;

/** The page's moving background. Colours given to `wear` fade in; `paint` draws one frame. Without WebGL there is only the page's own dark. */
export function glow(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const where = Object.fromEntries(['size', 'clock', 'beat', 'shade', 'body', 'light'].map((name) => [name, gl.getUniformLocation(program, name)]));
  gl.uniform2f(where.size!, canvas.width, canvas.height);

  let now: Colour[] | null = null, next: Colour[] = [];
  return {
    wear(colours: string[]) { next = colours.map(rgb); now ??= next.map((c) => [...c]); },
    /** fade: how much of the way to the new colours to go in this frame, 0 to 1. */
    paint(clock: number, beat: number, fade: number) {
      if (!now) return;
      now.forEach((colour, i) => colour.forEach((v, k) => { colour[k] = v + (next[i]![k]! - v) * fade; }));
      ['shade', 'body', 'light'].forEach((name, i) => gl.uniform3fv(where[name]!, now![i]!));
      gl.uniform1f(where.clock!, clock);
      gl.uniform1f(where.beat!, beat);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
