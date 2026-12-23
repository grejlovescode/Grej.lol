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

// Concrete blocks under one hard light.
const slabs = `${common}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float map(vec3 p){float d=p.y+1.;for(int i=0;i<6;i++){float k=float(i);vec3 q=p-vec3(h(vec2(k,1.))*5.-2.5,h(vec2(k,2.))*1.7-.8,h(vec2(k,3.))*3.-1.);q.xz*=rot(floor(h(vec2(k,4.))*4.)*.785+.2);
float b=box(q,vec3(.25+h(vec2(k,5.))*.9,.3+h(vec2(k,6.))*1.5,.22+h(vec2(k,7.))*.5));if(i==1)b=max(b,-(length(q.xy)-.36));d=min(d,b);}return d;}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 o=vec3(0,.9,-6.5),r=normalize(vec3(u*.62,1.));r.yz*=rot(.1);r.xz*=rot(S*.13);o.xz*=rot(S*.13);
float t=0.,d;for(int i=0;i<140;i++){d=map(o+r*t);if(d<.001||t>30.)break;t+=d*.85;}
vec3 c=vec3(.80,.78,.74);if(t<30.){vec3 p=o+r*t;vec2 e=vec2(.001,0);vec3 N=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
vec3 L=normalize(vec3(-.7,.75,-.55));float s=1.,q=.02;for(int i=0;i<60;i++){float m=map(p+N*.004+L*q);s=min(s,18.*m/q);q+=clamp(m,.01,.2);if(m<.001||q>9.)break;}
float ao=clamp(map(p+N*.35)/.35,0.,1.);vec3 a=vec3(.70,.68,.64)*(.86+.2*fbm(p.xy*7.+p.z*5.));if(fract(S*.37)>.5&&p.x>.4&&p.y>-.99)a=vec3(.88,.20,.06);
c=a*(max(dot(N,L),0.)*clamp(s,0.,1.)*1.15+.2*ao+.1);c=mix(c,vec3(.80,.78,.74),1.-exp(-.0009*t*t*t));}
c+=(h(gl_FragCoord.xy)-.5)*.05;gl_FragColor=vec4(pow(c,vec3(.9)),1.);}`;

// Night ridges with one warm source behind the haze.
const night = `${common}
void main(){vec2 u=gl_FragCoord.xy/R;float x=u.x*R.x/R.y;vec2 m=vec2(.35+.7*fract(S*.61),.55+.12*fract(S*.3));float d=distance(vec2(x,u.y),m);
vec3 c=mix(vec3(.20,.12,.08),vec3(.02,.018,.022),smoothstep(.05,1.,u.y));c+=vec3(1.,.62,.30)*(.16/(d*d*9.+.13))*.55;c+=vec3(1.,.86,.66)*smoothstep(.085,.08,d);
c*=.55+.75*fbm(vec2(x*1.6,u.y*7.)+S);
for(int i=0;i<6;i++){float k=float(i);float y=.52-k*.085+.24*(fbm(vec2(x*(1.2+k*.5)+k*9.,k))-.5);float w=smoothstep(y+.0025,y-.0025,u.y);vec3 g=mix(vec3(.34,.18,.10),vec3(.012,.010,.012),k/5.);g+=vec3(.5,.26,.12)*exp(-abs(u.y-y)*16.)*(1.-k/6.)*.5;c=mix(c,g,w);c=mix(c,vec3(.42,.23,.13),(1.-w)*exp(-abs(u.y-y)*9.)*.16*(1.-k/6.));}
c+=(h(gl_FragCoord.xy)-.5)*.07;gl_FragColor=vec4(c,1.);}`;

// Printed paper shapes, overprinted.
const paper = `${common}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 c=vec3(.93,.93,.90);
for(int i=0;i<7;i++){float k=float(i);vec2 p=u-vec2(h(vec2(k,1.))*3.-1.5,h(vec2(k,2.))*1.7-.85);p*=rot(h(vec2(k,3.))*6.28);float z=.25+.6*h(vec2(k,4.));float f=h(vec2(k,5.));float d=f<.35?length(p)-z:f<.65?max(length(p)-z,p.y):max(abs(p.x)-z*.28,abs(p.y)-z*1.3);
float g=h(vec2(k,6.));vec3 q=g<.35?vec3(.12,.42,.29):g<.55?vec3(.95,.72,.30):g<.75?vec3(.86,.33,.20):vec3(.13,.15,.14);float e=smoothstep(.004,-.004,d+(fbm(p*40.)-.5)*.006);float t=.82+.18*step(.24,fbm(gl_FragCoord.xy*.28));c=mix(c,c*mix(vec3(1.),q,t),e);}
c*=.96+.06*fbm(gl_FragCoord.xy*.08);c+=(h(gl_FragCoord.xy)-.5)*.03;gl_FragColor=vec4(c,1.);}`;

