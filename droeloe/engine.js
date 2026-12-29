/* Shared engine of the four VJs: song clock, beat map, camera shots, gold look, lens effects, controls.
   The picture depends only on the song position: render(t) always draws the same frame for the same t.
   Two kinds of pages use it: normal ones with controls, and pages for viewers (<body data-show>, look in show.css):
   those show only the picture and start by themselves. */
'use strict';
window.VJ=(()=>{
const T=THREE,PI=Math.PI,TAU=PI*2,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},fract=x=>x-Math.floor(x);
const hash=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const E={lin:x=>x,io:x=>x*x*(3-2*x),io5:x=>x*x*x*(x*(x*6-15)+10),out:x=>1-(1-x)**3,out5:x=>1-(1-x)**5,in:x=>x*x*x,in2:x=>x*x,in5:x=>x**5,
  back:x=>1+2.70158*(x-1)**3+1.70158*(x-1)**2,whip:x=>x<.5?16*x**5:1-(-2*x+2)**5/2};

/* ---------- the song and its beat map ---------- */
function Song(M){
  const ev={};for(const k of['melody','vocal','hat','snare','kick','bass']){const a=M.ev[k]||[];ev[k]={t:Float64Array.from(a,e=>e[0]),v:Float32Array.from(a,e=>e[1]),d:Float32Array.from(a,e=>e[2]),m:Float32Array.from(a,e=>e[3]),n:a.length}}
  const at=(a,t)=>{let l=0,h=a.length;while(l<h){const m=l+h>>1;a[m]<=t?l=m+1:h=m}return l-1};
  const S={...M,ev,find:at,beat:M.bar/4,step:M.bar/16};
  S.at=(b,s=0)=>M.first+(b-1)*M.bar+s*S.step;                       // bar (from 1) and sixteenth step (0-15.99) -> seconds
  S.n=(k,t)=>at(ev[k].t,t)+1;                                       // hits so far
  S.since=(k,t)=>{const i=at(ev[k].t,t);return i<0?99:t-ev[k].t[i]};
  S.env=(k,t,d=.15)=>{const a=ev[k];let v=0;for(let i=at(a.t,t);i>=0&&t-a.t[i]<d*6;i--)v=Math.max(v,(.35+.65*a.v[i])*Math.exp(-(t-a.t[i])/d));return v};
  S.hold=(k,t,rel=.2)=>{const a=ev[k];let v=0;for(let i=at(a.t,t);i>=0&&t-a.t[i]<6;i--){const x=t-a.t[i],d=a.d[i]||.1;v=Math.max(v,(.4+.6*a.v[i])*Math.min(1,x/.03)*(x<d?1-.3*x/d:.7*Math.exp(-(x-d)/rel)))}return v};
  S.steps=(k,t,dur=.12,ease=E.out)=>{const i=at(ev[k].t,t);return i<0?0:i+ease(clamp((t-ev[k].t[i])/dur))}; // counts hits, every hit eased in
  S.list=(k,a,b)=>Array.from(ev[k].t).filter(x=>x>=a-.02&&x<b-.02);
  S.pat=(bar,str)=>[...str.replace(/ /g,'')].flatMap((c,i)=>c==='X'?[S.at(bar,i)]:[]);
  return S}

/* ---------- camera: every shot is one line; it ends where the next one starts ---------- */
const num=(v,e)=>Array.isArray(v)?mix(v[0],v[1],e):v,l3=(v,e)=>Array.isArray(v[0])?V(mix(v[0][0],v[1][0],e),mix(v[0][1],v[1][1],e),mix(v[0][2],v[1][2],e)):V(...v);
const MOVES={
  dolly:(s,e)=>({p:l3(s.p,e),l:l3(s.l,e)}),                                                                    // p: from-to, l: look at from-to
  orbit:(s,e)=>{const a=num(s.a,e)*PI/180,r=num(s.d,e),c=s.c||[0,0,0];return{p:V(c[0]+Math.sin(a)*r,num(s.y,e),c[2]+Math.cos(a)*r),l:l3(s.l||c,e)}}, // a: degrees, d: distance, y: height
  zoom:(s,e)=>{const mm=num(s.mm,e),d=mm*s.k+(s.k0||0),n=l3(s.d,e).normalize(),l=l3(s.l,e);return{p:n.multiplyScalar(d).add(l),l,mm}}, // dolly zoom: distance follows the lens
  path:(s,e)=>{const q=s.q||(s.q=new T.CatmullRomCurve3(s.pts.map(p=>V(...p)),!!s.loop,'centripetal')),p=q.getPointAt(clamp(e)),a=clamp(e,0,.99);return{p,l:s.l?l3(s.l,e):q.getPointAt(a+.01).sub(q.getPointAt(a)).setLength(s.f||4).add(p)}},
};
const mmFov=mm=>2*Math.atan(10.125/mm)*180/PI; // full-frame lens on a 16:9 picture

/* ---------- materials ---------- */
const U={uT:{value:0},uW:{value:0},uKick:{value:0},uSnare:{value:0},uHat:{value:0},uBass:{value:0},uVoc:{value:0},uMel:{value:0}};
const GL_U='uniform float uT,uW,uKick,uSnare,uHat,uBass,uVoc,uMel;\n';
const NOISE=`float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h11(float p){return fract(sin(p*127.1+311.7)*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
mat3 rotA(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(c+a.x*a.x*k,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s,a.y*a.x*k-a.z*s,c+a.y*a.y*k,a.y*a.z*k+a.x*s,a.z*a.x*k+a.y*s,a.z*a.y*k-a.x*s,c+a.z*a.z*k);}
`;
const BUMP=`vec3 bumpN(vec3 n,float h){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);g=abs(d)*n-g;return dot(g,g)>1e-34?normalize(g):n;}\n`;
let matN=0;
/* physical material with hooks: vd/fd declarations, vn normal, vp position, fc colour, fr roughness+metal, fn normal, fe emission, fo output, u uniforms */
function mat(p,h={}){
  const m=new T.MeshPhysicalMaterial(p),id='vj'+matN++,uni={...U,...h.u},decl='#include <common>\n'+GL_U+NOISE+'varying vec3 vWP,vOP;\n';
  const vs=s=>s.replace('#include <common>',decl+(h.vd||'')).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(h.vn||''))
    .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(h.vp||'')+'\nvec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvWP=(modelMatrix*wp_).xyz;vOP=position;\n');
  const aft=(s,c,k)=>k?s.replace(`#include <${c}>`,`#include <${c}>\n${k}\n`):s;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=vs(s.vertexShader);
    let f=s.fragmentShader.replace('#include <common>',decl+BUMP+(h.fd||''));
    f=aft(f,'color_fragment',h.fc);f=aft(f,'metalnessmap_fragment',h.fr);f=aft(f,'normal_fragment_maps',h.fn);f=aft(f,'emissivemap_fragment',h.fe);
    s.fragmentShader=aft(f,'opaque_fragment',(h.fo||'')+'if(any(isnan(gl_FragColor.rgb))||any(isinf(gl_FragColor.rgb)))gl_FragColor.rgb=vec3(0.);gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,48.);')};
  m.customProgramCacheKey=()=>id;
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:p.side??T.FrontSide});
  d.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=vs(s.vertexShader)};d.customProgramCacheKey=()=>id+'d';
  m.userData.depth=d;return m}
