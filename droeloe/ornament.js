/* Baroque building blocks shared by the VJs: tubes, leaves, scrolls, turned shapes, engraved ornament. */
'use strict';
window.ORN=(()=>{
const {T,V,PI,TAU,clamp,mix,sm,rng}=VJ;
/* collects surfaces into one geometry. Every vertex knows aC (the point it shrinks to before it has grown) and aT (when it grows, 0-1) */
class Geo{
  constructor(){this.p=[];this.n=[];this.c=[];this.t=[];this.u=[];this.i=[]}
  grid(nu,nv,f,o={}){ // surface f(u,v) -> [x,y,z]; o: c(u,v) centre, t(u,v) growth, wrap (closed in u), flip
    const b=this.p.length/3,P=[],w=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(f(i/nu,j/nv));const g=(i,j)=>P[j*w+i];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const nrm=jj=>{const a=g(o.wrap&&!i?nu-1:Math.max(i-1,0),jj),c=g(o.wrap&&i===nu?1:Math.min(i+1,nu),jj),d=g(i,Math.max(jj-1,0)),e=g(i,Math.min(jj+1,nv)),x1=c[0]-a[0],y1=c[1]-a[1],z1=c[2]-a[2],x2=e[0]-d[0],y2=e[1]-d[1],z2=e[2]-d[2];return[y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2]};
      let n=nrm(j),l=Math.hypot(...n);if(l<1e-10){n=nrm(j<nv/2?j+1:j-1);l=Math.hypot(...n)||1}const s=(o.flip?-1:1)/l,p=g(i,j),c=o.c?o.c(i/nu,j/nv):p;
      this.p.push(...p);this.n.push(n[0]*s,n[1]*s,n[2]*s);this.c.push(...c);this.t.push(o.t?o.t(i/nu,j/nv):0);this.u.push(i/nu,j/nv)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b+j*w+i,c=a+w;o.flip?this.i.push(a,c+1,a+1,a,c,c+1):this.i.push(a,a+1,c+1,a,c+1,c)}return this}
  tube(pts,rad,sides,o={}){ // round or ridged tube along a list of points; rad(v), prof(angle,v)
    const m=pts.length-1,P=pts.map(p=>V(...p)),N=[],B=[];let n=null;
    for(let i=0;i<=m;i++){const t=P[Math.min(i+1,m)].clone().sub(P[Math.max(i-1,0)]).normalize();if(!n){n=Math.abs(t.z)<.9?V(0,0,1):V(1,0,0)}n=n.clone().sub(t.clone().multiplyScalar(n.dot(t))).normalize();N.push(n);B.push(t.clone().cross(n))}
    return this.grid(sides,m,(u,v)=>{const j=Math.round(v*m),a=u*TAU,r=rad(v)*(o.prof?o.prof(a,v):1),c=Math.cos(a)*r,s=Math.sin(a)*r;return[P[j].x+N[j].x*c+B[j].x*s,P[j].y+N[j].y*c+B[j].y*s,P[j].z+N[j].z*c+B[j].z*s]},{wrap:true,c:(u,v)=>pts[Math.round(v*m)],t:(u,v)=>(o.t0||0)+(o.t1??1)*v})}
  ball(c,r,q=10,t=1,sy=1){return this.grid(q,q>>1,(u,v)=>{const a=u*TAU,b=(v-.5)*PI;return[c[0]+Math.cos(a)*Math.cos(b)*r,c[1]+Math.sin(b)*r*sy,c[2]-Math.sin(a)*Math.cos(b)*r]},{wrap:true,c:()=>c,t:()=>t})}
  lathe(pr,seg=48,o={}){const m=pr.length-1;return this.grid(seg,m,(u,v)=>{const q=pr[Math.round(v*m)],a=-u*TAU,k=o.prof?o.prof(u*TAU,v):1;return[Math.cos(a)*q[0]*k,q[1],Math.sin(a)*q[0]*k]},{wrap:true,flip:true,c:(u,v)=>[0,pr[Math.round(v*m)][1],0],t:(u,v)=>v,...o})} // profile [radius,height] from bottom to top
  /* acanthus blade: starts at p, heads to angle a in the xy plane, faces +z */
  blade(p,a,len,o={}){
    const {w=.3,b1=.8,b2=1.7,lift=.25,lobes=4,nu=6,nv=16,t0=0,dt=.12,c=p,tilt=0,hook=.18}=o,C=[];let x=p[0],y=p[1],z=p[2];
    for(let j=0;j<=nv;j++){const v=j/nv,f=a+b1*v-b2*sm(.5,1,v);C.push([x,y,z+len*(lift*Math.sin(v*PI*.85)-hook*sm(.6,1,v)*v),f]);x+=Math.cos(f)*len/nv;y+=Math.sin(f)*len/nv}
    return this.grid(nu,nv,(u,v)=>{const q=u*2-1,k=Math.abs(q),i=v*nv,j=Math.min(nv-1,i|0),e=i-j,A=C[j],B=C[j+1],f=mix(A[3],B[3],e),L=.5+.5*Math.cos(TAU*(lobes*v+.18*k)),W=len*w*Math.pow(Math.sin(PI*Math.pow(clamp(v*.96+.035),.7)),.8)*(1-.34*L*k*sm(.02,.2,v)),s=q*W,sw=-.10*len*k*k*(1-v)*(1-L*.7);
      const h=len*(.10*q*q-.035*Math.max(0,1-k*5)+.028*k*Math.cos(TAU*(lobes*v+.35*k)))+s*tilt;
      return[mix(A[0],B[0],e)+Math.sin(f)*s+Math.cos(f)*sw,mix(A[1],B[1],e)-Math.cos(f)*s+Math.sin(f)*sw,mix(A[2],B[2],e)+h]},{c:()=>c,t:(u,v)=>t0+dt*v})}
  add(h,m,t0=0,t1=1){ // another collection, moved by matrix m, growing between t0 and t1
    const b=this.p.length/3,f=m.determinant()<0,x=V(),k=new T.Matrix3().setFromMatrix4(m);for(let i=0;i<h.p.length;i+=3){x.set(h.p[i],h.p[i+1],h.p[i+2]).applyMatrix4(m);this.p.push(x.x,x.y,x.z);x.set(h.c[i],h.c[i+1],h.c[i+2]).applyMatrix4(m);this.c.push(x.x,x.y,x.z);x.set(h.n[i],h.n[i+1],h.n[i+2]).applyMatrix3(k).normalize();this.n.push(x.x,x.y,x.z)}
    for(const t of h.t)this.t.push(t0+(t1-t0)*t);for(const u of h.u)this.u.push(u);for(let i=0;i<h.i.length;i+=3)f?this.i.push(b+h.i[i],b+h.i[i+2],b+h.i[i+1]):this.i.push(b+h.i[i],b+h.i[i+1],b+h.i[i+2]);return this}
  build(){const g=new T.BufferGeometry(),f=(a,n)=>new T.BufferAttribute(new Float32Array(a),n);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('aC',f(this.c,3));g.setAttribute('aT',f(this.t,1));g.setAttribute('uv',f(this.u,2));g.setIndex(this.p.length/3>65535?new T.BufferAttribute(new Uint32Array(this.i),1):this.i);g.computeBoundingSphere();return g}
}
/* spiral line: starts at the origin heading up and curls to the left */
function spiral({turns=1.55,r0=1,r1=.12,lead=0,n=96,lift=.14,a0=PI/2}={}){const a=[];let x=0,y=0,th=a0;for(let i=0;i<=n;i++){const s=i/n,rho=r0*Math.pow(r1/r0,s)+lead*Math.pow(1-s,5),d=turns*TAU/n;a.push({x,y,z:lift*s*s,th,rho,s});x+=Math.cos(th)*rho*d;y+=Math.sin(th)*rho*d;th+=d}return a}
/* one acanthus scroll without branches. q: detail 0-2 */
function stem(o={}){
  const {R=.062,leaves=9,q=1,leafK=.86,inner=4,r1=.12,flower=true}=o,n=[40,72,120][q],S=spiral({...o,n}),g=new Geo(),pt=S.map(p=>[p.x,p.y,p.z]),end=S[n];
  const rad=v=>R*Math.min(1,.4+v*6)*Math.pow(1-v*.8,.9),nv=[6,12,24][q],nu=[2,4,10][q];
  g.tube(pt,rad,[5,8,14][q],{prof:a=>1+.18*Math.cos(a*3)+.05*Math.cos(a*9),t1:.94});
  const leaf=(p,i,s,a,len,o)=>g.blade([p.x,p.y,p.z+o.z],a,len,{nu,nv,t0:s,c:pt[i],...o});
  for(let j=0;j<leaves;j++){const s=.02+.80*Math.pow(j/leaves,.9),i=Math.round(s*n),p=S[i],k=Math.pow(p.rho,.75),L=leafK*k;   // big outer leaves, each with a small one in front
    leaf(p,i,s,p.th-.42,L,{w:.27,b1:.75,b2:2.1,lift:.16,hook:.3,lobes:4,tilt:-.3,z:-.01});
    if(q)leaf(p,i,s+.02,p.th-1.05,L*.55,{w:.3,b1:1.3,b2:1.6,lift:.42,hook:.1,lobes:3,tilt:.3,z:.02})}
  for(let j=0;j<inner;j++){const s=.05+.15*j,i=Math.round(s*n),p=S[i];leaf(p,i,s,p.th+.5,leafK*.5*Math.pow(p.rho,.75),{w:.27,b1:-.75,b2:-1.9,lift:.3,lobes:3,tilt:.25,z:0})}
  if(flower){const r=r1*1.35,k=q?7:5;for(let ring=0;ring<(q?2:1);ring++)for(let j=0;j<k;j++)g.blade([end.x,end.y,end.z+.02+ring*.02],(j+ring*.5)/k*TAU,r*(1.25-ring*.4),{w:.42,b1:0,b2:.2,lift:.5+ring*.4,hook:.4,lobes:1,nu:Math.max(2,nu>>1),nv:Math.max(5,nv>>1),t0:.92,dt:.05,c:pt[n]})}
  g.ball([end.x,end.y,end.z+.05],r1*.55,[8,10,18][q],.95);g.S=S;return g}
/* a full scroll: the stem plus smaller scrolls that branch off and curl the other way */
function scroll(o={}){
  const {kids=[[.10,.62,.75],[.30,.42,.8],[.47,.27,.8]],q=1}=o,g=stem(o),k=stem({...o,q:Math.max(0,q-1),leaves:6,inner:2,turns:1.3,R:.075}),kk=stem({...o,q:Math.max(0,q-1),leaves:4,inner:1,turns:1.1,R:.085});
  for(const[s,sc,a]of kids){const p=g.S[Math.round(s*(g.S.length-1))],m=new T.Matrix4().makeTranslation(p.x,p.y,p.z-.03).multiply(new T.Matrix4().makeRotationZ(p.th-PI/2-a)).multiply(new T.Matrix4().makeScale(-sc,sc,sc));g.add(k,m,s,1);
    if(q&&sc>.4){const p2=k.S[Math.round(.22*(k.S.length-1))];g.add(kk,m.clone().multiply(new T.Matrix4().makeTranslation(p2.x,p2.y,p2.z)).multiply(new T.Matrix4().makeRotationZ(p2.th-PI/2-.8)).multiply(new T.Matrix4().makeScale(-.5,.5,.5)),s+.2,1)}}
  return o.raw?g:g.build()}
function mirror(g){const n=new T.BufferGeometry();for(const k in g.attributes){const a=g.attributes[k].clone();if(k==='position'||k==='normal'||k==='aC')for(let i=0;i<a.count;i++)a.setX(i,-a.getX(i));n.setAttribute(k,a)}const x=Array.from(g.index.array);for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t}n.setIndex(g.index.array instanceof Uint32Array?new T.BufferAttribute(new Uint32Array(x),1):x);n.computeBoundingSphere();return n}
/* palmette: a fan of blades, base at the origin, pointing up */
function palmette({n=7,q=1,spread=1.25,len=1}={}){const g=new Geo();for(let i=0;i<n;i++){const k=n>1?i/(n-1)*2-1:0,s=Math.abs(k);g.blade([0,0,.06*(1-s)],PI/2-k*spread,len*(1-.42*s),{w:.17,b1:-k*.3,b2:-k*1.5,lift:.2,hook:.35,lobes:3,nu:[2,4,8][q],nv:[7,12,22][q],t0:.1+.4*s,dt:.4,c:[0,0,0]})}g.ball([0,0,.08],.12,[8,12,20][q],.05);return g.build()}
/* big garden leaf, base at the origin, pointing up, facing +z, one unit long */
function bigLeaf({w=.3,bend=1.1,nu=16,nv=40,veins=9}={}){const g=new Geo(),C=[];let y=0,z=0;for(let j=0;j<=nv;j++){const a=bend*Math.pow(j/nv,1.5);C.push([y,z,a]);y+=Math.cos(a)/nv;z+=Math.sin(a)/nv}
  g.grid(nu,nv,(u,v)=>{const q=u*2-1,k=Math.abs(q),j=Math.round(v*nv),W=w*Math.pow(Math.sin(PI*Math.pow(clamp(v*.985+.012),.8)),.75),h=.10*w*(2.2*q*q-.9*Math.max(0,1-k*9)+.35*Math.sin(TAU*(veins*(v-.16*k)))*k*(1-k*.4)),[y,z,a]=C[j];return[q*W*(1-.12*k*Math.sin(v*31)),y-Math.sin(a)*h,z+Math.cos(a)*h]},{c:(u,v)=>[0,C[Math.round(v*nv)][0],C[Math.round(v*nv)][1]],t:(u,v)=>v});return g.build()}
