/* Lyrics in the middle of the picture: real 3D letters of black velvet. Every syllable burns to gold in the moment it is sung.
   The times come from "<Song> - lyrics.json" (packed into maps.js), the letter shapes from letters.js.
   Like everything else here, the picture depends only on the song position.
   Use: c.ly=LYRICS.make(c,{rows}) in build, c.ly.update(t) in update, over:(t,c,g)=>c.ly.draw(g) in VJ.run. */
'use strict';
window.LYRICS=(()=>{
const {T,V,clamp,mix,sm,hash,E,mat,envMap,F}=VJ,A=window.LETTERS,EM=1/A.upm,BW=10,MAX=12,FAR=1e6,BACK=.40; // BW: width of the text block in units; BACK: a repeated line is velvet again so long before it starts

/* ---------- passes: a soft copy of the text for its shadow and its light, then everything on top of the scene.
   calm: how much the bright metal behind the words is pulled down, so gold stays readable in front of gold ---------- */
F.lyB=`uniform sampler2D tC;uniform vec2 st;uniform float lo;void main(){vec4 s=vec4(0);float w=0.;for(int i=-8;i<=8;i++){float x=float(i),k=exp(-x*x*.035);s+=textureLod(tC,uv+st*x,lo)*k;w+=k;}o=s/w;}`;
F.lyC=`uniform sampler2D tC,tT,tB,tW;uniform vec3 halo;uniform float shade,calm,gain,spill;vec4 S(sampler2D m,vec2 q){vec2 p=.5/vec2(textureSize(m,0));return(textureLod(m,q+p,0.)+textureLod(m,q-p,0.)+textureLod(m,q+vec2(p.x,-p.y),0.)+textureLod(m,q+vec2(-p.x,p.y),0.))*.25;}
void main(){vec4 t=textureLod(tT,uv,0.)*vec4(vec3(gain),1.),b=S(tB,uv);vec3 c=textureLod(tC,uv,0.).rgb;vec4 w=S(tW,uv);float L=dot(c,vec3(.3,.5,.2)),q=calm*smoothstep(.03,.34,w.a)*L;c=mix(c,L*vec3(1.30,.66,.13),smoothstep(2.5,8.,q))/(1.+q)*(1.+spill*max(w.rgb*vec3(1.,.9,.7)-.12,0.));float d=S(tB,uv+vec2(-.002,.010)).a,
 lit=clamp(dot(b.rgb,vec3(.35))/max(b.a,.02)*1.6,0.,1.);c*=1.-shade*mix(.35,1.,lit)*smoothstep(.02,.75,d);c+=(halo+c*1.6)*b.a*(1.-lit);o=vec4(c*(1.-t.a)+t.rgb,1.);}`;

/* ---------- letters: outline -> front and sides; distance to the edge -> relief ---------- */
function flat(k,step){ // one contour of the font (quadratic curves) -> points, about one every step units
  const P=[],o=[];for(let i=0;i<k.length;i+=3){const n=(i+3)%k.length;P.push([k[i],k[i+1],k[i+2]]);if(!k[i+2]&&!k[n+2])P.push([(k[i]+k[n])/2,(k[i+1]+k[n+1])/2,1])}
  while(!P[0][2])P.push(P.shift());
  const add=(x,y)=>{const q=o[o.length-1];if(!q||Math.hypot(q[0]-x,q[1]-y)>.6)o.push([x,y])};
  P.forEach((a,i)=>{if(a[2])return add(a[0],a[1]);const p=P[i-1],b=P[(i+1)%P.length],n=clamp(Math.ceil(Math.hypot(b[0]-p[0],b[1]-p[1])/step),3,60);for(let j=1;j<n;j++){const t=j/n,u=1-t;add(u*u*p[0]+2*u*t*a[0]+t*t*b[0],u*u*p[1]+2*u*t*a[1]+t*t*b[1])}});
  if(o.length>1&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<.6)o.pop();return o}
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2},inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>y!==p[j][1]>y&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const cache={};
function glyph(ch){ // points in font units; tri: triangles of the front; wall: [x0,y0,x1,y1, normals at both ends]
  if(cache[ch])return cache[ch];
  const g=A.glyphs[ch],cut=n=>g[1].map(k=>flat(k,n)).filter(p=>p.length>2),C=cut(14),out=C.filter((p,i)=>!C.some((q,j)=>j!==i&&inside(q,p[0][0],p[0][1]))),holes=C.filter(p=>!out.includes(p)),pts=[],tri=[],wall=[];
  out.forEach(p=>{if(area(p)<0)p.reverse()});holes.forEach(p=>{if(area(p)>0)p.reverse()}); // solid counter-clockwise, holes clockwise
  for(const p of out){const h=holes.filter(q=>inside(p,q[0][0],q[0][1])),v=l=>l.map(a=>new T.Vector2(a[0],a[1])),b=pts.length;for(const f of T.ShapeUtils.triangulateShape(v(p),h.map(v)))tri.push(f.map(i=>i+b));for(const l of[p,...h])for(const a of l)pts.push(a)}
  for(const p of C){const n=p.length,N=p.map((a,i)=>{const b=p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l,(a[0]-b[0])/l]}),s=(i,j)=>{const a=N[i],b=N[j];if(a[0]*b[0]+a[1]*b[1]<.8)return a;const x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y);return[x/l,y/l]};
    p.forEach((a,i)=>wall.push([...a,...p[(i+1)%n],...s(i,(i+n-1)%n),...s(i,(i+1)%n)]))}
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[x,y]of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  return cache[ch]={adv:g[0],C:cut(5),pts,tri,wall,x0,x1,y0,y1}}
/* all letters in one picture. red: distance to the edge (in em); green: a soft pillow for the velvet */
function atlas(chars){
  const RES=.40,PAD=12,W=2048,B=8,RAD=.085,cell={};let x=0,y=0,h=0;
  for(const c of chars){const g=glyph(c),w=Math.ceil((g.x1-g.x0)*RES)+2*PAD,q=Math.ceil((g.y1-g.y0)*RES)+2*PAD;if(x+w>W){x=0;y+=h;h=0}cell[c]={x,y,w,h:q,g};x+=w;h=Math.max(h,q)}
  const H=y+h,D=new Float32Array(W*H).fill(-PAD/RES*EM),Q=new Float32Array(W*H),d2=(s,X,Y)=>{const a=X-s[0],b=Y-s[1],k=Math.max(0,Math.min(1,(a*s[2]+b*s[3])/s[4])),e=a-k*s[2],f=b-k*s[3];return e*e+f*f};
  for(const c in cell){const{x:cx,y:cy,w,h:ch,g}=cell[c],S=[],PX=u=>g.x0+(u+.5-PAD)/RES,PY=v=>g.y0+(v+.5-PAD)/RES;for(const p of g.C)for(let i=0,j=p.length-1;i<p.length;j=i++){const x=p[i][0]-p[j][0],y=p[i][1]-p[j][1];S.push([p[j][0],p[j][1],x,y,x*x+y*y||1])}
    for(let v0=0;v0<ch;v0+=B)for(let u0=0;u0<w;u0+=B){const X=PX(u0+B/2-.5),Y=PY(v0+B/2-.5),e=S.map(s=>Math.sqrt(d2(s,X,Y))),m=Math.min(...e)+B*1.42/RES,N=S.filter((s,i)=>e[i]<=m);
      for(let v=v0;v<Math.min(ch,v0+B);v++)for(let u=u0;u<Math.min(w,u0+B);u++){let q=1e12;const X=PX(u),Y=PY(v);for(const s of N)q=Math.min(q,d2(s,X,Y));D[(cy+v)*W+cx+u]=Math.sqrt(q)*EM}}
    for(let v=0;v<ch;v++){const Y=PY(v),xs=[];for(const s of S)if(s[1]>Y!==s[1]+s[3]>Y)xs.push(s[0]+(Y-s[1])*s[2]/s[3]);xs.sort((a,b)=>a-b);let n=0;
      for(let u=0;u<w;u++){const i=(cy+v)*W+cx+u,X=PX(u);while(n<xs.length&&xs[n]<X)n++;if(!(n&1))D[i]=-D[i];const k=1-clamp(D[i]/RAD);Q[i]=RAD*.62*Math.sqrt(1-k*k)}}
    for(const r of[3,2,1])for(const s of[r,r*W]){const t=Q.slice(cy*W,(cy+ch)*W),o=cy*W;for(let v=2*r;v<ch-2*r;v++)for(let u=2*r;u<w-2*r;u++){const i=v*W+cx+u;Q[o+i]=(t[i-2*s]+2*t[i-s]+3*t[i]+2*t[i+s]+t[i+2*s])/9}}}
  const hf=T.DataUtils.toHalfFloat,px=new Uint16Array(W*H*2);for(let i=0;i<W*H;i++){px[i*2]=hf(D[i]);px[i*2+1]=hf(Q[i])}
  const tex=new T.DataTexture(px,W,H,T.RGFormat,T.HalfFloatType);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return{tex,W,H,k:RES/(2*EM),uv:(c,X,Y)=>{const o=cell[c];return[(o.x+PAD+(X-o.g.x0)*RES)/W,(o.y+PAD+(Y-o.g.y0)*RES)/H]}}}

