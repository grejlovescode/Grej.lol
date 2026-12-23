// Renders the artwork used by the sample sites (public/samples). It is generated
// from the shaders below, so there is no third-party image to license.
// Run: node scripts/render-samples.mjs   (needs Playwright's Chromium)
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const common = `precision highp float; uniform vec2 R; uniform float S;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+S)*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}`;

// Night ridges with one warm source behind the haze.
const night = `${common}
void main(){vec2 u=gl_FragCoord.xy/R;float x=u.x*R.x/R.y;vec2 m=vec2(.35+.7*fract(S*.61),.55+.12*fract(S*.3));float d=distance(vec2(x,u.y),m);
vec3 c=mix(vec3(.20,.12,.08),vec3(.02,.018,.022),smoothstep(.05,1.,u.y));c+=vec3(1.,.62,.30)*(.16/(d*d*9.+.13))*.55;c+=vec3(1.,.86,.66)*smoothstep(.085,.08,d);
c*=.55+.75*fbm(vec2(x*1.6,u.y*7.)+S);
for(int i=0;i<6;i++){float k=float(i);float y=.52-k*.085+.24*(fbm(vec2(x*(1.2+k*.5)+k*9.,k))-.5);float w=smoothstep(y+.0025,y-.0025,u.y);vec3 g=mix(vec3(.34,.18,.10),vec3(.012,.010,.012),k/5.);g+=vec3(.5,.26,.12)*exp(-abs(u.y-y)*16.)*(1.-k/6.)*.5;c=mix(c,g,w);c=mix(c,vec3(.42,.23,.13),(1.-w)*exp(-abs(u.y-y)*9.)*.16*(1.-k/6.));}
c+=(h(gl_FragCoord.xy)-.5)*.07;gl_FragColor=vec4(c,1.);}`;

// Slow smoke with one colour of light in it.
const smoke = `${common}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec2 p=u*.9+S;vec2 q=vec2(fbm(p+1.3),fbm(p+5.2));vec2 r=vec2(fbm(p+3.*q+1.7),fbm(p+3.*q+9.2));float f=fbm(p+3.2*r);
vec3 tint=S>20.?vec3(1.,.20,.20):fract(S*.37)>.66?vec3(1.,.52,.64):fract(S*.37)>.33?vec3(.62,.85,.80):vec3(.82);float l=smoothstep(.36,.92,f)*(1.-.45*length(u*vec2(.5,.8)));vec3 c=mix(vec3(.022,.020,.023),tint,pow(max(l,0.),1.9)*.95);c+=tint*.10*pow(max(1.-length(u-vec2(.7,.5)),0.),2.);
c+=(h(gl_FragCoord.xy)-.5)*.04;gl_FragColor=vec4(c,1.);}`;

// Clear night over a dark tree line.
const sky = `${common}
void main(){vec2 u=gl_FragCoord.xy/R;float x=u.x*R.x/R.y;bool w=fract(S*.5)>.4;vec3 lo=w?vec3(.86,.42,.30):vec3(.30,.50,.40),mi=w?vec3(.26,.17,.28):vec3(.06,.16,.15),hi=w?vec3(.03,.04,.09):vec3(.01,.03,.04);
vec3 c=mix(lo,mi,smoothstep(.12,.42,u.y));c=mix(c,hi,smoothstep(.34,.9,u.y));float m=fbm(vec2(x*2.4+u.y*2.,u.y*3.-x)+S);c+=(w?vec3(.20,.14,.22):vec3(.08,.22,.17))*smoothstep(.5,.85,m)*u.y;
vec2 g=gl_FragCoord.xy/3.;vec2 id=floor(g);float s=h(id);c+=step(.9965,s)*vec3(1.)*(.3+.7*h(id+9.))*smoothstep(.25,.6,u.y)*smoothstep(.55,.1,length(fract(g)-.5));
float t=.10+.05*fbm(vec2(x*2.,S));float k=floor(x*70.);float tr=t+.075*h(vec2(k,2.))*(1.-abs(fract(x*70.)-.5)*2.)+.035*fbm(vec2(x*30.,1.));c=mix(c,vec3(.012,.012,.016),smoothstep(tr+.002,tr-.002,u.y));
c+=(h(gl_FragCoord.xy)-.5)*.035;gl_FragColor=vec4(c,1.);}`;