/* mesh or instanced mesh; mats: list of Matrix4; attrs: {name:[itemSize,array]} per instance */
function mesh(geo,m,mats,attrs,shadow=true){
  let o;if(mats){geo=attrs?shallow(geo):geo;o=new T.InstancedMesh(geo,m,mats.length);mats.forEach((x,i)=>o.setMatrixAt(i,x));for(const k in attrs)geo.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(attrs[k][1]),attrs[k][0]))}else o=new T.Mesh(geo,m);
  o.customDepthMaterial=m.userData.depth;o.castShadow=o.receiveShadow=shadow;return o}
const shallow=g=>{const n=new T.BufferGeometry();for(const k in g.attributes)n.setAttribute(k,g.attributes[k]);n.setIndex(g.index);n.boundingSphere=g.boundingSphere;n.boundingBox=g.boundingBox;return n};
const M4=(p,r=[0,0,0],s=1)=>new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(r[0],r[1],r[2],r[3]||'YXZ')),Array.isArray(s)?V(...s):V(s,s,s));
/* what the gold reflects: a dark room with light strips and many small warm lights. boxes: [direction deg, height deg, width, height, colour, power] */
function envMap(R,boxes,sparks=160,seed=3,base=[.004,.003,.002]){
  const s=new T.Scene(),r=rng(seed),add=(g,c,k)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));s.add(m);return m};
  s.add(new T.Mesh(new T.SphereGeometry(50,32,16),new T.MeshBasicMaterial({color:new T.Color().setRGB(...base),side:T.BackSide})));
  for(const[a,h,w,hh,c,k]of boxes){const m=add(new T.PlaneGeometry(w,hh),c,k),A=a*PI/180,H=h*PI/180;m.position.set(Math.sin(A)*Math.cos(H),Math.sin(H),Math.cos(A)*Math.cos(H)).multiplyScalar(10);m.lookAt(0,0,0)}
  const g=new T.PlaneGeometry(1,1);for(let i=0;i<sparks;i++){const a=r()*TAU,h=Math.asin(r()*1.7-.85),q=.15+r()*r()*.9,m=add(g,r()<.8?'#ffb65a':'#ffe9c4',.4+r()*r()*6);m.scale.set(q*(.3+r()),q,1);m.position.set(Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)).multiplyScalar(12);m.lookAt(0,0,0)}
  const pm=new T.PMREMGenerator(R),t=pm.fromScene(s,0,.1,100).texture;pm.dispose();return t}

