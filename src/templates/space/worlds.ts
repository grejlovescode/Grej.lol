import type { World } from '@/lib/site/options';

/**
 * Moving 3D backgrounds, drawn by the visitor's graphics chip. Every one is our
 * own shader and takes its colors from the page:
 * A and B are the gradient colors, C the accent. M is the pointer, P the music.
 */
const HEAD = `precision highp float;
uniform vec2 R,M;uniform float T,P;uniform vec3 A,B,C;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=rot(.6)*p*2.03;a*=.5;}return s;}
vec3 sky(vec3 d){float u=d.y*.5+.5;vec3 c=mix(B,A,smoothstep(.1,.75,u));c+=C*.55*pow(max(dot(d,normalize(vec3(-.45,.38,.8))),0.),18.);c+=C*.16*smoothstep(.12,0.,abs(d.y+.06));return c+vec3(1.)*.55*smoothstep(.985,.999,dot(d,normalize(vec3(.55,.72,.35))));}
vec3 finish(vec3 c,vec2 f){c=c/(1.+.28*c);c+=(h1(f+fract(T))-.5)*.022;return max(c,0.);}
`;
const main = (body: string) => `${HEAD}${body}`;

/** The statue is a real model and draws itself (Statue.tsx). */
export type Drawn = Exclude<World, 'statue'>;