// Petals falling through moonlight, some of them close to the lens.
const petals = `${common}
float petal(vec2 p,float b){p.x+=.12*p.y*p.y;float w=.62*sqrt(max(0.,1.-p.x*p.x))*(1.-.38*p.x);float d=abs(p.y)-w;return smoothstep(b,-b,d)*smoothstep(1.,.86,abs(p.x));}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec2 m=vec2(.75-1.5*fract(S*.43),.35);float d=length(u-m);
vec3 c=mix(vec3(.30,.15,.20),vec3(.045,.022,.032),smoothstep(0.,1.9,d));c+=vec3(1.,.80,.84)*(smoothstep(.31,.295,d)*(.62+.25*fbm(u*5.+S))+.05/(d*d+.12));
c*=.72+.5*fbm(u*1.3+S);
float t=-.62+.30*(fbm(vec2(u.x*.9+S,2.))-.5);c=mix(c,vec3(.03,.014,.02),smoothstep(t+.35,t-.3,u.y)*.85);
for(int L=0;L<4;L++){float k=float(L);float z=1.+k*k*.55;float s=5.4/z;vec2 q=u*s+vec2(k*7.3+S,k*3.1-S*.4);q*=rot(.35);vec2 id=floor(q);vec2 f=fract(q)-.5;
if(h(id+k)>.55){f-=(vec2(h(id+3.),h(id+5.))-.5)*.4;f*=rot(h(id+8.)*6.28);f.y/=.35+.65*h(id+11.);float a=petal(f*(5.2-1.2*h(id+2.)),.05+.05*k);
vec3 g=mix(vec3(.62,.28,.38),vec3(1.,.78,.84),h(id+6.));g*=.55+.6*smoothstep(1.6,0.,d)+.1*k;c=mix(c,g,a*(k<3.?.9:.55));}}
c+=(h(gl_FragCoord.xy)-.5)*.045;gl_FragColor=vec4(c,1.);}`;

// Wet street, late. Windows above, their reflection below.
const city = `${common}
vec3 town(vec2 p){vec3 c=mix(vec3(.17,.24,.33),vec3(.025,.035,.055),smoothstep(0.,1.1,p.y));c+=vec3(.10,.13,.17)*fbm(p*vec2(1.5,4.)+S);
for(int i=0;i<4;i++){float k=float(i);float w=.30-.02*k;float x=p.x+k*3.7+S;float id=floor(x/w);float top=(.92-.19*k)*(.45+.65*h(vec2(id,k)));float f=fract(x/w);
if(p.y<top&&f>.04){vec3 b=mix(vec3(.10,.145,.20),vec3(.016,.021,.030),k/3.);vec2 g=vec2(f*7.,p.y*34.);vec2 gi=floor(g),gf=fract(g);float on=step(.80-.03*k,h(gi+id*13.+k*5.));float s=step(.18,gf.x)*step(gf.x,.82)*step(.2,gf.y)*step(gf.y,.75);
vec3 l=h(gi+id)>.3?vec3(1.,.70,.38):vec3(.60,.82,1.);b+=l*on*s*(.25+.55*h(gi+id+7.))*(.45+.18*k);c=b;}}return c;}
void main(){vec2 u=gl_FragCoord.xy/R;float a=R.x/R.y;float y=.30;vec2 p=vec2(u.x*a,(u.y-y)/(1.-y));vec3 c;if(u.y>y)c=town(p);else{float e=(y-u.y)/y;vec3 s=vec3(0.);for(int i=0;i<14;i++){float k=float(i)/13.;s+=town(vec2(p.x+(fbm(vec2(u.x*30.,u.y*90.))-.5)*.05*(1.+e*3.),e*(.25+k*.75)));}c=s/14.*(.95-.5*e)+vec3(.01,.014,.02);}
for(int i=0;i<16;i++){float k=float(i);vec2 q=vec2(h(vec2(k,1.))*a,y+.02+.17*h(vec2(k,2.)));float r=.018+.045*h(vec2(k,3.));float d=length(vec2(u.x*a,u.y)-q);vec3 l=h(vec2(k,4.))>.6?vec3(1.,.36,.28):h(vec2(k,4.))>.3?vec3(1.,.74,.42):vec3(.50,.78,1.);c+=l*smoothstep(r,r*.86,d)*(.16+.16*smoothstep(r*.6,r,d));}
c+=(h(gl_FragCoord.xy)-.5)*.045;gl_FragColor=vec4(c,1.);}`;