/* ---------- lens effects ---------- */
const VS='precision highp float;in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
const F={
ao:IGN+`uniform sampler2D tD;uniform mat4 iP;uniform vec2 px;uniform float R,proj,far;
vec3 vp(vec2 q){vec4 p=iP*vec4(q*2.-1.,textureLod(tD,q,0.).r*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 P=vp(uv);if(-P.z>far){o=vec4(1.);return;}
 vec3 r=vp(uv+vec2(px.x,0)),l=vp(uv-vec2(px.x,0)),u=vp(uv+vec2(0,px.y)),d=vp(uv-vec2(0,px.y));
 vec3 dx=abs(r.z-P.z)<abs(P.z-l.z)?r-P:P-l,dy=abs(u.z-P.z)<abs(P.z-d.z)?u-P:P-d,N=normalize(cross(dx,dy)),W=normalize(-P);
 float n0=ign(gl_FragCoord.xy),n1=ign(gl_FragCoord.yx+7.3),rp=clamp(R*proj/-P.z,3.,90.),ao=0.;
 for(int s=0;s<2;s++){float a=(float(s)+n0)*1.5707963;vec2 om=vec2(cos(a),sin(a));vec3 D=vec3(om,0.),od=D-dot(D,W)*W,ax=normalize(cross(D,W)),pn=N-ax*dot(N,ax);
  float pl=max(length(pn),1e-4),sg=sign(dot(od,pn)),cn=clamp(dot(pn,W)/pl,0.,1.),n=sg*acos(cn),l0=cos(n+1.5707963),l1=cos(n-1.5707963),h0=l0,h1=l1;
  for(int i=0;i<4;i++){float q=(float(i)+n1)/4.;q=q*q*rp+1.;vec2 f=om*q*px;
   vec3 A=vp(uv+f)-P,B=vp(uv-f)-P;float da=length(A),db=length(B);
   h0=max(h0,mix(l0,dot(A/da,W),clamp(1.-da*da/(R*R),0.,1.)));h1=max(h1,mix(l1,dot(B/db,W),clamp(1.-db*db/(R*R),0.,1.)));}
  float a0=-acos(clamp(h1,-1.,1.)),a1=acos(clamp(h0,-1.,1.));
  ao+=pl*.25*(cn+2.*a0*sin(n)-cos(2.*a0-n)+cn+2.*a1*sin(n)-cos(2.*a1-n));}
 o=vec4(clamp(ao*.5,0.,1.));}`,
aoB:`uniform sampler2D tA,tD;uniform vec2 px;uniform vec2 nf;float lz(vec2 q){float d=textureLod(tD,q,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
void main(){float z=lz(uv),s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=uv+(vec2(x,y)+.5)*px;float k=max(1e-3,1.-abs(lz(q)-z)/(z*.03));s+=textureLod(tA,q,0.).r*k;w+=k;}o=vec4(s/w);}`,
pre:`uniform sampler2D tC,tD,tA;uniform vec2 px,nf;uniform vec3 dof;uniform float aoK;
float cc(float d){float z=nf.x*nf.y/(nf.y-d*(nf.y-nf.x));return clamp(dof.x*(dof.y-1./z),-dof.z,dof.z);}
void main(){vec3 s=vec3(0);float w=0.,m=1e3;for(int i=0;i<4;i++){vec2 q=uv+(vec2(i&1,i>>1)-.5)*px;vec3 c=textureLod(tC,q,0.).rgb;float k=1./(1.+max(c.r,max(c.g,c.b))*.25);s+=c*k;w+=k;m=min(m,cc(textureLod(tD,q,0.).r));}
 o=vec4(s/w*mix(1.,pow(textureLod(tA,uv,0.).r,1.4),aoK),m);}`,
dof:IGN+`uniform sampler2D tH;uniform vec2 px;uniform float mx,rs;
void main(){vec4 c=textureLod(tH,uv,0.);float cs=abs(c.a),tot=1.,near=0.,r=rs,a=ign(gl_FragCoord.xy)*6.2831853;vec3 s=c.rgb;
 for(int i=0;i<220;i++){if(r>=mx)break;a+=2.39996323;vec4 q=textureLod(tH,uv+vec2(cos(a),sin(a))*px*r,0.);float z=abs(q.a);if(q.a>c.a)z=min(z,cs*2.);
  float m=smoothstep(r-.5,r+.5,z);s+=mix(s/tot,q.rgb,m);tot+=1.;near+=q.a<-.5?m:0.;r+=rs/r;}
 o=vec4(s/tot,clamp(near/tot*3.,0.,1.));}`,
comp:`uniform sampler2D tC,tD,tA,tB;uniform vec2 nf;uniform vec3 dof;uniform float aoK;
void main(){vec3 s=textureLod(tC,uv,0.).rgb*mix(1.,pow(textureLod(tA,uv,0.).r,1.4),aoK);vec4 b=textureLod(tB,uv,0.);float d=textureLod(tD,uv,0.).r,z=nf.x*nf.y/(nf.y-d*(nf.y-nf.x));
 o=vec4(mix(s,b.rgb,max(smoothstep(.35,1.1,abs(dof.x*(dof.y-1./z))),smoothstep(0.,.6,b.a))),1.);}`,
mb:IGN+`uniform sampler2D tC,tD;uniform mat4 M;uniform float mxv,asp;
void main(){float d=textureLod(tD,uv,0.).r;vec4 c=vec4(uv*2.-1.,d*2.-1.,1.),p=M*c;vec2 v=p.w>0.?(c.xy-p.xy/p.w)*.5:vec2(0);float l=length(v*vec2(asp,1.));if(l>mxv)v*=mxv/l;
 if(l<.0008){o=textureLod(tC,uv,0.);return;}vec3 s=vec3(0);float j=ign(gl_FragCoord.xy);for(int i=0;i<14;i++)s+=textureLod(tC,clamp(uv+v*((float(i)+j)/14.-.5),.001,.999),0.).rgb;o=vec4(s/14.,1.);}`,
dn:`uniform sampler2D tC;uniform vec2 px;uniform float k1;vec3 S(float x,float y){vec3 c=textureLod(tC,uv+vec2(x,y)*px,0.).rgb;return k1>0.?c/(1.+max(c.r,max(c.g,c.b))*k1):c;}
void main(){vec3 c=S(0.,0.)*.125+(S(-2.,-2.)+S(2.,-2.)+S(-2.,2.)+S(2.,2.))*.03125+(S(0.,-2.)+S(-2.,0.)+S(2.,0.)+S(0.,2.))*.0625+(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.125;o=vec4(max(c,0.),1.);}`,
up:`uniform sampler2D tC,tL;uniform vec2 px;uniform float k;vec3 S(float x,float y){return textureLod(tL,uv+vec2(x,y)*px,0.).rgb;}
void main(){vec3 c=S(0.,0.)*.25+(S(-1.,0.)+S(1.,0.)+S(0.,-1.)+S(0.,1.))*.125+(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.0625;o=vec4(mix(textureLod(tC,uv,0.).rgb,c,k),1.);}`,
str:`uniform sampler2D tC;uniform float st,th;void main(){vec3 s=vec3(0);float w=0.;for(int i=-3;i<=3;i++){vec3 c=textureLod(tC,uv+vec2(float(i)*st,0.),0.).rgb;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,1e-4);}float k=exp(-abs(float(i))*.55);s+=c*k;w+=k;}o=vec4(s/w,1.);}`,
fin:`uniform sampler2D tC,tB,tS;uniform vec2 res;uniform float expo,bloom,streak,vig,ca,grain,sat,fade,seed;uniform vec3 tint,flash;
vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 d=uv-.5;float asp=res.x/res.y,r2=dot(d*vec2(asp,1.),d*vec2(asp,1.))/(.25*asp*asp+.25);vec2 k=d*ca*r2*.012;
 vec3 c=vec3(textureLod(tC,uv-k,0.).r,textureLod(tC,uv,0.).g,textureLod(tC,uv+k,0.).b);
 c=mix(c,textureLod(tB,uv,0.).rgb,bloom)+textureLod(tS,uv,0.).rgb*vec3(1.,.72,.38)*streak;c=c*expo*tint+flash;c*=mix(1.,pow(clamp(1.-r2*.85,0.,1.),1.3),vig);
 float g=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(g),c,sat),0.);c=clamp(aces(c*1.25),0.,1.)*fade;c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 float n=h(gl_FragCoord.xy+fract(seed)*913.)+h(gl_FragCoord.yx+fract(seed*1.7)*517.)-1.;c+=n*grain*(1.-.6*g/(1.+g))*.5+(h(gl_FragCoord.xy+.5)-.5)/255.;o=vec4(c,1.);}`
};