/* flat ornament baked from the 3D scrolls, seamless: red = shape, green = height, blue = distance along the scroll */
function ornTex(R,{size=1024,parts=[[.04,.05,-40,.26,1],[.97,.93,142,.20,1],[.05,.98,-140,.13,-1],[.55,.42,-75,.12,-1]],q=1,rosette=.12}={}){
  const g=scroll({q}),gm=mirror(g),s=new T.Scene(),m=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'attribute float aT;varying float z,t;void main(){vec4 p=modelMatrix*vec4(position,1.);z=p.z*4.+.35;t=aT;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying float z,t;void main(){gl_FragColor=vec4(1.,clamp(z,0.,1.),t,1.);}'}),pal=palmette({q,n:9,spread:2.6});
  for(const[sx,sy]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const G=new T.Group();for(const[x,y,a,k,mi]of parts){const o=new T.Mesh(mi>0?g:gm,m);o.position.set(x*.5,y*.5,0);o.rotation.z=a*PI/180;o.scale.setScalar(k*.5);G.add(o)}
    for(const c of[[0,0],[.5,.5]])for(let i=0;i<2;i++){const o=new T.Mesh(pal,m);o.position.set(c[0],c[1],.02);o.rotation.z=i*PI/2+(c[0]?PI:0);o.scale.setScalar(rosette);G.add(o)}
    G.scale.set(sx,sy,1);G.position.set(sx<0?1:0,sy<0?1:0,0);s.add(G)}
  const all=new T.Scene();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=s.clone();c.position.set(i,j,0);all.add(c)}
  const cam=new T.OrthographicCamera(0,1,1,0,.1,10);cam.position.z=5;const rt=new T.WebGLRenderTarget(size,size,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:8});
  R.setRenderTarget(rt);R.setClearColor(0,1);R.clear();R.render(all,cam);R.setRenderTarget(null);return rt.texture}
/* growth for materials: iA = (birth second, seconds to grow, gold second, seed) per instance */
const GROW={vd:'attribute vec3 aC;attribute float aT;attribute vec4 iA;varying float vG,vAT;varying vec4 vI;\nfloat grown(){float g=clamp((uT-iA.x)/iA.y,0.,1.);g=1.-pow(1.-g,2.6);return smoothstep(0.,.16,g*1.17-aT);}\n',vp:'vG=grown();vAT=aT;vI=iA;transformed=mix(aC,transformed,vG);\n',fd:'varying float vG,vAT;varying vec4 vI;\n'};
return{Geo,spiral,stem,scroll,mirror,palmette,bigLeaf,ornTex,GROW};
})();
