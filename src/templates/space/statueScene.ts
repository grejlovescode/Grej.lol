import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, DoubleSide, FogExp2, Mesh,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Points, Scene, ShaderMaterial, SpotLight, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Tint = { to: string; accent: string };
/** intro: seconds since the opening began. Infinity skips it. */
type View = { x: number; y: number; beat: number; scroll: number; intro: number };

/** The opening: close to the veiled face, looking up. The lights catch behind it, and the camera falls back as the name lands. */
const OPENING = { from: [0.42, 1.24, 0.98], at: [0.02, 1.46, 0.14] } as const;
const ramp = (t: number, start: number, end: number) => { const p = Math.min(1, Math.max(0, (t - start) / (end - start))); return p * p * (3 - 2 * p); };

/** Where the camera stands and looks for each screen of scrolling. After the last one it starts over. */
const SHOTS: { from: [number, number, number]; at: [number, number, number]; key: number; rim: number }[] = [
  { from: [0.1, 0.5, 4.05], at: [0, 0.86, 0], key: 1.9, rim: 1.5 },
  { from: [0.5, 1.28, 1.35], at: [0.02, 1.43, 0.2], key: 0.8, rim: 1.5 },
  { from: [-1.15, 0.95, 1.55], at: [-0.16, 0.72, 0.2], key: 1.15, rim: 0.9 },
  { from: [1.9, 0.22, 1.7], at: [0, 0.98, 0], key: 0.65, rim: 2 },
  { from: [-0.75, 2.5, 2.1], at: [0, 0.95, 0], key: 1.3, rim: 1 },
];
const EMBERS = 900;
const WARM = new Color(1, 0.72, 0.62);

const beamShader = {
  vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform vec3 color;uniform float time,power;varying vec2 u;varying vec3 n,v;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float edge=pow(abs(dot(normalize(n),normalize(v))),2.6);float smoke=.55+.6*s(vec2(u.x*14.,u.y*3.+time*.12))*s(vec2(u.x*6.-time*.05,u.y*5.));gl_FragColor=vec4(color,edge*smoke*pow(u.y,1.5)*power);}`,
};
const emberShader = {
  vertexShader: `attribute vec4 seeds;uniform float time,size,rise;varying float a;