/* ---------- one VJ ---------- */
const CSS=`:root{--ink:#07070a;--ivory:#f3e6cb;--gold:#d9a441;--dim:rgba(243,230,203,.72)}*{box-sizing:border-box}html,body{margin:0;height:100%;background:var(--ink);color:var(--ivory);font-family:"Bahnschrift","DIN Alternate","Roboto Condensed",system-ui,sans-serif;overflow:hidden}
#gl{position:fixed;inset:0;width:100%;height:100%;display:block}body.idle{cursor:none}#gate{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;padding:0 max(24px,6vw) 170px;transition:opacity .7s,visibility .7s}#gate.off{opacity:0;visibility:hidden}
#gate h1{margin:0;font:400 clamp(44px,8.4vw,124px)/.95 "Bodoni MT","Didot","Playfair Display",Georgia,serif;letter-spacing:-.01em;color:#ffe6a6;text-wrap:balance}#gate p{margin:14px 0 24px;font-size:18px;color:var(--dim)}
button{font:inherit;font-size:15px;color:var(--ivory);background:rgba(7,7,10,.55);border:1px solid rgba(243,230,203,.3);border-radius:4px;min-height:40px;padding:0 14px;cursor:pointer;white-space:nowrap}button:hover{border-color:var(--ivory)}button:focus-visible,#score:focus-visible{outline:2px solid var(--gold);outline-offset:3px}button[aria-pressed=true]{background:var(--ivory);color:var(--ink)}
#start{font-size:20px;min-height:54px;padding:0 30px;background:var(--gold);color:var(--ink);border-color:var(--gold);font-weight:600}#start:disabled{opacity:.55;cursor:default}
#hud{position:fixed;left:0;right:0;bottom:0;padding:34px max(16px,2vw) 16px;background:linear-gradient(transparent,rgba(7,7,10,.85) 45%);transition:opacity .5s}body.idle #hud{opacity:0}#bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}#pos{font-variant-numeric:tabular-nums;font-size:16px;margin:0 auto 0 8px;color:var(--dim)}
#score{display:block;width:100%;height:78px;cursor:pointer;touch-action:none}#sync{display:flex;align-items:center;gap:6px;font-size:15px;font-variant-numeric:tabular-nums}#sync span{min-width:92px;text-align:center}#err{position:fixed;top:20px;left:20px;right:20px;font-size:17px;max-width:640px;background:var(--ink);border:1px solid var(--gold);padding:14px 18px;border-radius:4px}@media(max-width:640px){#sync{display:none}#gate{padding-bottom:190px}}`;
const HTML=`<canvas id="gl" aria-label="Music visual"></canvas><div id="gate"><h1 id="title"></h1><p id="artist"></p><button id="start" disabled>Loading…</button></div>
<div id="hud"><div id="bar"><button id="play">Play</button><span id="pos"></span><div id="sync"><button id="syncDn" aria-label="Visuals later">−</button><span id="syncV">Sync 0 ms</span><button id="syncUp" aria-label="Visuals earlier">+</button></div>
<button id="calm" aria-pressed="false" title="Half the cuts, no shake, no roll (C)">Calm</button><button id="full" title="Fullscreen (F)">Fullscreen</button></div><canvas id="score" tabindex="0" role="slider" aria-label="Song position" aria-valuemin="0"></canvas></div><div id="err" role="alert" hidden></div>`;
const SHOW=`<canvas id="gl" aria-label="Music visual"></canvas><p id="hint" aria-live="polite"></p><div id="err" role="alert" hidden></div>`;
const $=id=>document.getElementById(id),fail=m=>{$('err').textContent=m;$('err').hidden=false;$('loader')?.remove()};

