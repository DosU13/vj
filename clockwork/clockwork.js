/* Clockwork: BACKBONE. Someone built a clock so perfect that it woke up. */
'use strict';
(()=>{
const {T,V,PI,TAU,clamp,mix,sm,hash,rng,E,num,l3,mat,mesh,M4,envMap}=VJ,{Geo,ornTex,scroll,mirror,palmette}=ORN;
const LINES=`vec3 gradN(vec3 n,float h){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);float l=length(g);return l>1e-14?g/l:vec3(0.);}
float ln_(float r,float w,float s){float f=log2(1./max(w*3.6,1e-6)),o=floor(f),b=f-o,q=exp2(o);return mix(vn(vec3(r*q,s,o*3.)),vn(vec3(r*q*2.,s,o*3.+3.)),b)-.5;}
vec2 perl(vec2 p){float best=-1e9;vec2 c=vec2(9.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=floor(p)+vec2(float(i),float(j));vec2 q=p-k-.5-vec2(.5*mod(k.y,2.)-.25,0.);float o=k.x+k.y*37.;if(dot(q,q)<.60&&o>best){best=o;c=q;}}return c;}
`;
const GOLD='vec3(.95,.60,.20)',GREEN=new T.Color('#1fa37a'),CX=300; // CX: the movement (gears in layers) stands far away from the cathedral
/* uPh: how far every group of wheels has turned; uExp: exploded view 0-1; uLit: height up to which the cathedral is lit; uSn: seconds since the last snare */
const W={uPh:{value:new Float32Array(16)},uExp:{value:0},uLit:{value:99},uSn:{value:9},uSnA:{value:0},uOrn:{value:null},uSwing:{value:0},uSpine:{value:0},uSp:{value:V()},uSpD:{value:V(0,1,0)},uSeed:{value:0},uGem:{value:1},uDark:{value:1}};
let MG=[],CG=[],CON=[],FREE=[],TICK={};

/* ---------- parts ---------- */
const ring=(n,r,a0=0,a1=TAU,ph=0)=>[...Array(n)].map((_,i)=>{const a=a0+(a1-a0)*i/(n-1||1)+ph;return[Math.cos(a)*r,Math.sin(a)*r]});
const poly=(S,p)=>{p.forEach(([x,y],i)=>i?S.lineTo(x,y):S.moveTo(x,y));S.closePath();return S};
/* a wheel with pitch radius 1 and N teeth; style 0 straight spokes, 1 curved spokes, 2 disc with holes, 3 solid, 4 open ring, 5 hooked escape teeth */
function gear(N,style=0,q=1,o={}){
  const m=2/Math.max(N,8),p=TAU/N,ro=1+.92*m,rr=1-1.12*m,S=new T.Shape(),P=[];
  if(!N||o.plain)P.push(...ring(181,1).slice(0,180));else for(let i=0;i<N;i++){const a=i*p,f=style===5?[[-.42,rr-.10],[-.05,rr-.06],[.10,ro+.10],[.16,ro+.10],[.20,rr-.06]]:q?[[-.29,rr],[-.235,1],[-.17,1+.55*m],[-.075,ro],[.075,ro],[.17,1+.55*m],[.235,1],[.29,rr]]:[[-.28,rr],[-.12,ro],[.12,ro],[.28,rr]];for(const[k,r]of f)P.push([Math.cos(a+k*p)*r,Math.sin(a+k*p)*r])}
  poly(S,P);const ri=o.ri||Math.max(.55,(style===5?rr-.12:rr)-.13),rh=o.rh||.24,b=o.bore||.075,n=o.n||(N>50?6:N>20?5:4),w=o.w||.055,k=o.k||(q?15:7);
  if(style===4){S.holes.push(poly(new T.Path(),ring(145,ri).slice(0,144)))}
  else{S.holes.push(poly(new T.Path(),ring(25,b).slice(0,24)));
    if(style===2)for(let i=0;i<n;i++){const a=i/n*TAU,c=(rh+ri)/2,r=Math.min((ri-rh)/2*.86,c*Math.sin(PI/n)*.82);S.holes.push(poly(new T.Path(),ring(q?41:19,r).slice(0,-1).map(([x,y])=>[x+Math.cos(a)*c,y+Math.sin(a)*c])))}
    else if(style!==3)for(let i=0;i<n;i++){const tw=style===1?.55:0,a=i/n*TAU,e=(i+1)/n*TAU,h=[],D=(r)=>w/r;for(let j=0;j<k;j++){const x=j/(k-1);h.push([mix(a+D(ri)+tw,e-D(ri)+tw,x),ri])}for(let j=1;j<k-1;j++){const x=1-j/(k-1),r=mix(rh,ri,x);h.push([e-D(r)+tw*x*x,r])}for(let j=0;j<k;j++){const x=1-j/(k-1);h.push([mix(a+D(rh),e-D(rh),x),rh])}for(let j=1;j<k-1;j++){const x=j/(k-1),r=mix(rh,ri,x);h.push([a+D(r)+tw*x*x,r])}S.holes.push(poly(new T.Path(),h.map(([g,r])=>[Math.cos(g)*r,Math.sin(g)*r])))}}
  const d=o.d||1,g=new T.ExtrudeGeometry(S,{depth:d,bevelEnabled:q>0||!!o.bev,bevelThickness:.12*d,bevelSize:Math.min(.014,m*.16),bevelOffset:-Math.min(.014,m*.16),bevelSegments:1,curveSegments:4});g.translate(0,0,-d/2);g.deleteAttribute('uv');return crease(g,o.zr||6.8/Math.max(N,10))}
/* smooth curved walls but keep real edges; zr = how flat the part is when it is used */
function crease(g,zr=1,ang=.62,q=1e4){const p=g.attributes.position.array,n=p.length/9,F=new Float32Array(n*6),M=new Map(),c=Math.cos(ang),K=i=>(Math.round(p[i]*q)+3e4)*3.6e9+(Math.round(p[i+1]*q)+3e4)*6e4+Math.round(p[i+2]*q)+3e4;
  for(let f=0;f<n;f++){const o=f*9,a=p[o+3]-p[o],b=p[o+4]-p[o+1],d=(p[o+5]-p[o+2])*zr,e=p[o+6]-p[o],h=p[o+7]-p[o+1],k=(p[o+8]-p[o+2])*zr,x=b*k-d*h,y=d*e-a*k,z=a*h-b*e,l=Math.hypot(x,y,z)||1e-20;F.set([x,y,z,x/l,y/l,z/l],f*6);for(let v=0;v<3;v++){const w=K(o+v*3),L=M.get(w);L?L.push(f):M.set(w,[f])}}
  const N=new Float32Array(p.length);for(let f=0;f<n;f++)for(let v=0;v<3;v++){const o=f*9+v*3,L=M.get(K(o)),A=f*6;let x=0,y=0,z=0;for(const h of L){const B=h*6;if(F[A+3]*F[B+3]+F[A+4]*F[B+4]+F[A+5]*F[B+5]>c){x+=F[B];y+=F[B+1];z+=F[B+2]}}z*=zr;const l=Math.hypot(x,y,z)||1;N[o]=x/l;N[o+1]=y/l;N[o+2]=z/l}
  g.setAttribute('normal',new T.BufferAttribute(N,3));return g}
/* connected gear trains. Every new wheel either meshes with an old one or sits on the same shaft */
function train(gs,o){const r=rng(o.seed),{inside,mods,max,NT,lo=.12,hi=9,stack=.3}=o,ok=(x,y,R,l,skip)=>inside(x,y,R,l)&&gs.every(g=>g===skip||g.l!==l||Math.hypot(g.x-x,g.y-y)>g.R+R+mods[l]*1.4);
  const own=[gs[gs.length-1]];for(let k=0;k<9000&&own.length<max;k++){const a=own[r()*own.length|0],N=NT[r()*NT.length|0];
    if(r()<stack){const l=a.l+(r()<.5?1:-1);if(mods[l]===undefined)continue;const R=N*mods[l]/2;if(!ok(a.x,a.y,R,l))continue;const g={x:a.x,y:a.y,l,N,R,w:a.w,th:r()*TAU,ch:a.ch,on:a};gs.push(g);own.push(g)}
    else{const R=N*mods[a.l]/2,d=a.R+R,al=r()*TAU,x=a.x+Math.cos(al)*d,y=a.y+Math.sin(al)*d,w=-a.w*a.N/N;if(Math.abs(w)<lo||Math.abs(w)>hi||!ok(x,y,R,a.l,a))continue;
      const pa=((al-a.th)*a.N/TAU),th=al+PI-(.5-pa)*TAU/N,g={x,y,l:a.l,N,R,w,th,ch:a.ch,to:a};g.cx=a.x+Math.cos(al)*a.R;g.cy=a.y+Math.sin(al)*a.R;gs.push(g);own.push(g)}}return gs}
/* adds up ticks: [time, amount, seconds]; every tick is a quick mechanical jump */
function ticker(L){L=L.sort((a,b)=>a[0]-b[0]);const t=L.map(x=>x[0]),c=[0];for(const x of L)c.push(c[c.length-1]+x[1]);return x=>{let l=0,h=t.length;while(l<h){const m=l+h>>1;t[m]<=x?l=m+1:h=m}let v=c[l];for(let i=l-1;i>=0&&i>l-7;i--){const d=L[i][2]||.12,k=(x-t[i])/d;if(k<1)v-=L[i][1]*(1-E.back(k))}return v}}
function box(g,m,a=1,b=1,c=1){const h=new Geo();for(const[n,u,v]of[[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]],[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]]])h.grid(1,1,(s,t)=>[0,1,2].map(i=>(n[i]+u[i]*(2*s-1)+v[i]*(2*t-1))*.5*[a,b,c][i]));return g.add(h,m)}
const numeral=(g,s,m)=>{const wd={I:.42,V:.95,X:.95},w=[...s].reduce((a,c)=>a+wd[c],0);let x=-w/2;for(const c of s){const k=wd[c],q=x+k/2,L=(ang,dx,t)=>box(g,m.clone().multiply(M4([q+dx,0,0],[0,0,ang])),t,1.62,.16);if(c==='I')L(0,0,.17);else if(c==='V'){L(.26,-.20,.19);L(-.26,.20,.09)}else{L(.42,0,.19);L(-.42,0,.09)}for(const y of[-.8,.8])box(g,m.clone().multiply(M4([q,y*(c==='V'&&y<0?1:1),0])),c==='V'&&y<0?.14:k*.9,.07,.16);x+=k}};