// A face-like signal torn into blocks.
const signal = `${common}
void main(){vec2 u=gl_FragCoord.xy/R;float a=R.x/R.y;float row=floor(u.y*(14.+10.*fract(S*.7)));u.x+=(h(vec2(row,3.))-.5)*.32*step(.55,h(vec2(row,9.)));vec2 b=floor(vec2(u.x*26.*a,u.y*26.));vec2 q=mix(u,b/vec2(26.*a,26.),step(.72,h(floor(b/vec2(5.,2.)))));
vec2 p=vec2((q.x-.5)*a,q.y-.5);float w=fbm(p*3.+S);float r=length(p+vec2(w*.3-.15,0.));float v=sin(r*30.-w*20.+S);float s=smoothstep(-.12,.12,v);
vec3 k=vec3(.07),y=vec3(.86,.855,.83),m=vec3(1.,.31,.51),l=vec3(.98,.97,.95);vec3 c=mix(k,y,s);c=mix(c,m,step(.52,w+.06*s)*step(.72,h(vec2(row,5.))));c=mix(c,l,step(.93,h(vec2(row,b.x*.1)))*s);c*=.94+.06*step(1.,mod(gl_FragCoord.y,4.));gl_FragColor=vec4(c,1.);}`;

// Slow smoke with one colour of light in it.
const smoke = `${common}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec2 p=u*.9+S;vec2 q=vec2(fbm(p+1.3),fbm(p+5.2));vec2 r=vec2(fbm(p+3.*q+1.7),fbm(p+3.*q+9.2));float f=fbm(p+3.2*r);
vec3 tint=fract(S*.37)>.66?vec3(1.,.52,.64):fract(S*.37)>.33?vec3(.62,.85,.80):vec3(.82);float l=smoothstep(.36,.92,f)*(1.-.45*length(u*vec2(.5,.8)));vec3 c=mix(vec3(.022,.020,.023),tint,pow(max(l,0.),1.9)*.95);c+=tint*.10*pow(max(1.-length(u-vec2(.7,.5)),0.),2.);
c+=(h(gl_FragCoord.xy)-.5)*.04;gl_FragColor=vec4(c,1.);}`;

// Clear night over a dark tree line.
const sky = `${common}
void main(){vec2 u=gl_FragCoord.xy/R;float x=u.x*R.x/R.y;bool w=fract(S*.5)>.4;vec3 lo=w?vec3(.86,.42,.30):vec3(.30,.50,.40),mi=w?vec3(.26,.17,.28):vec3(.06,.16,.15),hi=w?vec3(.03,.04,.09):vec3(.01,.03,.04);
vec3 c=mix(lo,mi,smoothstep(.12,.42,u.y));c=mix(c,hi,smoothstep(.34,.9,u.y));float m=fbm(vec2(x*2.4+u.y*2.,u.y*3.-x)+S);c+=(w?vec3(.20,.14,.22):vec3(.08,.22,.17))*smoothstep(.5,.85,m)*u.y;
vec2 g=gl_FragCoord.xy/3.;vec2 id=floor(g);float s=h(id);c+=step(.9965,s)*vec3(1.)*(.3+.7*h(id+9.))*smoothstep(.25,.6,u.y)*smoothstep(.55,.1,length(fract(g)-.5));
float t=.10+.05*fbm(vec2(x*2.,S));float k=floor(x*70.);float tr=t+.075*h(vec2(k,2.))*(1.-abs(fract(x*70.)-.5)*2.)+.035*fbm(vec2(x*30.,1.));c=mix(c,vec3(.012,.012,.016),smoothstep(tr+.002,tr-.002,u.y));
c+=(h(gl_FragCoord.xy)-.5)*.035;gl_FragColor=vec4(c,1.);}`;

const jobs = [
  ['smoke-1', smoke, 5.6, 1600, 1000], ['smoke-2', smoke, 7.7, 1600, 1000], ['smoke-3', smoke, 12.2, 1600, 1000],
  ['sky-1', sky, 1.4, 1600, 1000], ['sky-2', sky, 4.3, 1600, 1000],
  ['slab-1', slabs, 3.1, 1400, 933], ['slab-2', slabs, 8.4, 1200, 900], ['slab-3', slabs, 14.2, 1200, 900], ['slab-face', slabs, 21.7, 700, 700],
  ['night-1', night, 1.3, 1600, 1000], ['night-2', night, 5.2, 1400, 700], ['night-3', night, 9.9, 1400, 700], ['night-face', night, 3.4, 480, 640],
  ['paper-1', paper, 2.2, 1200, 800], ['paper-2', paper, 7.7, 1000, 750], ['paper-3', paper, 12.6, 1000, 750], ['paper-face', paper, 4.1, 400, 400],
  ['signal-1', signal, 1.9, 1200, 820], ['signal-2', signal, 6.3, 1200, 820], ['signal-3', signal, 11.8, 1200, 820], ['signal-face', signal, 17.1, 640, 640],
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