function run(X){
  const S=Song(window.MAPS[X.song]),q=new URLSearchParams(location.search),show='show' in document.body.dataset;
  if(show)document.body.insertAdjacentHTML('afterbegin',SHOW);
  else{const st=document.createElement('style');st.textContent=CSS;document.head.append(st);document.body.innerHTML=HTML;document.title=X.title+': '+S.title;$('title').textContent=X.title;$('artist').textContent=S.artist+', '+S.title}
  const cv=$('gl');let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'})}catch(e){if(!show)$('start').hidden=true;return fail('This visual needs WebGL 2. Turn on hardware acceleration or try a current Chrome, Edge or Firefox.')}
  R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.setPixelRatio(1);R.toneMapping=T.NoToneMapping;R.setClearColor(0x000000,1);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,16/9,.02,260),pcam=cam.clone(),mcam=cam.clone();
  let calm=q.has('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* look of the current frame; X.update may change it. mmPer: size of one unit in millimetres (depth of field), aoR: shadow size in corners */
  const base={expo:1,bloom:.07,streak:.05,vig:.55,ca:.5,grain:.05,sat:1,fade:1,ao:1,aoR:.6,aoFar:90,mmPer:100,shutter:1/45,tint:[1,1,1],flash:[0,0,0],...X.look},L={...base};
  const ctx={R,scene,cam,S,L,X,U,get calm(){return calm}};
  /* shots */
  let shots,cshots;const prep=a=>{a=a.map(s=>({...s,t0:Array.isArray(s.at)?S.at(...s.at):s.at})).sort((a,b)=>a.t0-b.t0);a[0].t0=0;a.forEach((s,i)=>s.t1=i+1<a.length?a[i+1].t0:S.dur+.1);return a};
  const frz=typeof X.freeze==='function'?X.freeze(S):X.freeze||[],hold=(a,b)=>{let h=0;for(const[x,y]of frz)h+=Math.max(0,Math.min(b,y)-Math.max(a,x));return h}; S.wt=t=>t-hold(0,t); // seconds of standstill between a and b; wt: song time without the standstills
  const shotAt=t=>{const a=calm?cshots:shots;let i=a.length-1;while(i>0&&a[i].t0>t+1e-4)i--;return a[i]};
  function camAt(s,t){
    t=clamp(t,s.t0,s.t1);const x=clamp((t-s.t0-hold(s.t0,t))/(s.t1-s.t0-hold(s.t0,s.t1))),e=E[s.e||'lin'](x),o=(MOVES[s.m]||X.moves[s.m])(s,e,t,x,ctx);
    o.mm=o.mm||num(s.mm||35,e);o.r=((o.r||0)+num(s.r||0,E[s.re||s.e||'lin'](x)))*(calm&&!s.keep?0:1)*PI/180;
    if(s.hit){let n=0;for(const k of s.hit)n+=Math.max(0,S.steps(k,t,.08)-S.n(k,s.t0-.03));o.mm*=(1+(s.zs||.05))**Math.min(n,s.zmax||12)}
    if(!calm){const k=S.env('kick',t,.12),a=(s.shake??0);if(s.punch)o.mm*=1-s.punch*k;if(a){const g=a*(.12+k)*.012,w=t*9;o.sx=g*(Math.sin(w*3.1)+Math.sin(w*5.3+1));o.sy=g*(Math.sin(w*2.7+2)+Math.sin(w*6.1));o.r+=g*.6*Math.sin(w*4.3)}}
    if(W<H*1.1)o.mm*=Math.max(.6,W/H/1.1); // tall screens (phones): a wider lens, so the main object still fits
    return o}
  const Yup=V(0,1,0);
  function place(c,o){c.position.copy(o.p);if(o.q)c.quaternion.copy(o.q);else{c.up.copy(o.up||Yup);c.lookAt(o.l)}if(o.r)c.rotateZ(o.r);if(o.sx){c.rotateX(o.sy);c.rotateY(o.sx)}c.fov=mmFov(o.mm);c.updateProjectionMatrix();c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert()}

  /* targets and passes */
  const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  const fc=new T.Camera(),fs=new T.Scene(),fm=new T.Mesh(tri);fm.frustumCulled=false;fs.add(fm);const P={};
  for(const k in F){const u={};for(const m of F[k].matchAll(/uniform\s+\w+\s+([^;]+);/g))for(const n of m[1].split(','))u[n.trim()]={value:null};P[k]=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;precision highp sampler2D;in vec2 uv;out vec4 o;\n'+F[k],uniforms:u,depthTest:false,depthWrite:false,blending:T.NoBlending})}
  const pass=(k,rt,v)=>{const m=P[k];for(const n in v)m.uniforms[n].value=v[n];fm.material=m;R.setRenderTarget(rt);R.render(fs,fc)};
  let W=0,H=0,quality=1,rt=null;const maxH=+q.get('res')||1440;
  function size(w,h){
    if(w===W&&h===H&&rt)return;W=w;H=h;if(rt)for(const k in rt)(Array.isArray(rt[k])?rt[k]:[rt[k]]).forEach(r=>{r.depthTexture?.dispose();r.dispose()});
    const mk=(w,h,o={})=>new T.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),{type:T.HalfFloatType,depthBuffer:false,...o}),hw=Math.ceil(w/2),hh=Math.ceil(h/2);
    rt={sc:mk(w,h,{samples:4,depthBuffer:true,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)}),ao:mk(hw,hh,{type:T.UnsignedByteType}),ao2:mk(hw,hh,{type:T.UnsignedByteType}),h1:mk(hw,hh),h2:mk(hw,hh),f1:mk(w,h),f2:mk(w,h),st1:mk(w/8,h/4),st2:mk(w/8,h/4),dn:[],up:[]};
    for(let i=0,a=hw,b=hh;i<6;i++,a>>=1,b>>=1){rt.dn.push(mk(a,b));rt.up.push(mk(a,b))}
    if(X.mirror)rt.mir=mk(hw,hh,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});cam.aspect=pcam.aspect=mcam.aspect=w/h}
  const mir=ctx.mir={tM:{value:null},mM:{value:new T.Matrix4()},on:true},MB=new T.Matrix4(),IP=new T.Matrix4(),MV=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  function mirror(){ // draws the scene as the floor reflects it
    const y=X.mirror.y||0,n=V(0,1,0),f=V(0,0,-1).applyQuaternion(cam.quaternion),u=V(0,1,0).applyQuaternion(cam.quaternion);
    mcam.position.set(cam.position.x,2*y-cam.position.y,cam.position.z);f.y*=-1;u.y*=-1;u.negate();mcam.up.copy(u.negate());mcam.lookAt(mcam.position.clone().add(f));mcam.fov=cam.fov;mcam.updateProjectionMatrix();mcam.updateMatrixWorld();mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
    mir.mM.value.multiplyMatrices(bias,MV.multiplyMatrices(mcam.projectionMatrix,mcam.matrixWorldInverse));
    const c=new T.Plane().setFromNormalAndCoplanarPoint(n,V(0,y,0)).applyMatrix4(mcam.matrixWorldInverse),e=mcam.projectionMatrix.elements,cp=new T.Vector4(c.normal.x,c.normal.y,c.normal.z,c.constant),qv=new T.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
    cp.multiplyScalar(2/cp.dot(qv));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
    const vis=ctx.floor?.visible;if(ctx.floor)ctx.floor.visible=false;mir.tM.value=null;R.setRenderTarget(rt.mir);R.clear();R.render(scene,mcam);if(ctx.floor)ctx.floor.visible=vis;mir.tM.value=rt.mir.texture}

  let shot=null,cur=null;
  function render(t){
    t=clamp(t,0,S.dur);U.uT.value=t;U.uW.value=t-hold(0,t);U.uKick.value=S.env('kick',t,.14);U.uSnare.value=S.env('snare',t,.16);U.uHat.value=S.env('hat',t,.06);U.uBass.value=S.hold('bass',t,.15);U.uVoc.value=S.hold('vocal',t,.25);U.uMel.value=S.env('melody',t,.3);
    Object.assign(L,base);shot=shotAt(t);cur=camAt(shot,t);place(cam,cur);place(pcam,camAt(shot,Math.max(shot.t0,t-L.shutter)));
    ctx.shot=shot;ctx.o=cur;X.update(t,ctx);
    const near=cam.near,far=cam.far,nf=[near,far],fk=E[shot.fe||'io'](clamp((t-shot.t0)/(shot.t1-shot.t0))),foc=Math.max(.05,(cur.f||cam.position.distanceTo(shot.focus?l3(shot.focus,fk):cur.l||V()))+num(shot.fo||0,fk)); // fo moves the focus: minus = closer to the camera
    scene.updateMatrixWorld();R.shadowMap.autoUpdate=true;
    if(rt.mir&&mir.on){mirror();R.shadowMap.autoUpdate=false}
    R.setRenderTarget(rt.sc);R.clear();R.render(scene,cam);R.shadowMap.autoUpdate=true;
    IP.copy(cam.projectionMatrixInverse);const hw=rt.h1.width,hh=rt.h1.height,hpx=[1/hw,1/hh],D=rt.sc.depthTexture,C=rt.sc.texture;
    pass('ao',rt.ao,{tD:D,iP:IP,px:hpx,R:L.aoR,proj:hh*.5/Math.tan(cam.fov*PI/360),far:L.aoFar});pass('aoB',rt.ao2,{tA:rt.ao.texture,tD:D,px:hpx,nf});
    const n=num(shot.n||2.8,0),dx=cur.mm*cur.mm/(n*L.mmPer)/20.25*hh*.5,mx=Math.min(hh*.035,30),dof=[dx,1/foc,mx];
    pass('pre',rt.h1,{tC:C,tD:D,tA:rt.ao2.texture,px:[1/W,1/H],nf,dof,aoK:L.ao});pass('dof',rt.h2,{tH:rt.h1.texture,px:hpx,mx,rs:Math.max(1,mx*mx/300)});
    pass('comp',rt.f1,{tC:C,tD:D,tA:rt.ao2.texture,tB:rt.h2.texture,nf,dof,aoK:L.ao});
    MB.multiplyMatrices(pcam.projectionMatrix,pcam.matrixWorldInverse).multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    pass('mb',rt.f2,{tC:rt.f1.texture,tD:D,M:MB,mxv:.09,asp:W/H});
    let f=rt.f2;if(X.over)f=X.over(t,ctx,{src:rt.f2,dst:rt.f1,pass,W,H})||f; // something on top of the finished scene, still under glow and grain (lyrics.js)
    let s=f;rt.dn.forEach((d,i)=>{pass('dn',d,{tC:s.texture,px:[1/s.width,1/s.height],k1:i?0:.06});s=d});
    let u=rt.dn[5];for(let i=4;i>=0;i--){pass('up',rt.up[i],{tC:rt.dn[i].texture,tL:u.texture,px:[1/u.width,1/u.height],k:.62});u=rt.up[i]}
    pass('str',rt.st1,{tC:rt.dn[1].texture,st:.0035,th:1.6});pass('str',rt.st2,{tC:rt.st1.texture,st:.0125,th:0});pass('str',rt.st1,{tC:rt.st2.texture,st:.045,th:0});
    pass('fin',null,{tC:f.texture,tB:u.texture,tS:rt.st1.texture,res:[W,H],expo:L.expo,bloom:L.bloom,streak:L.streak,vig:L.vig,ca:L.ca,grain:L.grain,sat:L.sat,fade:L.fade,seed:Math.floor(t*60)*.013,tint:L.tint,flash:L.flash})}

  /* ---------- the song and its clock ---------- */
  const audio=$('song')||new Audio(),dur=S.dur;audio.preload='auto';let sync=0,toggle,again,begin,drawStrip=()=>{},drawScore=()=>{},cT=0,cP=0;
  let quiet=-1,over=false; // only for viewers. quiet: song position while the picture runs without sound, else -1; over: the show has ended
  function clock(){if(quiet>=0)return quiet;const p=performance.now(),a=audio.currentTime;if(audio.paused||audio.seeking){cT=a;cP=p;return a}let e=cT+(p-cP)/1000;e=Math.abs(a-e)>.08?a:e+(a-e)*.04;cT=e;cP=p;return e}
  const seek=t=>{t=clamp(t,0,dur-.05);if(quiet<0)audio.currentTime=t;else quiet=t;wake()};
  let idleT;function wake(ms=2600){document.body.classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(()=>{if(show||!audio.paused)document.body.classList.add('idle')},ms)}
  const setCalm=v=>{calm=v;$('calm')?.setAttribute('aria-pressed',v)},full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});

  /* ---------- every frame ---------- */
  function fit(){const d=devicePixelRatio||1,w=innerWidth*d,h=innerHeight*d,k=Math.min(1,maxH/h)*quality;cv.style.width='100%';const a=Math.max(2,Math.round(w*k)),b=Math.max(2,Math.round(h*k));if(cv.width!==a||cv.height!==b)R.setSize(a,b,false);size(a,b)}
  let slow=0,lastF=0,manual=false;
  function frame(now){requestAnimationFrame(frame);if(manual||over)return;fit();const dt=now-lastF,a=clock(),on=show||$('gate').classList.contains('off');lastF=now;ctx.gate=!on;render(on?a+sync/1000:X.still);ctx.gate=false;drawScore(a);
    if(quiet>=0){quiet=Math.min(dur,quiet+Math.min(dt,100)/1000);if(quiet===dur)again()}
    if((quiet>=0||!audio.paused)&&!document.hidden&&dt<200){slow=slow*.98+(dt>22?1:0)*.02;if(slow>.6&&quality>.5){quality=Math.max(.5,quality-.12);slow=0}}}

  /* ---------- viewers: only the picture. It starts by itself. Browsers hold the sound back until the first click or key on the site
     (a VJ picked in the menu has it at once); until then the picture runs without it. After the song it starts again; the
     site's menu can ask for something else (vj-bridge.js there): Single stops with the title, Shuffle brings another VJ ---------- */
  if(show){
    window.vjOwnEnd=true;window.vjAgain=()=>begin(0);
    const dark=v=>document.body.classList.toggle('dark',v),title=$('loader').classList,hint=$('hint').classList,tap=(matchMedia('(pointer: coarse)').matches?'Tap':'Click')+' anywhere ',ask=x=>{$('hint').textContent=tap+x;hint.add('on')};let rest=0;
    begin=async t=>{clearTimeout(rest);rest=0;over=false;document.body.classList.remove('over');hint.remove('on');audio.currentTime=t;try{await audio.play();quiet=-1}catch(e){if(quiet<0||quiet===dur)quiet=t;if(e.name==='NotAllowedError'){ask('for sound');wake(1e4)}}dark(false);title.add('off')};
    again=()=>{if(over||rest)return;dark(true);const next=window.vjEnded?.()||'repeat';
      if(next==='repeat')rest=setTimeout(()=>{rest=0;if(quiet<0)begin(0);else{quiet=0;dark(false)}},1800);
      else rest=setTimeout(()=>{rest=0;over=true;if(next==='single'){document.body.classList.add('over');title.remove('off');ask('to play again')}},1200)};
    audio.onended=again;
    const go=()=>{if(over)begin(0);else if(quiet>=0&&hint.contains('on'))begin(quiet<30?0:quiet)}; // the first seconds are played again, now with sound
    toggle=()=>{if(over||quiet>=0)go();else if(audio.paused)audio.play().catch(()=>{});else audio.pause()};
    addEventListener('click',go);addEventListener('keydown',e=>{if((e.key==='Enter'||/^[a-z0-9]$/i.test(e.key)&&!/f/i.test(e.key))&&!e.ctrlKey&&!e.metaKey&&!e.altKey)go()});
  }

  /* ---------- controls: the same as in visualizer.html ---------- */
  else{
    try{sync=+localStorage.getItem('vj-sync')||0}catch(e){}
    toggle=async()=>{if(audio.paused){try{if(audio.ended||audio.currentTime>=dur-.1)audio.currentTime=0;await audio.play();$('gate').classList.add('off')}catch(e){if(e.name!=='AbortError')fail('The song could not play: '+(audio.error?'"'+S.audio+'" was not found next to this page.':e.message))}}else audio.pause()};
    const setSync=v=>{sync=clamp(v,-300,300);$('syncV').textContent=`Sync ${sync>0?'+':''}${sync} ms`;try{localStorage.setItem('vj-sync',sync)}catch(e){}};setSync(sync);
    const sc=$('score'),sx=sc.getContext('2d'),TC={melody:'#ffe0a3',vocal:'#e08a8a',hat:'#d8cbb0',snare:'#ff9c5b',kick:'#ffc446',bass:'#a9752b'};let strip;
    drawStrip=()=>{const d=Math.min(devicePixelRatio||1,2),w=sc.clientWidth,h=sc.clientHeight;if(!w)return;sc.width=w*d;sc.height=h*d;strip=document.createElement('canvas');strip.width=sc.width;strip.height=sc.height;const c=strip.getContext('2d');c.scale(d,d);c.font='14px '+getComputedStyle(document.body).fontFamily;
      for(const[n0,a,b]of S.sections){const x=a/dur*w,n=n0.replace('_','-');c.fillStyle='rgba(246,234,210,.35)';c.fillRect(x,0,1,h);const l=n[0].toUpperCase()+n.slice(1);if(c.measureText(l).width<(b-a)/dur*w-8){c.fillStyle='rgba(246,234,210,.8)';c.fillText(l,x+5,13)}}
      Object.keys(TC).forEach((k,r)=>{const e=S.ev[k];c.fillStyle=TC[k];const y=20+r*(h-20)/6,rh=(h-20)/6-2;for(let i=0;i<e.n;i++){c.globalAlpha=.35+.65*e.v[i];c.fillRect(e.t[i]/dur*w,y,k==='bass'||k==='vocal'?Math.max(1.2,e.d[i]/dur*w-.5):1.2,rh)}});c.globalAlpha=1};
    let lastPos='';drawScore=t=>{if(!strip||document.body.classList.contains('idle'))return;const w=sc.width,h=sc.height,x=t/dur*w;sx.clearRect(0,0,w,h);sx.globalAlpha=.4;sx.drawImage(strip,0,0);sx.globalAlpha=1;if(x>=1)sx.drawImage(strip,0,0,x,h,0,0,x,h);sx.fillStyle='#fff';sx.fillRect(x-1,0,2*(w/sc.clientWidth),h);
      const b=Math.max(0,Math.floor((t-S.first)/S.beat+.02)),f=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'),str=`${f(t)} / ${f(dur)}   Bar ${Math.floor(b/4)+1}, beat ${b%4+1}`;if(str!==lastPos){$('pos').textContent=lastPos=str;sc.setAttribute('aria-valuenow',t.toFixed(0));sc.setAttribute('aria-valuetext',str)}};
    const go=e=>{const r=sc.getBoundingClientRect();seek((e.clientX-r.left)/r.width*dur);$('gate').classList.add('off')};
    $('start').onclick=$('play').onclick=toggle;cv.onclick=()=>{if($('gate').classList.contains('off'))toggle()};audio.onplay=audio.onpause=()=>{$('play').textContent=audio.paused?'Play':'Pause';wake()};audio.onerror=()=>fail('"'+S.audio+'" could not be loaded. Keep it in the same folder as this page.');
    $('syncDn').onclick=()=>setSync(sync-10);$('syncUp').onclick=()=>setSync(sync+10);$('calm').onclick=()=>setCalm(!calm);$('full').onclick=full;sc.onpointerdown=e=>{sc.setPointerCapture(e.pointerId);go(e)};sc.onpointermove=e=>{if(e.buttons)go(e)};
    addEventListener('click',e=>{if(e.detail)document.activeElement?.blur()}); // after a mouse click the space bar plays and pauses again
    addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='[')setSync(sync-10);else if(e.key===']')setSync(sync+10)});
    addEventListener('resize',drawStrip);
  }
  for(const n of['pointermove','pointerdown','keydown'])addEventListener(n,()=>wake());
  addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(k===' '){if(e.target.tagName==='BUTTON')return;e.preventDefault();toggle()}else if(over)return;else if(k==='arrowright')seek(clock()+S.bar);else if(k==='arrowleft')seek(clock()-S.bar);else if(k==='c')setCalm(!calm)});
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)full()});

  /* ---------- for checking: contact sheets and numbers ---------- */
  function sheet(ts,cols=4,w=480,label=true){manual=true;const h=Math.round(w*9/16),c=document.createElement('canvas'),x=c.getContext('2d');c.width=w*cols;c.height=h*Math.ceil(ts.length/cols);const Q=label===2?1:2;R.setSize(w*Q,h*Q,false);size(w*Q,h*Q);
    ts.forEach((t,i)=>{render(t);const X=i%cols*w,Y=(i/cols|0)*h;x.imageSmoothingQuality='high';x.drawImage(cv,X,Y,w,h);if(label){x.font='13px Arial';x.fillStyle='#000a';x.fillRect(X,Y,74,16);x.fillStyle='#fff';x.fillText(t.toFixed(2),X+3,Y+12)}});return c.toDataURL('image/jpeg',.86)}
  function probe(ts,w=96,h=54){manual=true;const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=w;c.height=h;R.setSize(w*4,h*4,false);size(w*4,h*4);return ts.map(t=>{render(t);x.drawImage(cv,0,0,w,h);const d=x.getImageData(0,0,w,h).data;let l=0,g=0;for(let i=0;i<d.length;i+=4){const y=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;l+=y;if(y>.16)g++}return[+t.toFixed(3),+(l/w/h).toFixed(4),+(g/w/h).toFixed(3),shot.t0.toFixed(2)]})}
  const load=()=>{try{
    X.build(ctx);const list=X.shots(S);shots=prep(list);cshots=prep(list.filter(s=>!s.x));fit();render(X.still);
    for(const s of shots)render(s.t0+(s.t1-s.t0)*.5);render(X.still); // draw every shot once, so that nothing has to load while the song plays
    setCalm(calm);drawStrip();
    if(!show){audio.src=encodeURIComponent(S.audio);$('start').textContent='Play';$('start').disabled=false;if(q.has('t')){audio.addEventListener('loadedmetadata',()=>seek(+q.get('t')),{once:true});$('gate').classList.add('off')}}
    window.vj={render,sheet,probe,audio,S,ctx,shots:()=>calm?cshots:shots,camAt,shotAt,seek,setCalm,R,size:(w,h)=>{manual=true;R.setSize(w,h,false);size(w,h)},auto:()=>{manual=false},get quality(){return quality}};requestAnimationFrame(frame);begin?.(+q.get('t')||0);
  }catch(e){console.error(e);fail(e.message);if(!show)$('start').hidden=true}};
  if(show)requestAnimationFrame(()=>setTimeout(load));else load(); // viewers see the title first
}
return{T,V,PI,TAU,clamp,mix,sm,fract,hash,rng,E,num,l3,U,F,mat,mesh,M4,envMap,shallow,run,MOVES};
})();