function build(c){
  const {scene,R,S}=c,r=rng(5);scene.fog=new T.FogExp2(0x030303,.02);
  c.env=scene.environment=envMap(R,[[-70,30,1,9,'#fff0d8',9],[-46,15,.3,11,'#ffffff',8],[62,25,.8,11,'#fff6e8',11],[86,10,.3,9,'#ffe2b8',7],[175,55,9,.8,'#ffe6c4',8],[20,-30,8,.4,'#ffd0a0',3],[118,5,.4,8,'#fff2df',8],[-140,15,.5,9,'#ffe0b4',8]],240,9);
  W.uOrn.value=ornTex(R,{size:1024});
  const sM=c.sM=new T.Group(),sC=c.sC=new T.Group();sM.position.x=CX;scene.add(sM,sC);
  /* turning wheels: iG = speed, start angle, group, tint; iO = where the part goes in the exploded view */
  const spin={u:W,vd:`attribute vec4 iG;attribute vec3 iO;uniform float uPh[16];uniform float uExp;varying vec3 vON;varying float vTi;mat2 gR(){float a=iG.y+iG.x*uPh[int(iG.z+.5)],s=sin(a),c=cos(a);return mat2(c,s,-s,c);}\n`,
    vn:'objectNormal.xy=gR()*objectNormal.xy;',vp:'vON=normal;vTi=iG.w;transformed.xy=gR()*transformed.xy;transformed+=iO*uExp;',
    fd:'varying vec3 vON;varying float vTi;uniform float uLit,uDark;\n'+LINES,
    fc:`float r_=length(vOP.xy),face=smoothstep(.6,.9,abs(vON.z)),st=step(.62,vTi)*step(vTi,.86),pk=step(.86,vTi);`,
    fr:`diffuseColor.rgb=mix(mix(${GOLD},vec3(.050,.051,.057),st),vec3(.98,.74,.42),pk);metalnessFactor=1.;roughnessFactor=mix(.13,.25,face)+.04*st;`,
    fn:'normal=bumpN(normal,face*(smoothstep(.012,.0,abs(r_-.30))*.01+smoothstep(.010,.0,abs(r_-.86))*.006));normal=normalize(normal+face*gradN(normal,r_)*ln_(r_,fwidth(r_),vTi*90.)*.85);',
    fo:'gl_FragColor.rgb*=mix(.012,1.,smoothstep(2.5,-5.,vWP.y-uLit))*uDark;\n'};
  const gearM=mat({metalness:1},spin),still={...spin,vd:'varying vec3 vON;varying float vTi;\n#ifdef USE_INSTANCING\nattribute vec3 iO;\n#endif\nuniform float uExp;\n',vn:'',vp:'vON=normal;vTi=0.;\n#ifdef USE_INSTANCING\ntransformed+=iO*uExp;\n#endif\n'};
  const goldM=c.goldM=mat({metalness:1,side:T.DoubleSide},{...still,fc:'',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.17,.32,vn(vOP*7.));`,fn:'normal=bumpN(normal,vn(vOP*30.)*.0016);'});
  const brushM=mat({metalness:1},{...still,fd:spin.fd,fc:'float r_=length(vOP.xy),face=smoothstep(.6,.9,abs(vON.z));',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.12,.24,face);`,fn:'normal=normalize(normal+face*gradN(normal,r_)*ln_(r_,fwidth(r_),3.)*.8);'});
  const steelM=mat({metalness:1},{...still,fc:'',fr:'diffuseColor.rgb=vec3(.07,.072,.08);metalnessFactor=1.;roughnessFactor=.22;',fn:''});
  /* black plates finished like a fine watch: p = overlapping circles, s = stripes, r = rings */
  const enam=(kind='r',edge='0.',k='1.',cc=.35)=>mat({clearcoat:cc,clearcoatRoughness:.12,specularIntensity:.6},{...still,fd:spin.fd,fc:`float fc_=step(.8,abs(vON.z)),o_=max(${edge},1.-smoothstep(.55,.75,abs(vON.z)));`,
    fr:`diffuseColor.rgb=mix(vec3(.030,.031,.035),${GOLD},o_);metalnessFactor=1.;roughnessFactor=mix(.26,.16,o_);`,
    fn:kind==='p'?`{vec2 q=perl(vOP.xy*${k});float r=length(q);normal=normalize(normal+(1.-o_)*fc_*gradN(normal,min(r,.8))*(ln_(r,min(fwidth(vOP.x)+fwidth(vOP.y),.2)*${k},7.)*.7+(r-.35)*.16));}`
      :kind==='s'?`{float q=dot(vOP.xy,vec2(.8,.6))*${k},f=fract(q);normal=normalize(normal+(1.-o_)*fc_*gradN(normal,dot(vOP.xy,vec2(.8,.6)))*((f-.5)*.34+ln_(q*3.,fwidth(q)*3.,3.)*.35));}`
      :`{float r=length(vOP.xy);normal=normalize(normal+(1.-o_)*fc_*gradN(normal,r)*ln_(r,fwidth(r),5.)*.8);}`});
  const gemM=c.gemM=mat({roughness:.05,clearcoat:1,color:'#03140e'},{...still,fd:spin.fd+'uniform float uGem;\n',fc:'',fr:'metalnessFactor=0.;roughnessFactor=.05;',fn:'',fe:`totalEmissiveRadiance+=vec3(${GREEN.r.toFixed(3)},${GREEN.g.toFixed(3)},${GREEN.b.toFixed(3)})*uGem*(.25+2.2*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.)+.6*vn(vWP*9.));`});

  /* ---------- the movement: wheels in layers, like the inside of a watch ---------- */
  const LZ=[-5.4,-4.1,-2.8,-1.6],MD=[.125,.105,.085,.07],RM=12.2,first={x:-3.6,y:-1.2,l:0,N:96,R:6,w:1,th:0,ch:0};MG=[first];
  const ins=(x,y,R_,l)=>Math.hypot(x,y)+R_<RM+(l<2?.6:-.5)&&!(l>=2&&Math.hypot(x,y)<R_+3.1);
  train(MG,{seed:31,inside:ins,mods:MD,max:44,NT:[12,16,24,24,32,40,54,72],stack:.34});
  {const f={x:-7.6,y:5.4,l:3,N:24,R:.84,w:1,th:0,ch:1};if(MG.every(g=>g.l!==3||Math.hypot(g.x-f.x,g.y-f.y)>g.R+f.R+.2)){MG.push(f);train(MG,{seed:8,inside:ins,mods:MD,max:16,NT:[10,12,16,24,30,40],stack:.12})}}
  const by=new Map(),put=(k,m,g,o)=>{if(!by.has(k))by.set(k,{m:[],g:[],o:[]});const b=by.get(k);b.m.push(m);b.g.push(...g);b.o.push(...o)};
  const styleOf=(N,i)=>N<=12?3:N<=16?2:[0,1,2,1,0][i%5],out=(x,y,z,s,sz)=>{const e=.42,k=z*2.6;return[x*e/s,y*e/s,(k+(hash(x*3+y)-.5)*2.2)/sz]};
  MG.forEach((g,i)=>{g.z=LZ[g.l];g.tz=.34+.1*(3-g.l);g.i=i;put(g.N+'_'+styleOf(g.N,i),M4([g.x,g.y,g.z],[0,0,0],[g.R,g.R,g.tz]),[g.w,g.th,g.ch,i?hash(i*7.3):.2],out(g.x,g.y,g.z,g.R,g.tz))});
  for(const[k,b]of by){const[N,s]=k.split('_').map(Number),o=mesh(gear(N,s,1),gearM,b.m,{iG:[4,b.g],iO:[3,b.o]});o.frustumCulled=false;sM.add(o)}
  CON=MG.filter(g=>g.cx!==undefined).map(g=>({p:V(CX+g.cx,g.cy,g.z),R:Math.min(g.R,g.to.R),g}));
  /* free places in every layer, where the camera can fly through the exploded clock */
  let last=[0,0];FREE=[3,2,1,0].map(l=>{let b=null;for(let i=0;i<5200;i++){const a=hash(i+l*77)*TAU,q=Math.sqrt(hash(i*1.7+l))*10,x=Math.cos(a)*q,y=Math.sin(a)*q,d=Math.min(...MG.filter(g=>g.l===l).map(g=>Math.hypot(g.x*1.42-x,g.y*1.42-y)-g.R));if(d>.95){const k=q*.6+Math.abs(Math.hypot(x-last[0],y-last[1])-4.5)*.5;if(!b||k<b[2])b=[x,y,k]}}last=b||[0,9];return b||[0,9,0]}).reverse();
  /* shafts, jewels, bridges with screws */
  const cyl=new Geo().lathe([[0,-.5],[1,-.5],[1,.42],[.8,.5],[0,.5]],16).build();cyl.rotateX(PI/2);const sh=[],so=[],jr=[],jo=[],je=[],seen=new Set();
  MG.forEach(g=>{const id=g.x.toFixed(2)+g.y.toFixed(2),q=.10+.035*g.R;sh.push(M4([g.x,g.y,g.z-.5],[0,0,0],[q,q,1.5]));so.push(...out(g.x,g.y,g.z,q,1.5));if(seen.has(id))return;seen.add(id);const s=.17+.03*g.R,z=g.z+g.tz*.5+.26;jr.push(M4([g.x,g.y,z],[0,0,0],s));jo.push(...out(g.x,g.y,g.z,s,s))});
  sM.add(mesh(cyl,steelM,sh,{iO:[3,so]}));const jw=new Geo().lathe([[.62,-.3],[1,-.3],[1.06,.05],[.92,.2],[.66,.14],[.6,-.1]],24).build();jw.rotateX(PI/2);const gem=new Geo().ball([0,0,0],.62,16,0,1).build();gem.scale(1,1,.6);sM.add(mesh(jw,goldM,jr,{iO:[3,jo]}),mesh(gem,gemM,jr,{iO:[3,jo]},false));
  const scr=(()=>{const g=new Geo();g.lathe([[0,-.3],[.9,-.3],[1,-.2],[1,.12],[.9,.22],[0,.22]],20);const b=g.build();b.rotateX(PI/2);return b})(),slot=new Geo();box(slot,M4([0,0,.225]),1.7,.2,.02);const sm_=[],smo=[];
  const cs=MG.filter(g=>g.l===3&&g.R>.5),brs=[];for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const d=Math.hypot(cs[i].x-cs[j].x,cs[i].y-cs[j].y);if(d>2.4&&d<5&&brs.length<9&&hash(i*9+j)>.45)brs.push([cs[i],cs[j],d])}
  const brM=enam('s','0.','1.7');brs.forEach(([a,b,d],i)=>{const w=.62+.2*hash(i),P=[],an=Math.atan2(b.y-a.y,b.x-a.x);for(let j=0;j<=12;j++){const q=PI/2+j/12*PI;P.push([Math.cos(q)*w-d/2,Math.sin(q)*w])}for(let j=0;j<=4;j++)P.push([mix(-d*.25,d*.25,j/4),-w*(.55-.1*Math.sin(j/4*PI))]);for(let j=0;j<=12;j++){const q=-PI/2+j/12*PI;P.push([Math.cos(q)*w+d/2,Math.sin(q)*w])}for(let j=0;j<=4;j++)P.push([mix(d*.25,-d*.25,j/4),w*(.55-.1*Math.sin(j/4*PI))]);
    const sp=poly(new T.Shape(),P);for(const s of[-1,1])sp.holes.push(poly(new T.Path(),ring(25,.27).slice(0,24).map(([x,y])=>[x+s*d/2,y])));const g=new T.ExtrudeGeometry(sp,{depth:.2,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:2});g.translate(0,0,-.1);crease(g,1,.62,4e3);const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,o=mesh(g,brM,[M4([cx,cy,-.72],[0,0,an])],{iO:[3,out(cx,cy,-.72,1,1).map((v,k)=>k===2?v+3:v)]});sM.add(o);
    for(const s of[-1,1])for(const[u,v]of[[.36,.3],[.36,-.3]]){const lx=s*(d/2-u*1.1),ly=v*.8;sm_.push(M4([cx+Math.cos(an)*lx-Math.sin(an)*ly,cy+Math.sin(an)*lx+Math.cos(an)*ly,-.52],[0,0,hash(i+u+v+s)*3],.12));smo.push(cx*.42/.12,cy*.42/.12,(-.72*2.6+5)/.12)}});
  CON=CON.filter(q=>q.R>.62&&Math.hypot(q.p.x-CX,q.p.y)<10.5&&Math.hypot(q.p.x-CX,q.p.y)>3.7&&Math.hypot(q.p.x-CX,q.p.y-6.3)>2.7&&MG.every(g=>g.l<=q.g.l||Math.hypot(g.x-q.g.cx,g.y-q.g.cy)>g.R*1.05+.35)&&brs.every(([a,b])=>{const ux=b.x-a.x,uy=b.y-a.y,k=clamp(((q.g.cx-a.x)*ux+(q.g.cy-a.y)*uy)/(ux*ux+uy*uy));return Math.hypot(a.x+ux*k-q.g.cx,a.y+uy*k-q.g.cy)>1.25})).sort((a,b)=>b.R-a.R);
  sM.add(mesh(scr,goldM,sm_,{iO:[3,smo]}),mesh(slot.build(),steelM,sm_,{iO:[3,smo]}));
  {const ax=new T.CylinderGeometry(.018,.018,1,6);ax.rotateX(PI/2);const m=[],seen=new Set();MG.forEach(g=>{const k=g.x.toFixed(2)+g.y.toFixed(2);if(seen.has(k))return;seen.add(k);m.push(M4([g.x*1.42,g.y*1.42,-9],[0,0,0],[1,1,36]))});c.axes=mesh(ax,new T.MeshBasicMaterial({color:new T.Color(.62,.40,.14)}),m,null,false);c.axes.frustumCulled=false;sM.add(c.axes);
   const pc=[],p2=[];for(let i=0;i<=120;i++){const a=i/120*TAU;pc.push([Math.cos(a),Math.sin(a),0])}MG.filter(g=>g.R>1.2).forEach(g=>p2.push(M4([g.x*1.42,g.y*1.42,g.z*3.6+1.35],[0,0,0],[g.R*1.10,g.R*1.10,1])));c.circ=mesh(new Geo().tube(pc,()=>.006,5).build(),new T.MeshBasicMaterial({color:new T.Color(.5,.32,.11)}),p2,null,false);c.circ.frustumCulled=false;sM.add(c.circ)}
  /* back plate and dial */
  const bp=new T.CylinderGeometry(13.4,13.4,.5,128);bp.rotateX(PI/2);const plate=c.plate=mesh(bp,enam('p','smoothstep(.02,.0,abs(length(vOP.xy)-13.1)-.05)','1.15'));plate.position.z=-6.6;sM.add(plate);
  const rimG=gear(120,4,1,{ri:.945,bev:1}),rim=c.rim=mesh(rimG,gearM,[M4([0,0,-6],[0,0,0],[14.3,14.3,1])],{iG:[4,[-.42,0,0,.3]],iO:[3,[0,0,-9]]});sM.add(rim);
  const dg=new Geo(),NUM=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];NUM.forEach((s,i)=>{const a=PI/2-i/12*TAU;numeral(dg,s,M4([Math.cos(a)*10.9,Math.sin(a)*10.9,.2],[0,0,a-PI/2],1.12))});for(let i=0;i<60;i++){const a=i/60*TAU;box(dg,M4([Math.cos(a)*12.75,Math.sin(a)*12.75,.2],[0,0,a]),i%5?.34:.6,i%5?.08:.2,.14)}
  for(const[r0,w]of[[13.2,.22],[12.3,.07],[9.5,.12]]){const p=[];for(let i=0;i<=160;i++){const a=i/160*TAU;p.push([Math.cos(a)*r0,Math.sin(a)*r0,.12])}dg.tube(p,()=>w,8)}
  const an=new T.Shape();an.absarc(0,0,13.2,0,TAU);const ah=new T.Path();ah.absarc(0,0,9.5,0,TAU,true);an.holes.push(ah);const ag=new T.ExtrudeGeometry(an,{depth:.16,bevelEnabled:false,curveSegments:96});ag.translate(0,0,-.08);
  const dial=c.dial=new T.Group();dial.add(mesh(dg.build(),goldM),mesh(ag,enam('r')));dial.position.z=1.6;sM.add(dial);
  const hand=(L,w,r0)=>{const g=new Geo(),h=[];for(let i=0;i<=120;i++){const a=i/120*TAU;h.push([Math.cos(a)*r0,Math.sin(a)*r0,0])}g.tube(h,()=>w*.8,10);g.tube([[0,-r0,0],[0,-r0-.5,0],[0,-r0-1.1,0]],v=>w*(1.1-v*.6),8);g.ball([0,-r0-1.2,0],w*1.5,12,0,1);g.tube([[0,r0,0],[0,mix(r0,L*.62,.5),0],[0,L*.62,0]],v=>w*(1.25-.45*v),8);const p=[];for(let i=0;i<=40;i++){const a=i/40*TAU;p.push([Math.cos(a)*L*.075,L*.695+Math.sin(a)*L*.075,0])}g.tube(p,()=>w*.55,8);g.tube([[0,L*.77,0],[0,L*.85,0],[0,L,0]],v=>w*(1-v*.96),8);return mesh(g.build(),goldM)};
  c.hh=hand(7.4,.17,3.25);c.mh=hand(10.8,.13,3.6);c.hh.position.z=2.0;c.mh.position.z=2.3;sM.add(c.hh,c.mh);
  /* balance wheel and hairspring */
  const bal=c.bal=new T.Group(),bg=new Geo();bal.add(mesh(gear(0,0,1,{plain:1,ri:.86,rh:.12,n:3,w:.05,bore:.05,bev:1,k:56,zr:.2}),brushM));for(let i=0;i<18;i++){const a=i/18*TAU;bg.add(new Geo().lathe([[0,0],[.028,0],[.028,.05],[.045,.055],[.045,.10],[0,.105]],10),M4([Math.cos(a)*.99,Math.sin(a)*.99,0],[0,0,a-PI/2]))}bal.children[0].scale.z=.09;bal.add(mesh(bg.build(),goldM));
  const hs=[];for(let i=0;i<=520;i++){const s=i/520,a=s*TAU*11,q=.60-.50*s;hs.push([Math.cos(a)*q,Math.sin(a)*q,.09])}const hg=new Geo();hg.tube(hs,()=>.0065,5);
  c.hair=mesh(hg.build(),mat({metalness:1},{...still,vd:still.vd+'attribute float aT;uniform float uSwing;\n',vp:'{float a=uSwing*aT,s=sin(a),k=cos(a),q=1.+.05*uSwing*(1.-aT)*aT*3.;transformed.xy=mat2(k,s,-s,k)*transformed.xy*q;}vON=normal;vTi=0.;',fc:'',fr:'diffuseColor.rgb=vec3(.93,.62,.26);metalnessFactor=1.;roughnessFactor=.2;',fn:''}));
  const BP=c.BP=V(0,6.3,.1);for(const o of[bal,c.hair]){o.position.copy(BP);o.scale.setScalar(2.05);sM.add(o)}bal.scale.z=c.hair.scale.z=2;
  const bjewel=mesh(gem,gemM);bjewel.scale.setScalar(.34);bjewel.position.set(0,6.3,.42);const bjr=mesh(jw,goldM);bjr.scale.setScalar(.34);bjr.position.copy(bjewel.position);c.bj=[bjewel,bjr];sM.add(bjewel,bjr);
  /* the last wheel and the scarab that holds it */
  const esc=c.esc=mesh(gear(20,5,1,{bev:1,n:5,rh:.2,k:30,zr:.12}),brushM);esc.scale.set(2.55,2.55,.3);esc.position.z=-.55;sM.add(esc);
  const SC=c.scarab=scarab(goldM);SC.scale.setScalar(1.02);SC.position.z=.05;sM.add(SC);
  /* the tiny clock under its shell */
  const tc=c.tiny=new T.Group();const tg=new Geo();for(let i=0;i<12;i++){const a=i/12*TAU;box(tg,M4([Math.cos(a)*.40,Math.sin(a)*.40,.02],[0,0,a]),.09,.02,.02)}{const p=[];for(let i=0;i<=60;i++){const a=i/60*TAU;p.push([Math.cos(a)*.48,Math.sin(a)*.48,0])}tg.tube(p,()=>.022,8)}const tb=mesh(tg.build(),goldM);tc.add(tb);c.th1=new T.Mesh(new T.BoxGeometry(.03,.3,.02).translate(0,.13,.04),goldM);c.th2=new T.Mesh(new T.BoxGeometry(.02,.40,.02).translate(0,.17,.06),goldM);tc.add(c.th1,c.th2);const gd=new T.Mesh(new T.CircleGeometry(.46,40),gemM);gd.position.z=-.03;tc.add(gd);tc.position.set(0,-.25,.13);SC.add(tc);
  /* music box: a drum with pins lifts one steel tooth for every note */
  {const g=new Geo();g.lathe([[0,-2],[.8,-2],[.86,-1.94],[.86,1.94],[.8,2],[0,2]],64);const m=S.ev.melody;const seenN=[...new Set(Array.from(m.m).filter(Boolean))].sort((a,b)=>a-b);c.note=n=>Math.floor(seenN.indexOf(n)/seenN.length*24);for(let i=0;i<220;i++){const a=hash(i)*TAU,y=(Math.floor(hash(i+300)*24)-11.5)*.155;g.add(new Geo().ball([0,0,0],.035,6,0,1),M4([Math.cos(a)*.88,y,Math.sin(a)*.88]))}
    const D=c.drum=mesh(g.build(),goldM);D.rotation.z=PI/2;const mb=c.mb=new T.Group();const dw=new T.Group();dw.add(D);mb.add(dw);c.drumW=dw;c.comb=[];for(let i=0;i<24;i++){const L=1.5+i*.035,b=new T.Mesh(new T.BoxGeometry(.115,.05,L).translate(0,0,L/2-.03),i%2?goldM:steelM);b.castShadow=true;b.position.set((i-11.5)*.155,.12,.93);mb.add(b);c.comb.push(b)}const pl=new T.Mesh(new T.BoxGeometry(4.4,.3,1.2).translate(0,.05,3.0),goldM);pl.castShadow=true;mb.add(pl);mb.position.set(0,-40,0);sM.add(mb)}
  /* bells and hammers */
  {const b=new Geo();b.lathe([[.06,1.0],[.25,.98],[.5,.8],[.62,.45],[.70,.12],[.86,-.12],[.80,-.14],[.64,.1],[.55,.42],[.44,.72],[.2,.88],[.05,.9]].reverse(),40);const h=new Geo();h.tube([[0,0,0],[0,.9,0],[0,1.7,0]],()=>.05,8);h.add(new Geo().lathe([[0,-.3],[.2,-.3],[.24,-.2],[.24,.2],[.2,.3],[0,.3]],18),M4([0,1.75,0],[0,0,PI/2]));
    c.bellG=b.build();c.hamG=h.build();c.bm=mesh(c.bellG,goldM);c.hm=mesh(c.hamG,goldM);c.bell=new T.Group();c.bell.add(c.bm,c.hm);c.hm.position.set(2.15,-1.5,0);c.bell.position.set(0,-60,0);const ax=mesh(cyl,steelM);ax.scale.set(.12,.12,1.2);ax.position.copy(c.hm.position);c.bell.add(ax);sM.add(c.bell)}

  /* the case: a wall of gold ribs around the movement, so that every low shot has a horizon */
  {const cs=c.case=new T.Group(),w=new Geo().lathe([[16.4,-7.4],[15.9,-7.0],[15.9,-6.5],[16.3,-6.3],[16.3,1.2],[15.8,1.5],[15.8,2.0],[16.2,2.3],[16.9,2.4]],160).build();w.rotateX(PI/2);cs.add(mesh(w,enam('p','smoothstep(1.35,1.45,vOP.z)+smoothstep(-6.35,-6.45,vOP.z)','1.')));
   const rb=new Geo().lathe([[0,-3.7],[.26,-3.7],[.30,-3.5],[.16,-3.3],[.13,-2.9],[.13,2.9],[.16,3.3],[.30,3.5],[.26,3.7],[0,3.7]],10).build();rb.rotateX(PI/2);const rm=[],r2=[],r3=[];for(let i=0;i<72;i++){const a=i/72*TAU;rm.push(M4([Math.cos(a)*15.95,Math.sin(a)*15.95,-2.5]));const b=(i+.5)/72*TAU;r2.push(M4([Math.cos(b)*16.1,Math.sin(b)*16.1,-4.4],[0,PI/2,b,'ZYX'],[.44,.44,.2]));r3.push(M4([Math.cos(b)*16.1,Math.sin(b)*16.1,-.6],[0,PI/2,b,'ZYX'],[.44,.44,.2]))}
   cs.add(mesh(rb,goldM,rm,{iO:[3,new Float32Array(216)]}));for(const q of[r2,r3])cs.add(mesh(gear(16,2,1),goldM,q,{iO:[3,new Float32Array(216)]}));sM.add(cs)}
  machines(c,{sM,gearM,goldM,steelM,brushM,enam,gemM,jw,gem,cyl,out});

  /* ---------- the cathedral: six walls of wheels around a golden spine ---------- */
  const PR=11.2,PW=5.7,PH=16,panel=[];for(let i=0;i<6;i++){const f={x:(hash(i+3)-.5)*4,y:(hash(i+13)-.5)*7,l:0,N:[72,60,72,54,60,72][i],w:1,th:0,ch:2+i};f.R=f.N*.115/2;const g=[f];train(g,{seed:50+i*3,inside:(x,y,q)=>Math.abs(x)+q<PW&&Math.abs(y)+q<PH/2-.3,mods:[.115,.09,.07],max:30,NT:[10,12,16,20,24,32,40,54],stack:.34});panel.push(g)}
  const cb=new Map(),cp=(k,m,g)=>{if(!cb.has(k))cb.set(k,{m:[],g:[]});const b=cb.get(k);b.m.push(m);b.g.push(...g)},cz=[0,1.0,1.9],csh=[],cj=[];CG=[];
  for(let row=-2;row<3;row++)for(let w=0;w<6;w++){const g=panel[(w+row*2+12)%6],base=new T.Matrix4().makeRotationY(w/6*TAU).multiply(M4([0,row*PH+PH/2,-PR]));g.forEach((q,i)=>{const s=q.N<=12?3:q.N<=16?2:[0,1,2][i%3],m=base.clone().multiply(M4([q.x,q.y,cz[q.l]],[0,0,0],[q.R,q.R,.3]));cp(q.N+'_'+s,m,[q.w,q.th,q.ch,hash(i*3.7+w)]);csh.push(base.clone().multiply(M4([q.x,q.y,cz[q.l]-.3],[0,0,0],[.09+.03*q.R,.09+.03*q.R,1.4])));if(q.l>0||i%3===0)cj.push(base.clone().multiply(M4([q.x,q.y,cz[q.l]+.42],[0,0,0],.15+.03*q.R)));if(q.R>1.6)CG.push({p:V(q.x,q.y,cz[q.l]).applyMatrix4(base),n:V(0,0,1).transformDirection(base),R:q.R,q,w,row})})}
  const zero=n=>[3,new Float32Array(n*3)];for(const[k,b]of cb){const[N,s]=k.split('_').map(Number);sC.add(mesh(gear(N,s,0,{bev:N>20}),gearM,b.m,{iG:[4,b.g],iO:zero(b.m.length)}))}
  sC.add(mesh(cyl,steelM,csh,{iO:zero(csh.length)}),mesh(jw,goldM,cj,{iO:zero(cj.length)},false),mesh(gem,gemM,cj,{iO:zero(cj.length)},false));
  /* walls, columns, cornices */
  {const wg=new T.PlaneGeometry(13,PH*5),wm=[];for(let w=0;w<6;w++)wm.push(new T.Matrix4().makeRotationY(w/6*TAU).multiply(M4([0,PH/2,-PR-.9])));sC.add(mesh(wg,enam('p','smoothstep(.02,.0,abs(abs(vOP.x)-4.9)-.05)','1.1'),wm,{iO:zero(6)}));
   const col=new Geo(),pr=[];for(let i=0;i<=200;i++){const y=i/200*80-32;pr.push([.34+.10*Math.pow(.5+.5*Math.cos(y*TAU/4),12)+.22*Math.pow(.5+.5*Math.cos((y)*TAU/16),60),y])}col.lathe(pr,14,{prof:a=>1+.10*Math.cos(a*7)});const cm=[],cr=[],crm=[];for(let w=0;w<6;w++){const a=(w+.5)/6*TAU;cm.push(M4([Math.sin(a)*12.2,0,Math.cos(a)*12.2]))}sC.add(mesh(col.build(),goldM,cm,{iO:zero(6)}));
   const co=new Geo();co.grid(1,10,(u,v)=>{const p=[[0,-.5],[.35,-.45],[.4,-.3],[.2,-.2],[.25,0],[.55,.1],[.7,.25],[.72,.4],[.6,.5],[.1,.5],[0,.5]][Math.round(v*10)];return[(u-.5)*13,p[1],p[0]]});for(let row=-2;row<4;row++)for(let w=0;w<6;w++)crm.push(new T.Matrix4().makeRotationY(w/6*TAU).multiply(M4([0,row*PH,-PR-.85])));sC.add(mesh(co.build(),goldM,crm,{iO:zero(crm.length)}));
   /* scroll brackets on the columns */
   const s0=scroll({q:0}),s1=mirror(s0),b0=[],b1=[];for(let w=0;w<6;w++)for(let y=-30;y<47;y+=8){const a=(w+.5)/6*TAU,q=new T.Matrix4().makeRotationY(a).multiply(M4([0,y,11.6]));b0.push(q.clone().multiply(M4([.1,0,0],[0,PI,0],1.25)));b1.push(q.clone().multiply(M4([-.1,0,0],[0,PI,0],1.25)))}sC.add(mesh(s0,goldM,b0,{iO:zero(b0.length)}),mesh(s1,goldM,b1,{iO:zero(b1.length)}))}
  /* the backbone: vertebrae with black discs, turned by the bass */
  {const v=new Geo();v.lathe([[.3,-.62],[.74,-.60],[.86,-.50],[.80,-.38],[.58,-.18],[.52,0],[.58,.18],[.80,.38],[.86,.50],[.74,.60],[.3,.62]],32,{prof:a=>1+.05*Math.cos(a*4)});
    for(const q of[-1,1]){v.tube([[.45*q,0,0],[.98*q,-.02,-.05],[1.48*q,.14,-.14],[1.68*q,.54,-.22]],x=>.19*(1-x*.62)*(1+.35*Math.sin(x*PI)),14);v.ball([1.68*q,.56,-.22],.095,14,0,1);v.tube([[.40*q,.12,.45],[.66*q,.10,.66],[.80*q,-.10,.84],[.78*q,-.34,.92]],x=>.12*(1-x*.7),10)}
    v.tube([[0,.05,-.45],[0,.06,-.95],[0,-.18,-1.42],[0,-.56,-1.72]],x=>.22*(1-x*.66),12);v.ball([0,-.58,-1.74],.09,12,0,1);v.ball([0,.05,.60],.13,14,0,1);
    for(let i=0;i<24;i++){const a=i/24*TAU;v.ball([Math.cos(a)*.83,-.44,Math.sin(a)*.83],.045,6,0,1);v.ball([Math.cos(a)*.83,.44,Math.sin(a)*.83],.045,6,0,1)}
    const n=58,mm=[],md=[],on=[],dt=gear(36,3,1,{bev:1,bore:.2,zr:.26,d:1}).rotateX(PI/2);for(let i=0;i<n;i++){const y=-38+i*1.55;mm.push(M4([Math.sin(y*.16)*.34,y,Math.cos(y*.13)*.26]));md.push(M4([Math.sin((y+.78)*.16)*.34,y+.775,Math.cos((y+.78)*.13)*.26],[0,0,0],[1.12,.24,1.12]))}
    const sv={...still,vd:still.vd+'uniform float uSpine;float sa(){return uSpine-instanceMatrix[3].y*.045;}\n',vn:'{float a=sa(),s=sin(a),k=cos(a);objectNormal.xz=mat2(k,s,-s,k)*objectNormal.xz;}',vp:'{float a=sa(),s=sin(a),k=cos(a);transformed.xz=mat2(k,s,-s,k)*transformed.xz;}vON=normal;vTi=0.;'};
    sC.add(mesh(v.build(),mat({metalness:1,side:T.DoubleSide},{...sv,fc:'',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.12,.24,vn(vOP*5.));`,fn:'normal=bumpN(normal,vn(vOP*30.)*.0009);'}),mm,{iO:zero(n)}),mesh(dt,mat({metalness:1},{...sv,fd:spin.fd,fc:'float r_=length(vOP.xz),fc_=smoothstep(.6,.9,abs(vON.y)),o_=max(smoothstep(.885,.895,r_),1.-fc_);',fr:`diffuseColor.rgb=mix(vec3(.030,.031,.035),${GOLD},o_);metalnessFactor=1.;roughnessFactor=mix(.24,.16,o_);`,fn:'normal=normalize(normal+fc_*gradN(normal,r_)*ln_(r_,fwidth(r_),4.)*.7);'}),md,{iO:zero(n)}));
    /* open wheels around the spine: the camera dives through them */
    const rg=gear(64,4,1,{ri:.70,bev:1}),rm=[],ro=[];c.rings=[];for(let i=0;i<22;i++){const y=-34+i*3.7;c.rings.push(y);rm.push(M4([0,y,0],[PI/2,0,0],[5.6,5.6,.34]));ro.push((i%2?-1:1)*.9,i*.7,8,i%3===1?.7:.2)}sC.add(mesh(rg,gearM,rm,{iG:[4,ro],iO:zero(22)}));
    const lace=palmette({q:0,n:7,spread:1.4}),lm=[];for(let i=0;i<22;i++)for(let j=0;j<10;j++)lm.push(M4([0,c.rings[i]+.0,0],[0,j/10*TAU,0]).multiply(M4([0,0,3.95],[-PI/2,0,0],.72)));c.lace=mesh(lace,goldM,lm,{iO:zero(lm.length)});sC.add(c.lace)}
  /* chains with weights; they sink with the bass */
  {const li=new Geo(),p=[];for(let i=0;i<=16;i++){const a=i/16*TAU;p.push([Math.cos(a)*.13,Math.sin(a)*.22,0])}li.tube(p,()=>.035,6);const lm=[];for(let k=0;k<6;k++){const a=(k+.5)/6*TAU,x=Math.sin(a)*7.9,z=Math.cos(a)*7.9;for(let i=0;i<110;i++)lm.push(M4([x,46-i*.36,z],[0,i%2*PI/2+a,0]))}c.chain=mesh(li.build(),goldM,lm,{iO:zero(lm.length)});const wt=new Geo().lathe([[0,-1.5],[.5,-1.45],[.62,-1.3],[.62,1.2],[.5,1.35],[.2,1.45],[.12,1.7],[0,1.72]],32);c.wt=[];c.chainG=new T.Group();c.chainG.add(c.chain);for(let k=0;k<6;k++){const a=(k+.5)/6*TAU,o=mesh(wt.build(),k%2?goldM:enam('r','max(smoothstep(1.05,1.1,abs(vOP.y)),smoothstep(.06,.04,abs(vOP.y)))'));o.position.set(Math.sin(a)*7.9,4.7,Math.cos(a)*7.9);c.chainG.add(o)}sC.add(c.chainG)}
  /* bells on the walls */
  {const bm=[],hm=[];for(let i=0;i<30;i++){const w=i%6,y=-28+Math.floor(i/6)*16+8*(w%2),a=(w+.5)/6*TAU,q=new T.Matrix4().makeRotationY(a+PI).multiply(M4([0,y,-9.9],[0,0,0],.8));bm.push(q);hm.push(q.clone().multiply(M4([1.95,-1.2,0])))}sC.add(mesh(c.bellG,goldM,bm,{iO:zero(30)}));sC.add(mesh(c.hamG,mat({metalness:1},{...still,vd:still.vd+'uniform float uSn;float ha(){return uSn<.05?mix(.75,1.02,uSn/.05):uSn<.5?1.02-.55*(1.-pow(1.-(uSn-.05)/.45,3.)):.47;}\n',vn:'{float a=ha(),s=sin(a),k=cos(a);objectNormal.xy=mat2(k,s,-s,k)*objectNormal.xy;}',vp:'{float a=ha(),s=sin(a),k=cos(a);transformed.xy=mat2(k,s,-s,k)*transformed.xy;}vON=normal;vTi=0.;',fc:'',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=.22;`,fn:''},0),hm,{iO:zero(30)}))}
  /* a window of glowing glass: the shadow of an insect moves behind it */
  {const a=PI/6*0,gl=c.win=new T.Mesh(new T.CircleGeometry(3.6,64),new T.ShaderMaterial({uniforms:{uA:{value:1},uX:{value:0},uW:VJ.U.uW},vertexShader:'varying vec2 q;varying float d;void main(){q=uv*2.-1.;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float uA;varying vec2 q;varying float d;void main(){float r=length(q);vec3 c=mix(vec3(.10,.62,.42),vec3(.01,.10,.07),smoothstep(0.,1.,r));gl_FragColor=vec4(c*uA*exp(-d*.02),1.);}'}));gl.position.set(0,8,-9.0);sC.add(gl);
    const fr=[];for(let i=0;i<=80;i++){const q=i/80*TAU;fr.push([Math.cos(q)*3.65,Math.sin(q)*3.65,0])}const f=new T.Group();f.add(mesh(new Geo().tube(fr,()=>.2,10).build(),goldM));f.position.copy(gl.position);{const g=new Geo(),bk=new T.MeshBasicMaterial({color:0x000000});['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((q,i)=>{const a=PI/2-i/12*TAU;numeral(g,q,M4([Math.cos(a)*2.78,Math.sin(a)*2.78,.5],[0,0,a-PI/2],[.40,.40,.1]))});for(let i=0;i<60;i++){const a=i/60*TAU;box(g,M4([Math.cos(a)*3.34,Math.sin(a)*3.34,.5],[0,0,a]),i%5?.14:.24,i%5?.03:.09,.02)}for(const q of[3.2,2.25]){const p=[];for(let i=0;i<=120;i++){const a=i/120*TAU;p.push([Math.cos(a)*q,Math.sin(a)*q,.5])}g.tube(p,()=>.035,6)}for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;box(g,M4([Math.cos(a)*1.45,Math.sin(a)*1.45,.5],[0,0,a]),1.6,.028,.02)}const o=new T.Mesh(g.build(),bk);f.add(o);c.wh=[];for(const[L,w]of[[1.7,.16],[2.5,.10]]){const h=new T.Mesh(new T.BoxGeometry(w,L,.03).translate(0,L*.42,.55),bk);f.add(h);c.wh.push(h)}}sC.add(f);c.winF=f;
    const sh2=c.shad=scarab(new T.MeshBasicMaterial({color:0x000000}),true);sh2.scale.setScalar(1.25);sh2.position.set(0,8,-8.6);sC.add(sh2)}
  /* sparks */
  {const n=220,s=[];for(let i=0;i<n;i++)s.push(r(),r(),r(),r());const g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1);g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('uv',p.attributes.uv);g.setAttribute('iS',new T.InstancedBufferAttribute(new Float32Array(s),4));g.instanceCount=n;
    c.spk=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uSn:W.uSn,uSnA:W.uSnA,uSp:W.uSp,uSpD:W.uSpD,uSeed:W.uSeed,uSz:{value:1}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      vertexShader:`attribute vec4 iS;uniform float uSn,uSnA,uSeed,uSz;uniform vec3 uSp,uSpD;varying vec2 q;varying float a;vec3 at(float t,vec3 v){return uSp+(v*(1.-exp(-t*2.6))/2.6+vec3(0.,-2.6,0.)*t*t)*uSz;}
void main(){vec4 s=fract(iS+uSeed*vec4(.37,.71,.13,.57));vec3 v=normalize(s.xyz-.5+uSpD*.55)*(3.+13.*s.w*s.w);float life=.22+.55*s.x,t=min(uSn,life);vec4 A=viewMatrix*vec4(at(t,v),1.),B=viewMatrix*vec4(at(max(0.,t-.035),v),1.);vec2 d=A.xy-B.xy;d=length(d)>1e-5?normalize(d):vec2(1.,0.);vec4 p=mix(B,A,uv.y);p.xy+=vec2(-d.y,d.x)*position.x*.03*uSz*(.5+s.y);q=vec2(position.x*2.,uv.y);a=uSnA*step(uSn,life)*pow(max(0.,1.-uSn/life),1.2);gl_Position=projectionMatrix*p;}`,
      fragmentShader:'varying vec2 q;varying float a;void main(){float k=(1.-q.x*q.x)*q.y;gl_FragColor=vec4(mix(vec3(1.,.35,.06),vec3(1.,.85,.5),k)*k*a*9.,0.);}'}));c.spk.frustumCulled=false;scene.add(c.spk)}
  /* lights */
  const key=c.key=new T.DirectionalLight('#fff0da',2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.03;scene.add(key,key.target);c.pl=new T.PointLight('#ffd9a0',0,24,1.4);scene.add(c.pl);c.gl=new T.PointLight(GREEN,0,12,1.6);scene.add(c.gl);

  /* ---------- time: how far every wheel has turned ---------- */
  const K=S.list,at=S.at,L0=[],L1=[],LS=[],per=[...Array(6)].map(()=>[]),add=(t,a,d)=>{L0.push([t,a,d]);per.forEach(p=>p.push([t,a,d]))};
  const kb=K('kick',at(13),at(17));kb.forEach((t,i)=>{L0.push([t,1,.16]);per.forEach((p,j)=>{if(i>=j)p.push([t,1,.16])})});          // the build: every kick connects one more wall
  for(const[a,b]of[[17,25],[45,53]]){K('kick',at(a),at(b)).forEach(t=>add(t,4,.17));K('snare',at(a),at(b)).forEach(t=>add(t,1.5,.1))}
  for(let b=25;b<33;b++)if(b!==28)for(let s=0;s<16;s++)add(at(b,s),.5,.09);                                                      // watch speed: five ticks per second
  K('kick',at(37),at(41)).forEach((t,i)=>add(t,1.5+i*.06,.15));K('kick',at(41),at(44,9)).forEach(t=>add(t,4,.12));for(let i=0;i<13;i++)add(at(44,9+i*.42),2,.07);
  for(let i=0;i<64;i++){const k=i/64;if(at(53,i)<at(57))add(at(53,i),.5*(1-k)*(1-k)+.04,.1+.1*k)}
  Array.from(S.ev.hat.t).forEach(t=>L1.push([t,1,.055]));K('melody',at(5),at(13)).forEach(t=>L1.push([t,.5,.1]));for(let b=25;b<33;b++)for(let s=0;s<16;s++)L1.push([at(b,s),1,.07]);
  const b=S.ev.bass;for(let i=0;i<b.n;i++)LS.push([b.t[i],.32,Math.max(.25,Math.min(.8,b.d[i]))]);
  TICK={main:ticker(L0),wall:per.map(ticker),fast:ticker(L1),bass:ticker(LS)};
}