void main(){float seed=seeds.x;float t=fract(seeds.y+time*(.018+.03*seed)+rise*(.05+.1*seed));float turn=seeds.z*6.2832+time*.13*(.4+seed)+t*2.6;float r=.35+2.1*seeds.w+.25*sin(time*.4+seed*50.);
vec3 p=vec3(cos(turn)*r,t*3.1-.15,sin(turn)*r-.2);vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(0.,.12,t)*smoothstep(1.,.55,t)*(.45+.55*sin(time*(2.+5.*seed)+seed*80.));gl_Position=projectionMatrix*m;gl_PointSize=min(size*(.25+1.6*seed*seed*seeds.z)/-m.z,size*.09*6.);}`,
  fragmentShader: 'uniform vec3 color;uniform float power;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*5.)-.007;if(g<0.)discard;gl_FragColor=vec4(mix(color,vec3(1.,.82,.7),g*g*.6),g*a*power);}',
};

/** The statue, its light and the embers. Everything glows in the page's accent color. */
export async function openStatue(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  try {
    const { scene: figure } = await new GLTFLoader().loadAsync('/samples/statue/statue.gltf');
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // the lights and the statue stand still, so one shadow is enough
    renderer.shadowMap.needsUpdate = true;

    const scene = new Scene();
    const fog = new FogExp2(0, 0.17);
    scene.fog = fog;
    scene.background = new Color(0);
    const camera = new PerspectiveCamera(30, 1, 0.05, 40);

    figure.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.castShadow = o.receiveShadow = true;
      const stone = o.material as MeshStandardMaterial;
      stone.normalScale.setScalar(1.25);
      stone.map!.anisotropy = stone.normalMap!.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    });
    scene.add(figure);

    const floor = new Mesh(new CircleGeometry(14, 64), new MeshStandardMaterial({ color: 0x4a4646, roughness: 0.55, metalness: 0.1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.004;
    floor.receiveShadow = true;
    scene.add(floor);

    const spot = (x: number, y: number, z: number, power: number, angle: number, soft: number, aim: [number, number, number] = [0, 0.85, 0]) => {
      const light = new SpotLight(0xffffff, power, 0, angle, soft, 2);
      light.position.set(x, y, z);
      light.target.position.set(...aim);
      scene.add(light, light.target);
      return light;
    };
    const key = spot(-1.5, 4.1, 2.5, 150, 0.42, 0.85);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1.5;
    key.shadow.camera.far = 9;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.012;
    const rims = [spot(2.4, 2.3, -2.2, 150, 0.6, 0.8), spot(-2.7, 1.5, -1.9, 110, 0.6, 0.8)];
    const crown = spot(0.1, 5, -0.7, 90, 0.26, 1, [0, 0, 0.1]);
    const fill = spot(1.7, 0.5, 3.4, 7, 0.6, 1);
    const ambient = new AmbientLight(0xffffff, 0.09);
    scene.add(ambient);

    const color = new Color();
    const glow = { transparent: true, depthWrite: false, blending: AdditiveBlending };
    const beam = new Mesh(new ConeGeometry(1.5, 5.6, 72, 1, true), new ShaderMaterial({ ...beamShader, ...glow, side: DoubleSide, uniforms: { color: { value: color }, time: { value: 0 }, power: { value: 0.3 } } }));
    beam.position.set(0, 2.75, -0.35);
    scene.add(beam);
    const seeds = new BufferGeometry();
    seeds.setAttribute('position', new BufferAttribute(new Float32Array(EMBERS * 3), 3));
    seeds.setAttribute('seeds', new BufferAttribute(Float32Array.from({ length: EMBERS * 4 }, Math.random), 4));
    const embers = new Points(seeds, new ShaderMaterial({ ...emberShader, ...glow, uniforms: { color: { value: color }, time: { value: 0 }, size: { value: 1 }, rise: { value: 0 }, power: { value: 0.9 } } }));
    embers.frustumCulled = false;
    scene.add(embers);

    const from = new Vector3(), at = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3();
    let width = 1, height = 1;
    return {
      resize(w: number, h: number, ratio: number) {
        width = Math.max(1, w); height = Math.max(1, h);
        renderer.setPixelRatio(ratio);
        renderer.setSize(width, height, false);
        embers.material.uniforms.size!.value = height * ratio * 0.055;
      },
      draw({ to, accent }: Tint, time: number, { x, y, beat, scroll, intro }: View) {
        color.set(accent);
        for (const light of [key, crown, fill, ...rims]) light.color.copy(color);
        key.color.lerp(WARM, 0.1);
        ambient.color.copy(color);
        fog.color.set(to).multiplyScalar(0.6).lerp(color, 0.012);
        (scene.background as Color).copy(fog.color);

        const step = Math.floor(scroll), part = scroll - step;
        const e = part * part * (3 - 2 * part);
        const one = SHOTS[step % SHOTS.length]!, two = SHOTS[(step + 1) % SHOTS.length]!;
        from.fromArray(one.from).lerp(b.fromArray(two.from), e);
        at.fromArray(one.at).lerp(b.fromArray(two.at), e);
        // Round the statue, never through it: the distance changes evenly while the direction turns.
        const far = (shot: typeof one) => Math.hypot(...shot.from.map((v, i) => v - shot.at[i]!));
        a.copy(from).sub(at).setLength(far(one) * (1 - e) + far(two) * e);
        const back = ramp(intro, 1.5, 4.4);
        if (back < 1) {
          // The same way round as between two screens.
          const wide = a.length();
          const near = b.fromArray(OPENING.from).sub(c.fromArray(OPENING.at)).length();
          a.normalize().lerp(b.normalize(), 1 - back).setLength(near + (wide - near) * back * back);
          at.lerp(c, 1 - back);
        }
        a.applyAxisAngle(camera.up, x * 0.13 + Math.sin(time * 0.17) * 0.03);
        a.y += y * 0.1;
        camera.position.copy(at).add(a);
        camera.lookAt(at);
        // A phone held upright is narrow, so it stands further back.
        const aspect = width / height;
        camera.aspect = aspect;
        camera.fov = aspect < 0.8 ? 30 + (0.8 - aspect) * 26 : 30;
        // From the second screen on there is text on one side, so the statue moves to the other.
        const aside = aspect > 1.15 ? Math.min(1, scroll) * 0.17 : 0;
        camera.setViewOffset(width, height, -aside * width, 0, width, height);

        const flicker = 1 + Math.sin(time * 7.3) * 0.015 + Math.sin(time * 3.1) * 0.03 + beat * 0.5;
        // Behind the statue first, stuttering like a bulb, then the front, then a flash with the name.
        const catching = intro < 1.5 ? ramp(intro, 0.2, 1.4) * (0.55 + 0.45 * Math.sign(Math.sin(intro * 31) + Math.sin(intro * 47))) : 1;
        const front = ramp(intro, 1.4, 3);
        const flash = intro > 2.5 ? 1.6 * Math.exp((2.5 - intro) * 3) : 0;
        crown.intensity = 90 * catching * (1 + flash);
        fill.intensity = 7 * front;
        ambient.intensity = 0.09 * front;
        key.intensity = front * (1 + flash) * 150 * flicker * (one.key + (two.key - one.key) * e);
        rims.forEach((light, i) => { light.intensity = catching * (1 + flash) * [150, 110][i]! * flicker * (one.rim + (two.rim - one.rim) * e); });
        beam.material.uniforms.time!.value = embers.material.uniforms.time!.value = time;
        beam.material.uniforms.power!.value = (0.3 + beat * 0.35 + flash * 0.25) * catching;
        embers.material.uniforms.rise!.value = scroll;
        embers.material.uniforms.power!.value = (0.9 + beat + flash) * ramp(intro, 0.4, 2.4);
        renderer.render(scene, camera);
      },
      close() {
        scene.traverse((o) => {
          if (!(o instanceof Mesh || o instanceof Points)) return;
          o.geometry.dispose();
          if (o.material instanceof MeshStandardMaterial) for (const map of [o.material.map, o.material.normalMap, o.material.roughnessMap]) map?.dispose();
          o.material.dispose();
        });
        renderer.dispose();
      },
    };
  } catch (error) {
    renderer.dispose();
    throw error;
  }
}