export const SHADERS: Record<Drawn, string> = {
  // Heavy cloth, folding over itself.
  silk: main(`float H(vec2 p){float t=T*.16;for(int i=1;i<5;i++){float k=float(i);p+=vec2(.62/k*sin(k*p.y*1.35+t+k*.7),.50/k*cos(k*p.x*1.15-t*.8+k*1.9));}return sin(p.x*1.5+p.y*1.1)*.55+sin(p.y*2.1-p.x*.6+t)*.22;}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;u=rot(.35)*u*1.05+M*.12;float e=.012;float h=H(u);vec3 n=normalize(vec3(h-H(u+vec2(e,0)),h-H(u+vec2(0,e)),e*1.25));
vec3 r=reflect(vec3(0,0,-1),n);vec3 l=normalize(vec3(M*.8+vec2(-.4,.5),.75));float d=max(dot(n,l),0.);float s=pow(max(dot(r,l),0.),26.);
vec3 c=mix(B*.35,A*1.05,d);c+=C*pow(1.-n.z,2.2)*(.34+.5*P)*d;c+=mix(C,vec3(1.),.45)*s*.55;c*=.55+.45*smoothstep(-1.2,.9,h);gl_FragColor=vec4(finish(c,gl_FragCoord.xy),1.);}`),
  // Liquid metal that keeps splitting and joining.
  mercury: main(`float map(vec3 p){float d=9.;for(int i=0;i<6;i++){float k=float(i);float t=T*(.22+.05*k)+k*2.4;vec3 c=vec3(sin(t*1.1+k)*1.55,cos(t*.9+k*1.7)*.80,sin(t*.7+k*.6)*.6);float s=length(p-c)-(.62+.24*sin(k*3.1)+.12*P);float m=clamp(.5+.5*(s-d)/.95,0.,1.);d=mix(s,d,m)-.95*m*(1.-m);}return d;}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 o=vec3(0,0,4.6),r=normalize(vec3(u,-1.75));mat2 y=rot(M.x*.45),x=rot(M.y*.3);o.yz=x*o.yz;r.yz=x*r.yz;o.xz=y*o.xz;r.xz=y*r.xz;
float t=1.4,d=1.,g=9.;for(int i=0;i<58;i++){d=map(o+r*t);g=min(g,d);if(d<.004||t>9.)break;t+=d*.86;}
vec3 c=sky(r)*.42;c+=C*.10*exp(-g*4.);if(d<.02){vec3 p=o+r*t;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));vec3 q=reflect(r,n);float f=pow(1.-max(dot(n,-r),0.),3.);
float b=smoothstep(.2,.8,.5+.5*sin(q.y*5.+q.x*3.+T*.2));c=sky(q)*(.55+.6*f)+mix(A,C,b)*.22*b+C*f*.75;c+=vec3(1.)*pow(max(dot(q,normalize(vec3(.4,.8,.5))),0.),40.)*.9;}
gl_FragColor=vec4(finish(c,gl_FragCoord.xy),1.);}`),
  // An endless hall of arches with a light at the far end.
  hall: main(`float map(vec3 p){p.x+=sin(p.z*.10)*.5;float z=mod(p.z,4.6)-2.3;vec2 q=vec2(p.x,max(p.y-.9,0.));float a=length(q);float shell=max(3.5-a,p.y-19.);float rib=max(abs(z)-.30,2.75-a);float side=max(rib,a-4.);float fl=p.y+1.35;float st=max(abs(z)-.62,abs(p.x)-9.);return min(min(shell,side),fl+.05*step(st,0.));}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 o=vec3(-sin(T*.10)*.5*0.,0.,T*1.0);o.x=-sin(o.z*.10)*.5;vec3 r=normalize(vec3(u,1.35));r.yz=rot(-M.y*.16)*r.yz;r.xz=rot(-M.x*.28+cos(o.z*.10)*.05)*r.xz;
float t=.05,g=0.;for(int i=0;i<74;i++){float d=map(o+r*t);if(d<.003*t||t>34.)break;t+=d*.9;}
vec3 p=o+r*t;vec2 e=vec2(.01,0);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
vec3 c=vec3(0.);float id=floor(p.z/4.6);float lamp=mod(p.z,4.6)-2.3;float fz=exp(-t*.085);vec3 base=mix(A,B,.45)*.8+.05;c=base*(.14+.55*max(dot(n,normalize(vec3(.2,.5,.75))),0.));
c+=C*(.62+.9*P)*exp(-abs(abs(lamp)-.44)*4.2)*(.35+.65*h1(vec2(id,3.)));if(n.y>.8){float w=.6+.4*ns(p.xz*6.);c+=C*.30*exp(-abs(p.x+sin(p.z*.10)*.5)*1.5)*w;}
c*=fz;c+=mix(C,vec3(1.),.18)*(1.-fz)*(1.-fz)*1.05;gl_FragColor=vec4(finish(c,gl_FragCoord.xy),1.);}`),
  // Cut glass drifting past.
  shards: main(`float oc(vec3 p,float s){p=abs(p);return (p.x*1.15+p.y*.62+p.z*1.15-s)*.56;}
float map(vec3 p,out float id){vec3 g=vec3(4.4,4.0,4.6);vec3 c=floor(p/g);vec3 q=mod(p,g)-g*.5;id=h3(c+7.);q+=(vec3(h3(c+1.),h3(c+2.),h3(c+3.))-.5)*1.1;float a=T*(.16+.3*id)+id*30.;q.xy=rot(a)*q.xy;q.yz=rot(a*.7)*q.yz;float s=id<.34?-.6:.52+.62*id+.12*P;return min(oc(q,s),1.3);}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 o=vec3(T*.10,T*.06,T*.45),r=normalize(vec3(u,1.3));r.yz=rot(-M.y*.2)*r.yz;r.xz=rot(-M.x*.3)*r.xz;
float t=.3,id=0.,d=1.;for(int i=0;i<66;i++){d=map(o+r*t,id);if(d<.004||t>22.)break;t+=d*.72;}
vec3 bg=sky(r)*.62;vec3 c=bg;if(d<.03&&t<22.){vec3 p=o+r*t;float k;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(map(p+e.xyy,k)-map(p-e.xyy,k),map(p+e.yxy,k)-map(p-e.yxy,k),map(p+e.yyx,k)-map(p-e.yyx,k)));float f=pow(1.-max(dot(n,-r),0.),2.);vec3 q=reflect(r,n),w=refract(r,n,.75);
c=sky(w)*.55+sky(q)*(.25+f)+C*(.16+.5*f)*(.5+.5*sin(id*40.))+mix(A,C,id)*.16;c+=vec3(1.)*pow(max(dot(q,normalize(vec3(-.4,.6,-.5))),0.),24.)*.8;c=mix(bg,c,exp(-t*.10));}
gl_FragColor=vec4(finish(c,gl_FragCoord.xy),1.);}`),
  // A black sea under a low light.
  tide: main(`float W(vec2 p){float t=T*.55,s=0.,a=.34;mat2 m=rot(.9);for(int i=0;i<5;i++){vec2 q=p+t*vec2(.7,.5);s+=a*(1.-abs(sin(q.x+ns(q*1.2)*1.4)))*(.6+.4*cos(q.y));p=m*p*1.75;t*=1.18;a*=.47;}return s*(1.+.5*P);}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 o=vec3(0,1.35,T*.5),r=normalize(vec3(u.x+M.x*.18,u.y-.02+M.y*.05,1.5));vec3 L=normalize(vec3(.18,.13,1.));
vec3 c;if(r.y>-.004){float s=dot(r,L);c=mix(mix(B,C,.30),A*.5,smoothstep(0.,.65,r.y));c+=C*(.9*smoothstep(.9952,.9958,s)+.20*pow(max(s,0.),60.)+.10*pow(max(s,0.),8.));c+=B*.7*smoothstep(.45,.9,fb(vec2(r.x*3.+T*.02,r.y*11.)));vec2 k=r.xy*60.,g=floor(k);float w=h1(g);c+=vec3(.75)*step(.972,w)*smoothstep(.16,.0,length(fract(k)-.5))*(.35+.65*h1(g+3.))*smoothstep(.10,.5,r.y);}
else{float a=0.,b=1.6/-r.y;for(int i=0;i<16;i++){float m=(a+b)*.5;vec3 p=o+r*m;if(p.y>W(p.xz))a=m;else b=m;}vec3 p=o+r*b;float e=.02+b*.004;float h=W(p.xz);vec3 n=normalize(vec3(h-W(p.xz+vec2(e,0)),e*1.6,h-W(p.xz+vec2(0,e))));vec3 q=reflect(r,n);q.y=abs(q.y);float f=.04+.96*pow(1.-max(dot(n,-r),0.),5.);float s=max(dot(q,L),0.);
c=mix(A*.10+B*.10,mix(mix(B,C,.28),A*.5,smoothstep(0.,.6,q.y)),f);c+=C*(pow(s,42.)*1.2+pow(s,300.)*2.);c+=A*.24*smoothstep(.35,.85,h);c=mix(c,mix(B,C,.30),1.-exp(-b*.028));}
gl_FragColor=vec4(finish(c,gl_FragCoord.xy),1.);}`),
  // Dust falling into a slow spiral.
  vortex: main(`void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 r=normalize(vec3(u,1.5));vec3 o=vec3(0,0,-3.4);float ax=-1.02+M.y*.22;r.yz=rot(ax)*r.yz;o.yz=rot(ax)*o.yz;float ay=M.x*.3;r.xz=rot(ay)*r.xz;o.xz=rot(ay)*o.xz;
vec3 c=mix(B*.4,A*.22,u.y*.5+.5);for(int i=0;i<30;i++){float y=.30-float(i)/29.*.60;float t=(y-o.y)/r.y;if(t<0.)continue;vec3 p=o+r*t;float d=length(p.xz);if(d>4.2)continue;float a=atan(p.z,p.x);float sw=a*2.+log(d+.05)*4.2-T*.32;float arm=pow(.5+.5*cos(sw),2.4);float th=exp(-abs(y)*(5.+7.*d));
float cl=fb(p.xz*2.4+vec2(cos(T*.02),sin(T*.02))*3.+arm);float v=arm*smoothstep(.22,.75,cl)*exp(-d*.82)*th;c+=mix(mix(C,vec3(1.),.35),A*1.4+C*.25,smoothstep(.1,2.2,d))*v*.36;c+=mix(C,vec3(1.),.6)*exp(-d*7.5)*th*(.16+.25*P);
vec2 q=rot(T*.05/(d+.4))*p.xz*17.;vec2 g=floor(q);float s=h1(g+float(i)*17.);c+=mix(C,vec3(1.),.7)*step(.984,s)*smoothstep(.42,.05,length(fract(q)-.5))*th*exp(-d*.45)*1.1;}
vec2 k=u*34.,g=floor(k);c+=vec3(.6)*step(.965,h1(g))*smoothstep(.13,.0,length(fract(k)-.5))*h1(g+5.);gl_FragColor=vec4(finish(c,gl_FragCoord.xy),1.);}`),
};