const ZO=n=>[3,new Float32Array(n*3)];
function machines(c,{sM,gearM,goldM,steelM,brushM,enam,gemM,jw,gem,cyl}){
  const stage=c.stage={},STG=(n,y)=>{const g=new T.Group();g.position.y=y;g.visible=false;sM.add(g);return stage[n]=g},rod=(r,l,m=steelM)=>{const o=mesh(cyl,m);o.scale.set(r,r,l);return o};
  /* what stands behind every machine: a small working train on a black plate */
  {const B=[{x:-3.5,y:.4,l:0,N:64,R:3.2,w:.5,th:0,ch:0}];train(B,{seed:77,inside:(x,y,q)=>Math.abs(x)+q<11.5&&Math.abs(y)+q<6.6,mods:[.1,.085,.07],max:34,NT:[12,16,20,24,32,40,54],stack:.26});const g=c.bd=new T.Group(),by=new Map(),jm=[];B.forEach((q,i)=>{const k=q.N+'_'+(q.N<=12?3:q.N<=16?2:[0,1,2][i%3]);if(!by.has(k))by.set(k,{m:[],g:[]});const b=by.get(k);b.m.push(M4([q.x,q.y,-4.6+q.l*.9],[0,0,0],[q.R,q.R,.3]));b.g.push(q.w,q.th,0,hash(i*5.1));jm.push(M4([q.x,q.y,-4.2+q.l*.9],[0,0,0],.16+.03*q.R))});
   for(const[k,b]of by){const[N,s]=k.split('_').map(Number);g.add(mesh(gear(N,s,0,{bev:1}),gearM,b.m,{iG:[4,b.g],iO:ZO(b.m.length)}))}g.add(mesh(jw,goldM,jm,{iO:ZO(jm.length)},false),mesh(gem,gemM,jm,{iO:ZO(jm.length)},false));const pl=mesh(new T.PlaneGeometry(150,80),enam('p','0.','1.1',0.));pl.position.z=-5.4;g.add(pl);sM.add(g)}
  /* Geneva drive: the pin comes round once and the star jumps a sixth of a turn */
  {const g=STG('gen',-80),C=2.6,a=C*.5,b=C*Math.cos(PI/6),w=.17,rl=a-w*1.35,P=[],D=Math.acos((C*C+rl*rl-b*b)/(2*C*rl));for(let i=0;i<6;i++){const q=i/6*TAU,R=(x,y)=>P.push([x*Math.cos(q)-y*Math.sin(q),x*Math.sin(q)+y*Math.cos(q)]),e=C-a-.02;R(b,-w);for(let j=0;j<=12;j++){const h=-PI/2-j/12*PI;R(e+Math.cos(h)*w,Math.sin(h)*w)}R(b,w);const cx=C*Math.cos(PI/6),cy=C*Math.sin(PI/6);for(let j=0;j<=20;j++){const h=PI*7/6+D-j/20*2*D;R(cx+Math.cos(h)*rl,cy+Math.sin(h)*rl)}}
   const ex=(sh,d,bv)=>{const q=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:bv,bevelSize:bv,bevelOffset:-bv,bevelSegments:1,curveSegments:32});q.translate(0,0,-d/2);q.deleteAttribute('uv');return crease(q,1,.5,4e3)},cs=poly(new T.Shape(),P);cs.holes.push(poly(new T.Path(),ring(33,.22).slice(0,32)));c.gx=mesh(ex(cs,.26,.04),brushM);g.add(c.gx);
   const L=[];for(let j=0;j<=60;j++){const h=D+j/60*(TAU-2*D);L.push([Math.cos(h)*rl,Math.sin(h)*rl])}const ep=Math.asin(rl*Math.sin(D)/b);for(let j=1;j<20;j++){const h=PI+ep-j/20*2*ep;L.push([C+Math.cos(h)*(b+.03),Math.sin(h)*(b+.03)])}
   const dr=c.gd=new T.Group();dr.position.x=C;dr.add(mesh(ex(poly(new T.Shape(),L),.26,.04),enam('r')));const dg=mesh(gear(40,3,1,{bev:1}),brushM);dg.scale.set(1.78,1.78,.24);dg.position.z=-.42;dr.add(dg);const pin=rod(.12,.62,goldM);pin.position.set(a,0,-.02);dr.add(pin);for(let i=0;i<3;i++){const q=(i+.5)/3*TAU+PI,o=mesh(gem,gemM);o.scale.setScalar(.13);o.position.set(Math.cos(q)*.68,Math.sin(q)*.68,.17);const o2=mesh(jw,goldM);o2.scale.setScalar(.13);o2.position.copy(o.position);dr.add(o,o2)}g.add(dr);
   for(const x of[0,C]){const s=rod(.2,1.6);s.position.set(x,0,-.3);const j=mesh(jw,goldM);j.scale.setScalar(.27);j.position.set(x,0,.34);const k=mesh(gem,gemM);k.scale.setScalar(.27);k.position.copy(j.position);g.add(s,j,k)}
   /* a mirrored pair on the other side makes it a small machine */
   const d2=c.gd2=mesh(gear(40,0,1),brushM);d2.scale.set(1.78,1.78,.24);d2.position.set(C+3.56,0,-.42);g.add(d2);const s=rod(.16,1.4);s.position.set(C+3.56,0,-.4);g.add(s)}
  /* planet gears: sun 24, four planets 24, ring 72 */
  {const g=STG('pla',-100),m=.11,RR=72*m/2,rs=24*m/2,u=2/72,H=[];for(let i=0;i<72;i++)for(const[k,r]of[[-.29,1+1.12*u],[-.235,1],[-.17,1-.55*u],[-.075,1-.92*u],[.075,1-.92*u],[.17,1-.55*u],[.235,1],[.29,1+1.12*u]]){const a=(i+k)/72*TAU;H.push([Math.cos(a)*r,Math.sin(a)*r])}
   const sh=poly(new T.Shape(),ring(181,1.17).slice(0,180));sh.holes.push(poly(new T.Path(),H));const e=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:true,bevelThickness:.12,bevelSize:.006,bevelOffset:-.006,bevelSegments:1});e.translate(0,0,-.5);e.deleteAttribute('uv');const rg=mesh(crease(e,.12),brushM);rg.scale.set(RR,RR,.42);g.add(rg);
   g.add(mesh(gear(24,3,1,{bev:1}),gearM,[M4([0,0,0],[0,0,0],[rs,rs,.42])],{iG:[4,[1,0,9,.95]],iO:ZO(1)}));const cr=c.car=new T.Group(),pm=[],pg=[];for(let i=0;i<4;i++){const a=i/4*TAU;pm.push(M4([Math.cos(a)*rs*2,Math.sin(a)*rs*2,0],[0,0,0],[rs,rs,.40]));pg.push(-.75,a+PI-.5*TAU/24,9,.3)}cr.add(mesh(gear(24,1,1,{bev:1}),gearM,pm,{iG:[4,pg],iO:ZO(4)}));
   const sp=[];for(let i=0;i<=480;i++){const a=i/480*TAU,k=Math.pow(Math.abs(Math.cos(a*2)),26);sp.push([Math.cos(a)*mix(.52,3.0,k),Math.sin(a)*mix(.52,3.0,k)])}const cg=new T.ExtrudeGeometry(poly(new T.Shape(),sp.slice(0,-1)),{depth:.12,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:1});cg.translate(0,0,.36);cr.add(mesh(crease(cg,1,.5,4e3),enam('s','0.','1.6')));for(let i=0;i<5;i++){const a=i/4*TAU,q=i<4?rs*2:0,j=mesh(jw,goldM),k=mesh(gem,gemM);for(const o of[j,k]){o.scale.setScalar(i<4?.26:.36);o.position.set(Math.cos(a)*q,Math.sin(a)*q,.62);cr.add(o)}}g.add(cr);
   const bl=[];for(let i=0;i<24;i++){const a=(i+.5)/24*TAU;bl.push(M4([Math.cos(a)*RR*1.115,Math.sin(a)*RR*1.115,.26],[0,0,a],.12))}g.add(mesh(new Geo().lathe([[0,-.3],[.9,-.3],[1,-.1],[.8,.35],[.4,.6],[0,.68]],16).build().rotateX(PI/2),goldM,bl,{iO:ZO(24)}))}
  /* governor: two golden balls rise when the machine runs faster; a worm turns its wheel */
  {const g=STG('gov',-120),sp=c.gsp=new T.Group(),al=c.gal=[];const sh=mesh(new Geo().lathe([[0,-3.4],[.12,-3.4],[.12,-2.35],[.34,-2.3],[.34,-.75],[.12,-.7],[.10,1.6],[.26,1.66],[.30,1.8],[.22,1.98],[.10,2.05],[.05,2.4],[0,2.42]],28).build(),goldM);sp.add(sh);
   const wo=new Geo(),wp=[];for(let i=0;i<=150;i++){const u=i/30*TAU;wp.push([Math.cos(u)*.42,-2.3+.3*u/TAU,-Math.sin(u)*.42])}wo.tube(wp,()=>.10,8);sp.add(mesh(wo.build(),goldM));
   const arm=(l,r0)=>{const q=new Geo();q.tube([[0,0,0],[0,-l*.5,0],[0,-l,0]],()=>r0,8);return q};for(let j=0;j<3;j++){const h=new T.Group();h.rotation.y=j/3*TAU;const A=new T.Group();A.position.set(.16,1.8,0);const ag=arm(1.75,.055);ag.ball([0,0,0],.09,10,0,1);ag.ball([0,-.95,0],.085,10,0,1);A.add(mesh(ag.build(),steelM));const b=mesh(new Geo().lathe([[0,-.42],[.16,-.40],[.34,-.25],[.42,0],[.34,.25],[.16,.40],[0,.42]],28).build(),goldM);b.position.y=-2.05;A.add(b);const B=new T.Group(),bg=arm(-.95,.045);bg.ball([0,0,0],.08,10,0,1);B.add(mesh(bg.build(),steelM));B.position.x=.16;h.add(A,B);sp.add(h);al.push([A,B])}
   c.gco=mesh(new Geo().lathe([[.13,-.20],[.34,-.20],[.36,-.12],[.24,-.08],[.24,.08],[.36,.12],[.34,.20],[.13,.20]],28).build(),goldM);sp.add(c.gco);g.add(sp);
   const R=40*.3/TAU,w=c.gww=mesh(gear(40,1,1,{bev:1}),brushM);w.scale.set(R,R,.34);w.position.set(-(R+.45),-1.55,0);g.add(w);const s=rod(.16,1.6);s.position.set(-(R+.45),-1.55,-.2);g.add(s);const ba=mesh(new Geo().lathe([[0,-.3],[1.1,-.3],[1.15,-.2],[.9,-.05],[.5,.05],[.35,.3],[0,.3]],40).build(),enam('r','step(.62,length(vOP.xz))'));ba.position.y=-3.4;g.add(ba)}
  /* camshaft: sixteen cams push sixteen rods */
  {const g=STG('cam',-140),n=18,sp=.56,sh=c.cs=new T.Group(),cm=[],R=.56,e=.30;for(let i=0;i<n;i++){const a=c.cph=i*TAU/9;cm.push(M4([(i-(n-1)/2)*sp,e*Math.cos(a),e*Math.sin(a)],[0,PI/2,0],[R,R,.2]))}sh.add(mesh(gear(0,2,1,{plain:1,n:5,rh:.3,ri:.86,k:24,zr:.4}),brushM,cm,{iO:ZO(n)}));const ax=rod(.13,n*sp+2);ax.rotation.y=PI/2;sh.add(ax);g.add(sh);sh.position.y=-1.5;
   const gg=mesh(gear(36,0,1),brushM);gg.scale.set(1.25,1.25,.24);gg.rotation.y=PI/2;gg.position.x=-(n*sp/2+.55);sh.add(gg);
   c.rodm=mesh(new Geo().lathe([[0,-.14],[.13,-.14],[.13,.10],[.075,.16],[.075,2.5],[.13,2.55],[.16,2.66],[.12,2.8],[.05,2.9],[.13,3.0],[.17,3.14],[.13,3.28],[.03,3.4],[0,3.62]],18).build(),goldM,cm,{iO:ZO(n)});c.rodm.frustumCulled=false;g.add(c.rodm);
   for(const y of[.35,1.15])for(const z of[-.22,.22]){const b=mesh(new T.BoxGeometry(n*sp+1,.16,.22),y<1?goldM:enam('r','1.'));b.position.set(0,y,z);g.add(b)}for(const q of[-1,1]){const col=mesh(new Geo().lathe([[0,-3],[.5,-3],[.5,-2.8],[.26,-2.6],[.22,1.3],[.4,1.5],[.4,1.7],[.1,1.9],[.2,2.1],[0,2.3]],24).build(),goldM);col.position.set(q*(n*sp/2+.15),0,-.55);g.add(col)}}
  /* the main spring in its barrel */
  {const g=STG('spr',-160),b=mesh(gear(72,4,1,{ri:.86,bev:1}),brushM);b.scale.set(3.4,3.4,.8);g.add(b);c.brl=b;const fl=mesh(new T.CircleGeometry(2.98,96),enam('r'));fl.position.z=-.36;g.add(fl);const N=900,geo=new T.BufferGeometry(),ix=[];for(const[k,o]of[[0,1],[2,3],[4,5]].entries())for(let i=0;i<N;i++){const a=(i*6)+o[0],b=(i*6)+o[1];ix.push(a,b,a+6,b,b+6,a+6)}geo.setIndex(ix);geo.setAttribute('position',new T.BufferAttribute(new Float32Array((N+1)*18),3).setUsage(T.DynamicDrawUsage));geo.setAttribute('normal',new T.BufferAttribute(new Float32Array((N+1)*18),3).setUsage(T.DynamicDrawUsage));
   c.spr=mesh(geo,mat({metalness:1,side:T.DoubleSide},{u:W,fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=.18;`}));c.spr.frustumCulled=false;g.add(c.spr);c.arb=mesh(new Geo().lathe([[0,-.6],[.42,-.6],[.42,.42],[.34,.5],[.2,.5],[.2,.8],[0,.8]],6).build().rotateX(PI/2),goldM);const a2=mesh(new Geo().lathe([[0,-.5],[.5,-.5],[.5,.38],[.46,.42],[0,.42]],40).build().rotateX(PI/2),brushM);c.arb.add(a2);g.add(c.arb);
   c.wind=(w)=>{const P=geo.attributes.position.array,Q=geo.attributes.normal.array,tn=mix(9,17,w),d=.075;for(let i=0;i<=N;i++){const x=i/N,a=x*TAU*tn-w*TAU*8,ro=2.86-(1-x)*tn*d*1.0,ri=.55+x*tn*d*1.0;let r=mix(ro,ri,E.io(clamp(w*.86+.10)));r=mix(r,2.88,sm(.965,1,x));const cx=Math.cos(a),cy=Math.sin(a),o=i*18,h=.24,k=.016;const S_=(q,rr,z,nx,ny,nz)=>{P[o+q*3]=cx*rr;P[o+q*3+1]=cy*rr;P[o+q*3+2]=z;Q[o+q*3]=nx;Q[o+q*3+1]=ny;Q[o+q*3+2]=nz};S_(0,r-k,h,-cx*.5,-cy*.5,.8);S_(1,r+k,h,cx*.5,cy*.5,.8);S_(2,r+k,h,cx,cy,0);S_(3,r+k,-h,cx,cy,0);S_(4,r-k,h,-cx,-cy,0);S_(5,r-k,-h,-cx,-cy,0)}geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true}}
  /* everything moves from the same tick count */
  c.run=(t,sh,S)=>{const n=sh.stg;for(const k in stage)stage[k].visible=k===n;c.bd.visible=!!(n||sh.box||sh.bell);if(c.bd.visible)c.bd.position.y=n?stage[n].position.y:sh.box?-40:-60;if(!n)return;const k=TICK.main(t);
    if(n==='gen'){const f=k/4*TAU,q=Math.floor((f+PI)/TAU),p=f-q*TAU,C=2.6,a=1.3;c.gd.rotation.z=PI+p;c.gd2.rotation.z=-(PI+f)+PI/40;c.gx.rotation.z=-q*PI/3+(Math.abs(p)<PI/3?Math.atan2(-a*Math.sin(p),C-a*Math.cos(p)):p<0?PI/6:-PI/6)}
    if(n==='pla'){const f=k*TAU/24*1.5;W.uPh.value[9]=f;c.car.rotation.z=f*.25}
    if(n==='gov'){const v=t<S.at(41)?.86+.13*VJ.U.uKick.value:mix(.9,1.18,sm(S.at(41),S.at(44),t))+.1*VJ.U.uKick.value,yc=1.8-2*.95*Math.cos(v),r=t*9.5;c.gsp.rotation.y=r;c.gww.rotation.z=-r/40;c.gco.position.y=yc;c.gal.forEach(([A,B])=>{A.rotation.z=v;B.position.y=yc;B.rotation.z=-v})}
    if(n==='cam'){const a=k*TAU/24;c.cs.rotation.x=a;const m=new T.Matrix4();for(let i=0;i<18;i++){const h=a+i*TAU/9,y=.30*Math.cos(h),z=.30*Math.sin(h);m.makeTranslation((i-8.5)*.56,-1.5+y+Math.sqrt(.70*.70-z*z),0);c.rodm.setMatrixAt(i,m)}c.rodm.instanceMatrix.needsUpdate=true}
    if(n==='spr'){const w=sh.w0+(sh.w1-sh.w0)*clamp((S.steps('kick',t,.22,E.out5)-S.n('kick',sh.t0-.05))/Math.max(1,S.n('kick',sh.t1-.05)-S.n('kick',sh.t0-.05)));c.wind(w);c.arb.rotation.z=-w*TAU*8*.5;c.brl.rotation.z=.02*VJ.U.uKick.value}};
}

/* the scarab: shell with gold inlay, six legs, wings that open */
function scarab(goldM,flat){
  const G=new T.Group(),W_=v=>.80*Math.pow(clamp(1-Math.pow(Math.abs((v-.30)/.715),2.4)),.5),H_=v=>.50*Math.pow(clamp(1-Math.pow(Math.abs((v-.32)/.70),2.2)),.62);
  const shell=flat?goldM:mat({clearcoat:1,clearcoatRoughness:.05,side:T.DoubleSide},{u:W,fd:'uniform float uDark;\n',fc:`float yv=(.56-vOP.y)/1.75,o_=0.;{float fw=fwidth(vOP.x)+fwidth(vOP.y);
  if(yv>0.02){float w_=.80*pow(max(1.-pow(abs((yv-.30)/.715),2.4),0.),.5),q=abs(vOP.x)/max(w_,.02)*5.,k=5./max(w_,.02),a=fw*k;o_=1.-smoothstep(.045,.045+a*1.2,abs(fract(q+.5)-.5)*step(.3,q)+step(q,.3));vec2 g=vec2(fract(q)-.5,(fract(yv*30.+.5*mod(floor(q),2.))-.5)*1.2);o_=max(o_,(1.-smoothstep(.13,.13+a*1.2,length(g)))*step(yv,.93));}
  else{vec2 p=vOP.xy-vec2(0.,.42);float an=atan(p.x,p.y),r=length(p),q=an*7.;float a=fw*7./r;o_=(1.-smoothstep(.06,.06+a*1.3,abs(fract(q)-.5)))*smoothstep(.34,.38,r)*(1.-smoothstep(.60,.64,r));o_=max(o_,1.-smoothstep(.012,.012+fw*1.2,abs(r-.36)));o_=max(o_,1.-smoothstep(.012,.012+fw*1.2,abs(r-.66)));}}`,
  fr:`float fz=pow(1.-clamp(abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.),2.5);diffuseColor.rgb=mix(mix(vec3(.004,.0055,.005),vec3(.012,.12,.075),fz),${GOLD},o_);metalnessFactor=mix(.6,1.,o_);roughnessFactor=mix(.10,.20,o_);`,fn:'normal=bumpN(normal,o_*.008);',fo:'gl_FragColor.rgb*=uDark;\n'});
  const wing=s=>{const g=new Geo();g.grid(16,34,(u,v)=>{const a=u*PI/2*1.03,w=W_(v),h=H_(v);return[s*(w*Math.sin(a)+.010),.56-1.75*v,h*Math.pow(Math.max(0,Math.cos(a)),.9)+.012*Math.cos(u*PI*6)*(1-u)*h*2]},{flip:s>0});const m=mesh(g.build(),shell),p=new T.Group();p.position.set(s*.12,.52,.34);m.position.set(-s*.12,-.52,-.34);p.add(m);const e=new Geo(),q=[],q2=[];for(let i=0;i<=34;i++){const v=i/34;q.push([s*.016,.56-1.75*v,H_(v)+.006]);q2.push([s*(W_(v)+.010),.56-1.75*v,.0])}e.tube(q,()=>.014,6);e.tube(q2,()=>.022,6);const em=mesh(e.build(),goldM);em.position.copy(m.position);p.add(em);G.add(p);return p};
  G.userData.wings=[wing(-1),wing(1)];
  const b=new Geo();b.grid(28,14,(u,v)=>{const a=(u-.5)*PI,w=mix(.80,.50,v*v),h=mix(.50,.30,v)*(1-.10*v);return[Math.sin(a)*w,.60+.56*v-.08*Math.cos(a)*(1-v),Math.pow(Math.max(0,Math.cos(a)),.8)*h]});b.grid(20,10,(u,v)=>{const a=(u-.5)*PI,w=.40*Math.sqrt(1-v*v*.75);return[Math.sin(a)*w,1.14+.34*v,Math.cos(a)*.24*Math.sqrt(1-v*v*.9)]});G.add(mesh(b.build(),shell));
  const g=new Geo(),rim=[];for(let i=0;i<=30;i++){const a=(i/30-.5)*PI;rim.push([Math.sin(a)*.80,.60-.08*Math.cos(a),Math.pow(Math.max(0,Math.cos(a)),.8)*.50+.01])}g.tube(rim,()=>.026,8);const r2=rim.map(([x,y,z])=>[x*.625,y+.56+(y-.6)*-.6,z*.55]);g.tube(r2,()=>.022,8);
  for(let i=0;i<5;i++){const a=(i-2)*.42;g.tube([[Math.sin(a)*.32,1.36+.08*Math.cos(a),.05],[Math.sin(a)*.40,1.50+.10*Math.cos(a),.05],[Math.sin(a)*.44,1.60+.13*Math.cos(a),.06]],v=>.05*(1-v*.95),8)}
  g.tube([[0,1.30,.20],[0,1.40,.36],[0,1.44,.54],[0,1.36,.72]],v=>.06*(1-v*.93),10);for(const s of[-1,1])g.tube([[s*.2,1.45,.06],[s*.34,1.66,.10],[s*.52,1.80,.10],[s*.66,1.80,.06]],v=>.018+.03*Math.pow(v,8),8);
  G.add(mesh(g.build(),goldM));const under=new Geo();under.grid(20,20,(u,v)=>{const a=u*PI,w=W_(v)*.93;return[Math.cos(a)*w,.5-1.62*v,-.12*Math.sin(a)]});G.add(mesh(under.build(),goldM));
  if(!flat){const ey=new Geo();for(const s of[-1,1])ey.ball([s*.34,1.24,.10],.075,12,0,1);G.add(mesh(ey.build(),new T.MeshBasicMaterial({color:new T.Color(.05,1.5,.85)})))}
  G.userData.legs=[];const lp=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));[[.60,.78,.90],[.70,.05,.03],[.58,-.62,-.86]].forEach(([x,y,an],i)=>{for(const s of[-1,1]){const p=new T.Group();p.position.set(s*x,y,0);const l=new Geo(),tp=[s*(Math.cos(an)*2.74-x),Math.sin(an)*2.74-y,-.50],n=[s*Math.sin(an),-Math.cos(an)*(i===2?1:1)],bd=i===0?-.20:i===1?-.10:.20,kn=lp([0,0,0],tp,.43),ak=lp([0,0,0],tp,.84);kn[0]+=n[0]*bd;kn[1]+=n[1]*bd;kn[2]=.50;ak[0]-=n[0]*bd*.5;ak[1]-=n[1]*bd*.5;ak[2]=.02;const md=lp(kn,ak,.5);md[2]+=.10;
    l.tube([[0,0,-.04],[kn[0]*.5,kn[1]*.5,.30],kn],v=>.105*(1+.25*Math.sin(v*PI))*(1-.35*v),12);l.ball(kn,.085,12,0,1);l.tube([kn,md,ak],v=>.072*(1-.42*v),10);l.ball(ak,.052,10,0,1);
    for(let j=1;j<=5;j++){const q=lp(ak,tp,j/5.6);q[2]=mix(ak[2],tp[2],Math.pow(j/5.6,1.5));l.ball(q,.040-.003*j,8,0,1)}{const q=lp(ak,tp,.5),z=lp(ak,tp,.9);q[2]=mix(ak[2],tp[2],.38);z[2]=mix(ak[2],tp[2],.85);l.tube([ak,q,z],v=>.030-.012*v,8)}const e=lp(ak,tp,.9);e[2]=mix(ak[2],tp[2],.85);for(const c of[-1,1])l.tube([e,[mix(e[0],tp[0],.8)+n[0]*c*.05,mix(e[1],tp[1],.8)+n[1]*c*.05,tp[2]+.03],[tp[0]+n[0]*c*.045,tp[1]+n[1]*c*.045,tp[2]-.10]],v=>.024*(1-v*.85),8);
    for(let j=1;j<6;j++){const q=lp(kn,ak,j/6);q[2]+=.09*Math.sin(j/6*PI);l.tube([q,[q[0]+n[0]*.07+tp[0]*.02,q[1]+n[1]*.07+tp[1]*.02,q[2]-.01],[q[0]+n[0]*.12+tp[0]*.05,q[1]+n[1]*.12+tp[1]*.05,q[2]-.03]],v=>.020*(1-v*.9),6)}
    p.add(mesh(l.build(),goldM));p.userData={i,s};G.add(p);G.userData.legs.push(p)}});return G}

/* ---------- camera moves of this clock ---------- */
const gA=(g)=>g.th+g.w*PH(g.ch),PH=ch=>W.uPh.value[ch];
const phaseAt=(S,t)=>TICK.main(t)*TAU/96;
const big=()=>MG[0],pick=k=>{const a=MG.filter(g=>g.ch===0&&g.l<3).sort((a,b)=>b.R-a.R);return a[Math.min(a.length-1,k)]},con=k=>CON[k%CON.length];
window.clock={con:()=>CON.map(q=>[+(q.p.x-CX).toFixed(1),+q.p.y.toFixed(1),q.g.l,+q.g.R.toFixed(2),+q.g.to.R.toFixed(2)]),free:()=>FREE,n:()=>[MG.length,CG.length]};
const exX=(g,e)=>V(CX+g.x*(1+.42*e),g.y*(1+.42*e),g.z+(g.z*2.6)*e);
const moves={
  ride(s,e,t,x,c){ // bolted to a wheel: the wheel stands still, the clock turns around us
    const g=s.g?s.g():pick(s.n0||0),a=(s.a0||0)+g.w*phaseAt(c.S,t),o=exX(g,W.uExp.value),q=s.q0||.9,h=num(s.h||.8,e),f=s.look||.0,d=s.da||1.0;
    return{p:V(o.x+Math.cos(a)*g.R*q,o.y+Math.sin(a)*g.R*q,o.z+h),l:V(o.x+Math.cos(a+d)*g.R*f,o.y+Math.sin(a+d)*g.R*f,o.z+(s.lz||0)),up:V(Math.cos(a)*.0,Math.sin(a)*.0,1)}},
  con(s,e,t,x,c){const q=con(s.k0||0),mm=num(s.mm,e),d=l3(s.d,e).normalize();return{p:q.p.clone().add(d.multiplyScalar(s.k*mm)),l:q.p.clone(),mm}},
  dive(s,e,t,x,c){const y=num(s.y,e),a=num(s.a,e)*PI/180,q=2.75,dir=Math.sign((Array.isArray(s.y)?s.y[1]-s.y[0]:1)||1);return{p:V(Math.sin(a)*q,y,Math.cos(a)*q),l:V(Math.sin(a+.5)*1.5,y+dir*7,Math.cos(a+.5)*1.5),up:V(-Math.sin(a),.001,-Math.cos(a))}},
  fly(s,e,t,x,c){ // through the exploded clock, layer after layer
    const q=s.q||(s.q=new T.CatmullRomCurve3(s.pts().map(p=>V(...p)),false,'centripetal')),p=q.getPointAt(clamp(e)),l=q.getPointAt(clamp(e+.09));if(e>.9)l.lerp(V(CX,0,l.z+(l.z-p.z)*6),(e-.9)*8);return{p,l}},
  snapo(s,e,t,x,c){ // orbit in quick turns: move, stop, on every snare
    const S=c.S,n=S.steps('snare',t,.26,E.out5)-S.n('snare',s.t0-.05),a=(s.a0+s.st*n)*PI/180,d=mix(s.d[0],s.d[1],e);return{p:V(CX+Math.sin(a)*d,num(s.y,e),Math.cos(a)*d*.96),l:V(CX,0,num(s.lz||0,e))}},
};

const shots=S=>{const P='X..X ..X. .X.. X...',M=(x,y,z)=>[CX+x,y,z];
  const rY=(p,a)=>{a*=PI/180;return[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)]};
  const cut=(bar,list)=>{const h=[];for(let b=bar;h.length<list.length;b++)h.push(...S.pat(b,P));return list.map((s,i)=>({at:h[i],...s,x:i%2}))};
  const mb=(o)=>({m:'dolly',p:[M(...o.p),M(...o.p2)],l:[M(...o.l),M(...(o.l2||o.l))],set:'M',...o,...{p:[M(...o.p),M(...o.p2)],l:[M(...o.l),M(...(o.l2||o.l))]}});
  return[
  /* 0:00 intro: straight toward one balance wheel in the dark */
  {at:0,m:'dolly',p:[M(.8,6.5,17),M(.3,6.4,9.4)],l:[M(0,6.3,0),M(0,6.3,0)],mm:100,n:5,fo:-.35,set:'M',only:1},
  /* 0:13 verse: straight up along the spine, light climbs with us */
  {at:[5],m:'dolly',p:[[2.4,-27,8.0],[1.4,5,7.4]],l:[[0,-20.5,0],[0,13.4,0]],mm:35,n:5,set:'C',climb:1},
  /* 0:25 verse: slow circle around the spine */
  {at:[9],m:'orbit',c:[0,8,0],l:[0,8.3,0],a:[82,-16],d:[7.6,7.0],y:[6.6,9.4],mm:32,n:6,set:'C'},
  /* 0:38 build: dolly zoom, closing in */
  {at:[13],m:'zoom',l:rY([-1.6,8.6,-8.8],240),d:[rY([.60,-.14,1],240),rY([.52,-.02,1],240)],k:.185,mm:[24,60],e:'io',n:6,fo:[1.4,3.1],set:'C',wall:1},
  {at:[15],...mb({p:[1.6,-161.4,9.5],p2:[.5,-160.5,8.2],l:[0,-160,0],mm:[45,60],e:'io',n:6,stg:'spr',w0:.05,w1:.95})},
  {at:[16],m:'con',k0:0,d:[[-.5,.35,1],[-.2,.2,1]],k:.050,mm:[70,120],hit:['kick'],zs:.045,shake:.4,n:10,fo:-.42,set:'M'},
  /* 0:49 no drums: all teeth locked under pressure */
  {at:[16,8.6],m:'con',k0:0,d:[.12,.10,1],k:.021,mm:[196,204],n:18,fo:-.41,set:'M',hold:1},
  /* 0:51 drop 1: riding the gears */
  {at:[17],m:'ride',n0:0,a0:2.2,q0:.86,h:[.74,.66],da:1.25,look:.25,lz:.2,mm:[14,16],shake:.7,punch:.04,n:5,set:'M'},
  ...cut(19,[
    {m:'ride',n0:3,a0:.4,q0:.92,h:.70,da:1.5,look:.2,mm:18,shake:.6,punch:.05,n:8,fo:-.6,set:'M'},
    {m:'con',k0:3,d:[[-.5,.35,1],[-.4,.28,1]],k:.036,mm:[92,84],n:11,fo:-.35,shake:.5,set:'M'},
    mb({p:[2.6,-39,5.2],p2:[2.1,-39.1,4.6],l:[.2,-39.9,1.2],mm:35,n:5,shake:.5,punch:.05,box:1}),
    {m:'ride',n0:6,a0:3.5,q0:.95,h:.70,da:1.2,look:.1,mm:16,shake:.6,punch:.05,n:8,fo:-.45,set:'M'},
    mb({p:[2.4,-59.8,3.4],p2:[2.0,-59.8,3.0],l:[.7,-59.7,0],mm:40,n:7,fo:-.36,shake:.5,punch:.05,bell:1}),
    mb({p:[-1.6,-82.6,5.2],p2:[-1.2,-82.2,4.8],l:[1.1,-80,0],mm:34,n:6,shake:.5,punch:.05,stg:'gen'}),
    {m:'ride',n0:1,a0:5.0,q0:.9,h:.70,da:-1.4,look:.2,mm:15,shake:.6,punch:.05,n:5,set:'M'},
    {m:'orbit',c:M(0,0,-2),a:[-46,-30],d:[17,15],y:[3,2],mm:28,shake:.6,punch:.05,n:8,set:'M'},
    mb({p:[2.8,-102.4,6.4],p2:[2.2,-102,5.8],l:[0,-100,0],mm:32,r:[8,0],n:6,shake:.5,punch:.05,stg:'pla'}),
    {m:'orbit',c:M(0,0,-2),a:[38,60],d:[9,8],y:[-7,-6],mm:18,r:[14,4],shake:.7,punch:.05,n:7,set:'M'}]),
  /* 1:04 the voice joins: corkscrew dive down the spine, through the open wheels */
  {at:[21],m:'dive',y:[39,3],a:[0,330],mm:[14,15],e:'io',r:[0,120],re:'io',shake:.6,punch:.05,n:5,set:'C'},
  ...cut(23,[
    {m:'orbit',c:[0,2,0],l:[0,3,0],a:[200,214],d:[7.4,7.0],y:[-4,-3.6],mm:18,r:[-12,-4],shake:.6,punch:.05,set:'C'},
    mb({p:[-3.6,-163.2,4.6],p2:[-3.1,-162.8,4.3],l:[.4,-160,0],mm:24,r:[-10,0],n:6,shake:.6,punch:.05,stg:'spr',w0:.9,w1:.15}),
    mb({p:[2.4,-120.9,6.4],p2:[1.8,-120.7,5.8],l:[-.25,-120.0,0],mm:30,n:5,shake:.5,punch:.05,stg:'gov'}),
    mb({p:[5.2,-142.7,3.9],p2:[4.6,-142.5,3.7],l:[1.5,-140.3,0],mm:18,r:[10,2],n:6,shake:.6,punch:.05,stg:'cam'}),
    {m:'orbit',c:[0,10,0],l:[0,9.4,0],a:[60,78],d:[4.6,4.3],y:[11.5,11.3],mm:24,shake:.6,punch:.05,n:6,fo:-1.15,set:'C'}]),
  {at:[24],m:'dive',y:[34,-26],a:[90,-420],mm:[15,13],e:'in2',r:[0,-200],re:'in2',shake:.7,punch:.06,n:5,set:'C'},
  /* 1:16 verse: a long sideways move along the wheels at real watch speed */
  {at:[25],m:'dolly',p:[M(-10,-3.2,5.2),M(-4.4,-2.2,4.8)],l:[M(-5.6,-1.8,-4.6),M(-.6,-1.0,-4.4)],mm:50,n:5,set:'M'},
  {at:[27],m:'con',k0:4,d:[[.9,.25,1],[-.5,.2,1]],k:.085,mm:60,e:'io',n:8,fo:[-.15,-.42],set:'M'},
  {at:[28],m:'small',d:[[.35,.2,1],[.15,.1,1]],k:.030,mm:[96,104],n:10,fo:-.375,set:'M'},
  {at:[29],...mb({p:[-6.6,-138.6,8.4],p2:[.6,-138.4,7.6],l:[-2.6,-140.05,0],l2:[3.4,-140.05,0],mm:46,n:4,stg:'cam'})},
  {at:[31],m:'dolly',p:[M(-3.6,-39.0,4.6),M(2.6,-38.6,4.2)],l:[M(-1.2,-39.9,.9),M(1.2,-39.9,1.0)],mm:50,n:5,set:'M',box:1},
  /* 1:42 break: into the heart, the slowest circle; focus goes from the wheel to the scarab */
  {at:[33],m:'orbit',c:M(0,.1,0),l:M(0,.05,-.1),a:[-48,30],d:[16.5,13.2],y:[-5.6,3.0],mm:[82,85],n:2.2,focus:[M(-1.9,-1.4,-.5),M(0,.3,.45)],fe:'io',set:'M',heart:1},
  /* 1:54 build: straight back from the scarab through layer after layer */
  {at:[37],m:'dolly',p:[M(0,.5,10.5),M(0,.6,31)],l:[M(0,.05,0),M(0,0,0)],mm:[85,24],e:'in2',n:5,set:'M',back:1},
  /* 2:07 pre-drop: close cuts on the kicks, every machine at full speed */
  ...[
    {m:'con',k0:3,d:[-.5,.35,1],k:.028,mm:[122,126],n:13,fo:-.40},
    mb({p:[-.4,-81.4,9.4],p2:[-.3,-81.3,9.3],l:[1.35,-79.95,0],mm:[112,116],n:9,stg:'gen'}),
    {m:'dolly',p:[M(2.3,3.5,5.6),M(2.2,3.4,5.4)],l:[M(0,1.12,.2),M(0,1.12,.2)],mm:[122,126],n:8},
    mb({p:[-8.2,-140.9,3.6],p2:[-8.0,-140.9,3.5],l:[-.9,-140.8,0],mm:[70,74],n:5,stg:'cam'}),
    mb({p:[3.4,-101.6,8.6],p2:[3.3,-101.5,8.5],l:[1.35,-99.8,.2],mm:[118,122],n:9,stg:'pla'}),
    mb({p:[3.6,-61.2,8.4],p2:[3.5,-61.1,8.3],l:[1.05,-59.75,0],mm:[106,110],n:9,fo:-.26,bell:1}),
    {m:'leg',i:1,sd:-1,d:[.30,-.50,1],k:.052,mm:[96,102],n:18,fo:-.15},
    mb({p:[.7,-120.9,8.0],p2:[.6,-120.8,7.9],l:[0,-119.2,0],mm:[82,86],n:6,stg:'gov'}),
    {m:'con',k0:9,d:[-.5,.35,1],k:.022,mm:[136,142],n:14,fo:-.33},
    {m:'dolly',p:[M(-2.6,3.0,4.6),M(-2.5,2.9,4.5)],l:[M(0,1.18,.2),M(0,1.18,.2)],mm:[132,138],n:8},
    {m:'con',k0:8,d:[.35,-.55,1],k:.022,mm:[148,156],n:14,fo:-.32},
    {m:'leg',i:0,sd:-1,d:[.40,-.45,1],k:.050,mm:[108,116],n:18,fo:-.15},
  ].map((q,i)=>({at:[41+(i>>2),(i%4)*4],hit:['kick'],zs:.045,shake:.5+.05*i,set:'M',...q,x:i%2})),
  {at:[44],m:'leg',i:1,sd:1,d:[-.30,.42,1],k:.046,mm:[118,136],hit:['kick','snare','hat'],zs:.018,zmax:20,shake:.8,n:24,fo:-.15,set:'M'},
  /* 2:20 drop 2: the exploded view */
  {at:[45],m:'burst',mm:[14,16],shake:.8,punch:.04,n:7,set:'M'},
  {at:[46],m:'thru',mm:[15,14],shake:.8,punch:.05,n:6,set:'M'},
  ...cut(47,[
    {m:'orbit',c:M(0,0,-5),a:[78,90],d:[19,18],y:[1.5,2.2],mm:24,shake:.6,punch:.05,n:9,set:'M'},
    {m:'ride',n0:0,a0:1.0,q0:.9,h:2.0,da:1.3,look:.2,mm:14,shake:.7,punch:.05,n:5,set:'M'},
    {m:'orbit',c:M(0,-.1,2.6),a:[24,40],d:[7.0,6.4],y:[2.0,1.5],mm:38,shake:.6,punch:.05,n:5,set:'M',open:1},
    {m:'orbit',c:M(0,0,-6),a:[150,168],d:[16.5,15.5],y:[5,4],mm:18,r:[-16,-6],shake:.7,punch:.05,n:8,set:'M'},
    {m:'ride',n0:2,a0:4.2,q0:.92,h:-1.6,da:1.2,look:.2,mm:15,shake:.7,punch:.05,n:5,set:'M'},
    {m:'orbit',c:M(0,0,-6),a:[60,76],d:[19,17],y:[-9,-8],mm:18,r:[18,6],shake:.7,punch:.05,n:8,set:'M'},
    {m:'orbit',c:M(0,.4,2.4),a:[-52,-34],d:[7.4,6.8],y:[2.6,2.0],mm:32,shake:.5,punch:.05,n:4,set:'M'},
    {m:'orbit',c:M(0,0,-6),a:[-96,-82],d:[18,17],y:[-2,-1],mm:22,shake:.6,punch:.05,n:9,set:'M'},
    {m:'ride',n0:5,a0:2.0,q0:.95,h:1.6,da:-1.2,look:.1,mm:15,shake:.7,punch:.05,n:5,set:'M'},
    {m:'orbit',c:M(0,0,-4),a:[-20,0],d:[13,14],y:[-3,0],mm:16,shake:.7,punch:.05,n:7,set:'M'}]),
  /* 2:33 back together: every snare pulls the parts into place */
  {at:[49],m:'snapo',a0:-64,st:32,d:[30,24],y:[5,-3],lz:[-6,-3],mm:[24,30],shake:.5,punch:.04,n:8,set:'M'},
  {at:[51],m:'snapo',a0:40,st:-13.4,d:[17,34],y:[-3,0],lz:[-2,0],mm:[20,38],e:'io',shake:.4,punch:.04,n:9,set:'M',face:1},
  {at:[52,8],m:'dolly',p:[M(0,.1,15),M(0,.1,5.4)],l:[M(0,.1,0),M(0,0,0)],mm:[35,50],e:'io',shake:.3,punch:.03,n:5,set:'M',face:1,open:1},
  /* 2:45 outro: down along the spine while the clock runs down */
  {at:[53],m:'dolly',p:[[1.4,31,7.5],[2.4,-20,8.0]],l:[[0,37.4,0],[0,-13.6,0]],mm:35,e:'io',n:5,set:'C',down:1},
  /* 2:58 the balance wheel swings slower and slower, then stops */
  {at:[57],m:'dolly',p:[M(.2,6.4,8.6),M(.9,6.5,15.5)],l:[M(0,6.3,0),M(0,6.3,0)],mm:100,n:5,fo:-.33,set:'M',only:1},
]};
moves.wall=(s,e,t,x,c)=>{const a=CG.filter(g=>g.row>-2&&g.row<2),g=a[(s.k0*7)%a.length],mm=num(s.mm,e),d=num([s.d[0][0],s.d[1][0]],e),u=num([s.d[0][1],s.d[1][1]],e),side=V(0,1,0).cross(g.n),p=g.p.clone().add(side.clone().multiplyScalar(g.R*.6));return{p:p.clone().add(g.n.clone().add(side.multiplyScalar(d)).add(V(0,u,0)).normalize().multiplyScalar(Math.min(9,s.k*mm))),l:p,mm}};
moves.small=(s,e,t,x,c)=>{const a=MG.filter(g=>g.ch===1).sort((a,b)=>a.R-b.R),g=a[Math.min(2,a.length-1)]||MG[MG.length-1],o=V(CX+g.x,g.y,g.z+.1),mm=num(s.mm,e);return{p:o.clone().add(l3(s.d,e).normalize().multiplyScalar(s.k*mm)),l:o,mm}};
moves.leg=(s,e,t,x,c)=>{const an=[.90,.03,-.86][s.i||0],o=V(CX+(s.sd||1)*Math.cos(an)*2.79,Math.sin(an)*2.79,-.42),mm=num(s.mm,e);return{p:o.clone().add(l3(s.d,e).normalize().multiplyScalar(s.k*mm)),l:o,mm}};
/* the clock bursts: back out with it, then dive in between the layers */
moves.burst=(s,e,t,x,c)=>{const f=FREE[3],q=s.q||(s.q=new T.CatmullRomCurve3([[0,.3,6.2],[.3,.8,16],[1.2,1.8,25.5],[7.6,4.6,23],[7.2,4.0,16.5],[4.4,2.2,8.6],[f[0]*1.2,f[1]*1.2,1.5],[f[0],f[1],-3.4]].map(p=>V(CX+p[0],p[1],p[2])),false,'centripetal')),k=x<.42?mix(0,.44,E.out(x/.42)):mix(.44,1,E.io((x-.42)/.58)),p=q.getPointAt(clamp(k)),l=V(CX,0,-3).lerp(V(CX+f[0]*.6,f[1]*.6,-14),sm(.55,.95,k));return{p,l,r:mix(0,-28,sm(.42,.75,x))+mix(0,28,sm(.75,1,x))}};
moves.thru=(s,e,t,x,c)=>{const F=FREE,q=s.q||(s.q=new T.CatmullRomCurve3([[F[3][0],F[3][1],-3.4],[F[3][0],F[3][1],-6.6],[F[2][0],F[2][1],-10.6],[F[1][0],F[1][1],-15.2],[F[0][0],F[0][1],-20],[F[0][0]+3.4,F[0][1]+1.4,-23.6]].map(p=>V(CX+p[0],p[1],p[2])),false,'centripetal')),k=E.io(x)*.55+x*.45,p=q.getPointAt(clamp(k)),a=PI*.94*sm(.60,1,x),d=V(Math.sin(a)*-1,-.10*Math.sin(a),-Math.cos(a));return{p,l:p.clone().add(d.multiplyScalar(8)),r:mix(0,-150,sm(.05,.62,x))+mix(0,150,sm(.62,1,x))}};

function update(t,c){
  const {S,L,scene,cam}=c,sh=c.shot,o=c.o,M=sh.set==='M',at=S.at,kick=VJ.U.uKick.value,sn=VJ.U.uSnare.value,voc=VJ.U.uVoc.value,d1=t>=at(17)&&t<at(25),d2=t>=at(45)&&t<at(53),drop=d1||d2;
  c.sM.visible=M;c.sC.visible=!M;
  /* turn the wheels */
  const ph=W.uPh.value,tk=TAU/96;ph[0]=TICK.main(t)*tk;ph[1]=TICK.fast(t)*TAU/24;for(let i=0;i<6;i++)ph[2+i]=TICK.wall[i](t)*TAU/72;ph[8]=TICK.main(t)*TAU/64;W.uSpine.value=TICK.bass(t)+t*.03;
  const si=S.find(S.ev.snare.t,t);W.uSn.value=si<0?9:t-S.ev.snare.t[si];W.uSeed.value=si;W.uSnA.value=drop?1:t>at(44)&&t<at(45)?.6:0;
  /* the exploded view: apart at 2:19.9, back in place snare by snare */
  let ex=0;if(d2){const s0=S.n('snare',at(49)-.05),n=S.steps('snare',t,.2,E.out5)-s0;ex=t<at(49)?E.out5(clamp((t-at(45))/1.3))*(1+.05*kick):clamp(1-Math.max(0,n)/7.6)}W.uExp.value=ex;
  c.axes.visible=c.circ.visible=ex>.02;if(ex>.02){c.axes.scale.setScalar(1);c.axes.position.z=0;c.axes.material.color.setRGB(.36*ex,.23*ex,.08*ex);c.circ.material.color.setRGB(.5*ex*ex,.32*ex*ex,.11*ex*ex)}c.plate.position.z=-6.6-ex*20;c.dial.position.z=1.6+ex*9;c.hh.position.z=2+ex*10.5;c.mh.position.z=2.3+ex*12;for(const q of[c.bal,c.hair]){q.position.set(0,6.3*(1+.6*ex),.1+ex*4)}c.bj.forEach(q=>q.position.set(0,6.3*(1+.6*ex),.42+ex*5.2));c.esc.position.z=-.55-ex*1.6;
  /* balance wheel */
  const b=(t-S.first)/S.beat,end=clamp((t-at(57))/(at(60,8)-at(57))),bb=t<at(57)?b:(at(57)-S.first)/S.beat+(t-at(57))/S.beat*(1-.35*end),amp=(1.5+.7*voc)*(1-sm(.15,1,end));W.uSwing.value=t>at(44,14.6)&&t<at(45)?.6:Math.cos(bb*PI)*amp;c.bal.rotation.z=W.uSwing.value;
  /* scarab: the legs catch and release, tooth by tooth */
  const free=sm(at(44,14.4),at(44,15.2),t)*(1-sm(at(51),at(52),t)),tn=TICK.main(t),push=t>at(37)&&t<at(44,14.5)?sm(at(37),at(41),t):0;c.esc.rotation.z=-(tn-(c.t0??=TICK.main(at(44,14.45))))*TAU/40-(d2?(t-at(45))*2.2*free:0)-.01;
  c.scarab.userData.legs.forEach(l=>{const{i,s}=l.userData,k=((Math.floor(tn)+i+(s>0?1:0))%2?1:-1)*sm(0,1,1-Math.abs(tn%1-.5)*2);l.rotation.z=s*(k*.030*(1-free)+free*(.28-.28*i));l.rotation.y=-s*(free*.38+(1-free)*Math.max(0,k)*.05);});
  c.scarab.position.z=.05+ex*2.2+free*.5;c.scarab.rotation.x=-.12*push+.1*Math.sin(t*.9)*free;
  const op=sm(at(52,6),at(53),t)*(t<at(53)?1:0)+(sh.open&&!sh.face?.75*sm(sh.t0,sh.t0+.2,t):0);c.scarab.userData.wings.forEach((w,i)=>{const s=i?1:-1;w.rotation.set(-op*.5,s*op*.9,s*op*.55)});c.tiny.visible=op>.02;c.th1.rotation.z=-t*.4;c.th2.rotation.z=-TICK.fast(t)*TAU/60*5;
  /* hands: normal time, then they race, then they run with the drop */
  const race=t<at(37)?0:TICK.main(t)-TICK.main(at(37)),mn=-(TICK.main(t)*.03+race*.10);c.mh.rotation.z=mn;c.hh.rotation.z=mn/12+2.1;c.dial.visible=c.hh.visible=c.mh.visible=!!(sh.back||d2&&!(sh.m==='ride'));
  if(sh.back)c.dial.position.z=Math.min(9,1.6);
  c.run(t,sh,S);c.case.visible=M&&!sh.stg&&!sh.box&&!sh.bell&&!(d2&&t<at(51)&&sh.m!=='ride');
  /* music box, bell */
  c.mb.visible=!!sh.box;c.bell.visible=!!sh.bell;if(sh.box){c.drumW.rotation.x=(TICK.main(t)*.05+t*.35);const m=S.ev.melody,df=new Float32Array(24);for(let i=S.find(m.t,t);i>=0&&t-m.t[i]<.8;i--){const q=t-m.t[i],k=c.note(m.m[i]);if(k>=0)df[k]=Math.max(df[k],q<.03?q/.03:Math.exp(-(q-.03)*7)*Math.cos((q-.03)*70)*(.3+m.v[i]))}c.comb.forEach((b,i)=>b.rotation.x=-.16*df[i])}
  const hs=W.uSn.value,ha=hs<.05?mix(.75,1.02,hs/.05):hs<.5?1.02-.55*E.out((hs-.05)/.45):.47;c.hm.rotation.z=ha;c.bm.rotation.z=.05*Math.exp(-hs*3)*Math.sin(hs*60);
  /* chains sink with the bass */
  c.chainG.position.y=-((TICK.bass(t)*.35)%1.44)+(t<at(17)?0:0);
  /* window with the insect's shadow */
  const wv=sm(at(9),at(9,12),t);c.win.visible=c.winF.visible=c.shad.visible=!M&&t>=at(9)&&t<at(16);c.win.material.uniforms.uA.value=wv*(.34+.26*voc);const sx=clamp((t-at(10))/(3*S.bar));c.shad.position.set(mix(3.3,-3.4,sx),8+Math.sin(sx*7)*.9,-8.72);c.shad.rotation.z=PI/2+.45*Math.cos(sx*7);c.wh[0].rotation.z=-2.2-t*.004;c.wh[1].rotation.z=-.7-t*.05;c.shad.visible=c.win.visible&&sx>0&&sx<1;c.shad.userData.legs.forEach(l=>l.rotation.z=l.userData.s*.25*Math.sin(t*9+l.userData.i*2+(l.userData.s>0?PI:0)));
  c.lace.visible=true;
  /* light */
  W.uLit.value=sh.climb?cam.position.y+mix(-1.5,15,E.out(clamp((t-at(5))/(2.6*S.bar)))):sh.down?cam.position.y+mix(26,7,sm(0,.9,(t-at(53))/(4*S.bar))):99;W.uDark.value=1;
  let env=M?.5:.42,ke=1.7;if(sh.only){env=.10;ke=.0}if(sh.climb){env=.40;ke=.9}if(sh.hold){env=.42;ke=1.6}if(sh.heart){env=.26;ke=1.0}if(drop){env=.62+.16*kick;ke=2.2+.8*kick}if(t>at(37)&&t<at(41)){env=.62;ke=2.6}if(t>at(41)&&t<at(45)){env=.62+.14*kick;ke=2.1}if(t>=at(44,14.5)&&t<at(45)){env=.42;ke=1.6}if(sh.m==='ride')env+=.18;if(d2&&(sh.m==='orbit'||sh.m==='thru'||sh.m==='burst'))env+=.22;if(sh.down){env=.46;ke=1.1}
  const fade=sm(0,3,t);scene.environmentIntensity=env*(sh.only?mix(.7,1.2,voc):1);scene.environmentRotation.set(0,t*.12+(drop?t*.2:0),0);
  const f=M?V(cam.position.x,cam.position.y,0).lerp(o.l,.6):V().copy(o.l).lerp(cam.position,.3),R_=sh.heart||sh.only||sh.hold?5:M?16:13;c.key.target.position.copy(f);c.key.position.copy(f).add(M?(sh.k||sh.stg?V(5+3*Math.sin(t*.9),7,18):V(9*Math.sin(t*.13+.8),13,16)):V(6,20,9));c.key.intensity=ke;const k=c.key.shadow.camera;if(k.right!==R_){k.left=k.bottom=-R_;k.right=k.top=R_;k.near=1;k.far=60;k.updateProjectionMatrix()}
  c.key.castShadow=M||sh.wall;
  /* a travelling lamp: on the balance wheel, up the spine, with the camera in the drops */
  if(sh.only){c.pl.position.set(CX+2.6,9.4,4.6);c.pl.intensity=(16+16*voc)*fade*(1-sm(.6,1,end)*.85)}else if(sh.climb||sh.down){c.pl.position.set(2.6,cam.position.y+3.5,3.6);c.pl.intensity=16}else if(sh.m==='zoom'){c.pl.position.copy(o.l).lerp(V(0,o.l.y+1.5,0),.42);c.pl.intensity=20}else if(!M){c.pl.position.copy(cam.position).add(V(0,2,0)).multiply(V(.6,1,.6));c.pl.intensity=drop?9+7*kick:11}else if(sh.m==='ride'){c.pl.position.copy(o.l).lerp(V(CX,0,o.l.z),.4).add(V(0,0,2.2));c.pl.intensity=26+16*kick}else{c.pl.position.set(CX+4,5,6);c.pl.intensity=drop?0:6}
  W.uGem.value=(.35+1.1*voc+(sh.heart?.3:0))*(sh.only?.5:1);c.gl.position.set(CX,-.3,-1.4);c.gl.intensity=M?(sh.heart?9+10*voc:sh.back?8:0):0;if(op>.02){c.gl.position.set(CX,-.2,1.6);c.gl.intensity=10*op}
  /* sparks fly where we look */
  W.uSp.value.copy(o.l);if(sh.m==='ride'||sh.m==='dive')W.uSp.value.copy(o.l).lerp(cam.position,.35);if(sh.bell)W.uSp.value.set(CX+.75,-59.6,.1);W.uSpD.value.set(0,.8,.5);c.spk.material.uniforms.uSz.value=clamp(cam.position.distanceTo(W.uSp.value)/7,.12,2);
  scene.fog.density=M?(sh.only?.03:sh.m==='orbit'||sh.m==='snapo'?.010:.022):.030;
  /* picture */
  L.mmPer=M?62:80;L.aoR=M?(sh.k&&sh.k<.05?.35:.8):.9;L.expo=1.08;L.sat=1.06;L.bloom=.075+.03*(drop?kick:0);L.streak=.04+.06*(drop?sn:0);L.ca=drop?.35:.2;
  if(t>=at(17)&&t<at(17)+.6)L.expo*=1+1.0*Math.exp(-(t-at(17))*9)*(c.calm?.3:1);if(t>=at(45)&&t<at(45)+.6)L.expo*=1+1.2*Math.exp(-(t-at(45))*8)*(c.calm?.3:1);
  L.fade=sm(0,2.5,t)*(1-sm(S.dur-6,S.dur-.8,t));
  c.ly.update(t);
}
/* the lyrics (lyrics.js): rows of every line, [number of words, width of the row]; tall: for phones held upright */
const LY={rows:{'Flat on the floor of my life':[[3,1],[4,1]],'The world just leaves me behind':[[3,1],[3,1]],'I wanted more at this point':[[3,1],[3,1]],'But I keep losing my voice':[[3,1],[3,1]],
    "I don't wanna be like that though":[[3,1],[4,1]],"(Ooh) I don't wanna be like that though":[[1,.27],[3,1],[4,1]],'(Ooh) better grow a fucking backbone':[[1,.27],[2,1],[3,1]],
    'Hit me like a train':[[2,.6],[3,1]],'Novocaine to the face all day':[[1,1],[5,1]],'Lock it like a chain in my brain':[[5,1],[3,.72]],'Lace it in my veins':[[2,.6],[3,1]],
    'Backbone, backbone, backbone, back-back-backbone':[[2,1],[1,.5],[1,1]],'Backbone, backbone, ba-ba-ba-backbone, backbone':[[2,1],[1,1],[1,.5]],'Backbone, backbone, backbone, backbone':[[2,1],[2,1]],
    'Backbone, ba-ba-backbone, backbone, backbone':[[1,.5],[1,.8],[2,1]],'Ba-ba-ba-backbone, backbone, backbone, backbone':[[1,1],[2,1],[1,.5]],'Backbone, backbone, grow a fucking back-':[[2,1],[4,1]],'Whoa-oh-oh-oh-oh':[[1,1]]},
  tall:{'Flat on the floor of my life':[[3,1],[1,.8],[3,1]],'The world just leaves me behind':[[2,1],[2,1],[2,1]],'I wanted more at this point':[[2,1],[2,.8],[2,1]],'But I keep losing my voice':[[3,1],[1,.8],[2,1]],
    "I don't wanna be like that though":[[3,1],[2,.7],[2,1]],"(Ooh) I don't wanna be like that though":[[1,.38],[3,1],[2,.7],[2,1]],'(Ooh) better grow a fucking backbone':[[1,.38],[2,1],[2,.9],[1,1]],
    'Hit me like a train':[[2,.7],[2,.6],[1,1]],'Novocaine to the face all day':[[1,1],[3,1],[2,.7]],'Lock it like a chain in my brain':[[2,.6],[3,1],[3,1]],'Lace it in my veins':[[2,.8],[2,.6],[1,1]],
    'Backbone, backbone, backbone, back-back-backbone':[[1,1],[1,1],[1,1],[1,1]],'Backbone, backbone, ba-ba-ba-backbone, backbone':[[1,1],[1,1],[1,1],[1,1]],'Backbone, backbone, backbone, backbone':[[1,1],[1,1],[1,1],[1,1]],
    'Backbone, ba-ba-backbone, backbone, backbone':[[1,1],[1,1],[1,1],[1,1]],'Ba-ba-ba-backbone, backbone, backbone, backbone':[[1,1],[1,1],[1,1],[1,1]],'Backbone, backbone, grow a fucking back-':[[1,1],[1,1],[3,1],[1,.6]],'Whoa-oh-oh-oh-oh':[[1,1]]},
  join:2.5,roll:.6,lead:{'Whoa-oh-oh-oh-oh':.016},fill:[.416,.546],sheen:[.55,.45,.39],shade:.88,calm:4.6};
VJ.run({song:'BACKBONE',title:'Clockwork',still:8,look:{mmPer:62,aoR:.7},freeze:S=>[[S.at(44,14.45),S.at(45)]],build:c=>{build(c);c.ly=LYRICS.make(c,{...LY,cuts:[c.S.at(17),c.S.at(45)]})},update,over:(t,c,g)=>c.gate?null:c.ly.draw(g),shots,moves});
})();