/* one line of text -> geometry. rows: [[number of words, width of the row (1 = full)], ...] */
function block(syl,rows,at,depth){
  const words=[];syl.forEach(([s,,,w],i)=>{(words[w]=words[w]||[]).push([s.replace(/'/g,'’'),i])});
  let w0=0;const R=rows.map(([n,wd])=>{const ch=[];words.slice(w0,w0+=n).forEach((w,j)=>{if(j)ch.push({c:' '});for(const[s,i]of w)for(const c of s)ch.push({c,i})});
    let x=0;ch.forEach((o,i)=>{if(i)x+=A.kern[ch[i-1].c+o.c]||0;o.x=x;x+=A.glyphs[o.c][0]+(o.c===' '?55:18)});const a=ch[0],b=ch[ch.length-1],x0=a.x+glyph(a.c).x0,x1=b.x+glyph(b.c).x1;
    return{ch,x0,k:wd*BW/(x1-x0),w:wd*BW,h:/[A-Z]/.test(ch[0].c)?A.cap:A.low}});
  const gap=.052*BW,tot=R.reduce((s,r)=>s+r.h*r.k,0)+gap*(R.length-1),pos=[],nor=[],aG=[],aC=[],aU=[],idx=[],box=syl.map(()=>[1e9,-1e9]),rowOf=syl.map(()=>0);let top=tot/2,n=0;const all=R.reduce((s,r)=>s+r.ch.filter(o=>o.c!==' ').length,0);
  R.forEach((r,j)=>{r.y=top-r.h*r.k;top=r.y-gap;for(const o of r.ch){if(o.c===' ')continue;const g=glyph(o.c);o.X=X=>(X+o.x-r.x0)*r.k-r.w/2;box[o.i][0]=Math.min(box[o.i][0],o.X(g.x0));box[o.i][1]=Math.max(box[o.i][1],o.X(g.x1));rowOf[o.i]=r.y+r.h*r.k/2}});
  R.forEach(r=>{for(const o of r.ch){if(o.c===' ')continue;const g=glyph(o.c),Y=y=>r.y+y*r.k,[a,b]=box[o.i],h=hash(n*1.7+.3),cx=o.X((g.x0+g.x1)/2),cy=Y(r.h/2),ord=n/all,dz=depth*Math.sqrt(r.k/(BW/8000));
    const put=(x,y,z,nx,ny,nz,f)=>{const X=o.X(x);pos.push(X,Y(y),z);nor.push(nx,ny,nz);aG.push(o.i,(X-a)/(b-a),h,f);aC.push(cx,cy,ord);aU.push(...at.uv(o.c,x,y));return pos.length/3-1};
    const b0=pos.length/3;for(const[x,y]of g.pts)put(x,y,0,0,0,1,1);for(const t of g.tri)idx.push(b0+t[0],b0+t[1],b0+t[2]);
    for(const[x0,y0,x1,y1,ax,ay,bx,by]of g.wall){const i=put(x0,y0,0,ax,ay,0,0);put(x0,y0,-dz,ax,ay,0,0);put(x1,y1,-dz,bx,by,0,0);put(x1,y1,0,bx,by,0,0);idx.push(i,i+1,i+2,i,i+2,i+3)}n++}});
  const G=new T.BufferGeometry(),S=(k,a,s)=>G.setAttribute(k,new T.Float32BufferAttribute(a,s));S('position',pos,3);S('normal',nor,3);S('aG',aG,4);S('aC',aC,3);S('aU',aU,2);G.setIndex(idx);return{G,h:tot,rowOf}}

/* ---------- the material: velvet, the burning edge, gold ---------- */
const VD=`attribute vec4 aG;attribute vec3 aC;attribute vec2 aU;uniform vec4 uS[${MAX}];uniform vec3 uIn,uHot;varying vec4 vG;varying vec4 vS;varying vec2 vU;varying vec3 vX,vY,vQ;varying float vA;
float hit_(){vec4 s=uS[int(aG.x+.5)];float a=uT-s.x+.05,b=uT-s.z+.03;return uHot.y*max(a>0.?min(1.,a/.045)*exp(-max(0.,a-.045)*7.5):0.,b>0.?.42*min(1.,b/.05)*exp(-max(0.,b-.05)*5.5):0.);}
float in_(){return clamp((uT-uIn.x-uIn.y*.45*aC.z)/(uIn.y*.55),0.,1.);}
mat3 lR(){float h=hit_(),a=(aG.z-.5)*.55*h+(1.-in_())*(aG.z-.5)*1.1,b=-.16*h*(aG.z*.6+.4);float c=cos(a),s=sin(a),d=cos(b),e=sin(b);return mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,d,e,0.,-e,d);}\n`;
const VP=`{mat3 r=lR();float h=hit_(),i=in_();i=1.-pow(1.-i,3.);vec3 c=vec3(aC.xy,-.12);transformed=r*(transformed-c)*(1.+.07*h)+c;transformed.z+=.34*h-(1.-i)*1.3;vG=aG;vS=uS[int(aG.x+.5)];vU=aU;vQ=position;vA=clamp((uT-uIn.x-uIn.y*.45*aC.z)/(uIn.y*.4),0.,1.);vX=normalMatrix*r[0];vY=normalMatrix*r[1];}`;
const FD=`uniform sampler2D uAt;uniform vec3 uTx,uSh,uIn,uHot;varying vec4 vG;varying vec4 vS;varying vec2 vU;varying vec3 vX,vY,vQ;varying float vA;
vec2 dn_(vec3 p){float a=vn(p);return vec2(vn(p+vec3(.3,0.,0.))-a,vn(p+vec3(0.,.3,0.))-a)/.3;}\n`;
/* order: where in the syllable the fire arrives first (left) and last (right), torn by noise. It starts 45 ms before the sung vowel, half of the syllable is gold on it */
const FC=`float n1=vn(vQ*vec3(4.5,4.5,3.)+vG.z*31.),n2=vn(vQ*13.+vG.z*17.),ord=clamp(.10+vG.y*.55+(n1*.65+n2*.35-.5)*.95,0.,1.);
 float b_=(uT-vS.x+.055)/.12,gd=smoothstep(ord-.03,ord+.03,b_),em=b_>0.&&b_<2.?exp(-pow((b_-ord)/(b_<ord?.055:.20),2.)):0.;
 float r_=(uT-vS.y)/.24,old=vS.y<0.?0.:1.-smoothstep(.92-ord*.85-.05,.92-ord*.85+.05,r_);gd=max(gd,old);
 float x_=(uT-vS.w)/uIn.z,o2=clamp(vG.z*.35+(n1*.6+n2*.4)*.85-.12,0.02,.96);if(x_>o2)discard;float ex=x_>0.?exp(-(o2-x_)*16.):0.;
 float ht=uT>vS.x-.06?exp(-max(0.,uT-vS.x)*4.2):0.,ec=uT>vS.z?exp(-(uT-vS.z)*3.6)*.5:0.;`;
const FR=`diffuseColor.rgb=mix(vec3(.0030,.0026,.0030),vec3(.95,.60,.20),gd);metalnessFactor=gd;roughnessFactor=mix(1.,.17+.09*n1,gd);`;
const FN=`float fp=length(fwidth(vU)/uTx.xy)*.6,dE=.5;if(vG.w>.5){float e=max(1.,fp),lo=max(0.,log2(fp));vec2 ex=vec2(uTx.x*e,0.),ey=vec2(0.,uTx.y*e),l=textureLod(uAt,vU-ex,lo).rg,r=textureLod(uAt,vU+ex,lo).rg,d=textureLod(uAt,vU-ey,lo).rg,u=textureLod(uAt,vU+ey,lo).rg;
 vec2 q=vec2(r.x-l.x,u.x-d.x)*uTx.z/e,p=vec2(r.y-l.y,u.y-d.y)*uTx.z/e;dE=.25*(l.x+r.x+u.x+d.x);
 vec3 g=normalize(vec3(-q*.80,1.)),v=normalize(vec3(-p*1.15,1.)),n=normalize(mix(v,g,gd));normal=normalize(vX*n.x+vY*n.y+normal*n.z);}{vec2 w=dn_(vQ*2.1+vG.z*7.)*.085*gd+dn_(vQ*vec3(3.2,1.6,2.)+vG.z*5.)*.20*(1.-gd);normal=normalize(normal-vX*w.x-vY*w.y);}`;
/* velvet is black from the front and catches light where the fibres turn away from us */
const FE=`{vec3 w=normalize(vViewPosition);float nv=clamp(dot(normal,w),0.,1.),fb=.70+.60*vn(vQ*vec3(120.,74.,60.)),nap=.60+.85*fbm(vQ*vec3(1.9,2.8,2.)+vG.z*9.),lt=.46+.54*clamp(dot(normal,normalize(vec3(-.45,.8,.4))),0.,1.),
 rim=pow(1.-nv,1.25);vec3 vl=uSh*(rim*1.9+.012)*fb*nap*lt*(vG.w>.5?1.:.26);totalEmissiveRadiance+=vl*(1.-gd)+gd*vec3(1.,.47,.10)*(.030+(ht*.85+ec)*uHot.y*(.35+.65*nv)+uHot.x*(vG.w>.5?exp(-max(dE,0.)*70.)*4.5:.55)*(.25+1.1*vn(vQ*vec3(2.2,2.,2.)+vec3(0.,-uT*2.1,uT*.7)))*(.5+.7*uVoc))+vec3(1.,.38,.08)*(em*7.+ex*5.5)*uHot.y;}`;

/* join: the same words again within so many seconds stay in place; lead: a line comes so long before its first syllable (a number, or by its words);
   roll: when the next line starts within so many seconds, both sit on a drum that turns one step (0 = never); cuts: moments at which the words are gone at once */
function make(c,{rows,tall,sheen=[.40,.32,.28],shade=.78,calm=2.6,expo=1.12,halo=[.050,.031,.015],fill=[.64,.84],depth=.30,join=1.6,lead=1.2,roll=0,cuts=[]}){
  const S=c.S,R=c.R,LN=S.lyrics,chars=[...new Set(LN.flatMap(l=>l[3].map(s=>s[0]).join('').replace(/'/g,'’').split('')))],at=atlas(chars);
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(36,16/9,.1,200),grp=new T.Group();sc.add(grp);
  /* what the gold letters reflect: light left and above, less on the right, a warm floor */
  sc.environment=envMap(R,[[-86,8,5,12,'#ffdca8',1.15],[-66,20,.8,12,'#fff6e6',10],[-106,30,1.2,10,'#ffe9c8',8],[80,6,4,12,'#ffb765',.5],[98,16,.9,11,'#fff0d8',8],[62,-8,.6,9,'#ffd9a0',6],[0,86,10,10,'#ffd9a4',1.3],[-20,66,8,.9,'#fff6e6',8],[24,-78,9,7,'#ff8a2c',.45],[0,8,6,2,'#ffcf90',.35]],110,29,[.045,.028,.012]);
  const key=new T.DirectionalLight('#fff0d8',2.2);key.position.set(-4,7,8);sc.add(key);
  /* two copies of the material, because one line can leave while the next one arrives */
  const slot=[0,1].map(()=>{const u={uS:{value:Array.from({length:MAX},()=>new T.Vector4(FAR,-1,FAR,FAR))},uIn:{value:V(0,.4,.4)},uAt:{value:at.tex},uTx:{value:V(1/at.W,1/at.H,at.k)},uSh:{value:V(...sheen)},uHot:{value:V()}};
    const m=new T.Mesh(new T.BufferGeometry(),mat({specularIntensity:0},{u,vd:VD,vn:'objectNormal=lR()*objectNormal;',vp:VP,fd:FD,fc:FC,fr:FR,fn:FN,fe:FE,fo:'gl_FragColor=vec4(gl_FragColor.rgb*vA,vA);'}));m.frustumCulled=false;m.visible=false;grp.add(m);return{m,u}});
  /* the same words sung again right after each other stay in place: they go back to velvet and turn to gold once more */
  const runs=[],lastT=l=>l[3][l[3].length-1][1];
  LN.forEach(l=>{const p=runs[runs.length-1],text=l[3].map(s=>s[0]+s[3]).join('|'),g=p?l[0]-lastT(p.L[p.L.length-1]):0;if(p&&p.text===text&&g<join&&g>=roll)p.L.push(l);else runs.push({text,L:[l],i:runs.length})});
  /* a line comes about two beats before its first syllable. When the last one is still there, that one burns away first; the time between them decides how fast */
  const words=l=>{const w=[];for(const s of l[3])w[s[3]]=(w[s[3]]||'')+s[0];return w.join(' ')},ahead=r=>lead[words(r.L[0])]??(+lead||1.2);
  runs.forEach((r,i)=>{const z=r.L[r.L.length-1],n=runs[i+1],l=lastT(z),free=z[1]+(z[2]||0)+.35;r.solo=z[1]-l>4;r.out=r.solo?z[1]:free;r.dOut=r.solo?.5:.9; // the held word ends with the voice, one beat before the drop
    const cut=cuts.find(x=>x>l&&x<r.out+r.dOut);if(cut){r.out=cut-.02;r.dOut=.0199}
    if(n){const g=n.L[0][0]-l;n.in=n.L[0][0]-ahead(n);if(g<roll){r.ro=n.ri=true;n.in=r.out=l+.36*g;n.dIn=r.dOut=.44*g;return}if(n.in<free+.5&&!cut){r.out=l+Math.min(.55,.38*g);r.dOut=Math.min(.5,.28*g);n.in=r.out+.55*r.dOut}n.dIn=Math.min(.6,.75*(n.L[0][0]-n.in))}});
  runs[0].in=runs[0].L[0][0]-ahead(runs[0]);runs[0].dIn=.6;
  const geo={},shape=(r,k)=>{const id=r.text+k;if(!geo[id])geo[id]=block(r.L[0][3],(k?tall:rows)[words(r.L[0])],at,depth);return geo[id]};
  runs.forEach(r=>shape(r,0));
  let W=0,H=0,tx=null,b1=null,b2=null,b3=null,b4=null,on=false;const ly={calm,shade,slot,runs,scene:sc,cam,halo:V(...halo),
    update(t){
      ly.t=t;on=false;const asp=(W||16)/(H||9),k=asp<1.1?1:0;
      slot.forEach(s=>s.m.visible=false);
      for(const r of runs){if(t<r.in||t>r.out+r.dOut)continue;const s=slot[r.i%2],g=shape(r,k),L=r.L;s.m.geometry=g.G;s.m.visible=on=true;
        /* which repeat is on: it takes over a moment before its first syllable */
        let j=0;while(j+1<L.length&&t>=L[j+1][0]-BACK)j++;const l=L[j],y=l[3],last=lastT(l),u=s.u.uS.value;
        y.forEach((q,i)=>{const solo=r.solo&&j===L.length-1&&q[3]!==y[y.length-1][3];u[i].set(q[1],j?l[0]-BACK:-1,l[2]&&q[1]+l[2]>last+.1?q[1]+l[2]:FAR,solo?last+.75+.10*i:r.ro?r.out+.4*r.dOut:r.out)});
        s.u.uIn.value.set(r.ri?-9:r.in,r.dIn,r.solo&&t<r.out-.05?.7:r.ro?.5*r.dOut:r.dOut);
        /* moves: a slow push and turn on every line, one step closer with every repeat; the long last word comes to the middle and gets hotter */
        const a=(t-r.in)/(r.out+r.dOut-r.in),sg=r.i%2?1:-1,step=j+(j?E.out5(clamp((t-l[0]+BACK)/.4))-1:0),hold=r.solo&&j===L.length-1?sm(last+.9,last+3.4,t):0,rise=r.solo&&j===L.length-1?clamp((t-last)/(l[1]-last)):0;
        s.u.uHot.value.set(sm(0,1,rise),c.calm?.45:1,0);const z=(1+.035*a)*(1+(k?.02:.045)*step)*(1+(k?.45:.95)*hold+.35*rise*rise);s.m.scale.setScalar(z);s.m.position.set(0,-g.rowOf[y.length-1]*hold*z,0);
        s.m.rotation.set(.05*Math.sin(t*.61+r.i)-.02,sg*mix(.17,-.09,E.io(clamp((t-r.in)/(r.L.length>1?9:4.2))))*(1-.5*hold)+.02*Math.sin(t*.9),0);
        /* the drum: the old line turns up and burns away, the new one comes from below and clicks into place */
        if(r.ri||r.ro){const q=t-r.in-r.dIn,th=(r.ro?E.io(clamp((t-r.out)/r.dOut)):0)*Math.PI/2-(r.ri?q<0?E.io(clamp((t-r.in)/r.dIn))*-Math.PI/2+Math.PI/2:c.calm?0:.09*Math.exp(-q*15)*Math.sin(q*48):0),h=(g.h*.5+.35)*z;s.m.position.y+=h*Math.sin(th);s.m.position.z+=h*(Math.cos(th)-1);s.m.rotation.x-=th}}
      if(on){cam.fov=36;const f=k?fill[1]:fill[0]*Math.min(1,2.05/asp),d=BW/(f*2*Math.tan(cam.fov*Math.PI/360)*asp);cam.aspect=asp;cam.position.set(0,0,d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();sc.environmentRotation.set(0,.22*Math.sin(t*.7),.10*Math.sin(t*.53))}
      return on},
    /* draws the text over the finished scene, before glow and film grain */
    draw({src,dst,pass,W:w,H:h}){
      if(!on)return null;
      if(w!==W||h!==H||!tx){W=w;H=h;for(const o of[tx,b1,b2,b3,b4])o?.dispose();const mk=(a,b,o={})=>new T.WebGLRenderTarget(Math.max(2,a|0),Math.max(2,b|0),{type:T.HalfFloatType,depthBuffer:false,...o});tx=mk(w,h,{depthBuffer:true,samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});b1=mk(w/4,h/4);b2=mk(w/4,h/4);b3=mk(w/8,h/8);b4=mk(w/8,h/8);ly.update(ly.t)}
      R.setClearAlpha(0);R.setRenderTarget(tx);R.clear();R.render(sc,cam);R.setClearAlpha(1);
      const r=h/1080*1.55/(h/4);pass('lyB',b1,{tC:tx.texture,st:[r*h/w,0],lo:2});pass('lyB',b2,{tC:b1.texture,st:[0,r],lo:0});
      pass('lyB',b3,{tC:b2.texture,st:[.024*h/w,0],lo:0});pass('lyB',b4,{tC:b3.texture,st:[0,.024],lo:0});
      pass('lyC',dst,{tC:src.texture,tT:tx.texture,tB:b2.texture,tW:b4.texture,halo:ly.halo,shade:ly.shade,calm:ly.calm,gain:Math.min(1,expo/c.L.expo)**.9,spill:3});return dst}};
  return ly}
return{make,block,glyph}})();