// Pale hills in morning fog.
const fog = `${common}
void main(){vec2 u=gl_FragCoord.xy/R;float x=u.x*R.x/R.y;vec3 c=mix(vec3(.90,.87,.82),vec3(.97,.96,.94),u.y);float d=distance(vec2(x,u.y),vec2(1.15,.72));c=mix(c,vec3(.80,.32,.22),smoothstep(.071,.067,d)*.85);
for(int i=0;i<6;i++){float k=float(i);float y=.55-k*.095+.22*(fbm(vec2(x*(1.1+k*.45)+k*9.+S,k))-.5);float w=smoothstep(y+.002,y-.002,u.y);vec3 g=mix(vec3(.80,.78,.74),vec3(.44,.43,.42),k/5.);g=mix(g,vec3(.93,.91,.87),smoothstep(0.,.20,y-u.y));c=mix(c,g,w);}
c+=(h(gl_FragCoord.xy)-.5)*.035;gl_FragColor=vec4(c,1.);}`;

const jobs = [
  ['petal-1', petals, 2.6, 1600, 1000], ['petal-2', petals, 6.4, 1600, 1000], ['petal-face', petals, 9.7, 480, 480],
  ['city-1', city, 1.7, 1600, 1000], ['city-2', city, 5.9, 1600, 1000], ['city-face', city, 8.3, 480, 480],
  ['fog-1', fog, 3.3, 1600, 1000], ['smoke-4', smoke, 27.7, 1600, 1000], ['smoke-face', smoke, 32.2, 480, 480], ['sky-face', sky, 6.4, 480, 480],
  ['smoke-1', smoke, 5.6, 1600, 1000], ['smoke-2', smoke, 7.7, 1600, 1000], ['smoke-3', smoke, 12.2, 1600, 1000],
  ['sky-1', sky, 1.4, 1600, 1000], ['sky-2', sky, 4.3, 1600, 1000],
  ['night-1', night, 1.3, 1600, 1000], ['night-2', night, 5.2, 1400, 700], ['night-3', night, 9.9, 1400, 700], ['night-face', night, 3.4, 480, 640],
];

const only = process.argv[2];
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
for (const [name, frag, seed, w, h] of jobs) {
  if (only && !name.startsWith(only)) continue;
  const data = await page.evaluate(([src, s, W, H]) => {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const g = c.getContext('webgl', { preserveDrawingBuffer: true });
    const p = g.createProgram();
    for (const [t, code] of [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, src]]) {
      const sh = g.createShader(t); g.shaderSource(sh, code); g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh));
      g.attachShader(p, sh);
    }
    g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.uniform2f(g.getUniformLocation(p, 'R'), W, H); g.uniform1f(g.getUniformLocation(p, 'S'), s);
    g.drawArrays(g.TRIANGLES, 0, 3);
    return c.toDataURL('image/webp', 0.78);
  }, [frag, seed, w, h]);
  await writeFile(`public/samples/${name}.webp`, Buffer.from(data.split(',')[1], 'base64'));
}
await browser.close();
