/* Gilded Skull: Step by Step. Every step is gold. Every step is one less. */
'use strict';
(()=>{
const {T,V,PI,TAU,clamp,mix,sm,hash,rng,E,num,l3,mat,mesh,M4,envMap,fract}=VJ,{Geo,scroll,mirror,palmette,ornTex}=ORN,K=SKULL;
const GOLD='vec3(.95,.60,.20)',EMB='vec3(1.,.135,.022)',Q=10,NP=K.nc+K.nj,NS=150,EX=600,SZ=i=>13+i*.9,SY=i=>-9.6-i*.42,HX=.165,HZ=.03;
const D2=PI/180,at_=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
const W={uPp:{value:[...Array(NP)].map(()=>new T.Vector4(0,0,0,1))},uPq:{value:[...Array(NP)].map(()=>new T.Vector4(0,0,0,1))},uCen:{value:K.cen.map(c=>V(...c))},uJaw:{value:0},uCrack:{value:0},uGrow:{value:0},uGild:{value:0},uEmb:{value:0},uHalo:{value:0},uOrn:{value:null},uFT:{value:new Float32Array(24)},uFE:{value:9999},uWv:{value:999},uWk:{value:0},uDim:{value:1},uHx:{value:0},uSd:{value:1},uCo:{value:999},uFa:{value:1e6},uRe:{value:1e6},uBrk:{value:0}};
/* ---------- unpacking the skull ---------- */
const dec=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return A?new A(u.buffer):u};
const vint=s=>{const u=dec(s),o=[];let l=0,i=0;while(i<u.length){let v=0,m=1,c;do{c=u[i++];v+=(c&127)*m;m*=128}while(c&128);l+=v&1?-(v+1)/2:v/2;o.push(l)}return Uint32Array.from(o)};
const fl=(a,k)=>Float32Array.from(a,v=>v*k),attr=(g,o)=>{for(const n in o)g.setAttribute(n,new T.BufferAttribute(o[n][1],o[n][0]));return g};
function bones(){
  const b=K.bone,p=fl(dec(b.p,Int16Array),1/20000),n=fl(dec(b.n,Int8Array),1/127),id=dec(b.id),bd=dec(b.bd),or=dec(b.or),th=dec(b.th),ix=vint(b.ix),ed=vint(b.ed),N=id.length,B=new Float32Array(N*4);for(let i=0;i<N;i++)B.set([id[i],bd[i]/1000,or[i]/255,th[i]/2000],i*4);
  const out=attr(new T.BufferGeometry(),{position:[3,p],normal:[3,n],aB:[4,B]});out.setIndex(new T.BufferAttribute(ix,1));
  /* inside of the pieces and their golden edges */
  const pi=new Float32Array(N*3),ni=new Float32Array(N*3),ii=new Uint32Array(ix.length);for(let i=0;i<N;i++)for(let k=0;k<3;k++){pi[i*3+k]=p[i*3+k]-n[i*3+k]*th[i]/2000;ni[i*3+k]=-n[i*3+k]}for(let i=0;i<ix.length;i+=3){ii[i]=ix[i];ii[i+1]=ix[i+2];ii[i+2]=ix[i+1]}
  const inn=attr(new T.BufferGeometry(),{position:[3,pi],normal:[3,ni],aB:[4,B]});inn.setIndex(new T.BufferAttribute(ii,1));
  const M=ed.length/2,pe=new Float32Array(M*12),ne=new Float32Array(M*12),be=new Float32Array(M*16),ie=new Uint32Array(M*6);for(let e=0;e<M;e++){const a=ed[e*2],c=ed[e*2+1],P=[a,c,c,a];const g=i=>V(p[i*3],p[i*3+1],p[i*3+2]),m=V(n[a*3],n[a*3+1],n[a*3+2]),d=g(c).sub(g(a)).cross(m).normalize(),cn=V(...K.cen[id[a]]);if(d.dot(g(a).sub(cn))<0)d.negate();P.forEach((v,k)=>{const q=k>1?pi:p;for(let j=0;j<3;j++)pe[e*12+k*3+j]=q[v*3+j];ne.set([d.x,d.y,d.z],e*12+k*3);be.set([id[a],k>1?1:0,0,0],e*16+k*4)});ie.set([0,1,2,0,2,3].map(v=>v+e*4),e*6)}
  const wal=attr(new T.BufferGeometry(),{position:[3,pe],normal:[3,ne],aB:[4,be]});wal.setIndex(new T.BufferAttribute(ie,1));
  /* filigree: the stored left half and its mirror image */
  const f=K.fil,fp=fl(dec(f.p,Int16Array),1/20000),fn=fl(dec(f.n,Int8Array),1/127),g=dec(f.g),d1=dec(f.id),d2=dec(f.im),fx=vint(f.ix),F=g.length,P2=new Float32Array(F*6),N2=new Float32Array(F*6),A2=new Float32Array(F*4),X2=new Uint32Array(fx.length*2);
  for(let i=0;i<F;i++){for(let k=0;k<3;k++){const s=k?1:-1;P2[i*3+k]=fp[i*3+k];P2[(F+i)*3+k]=fp[i*3+k]*s;N2[i*3+k]=fn[i*3+k];N2[(F+i)*3+k]=fn[i*3+k]*s}A2.set([g[i]/255,d1[i]],i*2);A2.set([g[i]/255,d2[i]],(F+i)*2)}for(let i=0;i<fx.length;i+=3){X2.set([fx[i],fx[i+1],fx[i+2]],i);X2.set([F+fx[i],F+fx[i+2],F+fx[i+1]],fx.length+i)}
  const fil=attr(new T.BufferGeometry(),{position:[3,P2],normal:[3,N2],aF:[2,A2]});fil.setIndex(new T.BufferAttribute(X2,1));
  const t=K.teeth,ti=dec(t.id),tee=attr(new T.BufferGeometry(),{position:[3,fl(dec(t.p,Int16Array),1/20000)],normal:[3,fl(dec(t.n,Int8Array),1/127)],aB:[4,(()=>{const a=new Float32Array(ti.length*4);for(let i=0;i<ti.length;i++)a[i*4]=ti[i];return a})()]});tee.setIndex(new T.BufferAttribute(vint(t.ix),1));
  return{out,inn,wal,fil,tee}}
const PV=`uniform vec4 uPp[${NP}],uPq[${NP}];uniform vec3 uCen[${NP}];uniform float uJaw;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}vec3 jr(vec3 p){float c=cos(uJaw),s=sin(uJaw);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
vec3 pcP(vec3 p,float id){int i=int(id+.5);if(id>${(K.nc-.5).toFixed(1)})p=jr(p-vec3(0.,-${HX},${HZ}))+vec3(0.,-${HX},${HZ});return qr(uPq[i],p-uCen[i])+uCen[i]+uPp[i].xyz;}
vec3 pcN(vec3 n,float id){int i=int(id+.5);if(id>${(K.nc-.5).toFixed(1)})n=jr(n);return qr(uPq[i],n);}\n`;
const BV={vd:PV+'attribute vec4 aB;varying vec4 vB;\n',vn:'objectNormal=pcN(objectNormal,aB.x);',vp:'transformed=pcP(transformed,aB.x);vB=aB;'};
/* stairs that land and fall */
const SV=`attribute vec4 iS;uniform float uFT[24],uFE,uFa,uRe;varying vec4 vS;varying float vL;
float fallT(float id){float k=floor((uFE-id)*.5);return id>uFE+.5?99.:k<24.?max(0.,uT-uFT[int(max(k,0.))]):0.;}
vec3 stair(vec3 p,out float la,out float f){la=uT-iS.x;float re=uRe+iS.y*.016,h=iS.z;f=fallT(iS.y);if(uT>re-.34)la=uT-re;else if(uT>uFa)f=max(f,max(0.,uT-uFa-iS.y*.004));float k=clamp((la+.34)/.34,0.,1.);if(la<-.34||f>4.)return vec3(0.);float a=min(f,1.2)*f*(h-.5)*1.5,b=min(f,1.2)*f*(fract(h*7.)-.5)*.55;p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy;p.y+=(1.-k*k)*5.-.05*exp(-max(la,0.)*9.)*sin(max(la,0.)*34.)+(uT<uFa?1.6*f+2.1*f*f:-3.4*f*f);return p;}\n`;
const glowM=(c,o={})=>new T.ShaderMaterial({uniforms:{uA:{value:0},uS:{value:1},uC:{value:new T.Color().setRGB(...c)}},transparent:true,depthWrite:false,depthTest:o.dt!==false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:'uniform float uS;varying vec2 q;void main(){q=position.xy*2.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*uS;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float uA;uniform vec3 uC;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(uC*uA*(exp(-r*r*9.)*1.2+exp(-r*3.4)*.35)*smoothstep(1.,.55,r),0.);}'});
const glow=(par,p,c,s,o)=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),glowM(c,o));m.position.set(...p);m.material.uniforms.uS.value=s;m.frustumCulled=false;par.add(m);return m};

function build(c){
  const {scene,R,S,cam}=c,at=S.at;cam.near=.12;cam.far=420;scene.fog=new T.FogExp2(0x030202,.0085);
  c.envA=scene.environment=envMap(R,[[-75,30,.9,9,'#fff0d8',9],[-50,12,.3,11,'#ffffff',8],[66,24,.7,11,'#fff6e8',11],[92,10,.3,9,'#ffe2b8',7],[178,50,9,.7,'#ffe6c4',7],[20,-32,8,.4,'#ffc890',3],[122,5,.4,8,'#fff2df',8],[-140,15,.5,9,'#ffe0b4',8],[0,82,4,4,'#ffd9a0',3]],280,9);
  c.envB=envMap(R,[[-82,14,3.2,12,'#f2ebe0',2.6],[76,22,1.6,12,'#ffe3bd',3.4],[180,38,10,2.4,'#fff2df',2.2],[4,84,5,5,'#fff',1.2],[12,-46,7,2,'#ffb070',.6]],40,4,[.002,.0018,.002]);
  c.envC=envMap(R,[[0,70,7,3,'#ffcf90',.5],[180,14,9,.35,'#ffb868',1.4]],420,21,[.003,.0024,.0018]);
  W.uOrn.value=ornTex(R,{size:1024});
  const goldM=c.goldM=mat({metalness:1,side:T.DoubleSide},{u:W,fd:'uniform float uDim;\n',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.17,.32,vn(vWP*2.6));`,fn:'normal=bumpN(normal,vn(vWP*11.)*.003);',fo:'gl_FragColor.rgb*=uDim;\n'});
  /* ---------- skull ---------- */
  const A=c.A=new T.Group(),X=c.X=new T.Group();X.position.x=EX;scene.add(A,X);const KG=c.K=new T.Group();KG.scale.setScalar(Q);A.add(KG);const G=bones();
  const SOCK=`vec3 sq=vec3(abs(vOP.x),vOP.yz)-vec3(.322,-.004,.93);float st=-dot(sq,vec3(.279,-.0494,.959)),sr=length(sq+vec3(.279,-.0494,.959)*st),sk=smoothstep(.235,.185,sr)*smoothstep(.0,.10,st);`;
  const boneM=c.boneM=mat({clearcoat:.22,clearcoatRoughness:.38,specularIntensity:.75,envMap:c.envB},{...BV,u:W,fd:'varying vec4 vB;uniform float uCrack,uGild,uEmb,uDim;\n',
    fc:`float n1=vn(vOP*6.),n2=vn(vOP*27.),n3=vn(vOP*84.),w_=(.0030+.0062*n1)*(.65+.7*n2),op=smoothstep(vB.z*.93,vB.z*.93+.07,uCrack),cr=(1.-smoothstep(w_*.5*op,w_*op+.0007,vB.y))*step(.001,op);
      float gm=uGild*1.32-.12-(.50*n1+.34*vn(vOP*2.1+3.)+.16*n2),gl=smoothstep(0.,.035,gm),o_=max(cr,gl);${SOCK}`,
    fr:`diffuseColor.rgb=mix(mix(vec3(.0125,.0115,.0125),vec3(.026,.022,.021),n1*n2*1.6),${GOLD},o_)*(1.-.75*sk*(1.-o_));metalnessFactor=o_;roughnessFactor=mix(mix(.38,.56,n2),.19+.13*n1,o_);`,
    fn:'normal=bumpN(normal,(n2*.016+n1*.034+n3*.0022)*(1.-.6*gl)+cr*.05+gl*.05);',
    fe:`vec3 cq=vec3(abs(vOP.x),vOP.yz)-vec3(.215,.016,.56);float cd=dot(cq,cq);totalEmissiveRadiance+=${EMB}*(uEmb*sk*(1.15*exp(-cd*70.)+.16*exp(-cd*17.))*(.55+.9*vn(vec3(vOP.xy*14.,uW*1.4)))+cr*(1.-smoothstep(vB.z*.93+.07,vB.z*.93+.15,uCrack))*step(.001,uCrack)*7.);`,fo:'gl_FragColor.rgb*=uDim;\n'});
  const innM=mat({metalness:1,side:T.DoubleSide},{...BV,u:W,fd:'varying vec4 vB;uniform float uDim;\n',fr:`diffuseColor.rgb=${GOLD}*.9;metalnessFactor=1.;roughnessFactor=mix(.24,.44,vn(vOP*16.));`,fn:'normal=bumpN(normal,vn(vOP*22.)*.055+vn(vOP*61.)*.010);',fo:'gl_FragColor.rgb*=uDim;\n'});
  const walM=mat({metalness:1,side:T.DoubleSide},{...BV,u:W,fd:'varying vec4 vB;uniform float uDim;\n',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.18,.36,vn(vOP*30.));`,fn:'normal=bumpN(normal,vn(vOP*vec3(26.))*.05+vn(vOP*70.)*.014);',fo:'gl_FragColor.rgb*=uDim;\n'});
  const filM=mat({metalness:1},{u:W,vd:PV+'attribute vec2 aF;uniform float uGrow;varying vec2 vF;\n',vn:'objectNormal=pcN(objectNormal,aF.y);',vp:'transformed-=normalize(position-vec3(0.,.15,0.))*.10*(1.-smoothstep(0.,.05,uGrow*1.06-aF.x));transformed=pcP(transformed,aF.y);vF=aF;',fd:'varying vec2 vF;uniform float uGrow,uDim,uBrk;\n',fc:'if(vF.x>uGrow*1.06||(uBrk>.5&&fwidth(vF.y)>.0004))discard;',
    fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.15,.28,vn(vOP*22.));`,fe:'totalEmissiveRadiance+=vec3(1.,.50,.13)*(smoothstep(.05,0.,uGrow*1.06-vF.x)*step(uGrow,.985)*.55+pow(max(0.,cos(vF.x*19.-uW*1.3+vOP.y*2.)),60.)*uMel*.55);',fo:'gl_FragColor.rgb*=uDim;\n'});
  const teeM=mat({metalness:1,side:T.DoubleSide},{...BV,u:W,fd:'varying vec4 vB;uniform float uDim;\n',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.13,.24,vn(vOP*30.));`,fe:'totalEmissiveRadiance+=vec3(1.,.72,.34)*pow(max(0.,cos(vOP.x*16.+vOP.z*7.-floor(uW*5.17)*2.4)),40.)*uHat*1.1;',fo:'gl_FragColor.rgb*=uDim;\n'});
  c.bone=mesh(G.out,boneM);c.inn=mesh(G.inn,innM);c.wal=mesh(G.wal,walM);c.fil=mesh(G.fil,filM);c.tee=mesh(G.tee,teeM);for(const m of[c.bone,c.inn,c.wal,c.fil,c.tee]){m.frustumCulled=false;KG.add(m)}
  /* embers in the eyes */
  c.coal=[-1,1].map(s=>{const m=mesh(new T.IcosahedronGeometry(.062,5),mat({roughness:.9},{u:W,fd:'uniform float uEmb;\n',fc:'diffuseColor.rgb=vec3(.01);vec3 cp=vOP;float c1=1.-abs(vn(cp*40.+vec3(0.,uW*.35,0.))*2.-1.),c2=1.-abs(vn(cp*96.-vec3(uW*.5,0.,0.))*2.-1.),cn=smoothstep(.80,.99,c1)*.75+smoothstep(.84,.99,c2)*.55+smoothstep(.45,.85,vn(cp*22.+uW*.3))*.22;',fe:'totalEmissiveRadiance+=mix(vec3(1.,.085,.010),vec3(1.,.46,.11),smoothstep(.25,1.,cn))*(.13+5.*cn*cn)*uEmb;'}),null,null,false);m.position.set(s*.205,.018,.53);KG.add(m);return m});
  c.gl=[-1,1].map(s=>glow(KG,[s*.235,.012,.64],[1,.16,.03],6));c.el=[-1,1].map(s=>{const l=new T.PointLight('#ff4a12',0,26,1.6);l.position.set(s*2.25,.15,6.2);A.add(l);return l});
  /* halo: a glory of golden rays */
  {const H=c.halo=new T.Group();KG.add(H);const hm=mat({metalness:1},{u:W,vd:'attribute vec4 iH;varying vec4 vH;uniform float uHx;\n',vp:'vH=iH;transformed.y+=uHx*(1.2+2.6*iH.x);',fd:'varying vec4 vH;uniform float uHalo,uDim;\n',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=.2;`,fe:'totalEmissiveRadiance+=vec3(1.,.50,.14)*uHalo*(.35+2.2*pow(max(0.,cos(vH.y*3.14159*6.-uW*2.2+vOP.y*1.5)),6.));',fo:'gl_FragColor.rgb*=uDim;\n'});
   const ray=(l,w)=>{const p=[],ix=[];const q=[[-w,0,0],[0,0,w*.7],[w,0,0],[0,0,-w*.7]],tip=[0,l,0];for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4];p.push(...a,...b,...tip);ix.push(k*3,k*3+1,k*3+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g},L=[[],[],[]],a=[[],[],[]];
   for(let i=0;i<96;i++){const n=i/96*TAU,k=i%4===0?0:i%2===0?1:2,s=Math.abs(n>PI?n-TAU:n)>2.42;if(s)continue;L[k].push(M4([-Math.sin(n)*1.30,Math.cos(n)*1.30,0],[0,0,n,'XYZ']));a[k].push(hash(i*1.7),n/TAU*2,0,0)}
   const rays=[ray(1.02,.026),ray(.70,.018),ray(.42,.013)].map((g,k)=>mesh(g,hm,L[k],{iH:[4,a[k]]}));for(const m of rays)m.frustumCulled=false;const arc=(r,q)=>{const p=[];for(let i=0;i<=120;i++){const n=(i/120*2-1)*2.45;p.push([Math.sin(n)*r,Math.cos(n)*r,0])}const g=new Geo();g.tube(p,()=>q,8);return g};c.ring=mesh(arc(1.27,.022).build(),goldM);c.ring2=mesh(arc(1.18,.010).build(),goldM);const bd=[];for(let i=0;i<=70;i++){const n=(i/70*2-1)*2.45;bd.push(M4([Math.sin(n)*1.225,Math.cos(n)*1.225,0]))}H.add(...rays,c.ring,c.ring2,mesh(new T.SphereGeometry(.016,10,8),goldM,bd));H.position.set(0,.34,-.42)}
  /* horns: black, ringed, with golden tips */
  {const pt=[[.40,.60,.44],[.55,.80,.47],[.74,1.00,.44],[.95,1.22,.32],[1.09,1.50,.14],[1.10,1.82,-.02],[1.00,2.12,-.08],[.90,2.38,-.02],[.87,2.60,.10]],cv=new T.CatmullRomCurve3(pt.map(p=>V(...p))),P=[];for(let i=0;i<=190;i++)P.push(cv.getPointAt(i/190).toArray());const g=new Geo();g.tube(P,v=>(.150*Math.pow(1-v,.72)+.010)*(1+.13*Math.pow(.5+.5*Math.cos(v*TAU*21),5)*(1-sm(.80,.86,v))*sm(.03,.07,v)),26);
   const hm=mat({clearcoat:.5,clearcoatRoughness:.2,envMap:c.envB,side:T.DoubleSide},{u:W,vd:'attribute vec2 uv2_;varying float vV;\n',vp:'vV=uv.y;',fd:'varying float vV;uniform float uDim;\n',fc:'float rg=pow(.5+.5*cos(vV*6.2831853*21.),5.)*smoothstep(.03,.07,vV),o_=max(smoothstep(.55,.72,rg)*(1.-step(.86,vV)),smoothstep(.835,.845,vV));',fr:`diffuseColor.rgb=mix(vec3(.012,.010,.010),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.30,.20,o_);`,fn:'normal=bumpN(normal,vn(vec3(vOP.xz*60.,vOP.y*7.))*.012);',fo:'gl_FragColor.rgb*=uDim;\n'});
   c.horn=[1,-1].map(s=>{const o=new T.Group(),m=mesh(s>0?g.build():mirror(g.build()),hm);m.frustumCulled=false;o.add(m);const b=new Geo();b.lathe([[.17,-.03],[.19,0],[.185,.03],[.165,.05],[.175,.075],[.15,.10]],40,{prof:a=>1+.03*Math.cos(a*20)});b.lathe([[0,-.045],[.10,-.04],[.17,-.03]],32);const r=mesh(b.build(),goldM);r.position.set(s*.415,.62,.443);r.rotation.set(.12,0,-s*.62);o.add(r);KG.add(o);return o})}
  /* crown */
  {const C=c.crown=new T.Group();KG.add(C);const b=new Geo();b.lathe([[.985,0],[1.03,.012],[1.035,.03],[1.0,.045],[1.0,.16],[1.035,.175],[1.03,.193],[.985,.205],[.95,.19],[.95,.015],[.985,0]],120);b.build;const band=mesh(b.build(),goldM),fl0=[],fl1=[],ge=[],be=[];
   for(let i=0;i<16;i++){const a=i/16*TAU,k=i%2;(k?fl1:fl0).push(M4(at_(a,1.0,.17),[-.10,a,0],k?.30:.50));ge.push(M4(at_(a,1.02,.103),[0,a,0],[k?.042:.062,k?.042:.050,.03]))}for(let i=0;i<96;i++)be.push(M4(at_(i/96*TAU,1.02,.205),[0,0,0],.017));
   const gem=mat({roughness:.04,clearcoat:1,clearcoatRoughness:.02,color:'#030203',specularIntensity:1,ior:2.2,flatShading:true},{u:W});C.add(band,mesh(palmette({q:1,n:7,spread:1.15}),goldM,fl0),mesh(palmette({q:0,n:5,spread:1.0}),goldM,fl1),mesh(new T.IcosahedronGeometry(1,1),gem,ge),mesh(new T.SphereGeometry(1,10,8),goldM,be));C.scale.set(.625,.80,.735)}

  /* ---------- stairs ---------- */
  {const g=new Geo(),pr=[[-.03,-.44],[-.03,-.10],[0,-.085],[.045,-.070],[.058,-.045],[.052,-.018],[.03,-.003],[0,0],[-.45,0],[-.96,0]];g.grid(1,pr.length-1,(u,v)=>{const q=pr[Math.round(v*(pr.length-1))];return[(u*2-1)*7.5,q[1],q[0]]});const M=[],a=[],cM=[],ca=[],fa=[],fi=[];
   for(let i=NS-1;i>=0;i--){const la=i>107?-2:at(2,4)+(107-i)*S.bar/16;M.push(M4([0,SY(i),SZ(i)]));a.push(la,i,hash(i*3.7),0);if(i%3===0)for(const s of[-1,1])for(let k=0;k<3;k++){const x=s*(6.75-.34*k+.1*hash(i+k)),z=-.35-.22*hash(i*2+k),h=.55+.75*hash(i*5+k*3.1);cM.push(M4([x,SY(i),SZ(i)+z],[0,0,0],[1,h,1]));ca.push(la,i,hash(i*3.7),0);fa.push(x,SY(i)+h+.07,SZ(i)+z,la+.5+.3*k);fi.push(i)}}
   const mar=side=>mat({clearcoat:.7,clearcoatRoughness:.10,specularIntensity:.7,envMap:c.envC,side},{u:W,vd:SV,vp:'transformed=stair(transformed,vL,vS.w);vS.xyz=iS.xyz;',fd:'varying vec4 vS;varying float vL;uniform sampler2D uOrn;uniform float uDim,uWv,uWk,uSd;\n',
     fc:`vec3 mp=vec3(vOP.x,vOP.y+vS.y*3.1,vOP.z);float vd_=length(vViewPosition),ve=0.,bh=0.;if(vd_<60.){vec3 mw=mp+(vec3(vn(mp*.5+3.),vn(mp*.5+11.),vn(mp*.5+27.))-.5)*3.+(vn(mp*2.4)-.5)*.30+(vn(mp*7.)-.5)*.07;
      float w1=mix(.002,.015,pow(vn(mp*1.1+5.),2.)),w2=.0035,v1=abs(fract(dot(mw,vec3(.36,.24,.30)))-.5),v2=abs(fract(dot(mw,vec3(-.62,.5,.42)))-.5);ve=(smoothstep(w1,w1*.2,v1)*smoothstep(.36,.60,vn(mp*.42+9.))+.45*smoothstep(w2,0.,v2)*smoothstep(.5,.7,vn(mp*.7+2.)))*smoothstep(60.,16.,vd_)*.85;bh=vn(vWP*1.7)*.0012*smoothstep(60.,40.,vd_);}float fr_=step(vOP.z,-.0299)*step(-.0301,vOP.z)*step(vOP.y,-.10);
      vec4 ot=texture2D(uOrn,vec2(abs(vOP.x)*.42+.02,(vOP.y+.44)*2.35+.12));float li=fr_*(smoothstep(.012,.006,abs(vOP.y+.125))+smoothstep(.012,.006,abs(vOP.y+.415))),no_=smoothstep(-.085,-.08,vOP.y)*step(.004,vOP.z),tl=step(-.002,vOP.y)*(smoothstep(.012,.006,abs(vOP.z+.12))+smoothstep(.014,.007,abs(abs(vOP.x)-6.1))),o_=clamp(max(max(ve,no_),max(li+tl,fr_*ot.r*step(abs(vOP.x),7.3))),0.,1.);`,
     fr:`diffuseColor.rgb=mix(vec3(.0050,.0046,.0052),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.16,.22,o_);`,fn:'normal=bumpN(normal,fr_*ot.g*.05+bh);',
     fe:'{float ld=max(vL,0.),w=vS.y-uWv,gl=(1.4*exp(-ld*2.6)*step(vS.x,uT)*step(0.,vS.x)+uWk*exp(-w*w*.10)+1.1*exp(-vS.w*1.3)*smoothstep(0.,.05,vS.w))*(no_+.25*o_);totalEmissiveRadiance+=vec3(1.,.55,.17)*gl*1.5;}',fo:'gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(1.7,1.05,.42))*uDim*uSd*mix(1.,.09,smoothstep(20.,95.,vd_));\n'});
   c.steps=mesh(g.build(),mar(T.DoubleSide),M,{iS:[4,a]});const box=new T.BoxGeometry(14.96,1.5,.88);box.translate(0,-.765,-.48);box.setIndex([...box.index.array].filter((_,i)=>![2,4].includes(i/6|0)));c.slab=mesh(box,mar(T.FrontSide),M,{iS:[4,a]}); // the faces behind the steps are never seen
   const cg=new Geo();cg.lathe([[0,0],[.10,0],[.10,.02],[.075,.03],[.072,.9],[.066,.985],[.04,1.0],[0,.985]],14);c.cand=mesh(cg.build(),mat({color:'#cdb68e',roughness:.55},{u:W,vd:SV,vp:'transformed=stair(transformed,vL,vS.w);vS.xyz=iS.xyz;',fd:'varying float vL;varying vec4 vS;uniform float uDim,uCo;\n',fe:'totalEmissiveRadiance+=vec3(1.,.42,.10)*smoothstep(.45,1.05,vOP.y)*.35*step(0.,vL)*step(vS.y,uCo);',fo:'gl_FragColor.rgb*=uDim;\n'}),cM,{iS:[4,ca]});
   for(const m of[c.steps,c.slab,c.cand]){m.frustumCulled=false;A.add(m)}
   c.flA=flames(c,A,fa,fi,.30)}
  /* ---------- ember in the middle of the broken skull ---------- */
  c.core=mesh(new T.IcosahedronGeometry(1.7,30),mat({roughness:.8},{u:W,vp:'transformed+=normal*(vn(position*1.1+vec3(0.,uW*.3,0.))-.5)*.34;',fd:'uniform float uEmb;\n',fc:'diffuseColor.rgb=vec3(.010);vec3 cp=vOP;float c1=1.-abs(vn(cp*1.7+vec3(0.,uW*.30,0.))*2.-1.),c2=1.-abs(vn(cp*4.3-vec3(uW*.42,0.,0.))*2.-1.),cn=smoothstep(.80,.99,c1)*.75+smoothstep(.84,.99,c2)*.55+smoothstep(.45,.85,vn(cp*1.1+uW*.3))*.22;',fe:'totalEmissiveRadiance+=mix(vec3(1.,.085,.010),vec3(1.,.46,.11),smoothstep(.25,1.,cn))*(.11+6.*cn*cn)*uEmb;'}),null,null,false);c.core.position.set(0,3,0);A.add(c.core);c.coreG=glow(A,[0,3,0],[1,.17,.03],22);c.cl=new T.PointLight('#ff5a1f',0,60,1.4);c.cl.position.set(0,3,0);A.add(c.cl);
  /* ---------- dust and smoke ---------- */
  c.dust=dust(c);A.add(c.dust);c.smoke=smoke(c);A.add(c.smoke);
  dome(c,G,teeM);
  /* ---------- light ---------- */
  c.key=new T.DirectionalLight('#ffe7c6',2);c.key.castShadow=true;c.key.shadow.mapSize.set(2048,2048);c.key.shadow.bias=-.0005;c.key.shadow.normalBias=.05;c.rim=new T.DirectionalLight('#f4e8d4',.5);scene.add(c.key,c.key.target,c.rim,c.rim.target);
}
/* candle flames that follow their stair */
function flames(c,par,a,ids,sz){const g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1);g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('iF',new T.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('iI',new T.InstancedBufferAttribute(new Float32Array(ids),1));g.instanceCount=ids.length;
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uW:VJ.U.uW,uT:VJ.U.uT,uA:{value:1},uS:{value:sz},uFT:W.uFT,uFE:W.uFE,uCo:W.uCo,uFa:W.uFa,uRe:W.uRe},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'attribute vec4 iF;attribute float iI;uniform float uW,uT,uS,uFT[24],uFE,uCo,uFa,uRe;varying vec2 q;varying float k;void main(){q=position.xy*2.;float s=fract(iF.x*7.3+iF.z*3.1+iF.y),f=floor((uFE-iI)*.5);f=iI>uFE+.5?0.:f<24.?step(uT,uFT[int(max(f,0.))]):1.;f*=smoothstep(0.,1.5,uCo-iI)*(uT>uFa?smoothstep(.1,.5,uT-uRe-iI*.016):1.);k=f*smoothstep(iF.w,iF.w+.3,uT)*(.82+.18*sin(uW*(9.+s*5.)+s*50.)*sin(uW*4.3+s*20.));vec4 v=modelViewMatrix*vec4(iF.xyz,1.);v.xy+=position.xy*uS*6.;gl_Position=projectionMatrix*v;}',
    fragmentShader:'uniform float uA;varying vec2 q;varying float k;void main(){vec2 p=q*vec2(6.,3.2);p.y+=.25;float w=.55*(1.-clamp(p.y*.5+.3,0.,1.))+.08,f=smoothstep(1.,.2,length(vec2(p.x/w,(p.y)/1.25)));float r=length(q),h=exp(-r*r*7.)*smoothstep(1.,.6,r);gl_FragColor=vec4((vec3(1.,.72,.34)*f*5.+vec3(1.,.42,.10)*h*.20)*k*uA,0.);}'}));m.frustumCulled=false;par.add(m);return m.material.uniforms.uA}
/* gold dust in a box that travels with the camera */
function dust(c){const N=5200,g=new T.BufferGeometry(),p=new Float32Array(N*3),h=new Float32Array(N*4),r=rng(8);for(let i=0;i<N;i++){p.set([r(),r(),r()],i*3);h.set([r(),r(),r(),i/N],i*4)}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('h',new T.BufferAttribute(h,4));
  const m=new T.Points(g,new T.ShaderMaterial({uniforms:c.du={uW:VJ.U.uW,uC:{value:V()},uB:{value:40},uV:{value:V(0,-.4,0)},uSw:{value:0},uA:{value:.5},uN:{value:.3},uPx:{value:1},uO:{value:V()}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:'attribute vec4 h;uniform float uW,uB,uSw,uN,uPx;uniform vec3 uC,uV,uO;varying float k;void main(){vec3 q=position*uB+uO+vec3(sin(uW*.6+h.x*40.),sin(uW*.5+h.y*40.),cos(uW*.55+h.z*40.))*.5;q=mod(q-uC,uB)-uB*.5;float l=length(q)/uB;vec3 w=q+uC;float a=uSw*(6./(4.+length(w.xz)));w.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*w.xz;vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;float s=.018+.05*h.y*h.y*h.y;gl_PointSize=clamp(s*uPx/max(-v.z,.3),1.2,26.);k=step(h.w,uN)*smoothstep(.5,.30,l)*smoothstep(.5,1.6,-v.z)*(.35+.65*pow(.5+.5*sin(uW*(1.5+3.*h.z)+h.x*90.),3.));}',
    fragmentShader:'uniform float uA;varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.60,.22)*uA*k*smoothstep(1.,.1,r),0.);}'}));m.frustumCulled=false;return m}
/* low smoke over the stairs */
function smoke(c){const N=44,g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1),a=[];for(let i=0;i<N;i++){const j=i/N*NS*.86;a.push((hash(i*2.1)-.5)*13,SY(j)+.9+hash(i*3.3),SZ(j),hash(i*7.7))}g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('iF',new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=N;
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:c.sm={uW:VJ.U.uW,uA:{value:.05},uC:{value:new T.Color().setRGB(.55,.40,.30)}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'attribute vec4 iF;uniform float uW;varying vec2 q;varying float h,d;void main(){q=position.xy*2.;h=iF.w;vec4 v=modelViewMatrix*vec4(iF.xyz+vec3(sin(uW*.17+h*40.)*2.,0.,0.),1.);d=-v.z;v.xy+=position.xy*vec2(13.,4.6)*(.8+.6*h);gl_Position=projectionMatrix*v;}',
    fragmentShader:'uniform float uW,uA;uniform vec3 uC;varying vec2 q;varying float h,d;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=q*vec2(2.6,1.3)+vec2(h*90.+uW*.12,uW*.05);float a=n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3)*.15,r=length(q);gl_FragColor=vec4(uC*uA*smoothstep(.36,.85,a)*smoothstep(1.,.15,r)*smoothstep(2.5,11.,d)*exp(-d*.012),0.);}'}));m.frustumCulled=false;return m}

/* ---------- inside: a golden dome, the eye sockets are its windows ---------- */
const DR=[7.4,10.6,8.6],dP=(a,f,k=1)=>[Math.sin(a)*DR[0]*Math.cos(f)*k,DR[1]*Math.sin(f)*k,Math.cos(a)*DR[2]*Math.cos(f)*k],WIN=[[35*D2,25*D2],[-35*D2,25*D2]],WR=2.05;
function dome(c,G,teeM){
  const X=c.X,g=new Geo(),wp=WIN.map(w=>V(...dP(...w)));g.grid(192,70,(u,v)=>{const a=u*TAU,f=mix(-14,79,v)*D2,k=1+.035*Math.abs(Math.cos(a*8))*Math.cos(f);return dP(a,f,k)});
  X.add(mesh(g.build(),mat({clearcoat:.35,clearcoatRoughness:.2,envMap:c.envB,side:T.DoubleSide},{u:{...W,uWn:{value:wp.map(p=>p.clone().add(V(EX,0,0)))}},fd:'uniform sampler2D uOrn;uniform vec3 uWn[2];uniform float uDim;\n',
    fc:`if(min(distance(vWP,uWn[0]),distance(vWP,uWn[1]))<${WR.toFixed(2)})discard;vec3 lp=vWP-vec3(${EX}.,0.,0.);float an=atan(lp.x,lp.z)/6.2831853*16.,ff=asin(clamp(lp.y/${DR[1]},-1.,1.));vec4 ot=texture2D(uOrn,vec2(abs(fract(an)-.5)*1.05+.04,ff*2.6));float ro=smoothstep(.02,.012,abs(abs(fract(an)-.5)-.36)),o_=max(ot.r,ro);`,
    fr:`diffuseColor.rgb=mix(vec3(.010,.008,.008),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.34,.22,o_);`,fn:'normal=bumpN(normal,ot.g*.05+vn(vWP*3.)*.01);',fe:'totalEmissiveRadiance+=vec3(1.,.5,.14)*o_*pow(max(0.,cos(ff*4.-uW*2.4)),24.)*.10;',fo:'gl_FragColor.rgb*=uDim;\n'})));
  const rib=new Geo(),pr=[];for(let i=0;i<=54;i++){const f=mix(-14,84,i/54)*D2;pr.push([0,DR[1]*Math.sin(f)*.975,DR[2]*Math.cos(f)*.975])}rib.tube(pr,v=>.20-.11*v,14,{prof:a=>1+.20*Math.cos(a*5)});rib.tube(pr.map(p=>[.30,p[1],p[2]]),v=>.05-.02*v,8);rib.tube(pr.map(p=>[-.30,p[1],p[2]]),v=>.05-.02*v,8);
  const rm=[];for(let i=0;i<16;i++){const a=i/16*TAU+PI/16+.0001,sx=Math.hypot(Math.sin(a)*DR[0],Math.cos(a)*DR[2])/DR[2],b=Math.atan2(Math.sin(a)*DR[0],Math.cos(a)*DR[2]);if(WIN.some(w=>{const p=V(...dP(a,w[1])),q=V(...dP(...w));return p.distanceTo(q)<1.25}))continue;rm.push(M4([0,0,0],[0,b,0],[1,1,sx]))}X.add(mesh(rib.build(),c.goldM,rm));
  const ringG=(f,q)=>{const p=[];for(let i=0;i<=120;i++)p.push(dP(i/120*TAU,f*D2,.972));const g=new Geo();g.tube(p,()=>q,10,{prof:a=>1+.15*Math.cos(a*4)});return g.build()};for(const[f,q]of[[-13,.22],[-6,.10],[47,.13],[50,.07],[80,.16]])X.add(mesh(ringG(f,q),c.goldM));
  const s0=scroll({q:0}),s1=mirror(s0),pa=palmette({q:0,n:7,spread:1.4}),m0=[],m1=[],mp=[];for(let i=0;i<16;i++){const a=(i+.5)/16*TAU+PI/16+.0001-PI/16,P=(f,k)=>dP(a,f*D2,k);if(!WIN.some(w=>Math.abs(((a-w[0]+PI*3)%TAU)-PI)<.42)){m0.push(M4(P(17,.965),[0,a+PI,0]).multiply(M4([-.10,0,0],[0,0,-.5],.55)));m1.push(M4(P(17,.965),[0,a+PI,0]).multiply(M4([.10,0,0],[0,0,.5],.55)))}mp.push(M4(P(53,.95),[-.85,a+PI,0,'YXZ'],1.15))}
  X.add(mesh(s0,c.goldM,m0),mesh(s1,c.goldM,m1),mesh(pa,c.goldM,mp));
  /* round windows with golden tracery and ember light behind */
  const tr=new Geo(),circ=(x,y,r,n=40)=>[...Array(n+1)].map((_,i)=>[x+Math.cos(i/n*TAU)*r,y+Math.sin(i/n*TAU)*r,0]);tr.tube(circ(0,0,WR,90),()=>.20,12,{prof:a=>1+.2*Math.cos(a*4)});tr.tube(circ(0,0,WR*.80,70),()=>.055,8);tr.tube(circ(0,0,WR*.26,40),()=>.07,8);for(let i=0;i<12;i++){const a=i/12*TAU;tr.tube([.26,.4,.6,.8].map(k=>[Math.cos(a)*WR*k,Math.sin(a)*WR*k,0]),()=>.045,8);tr.tube(circ(Math.cos(a+PI/12)*WR*.665,Math.sin(a+PI/12)*WR*.665,WR*.125,20),()=>.030,6);tr.ball([Math.cos(a)*WR,Math.sin(a)*WR,.18],.10,8)}
  const tg=tr.build(),wm=WIN.map((w,i)=>{const p=wp[i],m=new T.Matrix4().lookAt(V(0,p.y*.55,0),p,V(0,1,0)).setPosition(p);return m});X.add(mesh(tg,c.goldM,wm));
  c.wl=WIN.map((w,i)=>{const o=new T.Mesh(new T.PlaneGeometry(9,9),new T.ShaderMaterial({uniforms:{uA:{value:1},uW:VJ.U.uW},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uA,uW;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4((vec3(1.,.17,.025)*(exp(-r*r*.30)*1.3+.10)+vec3(1.,.42,.09)*exp(-r*r*2.2)*2.6)*uA,1.);}',side:T.DoubleSide}));const p=wp[i].clone().multiplyScalar(1.16);o.position.copy(p);o.lookAt(X.position);o.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(V(0,p.y*.55,0),p,V(0,1,0)));X.add(o);
    const L=13,cg=new T.CylinderGeometry(WR*.95,WR*1.9,L,48,1,true);cg.translate(0,-L/2,0);cg.rotateX(-PI/2);const b=new T.Mesh(cg,new T.ShaderMaterial({uniforms:{uA:{value:1},uW:VJ.U.uW},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'varying vec3 n,v,p;varying float h;void main(){vec4 q=modelViewMatrix*vec4(position,1.);h=uv.y;p=position;n=normalize(normalMatrix*normal);v=-q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float uA,uW;varying vec3 n,v,p;varying float h;void main(){float a=atan(p.y,p.x),f=abs(dot(normalize(v),normalize(n)));gl_FragColor=vec4(vec3(1.,.36,.09)*uA*pow(max(f,1e-4),1.6)*pow(clamp(h,1e-4,1.),1.4)*(.55+.45*cos(a*12.))*.5,0.);}'}));
    b.position.copy(wp[i]);b.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(wp[i],V(0,-1.5,0),V(0,1,0)));b.rotateY(PI);X.add(b);return{o,b}});
  /* the opening at the top and the teeth at the bottom */
  c.ocu=new T.Mesh(new T.CircleGeometry(3.4,48).rotateX(PI/2),new T.ShaderMaterial({uniforms:{uA:{value:1}},side:T.DoubleSide,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uA;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4((vec3(1.,.50,.15)*exp(-r*r*2.4)*1.1+vec3(1.,.30,.06)*.05)*uA,1.);}'}));c.ocu.position.y=DR[1]*1.10;X.add(c.ocu);const tt=new T.Mesh(G.tee,teeM);tt.frustumCulled=false;tt.scale.setScalar(11);tt.position.set(0,5.1,-7.4);X.add(tt);
  X.add(mesh(new T.CircleGeometry(9.5,96).rotateX(-PI/2).translate(0,-2.75,0),mat({clearcoat:.8,clearcoatRoughness:.05},{u:W,fd:'uniform float uDim;\n',fc:'vec2 p=vWP.xz-vec2(600.,0.);float r=length(p),a=atan(p.x,p.y),k=abs(fract(a/6.2831853*16.)-.5)*2.,o_=max(max(smoothstep(.05,.03,abs(r-2.2)),smoothstep(.05,.03,abs(r-5.4))),(1.-smoothstep(0.,.03,r-mix(5.2,2.3,pow(1.-k,.6))))*step(2.2,r)*step(.5,fract(a/6.2831853*16.)));',fr:`diffuseColor.rgb=mix(vec3(.005),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.12,.24,o_);`,fo:'gl_FragColor.rgb*=uDim;\n'})));
  c.xl=new T.PointLight('#ffb060',0,30,1.2);c.xl.position.set(0,3.4,0);X.add(c.xl);
}

/* ---------- where the loose things are ---------- */
const yawTo=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
/* the crown: comes down, floats, is thrown up, tumbles down the stairs and lands. World coordinates */
function crownAt(t,S){
  const at=S.at,o={p:V(0,8.0,.25),r:[-.07,0,0],s:1,v:t>=at(35,8)};
  if(t<at(37)){const k=E.in5(clamp((t-at(35,8))/(at(35,12)-at(35,8))));o.p.y+=15*(1-k);o.r[1]=(1-k)*4;return o}
  if(t<at(53)){const k=E.io(sm(at(37),at(38),t))*(1-E.io(sm(at(40),at(41),t)));o.p.y+=5.2*k+.25*k*Math.sin(t*.9);o.r=[-.07*(1-k)+.10*k*Math.sin(t*.7),k*.35*(t-at(37)),.08*k*Math.sin(t*.55)];return o}
  const B=[[66,8,null],[67,0,7],[67,4,16],[67,8,25],[67,12,34],[68,0,43],[68,4,51],[68,8,57]],up=V(0,20,3);
  if(t<at(66,8)){const k=E.out5(clamp((t-at(53))/1.6)),q=t-at(53);o.p.lerp(up,k).add(V(Math.sin(q*.5)*1.5*k,Math.sin(q*.8)*.8*k,0));o.r=[.5*k*Math.sin(q*.45),q*.7*k,.35*k*Math.sin(q*.6)];return o}
  const P=i=>B[i][2]==null?up.clone().add(V(Math.sin((at(66,8)-at(53))*.5)*1.5,Math.sin((at(66,8)-at(53))*.8)*.8,0)):V([0,.8,-1.1,.9,-.5,.6,.2,0][i],SY(B[i][2])+.35,SZ(B[i][2])-.3),T_=i=>at(B[i][0],B[i][1]);let i=0;while(i<6&&t>=T_(i+1))i++;
  const x=clamp((t-T_(i))/(T_(i+1)-T_(i))),h=[7,5.2,4.4,3.6,2.6,1.5,.6][i],u=i?x:x*x*.4+x*.6;o.p=P(i).lerp(P(i+1),x);o.p.y+=4*h*u*(1-u);const spin=[.6,2,3,4,5,5.6,6][i]+x*[1.4,1,1,1,.6,.4,0][i],l=t-T_(7);o.r=[spin*PI,.6*spin,.35*Math.sin(spin*2)];
  if(l>=0){o.p=P(7);const q=Math.exp(-l*3.2);o.r=[.34*q*Math.cos(l*17),3.6+l*.4*q,.34*q*Math.sin(l*17)];o.p.y+=.55*q}else if(i===6)o.r=[mix(6*PI,6*PI+.34,x),3.6*x+3.6*(1-x),0];
  return o}
/* pieces of the skull: burst, storm, planets, and back one group per snare */
const OUT=[],CORE=V(0,.30,0);
function piecesAt(t,S,c){
  const at=S.at,Pp=W.uPp.value,Pq=W.uPq.value,Cn=W.uCen.value,j=W.uJaw.value,cj=Math.cos(j),sj=Math.sin(j),qa=new T.Quaternion(),qb=new T.Quaternion(),ax=V();
  if(!OUT.length){const sn=[[65,0],[65,4],[65,7],[65,10],[65,12],[66,0],[66,4],[66,6]].map(h=>at(...h)+.012);for(let i=0;i<NP;i++){const o=V(...K.cen[i]).sub(CORE);o.y*=.85;const l=o.length();OUT.push({d:o.normalize(),l,h:hash(i*3.1),k:hash(i*7.7),ax:V(hash(i*1.3)-.5,hash(i*2.3)-.5,hash(i*4.1)-.5).normalize(),back:sn[Math.floor(i/NP*sn.length)],a:hash(i*5.3)*TAU})}}
  const on=t>=at(53)&&t<at(69);c.broken=0;
  for(let i=0;i<NP;i++){const c0=K.cen[i];if(i>=K.nc){const y=c0[1]+HX,z=c0[2]-HZ;Cn[i].set(c0[0],y*cj-z*sj-HX,y*sj+z*cj+HZ)}
    if(!on){Pp[i].set(0,0,0,1);Pq[i].set(0,0,0,1);continue}
    const o=OUT[i],q=S.wt(t)-S.wt(at(53)),b=E.out5(clamp(q/1.5)),of=o.d.clone().multiplyScalar((.42+.75*o.h)*b+.020*q);of.y+=.05*Math.sin(q*.7+o.a)*b;qa.setFromAxisAngle(o.ax,(.35+.5*o.k)*b+.10*q*(o.h-.3));
    const pl=E.io(sm(at(60,8),at(61,8),t));if(pl>0){const g=i%3,m=Math.floor(i/3),R=[1.30,2.05,2.85][g],an=(m+g*.33)/(g?13:14)*TAU+(t-at(61))*[.95,.66,.46][g],inc=[.16,-.13,.07][g],p=V(Math.cos(an)*R,Math.sin(an)*R*Math.sin(inc)+.07*Math.sin(t*1.1+o.a),Math.sin(an)*R*Math.cos(inc)).add(CORE);of.lerp(p.sub(Cn[i]),pl);qa.multiply(qb.setFromAxisAngle(o.ax,(t-at(61))*.5*pl))}
    const st=clamp((t-(o.back-.46))/.46),r=E.in5(st);of.multiplyScalar(1-r);qa.slerp(qb.identity(),r);if(st>=1){const l=t-o.back;of.add(o.d.clone().multiplyScalar(.030*Math.exp(-l*9)*Math.sin(l*50)))}
    Pp[i].set(of.x,of.y,of.z,1);Pq[i].copy(qa);c.broken=Math.max(c.broken,of.length())}
}
/* ---------- camera moves ---------- */
const OD=V(.279,-.0494,.959),EYE=V(3.22,-.04,9.3);
const moves={
  orbz(s,e,t,x,c){const mm=num(s.mm,e),a=num(s.a,e)*D2,d=num(s.k,e)*mm,l=l3(s.l,e);return{p:l.clone().add(V(Math.sin(a)*d,num(s.y,e),Math.cos(a)*d)),l,mm}},
  /* up the stairs, one step on every beat */
  climb(s,e,t,x,c){const N=(s.t1-s.t0)/c.S.beat,n=x*N,f=Math.floor(n),u=(f+mix(n-f,E.io(n-f),.6))/N,i=mix(s.i0,s.i1,u),a=num(s.pt,E.io(x))*D2,p=V(num(s.x||0,x),SY(i)+num(s.h||1.7,x)+.035*Math.sin(n*PI)**2,SZ(i)),b=s.back?-1:1;return{p,l:p.clone().add(V(0,Math.sin(a)*14,-Math.cos(a)*14*b)),f:s.f||16}},
  /* running, but the skull keeps its size: the lens gets shorter while we come closer */
  run(s,e,t,x,c){const u=Math.pow(x,1.45),mm=200*Math.pow(24/200,u),d=17.2*mm/24,i=(d-13)/.9,n=c.S.steps('kick',t,.16);return{p:V(.10*Math.sin(n*PI),SY(i)+1.9+.10*Math.abs(Math.sin(n*PI)),d),l:V(0,-1.6,0),mm}},
  /* from the stairs between the teeth into the dark */
  fly(s,e,t,x,c){const q=s.q||(s.q=new T.CatmullRomCurve3([[0,-24.4,49],[0,-14.4,26.5],[0,-8.75,14.2],[0,-8.62,9.7],[0,-7.6,5.2],[0,-6.6,1.2]].map(p=>V(...p)))),u=x<.75?.6*Math.pow(x/.75,1.55):mix(.6,1,(x-.75)/.25),p=q.getPoint(u),l=q.getPoint(Math.min(1,u+.04)).sub(p).normalize().lerp(V(0,.10,-1),.75).multiplyScalar(6).add(p);return{p,l,r:-52*E.io(clamp(x/.75))-70*clamp((x-.75)/.25),mm:mix(24,13,sm(0,.7,x)),f:mix(26,3.4,sm(.1,.72,x))}},
  /* pulled out of the burning eye, turning around in the air */
  exit(s,e,t,x,c){const C=V(2.05,.18,5.3),k=mix(x,E.out(x),.6),d=1.25*Math.pow(47/1.25,k),q=OD.clone().lerp(V(-.34,-.06,1),sm(.30,1,k)).normalize(),l=C.clone().lerp(V(0,1.6,0),sm(.35,.9,k)),p=l.clone().lerp(C,1-sm(.35,.9,k)).addScaledVector(q,d);return{p,l,mm:mix(17,30,E.io(x)),r:-165*(1-E.io(clamp(x/.92))),f:Math.max(.9,d-1.2)}},
  /* the last push: from far away into one ember */
  last(s,e,t,x,c){const k=clamp((t-s.t0)/(230.12-s.t0)),u=.10*k+.90*Math.pow(k,4.5),C=V(2.05,.18,5.3);return{p:V(0,-.4,62).lerp(C.clone().addScaledVector(OD,1.25),u),l:V(0,-.05,7).lerp(C,sm(.05,.8,u)),mm:mix(70,32,u),r:24*u,f:Math.max(.9,mix(56,.8,u))}},
  /* corkscrew up the inside of the dome */
  cork(s,e,t,x,c){const k=x*.6+E.io(x)*.4,a=.4+k*TAU*2.1,r=mix(4.4,.9,Math.pow(k,1.3)),y=mix(-1.6,7.6,k),b=a+.95,q=mix(5.4,.2,Math.pow(k,2.2));return{p:V(EX+Math.sin(a)*r,y,Math.cos(a)*r*1.1),l:V(EX+Math.sin(b)*q,y+mix(1.3,4.2,k),Math.cos(b)*q*1.1),r:mix(-24,20,x),f:6}},
  /* always looks at one piece, one horn or the crown, wherever it is */
  hold(s,e,t,x,c){const l=target(s.on,t,c),mm=num(s.mm,e),a=(num(s.a,e))*D2,h=num(s.el||0,e)*D2,d=s.w/36*mm;if(s.off)l.add(V(...s.off));return{p:l.clone().add(V(Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)).multiplyScalar(d)),l,mm}},
  /* down the stairs behind the falling crown */
  dive(s,e,t,x,c){const S=c.S,k=crownAt(t,S).p,u=clamp((t-S.at(67))/(S.at(68,8)-S.at(67))),i=mix(9,54,u),j=E.io(clamp(x*2.6)),b=V(0,SY(i)+4.6,SZ(i)-8.4),a=b.clone().add(V(9,11,-3)),l1=V(k.x*.5,mix(SY(i+3)+1.2,k.y,.45),k.z+1.5);return{p:a.lerp(b,j),l:k.clone().lerp(l1,j),mm:mix(27,19,j),r:mix(0,-9,j)*Math.cos(t*1.3),f:9}},
};
const pw=(i)=>{const p=W.uPp.value[i],q=W.uCen.value[i];return V(q.x+p.x,q.y+p.y,q.z+p.z).multiplyScalar(Q)};
function target(k,t,c){if(typeof k==='number'){piecesAt(t,c.S,c);return pw(k)}if(k==='crown')return crownAt(t,c.S).p.add(V(0,1.2,0));if(k==='horn'){const h=hornAt(t,c.S,1);return V(8.3,14.0,2.6).applyEuler(new T.Euler(...h.r)).add(h.p)}if(k==='land')return crownAt(c.S.at(68,12),c.S).p.add(V(0,.6,0));return V()}
function hornAt(t,S,s){const at=S.at,k=E.in5(clamp((t-at(35))/(at(35,4)-at(35)))),o={p:V(s*11*(1-k),6*(1-k),0),r:[0,0,-s*(1-k)*.9],v:t>=at(35)};if(t>=at(53)&&t<at(69)){const q=S.wt(Math.min(t,at(63)))-S.wt(at(53)),b=E.out5(clamp(q/1.6)),r=E.in5(clamp((t-(at(66,s>0?0:4)-.42))/.42)),m=b*(1-r);o.p=V(s*7.5*m,(5+.6*Math.sin(q*.6+s))*m,2*m);o.r=[.35*m*Math.sin(q*.4),s*.5*m,-s*(.45+.05*q)*m]}
  const f=at(70,s>0?0:8);if(t>f){const l=t-f;o.p.y-=4.9*l*l;o.p.x+=s*2.2*l;o.r=[.7*l,0,-s*1.1*l];o.v=l<3.4}return o}

/* ---------- shots ---------- */
const PAT='X... X..X ..X. X...';
const shots=S=>{const at=S.at,cut=(b0,b1,list)=>{const h=[];for(let b=b0;b<b1;b++)h.push(...S.pat(b,PAT));return list.map((s,i)=>({at:h[i],shake:.6,punch:.05,...s,x:s.x??(i%5===1||i%5===3?1:0)}))};
  const LN=[[-34,3,1],[42,-12,-1],[12,34,1],[-14,-26,-1]],MM=[35,50,72,100,140],line=LN.flatMap(([a,el,s])=>MM.map((mm,i)=>({m:'orbit',c:l3([[0,0,0],[s*2.6,0,5.0]],i/4).setY(0).toArray(),l:l3([[0,-.8,.5],[s*3.0,-.4,6.4]],Math.pow(i/4,.8)).toArray(),a:[a,a+2.5],d:46*Math.cos(el*D2),y:46*Math.sin(el*D2),mm,n:4,shake:.5,x:i%2})));
  return[
  /* 0:00 stairs land in the dark, one by one */
  {at:0,m:'climb',i0:124,i1:109,pt:[10,18],mm:[30,36],n:3.4},
  {at:[5],m:'dolly',p:[[-13.5,SY(72)+4.5,SZ(72)],[-13.5,SY(41)+4.5,SZ(41)]],l:[[1,SY(61),SZ(61)],[1,SY(30),SZ(30)]],mm:30,n:4},
  {at:[7],m:'dolly',p:[[0,SY(36)+12,SZ(36)+3],[0,SY(14)+33,SZ(14)+3]],l:[[0,SY(32),SZ(32)],[0,SY(6),SZ(6)]],mm:26,r:[-28,0],e:'io',n:4},
  /* 0:25.6 far above, light draws the edge of a cheekbone */
  {at:[9],m:'climb',i0:92,i1:55,pt:[20,30],mm:[34,46],n:4},
  /* 0:38.0 face to face with empty eyes, light from one side */
  {at:[13],m:'orbit',c:[0,0,0],l:[[0,-.9,1],[0,-.6,1]],a:[-46,24],d:[52,45],y:[-9,-2],mm:85,e:'io',n:4},
  /* 0:50.4 cracks; the lens gets longer and the skull seems to grow */
  {at:[17],m:'orbz',l:[[0,-1.2,4],[0,-1.6,7]],a:[10,0],y:[-4,-1],k:[.74,.42],mm:[24,135],e:'io',n:5},
  /* 0:59.7 the jaw opens a little on every hit */
  {at:[20],m:'dolly',p:[[0,-3.6,58],[0,-3.8,56]],l:[[0,-4.2,8],[0,-4.6,8]],mm:112,hit:['snare'],zs:.030,zmax:14,n:6,shake:.3},
  /* 1:02.8 drop 1: the eyes ignite, the lens snaps, in between the teeth */
  {at:[21],m:'dolly',p:[[0,-1.6,37],[0,-2.4,34]],l:[[0,-.4,8],[0,-2.0,8]],mm:[105,21],e:'out5',n:5,shake:1,punch:.05},
  {at:[21,7],m:'fly',n:5,shake:.7,punch:.04},
  {at:[22,8],m:'dolly',p:[[0,-7.4,3.4],[0,-7.2,2.6]],l:[[0,-8.0,12],[0,-7.8,12]],mm:[19,22],n:5,shake:.8},
  ...cut(23,25,[
    {m:'dolly',p:[[7.6,1.6,25],[7.2,1.4,24]],l:[3.1,-.2,7.4],mm:85,n:4},
    {m:'dolly',p:[[-9,-8.4,21],[-8.4,-8.2,20.4]],l:[-1.1,-7.0,9],mm:70,n:4},
    {m:'dolly',p:[[4.4,-11.6,22],[3.8,-11.0,20.6]],l:[0,-1.6,4],mm:18,r:10,n:7},
    {m:'dolly',p:[[25,2,13],[24.4,1.6,14.5]],l:[2,-1.2,4],mm:42,n:5},
    {m:'dolly',p:[[-8,24,20],[-7,23.4,20]],l:[0,1.4,2.5],mm:30,r:-7,n:6},
    {m:'dolly',p:[[0,-4.2,20.5],[0,-4.1,19.6]],l:[0,-2.6,8],mm:60,n:4},
    {m:'dolly',p:[[-27,7,-15],[-27.6,7,-13]],l:[0,.6,0],mm:38,n:6},
    {m:'dolly',p:[[15,-7.4,19],[14.3,-7.0,18.4]],l:[2.8,-5.2,6.8],mm:52,n:4},
    {m:'dolly',p:[[-8.6,6.2,21],[-8,6,20.4]],l:[-2.7,1.8,8],mm:70,n:4},
    {m:'dolly',p:[[0,-15,40],[0,-14.6,38]],l:[0,-1.4,0],mm:26,n:7}]),
  /* 1:15.2 step by step: four straight lines towards the bone */
  ...cut(25,29,line),
  /* 1:27.6 the dome */
  {at:[29],m:'cork',mm:16,n:5,shake:.5,punch:.04,set:'X'},
  /* 1:39.9 out through the eye */
  {at:[33],m:'dolly',p:[[EX-1.6,2.2,-3.2],[EX+3.35,4.3,5.2]],l:[[EX+3.6,4.4,6.0],[EX+4.6,4.9,7.6]],mm:[24,14],e:'in2',r:[0,-24],n:5,shake:.6,punch:.04,set:'X'},
  {at:[33,7],m:'exit',n:6,shake:.4,punch:.03},
  {at:[34,12],m:'orbit',c:[0,0,0],l:[[0,2.6,0],[0,3.0,0]],a:[-78,-26],d:[56,50],y:[-7,-4],mm:34,e:'out5',n:7,shake:1,punch:.05},
  {at:[35,4],m:'orbit',c:[0,0,0],l:[[0,6.5,0],[0,7,0]],a:[70,28],d:[46,42],y:[-9,-6],mm:28,e:'out5',n:7,shake:1,punch:.05},
  {at:[35,12],m:'orbit',c:[0,0,0],l:[[0,6.4,2],[0,6.0,2]],a:[-30,2],d:[44,41],y:[22,15],mm:38,e:'out5',n:7,shake:1,punch:.05},
  {at:[36,7],m:'dolly',p:[[0,-10,55],[0,-9,49]],l:[[0,4,0],[0,4.4,0]],mm:26,e:'out',n:8,shake:.8,punch:.05},
  /* 1:52.3 the crown floats in falling dust */
  {at:[37],m:'orbit',c:[0,0,0],l:[[0,12.0,.3],[0,12.8,.3]],a:[-44,36],d:[26,22],y:[22.5,18.0],mm:50,e:'io',n:3.4},
  /* 2:04.7 backward up the stairs while they fall */
  {at:[41],m:'climb',i0:58,i1:40,pt:[-36,-54],h:[2.4,7.5],back:1,mm:[28,22],r:[-7,7],n:5,f:12,fall:1},
  {at:[43],m:'dolly',p:[[-3,SY(63)-1.5,SZ(63)],[2,SY(47)+2,SZ(47)]],l:[[0,5,0],[0,0,0]],mm:[36,50],e:'io',n:6,fall:1},
  /* 2:17.1 portrait: gold creeps over the last black bone */
  {at:[45],m:'orbit',c:[0,0,2],l:[[.8,-1.0,6],[-.6,-1.2,6]],a:[40,-30],d:[66,62],y:[1.5,-4],mm:135,e:'io',n:4.5},
  /* 2:29.5 running up; the skull never comes closer */
  {at:[49],m:'run',n:7,shake:.3},
  {at:[52,12],m:'dolly',p:[[4.2,.6,30],[4.1,.6,29.4]],l:[3.0,-.1,8],mm:135,n:8,fo:1.2,dark:1},
  {at:[52,14],m:'dolly',p:[[-4.2,.6,24],[-4.1,.6,23.4]],l:[-3.0,-.1,8],mm:135,n:8,fo:1.2,dark:1},
  /* 2:41.9 drop 2: the skull breaks */
  {at:[53],m:'dolly',p:[[0,-3,43],[0,-1,33]],l:[[0,1.5,0],[0,2.6,0]],mm:[42,19],e:'out5',n:7,shake:1.6,punch:.06},
  {at:[53,12],m:'path',pts:[[0,-1,33],[7,3,20],[9,6,5],[1,9.5,-3],[-9,5,-7],[-12,0,6],[-4,-5,18],[9,-4,24]],l:[0,2.6,0],mm:[17,20],r:[0,360],re:'io',n:7,shake:.6,punch:.05,keep:0},
  /* 2:54.3 gold storm */
  ...cut(57,61,[
    {m:'hold',on:17,w:10,a:[-12,-3],el:3,mm:55,n:4},{m:'hold',on:39,w:10,a:[8,17],el:-5,mm:62,n:4},{m:'hold',on:'horn',w:15,a:[24,31],el:-6,mm:50,n:5,r:-8},{m:'hold',on:8,w:12,a:[-50,-43],el:6,mm:50,n:5},{m:'hold',on:'crown',w:17,a:[-20,-10],el:-14,mm:44,n:5},
    {m:'dolly',p:[[0,3,29],[0,3,26]],l:[0,3,0],mm:21,r:[20,12],n:7},{m:'hold',on:23,w:10,a:[6,15],el:0,mm:62,n:4},{m:'hold',on:26,w:13,a:[124,131],el:6,mm:46,n:5},{m:'hold',on:5,w:15,a:[156,163],el:4,mm:42,n:5,r:10},{m:'hold',on:'crown',w:12,a:[50,62],el:22,mm:60,n:5},
    {m:'orbit',c:[0,0,0],l:[0,2,0],a:[-124,-112],d:36,y:[-12,-10],mm:22,r:-12,n:7},{m:'hold',on:7,w:11,a:[-6,3],el:2,mm:60,n:4},{m:'hold',on:'horn',w:12,a:[60,68],el:10,mm:60,n:5},{m:'hold',on:31,w:13,a:[-24,-16],el:8,mm:46,n:5},{m:'hold',on:36,w:9,a:[-18,-9],el:-4,mm:66,n:4},
    {m:'hold',on:3,w:12,a:[9,17],el:5,mm:48,n:5},{m:'hold',on:'crown',w:18,a:[34,22],el:-34,mm:44,n:5},{m:'hold',on:2,w:13,a:[-153,-145],el:6,mm:48,n:5},{m:'hold',on:29,w:13,a:[-8,0],el:14,mm:46,n:5,r:-8},{m:'orbit',c:[0,0,0],l:[0,3,0],a:[0,8],d:[50,46],y:[4,6],mm:24,n:8}]),
  /* 3:06.7 the pieces circle the ember, the camera goes the other way */
  {at:[61],m:'orbit',c:[0,0,0],l:[[0,3,0],[0,3,0]],a:[0,-215],d:[42,36],y:[40,17],mm:[26,28],e:'lin',r:[-8,8],n:8,shake:.4,punch:.05},
  /* 3:19.0 every snare slams a part back into place */
  {at:[65],m:'orbit',c:[0,0,0],l:[0,.4,0],a:[-36,-24],d:[50,46],y:[-8,-6],mm:34,e:'out',n:8,shake:1,punch:.05},
  {at:[65,12],m:'orbit',c:[0,0,0],l:[0,0,1],a:[58,46],d:[44,41],y:[6,5],mm:34,e:'out',n:8,shake:1,punch:.05},
  {at:[66,4],m:'dolly',p:[[0,-5,46],[0,-4,41]],l:[[0,1,0],[0,3.4,0]],mm:30,e:'out',n:8,shake:1,punch:.05},
  /* ... and the crown falls: we dive after it */
  {at:[66,8],m:'hold',on:'crown',w:27,a:[-20,-6],el:-14,mm:34,n:7,shake:.6,punch:.04},
  {at:[67],m:'dive',n:7,shake:.8,punch:.04},
  {at:[68,8],m:'hold',on:'land',w:19,a:[-28,-14],el:9,mm:70,n:5,e:'out',shake:.2},
  /* 3:31.4 the gold falls off as dust; straight back */
  {at:[69],m:'dolly',p:[[0,-2.6,34],[0,-13,88]],l:[[0,-.4,4],[0,-2.6,0]],mm:50,e:'io',n:5},
  /* 3:45.5 darkness, two embers, one last push */
  {at:[73,8],m:'last',n:5,dark:2},
]};

/* ---------- every frame ---------- */
const lastHit=(S,k,t)=>{const a=S.ev[k].t;let i=S.n(k,t)-1;return i<0?-99:a[i]};
function update(t,c){
  const {S,L,scene,cam,U}=c,at=S.at,sh=c.shot,o=c.o,X=sh.set==='X',kick=U.uKick.value,sn=U.uSnare.value,voc=U.uVoc.value,bass=U.uBass.value,bar=S.bar,w=U.uW.value,Bt=(t-S.first)/bar+1;
  const d1=t>=at(21)&&t<at(37),d2=t>=at(53)&&t<at(69),drop=d1||d2,out=t>=at(69),end=t>=at(73,8);
  c.A.visible=!X;c.X.visible=X;c.K.visible=t>=at(9);
  /* jaw */
  let jaw=0;if(t>=at(20)&&t<at(21))jaw=17*(S.steps('snare',t,.10,E.out5)-S.n('snare',at(20)-.03))/14;else if(t>=at(21)&&t<at(23)){const k=E.in2(clamp((t-at(22,12)+.10)/.10)),l=t-at(22,12);jaw=mix(17,31,E.out5(clamp((t-at(21))/.4)))*(1-k)+(l>0?2.4*Math.exp(-l*9)*Math.abs(Math.sin(l*22)):0)}else if(t>=at(53)&&t<at(65))jaw=9;else if(t>=at(65)&&t<at(68))jaw=9*(1-sm(at(65),at(67),t));W.uJaw.value=jaw*D2;
  piecesAt(t,S,c);c.inn.visible=c.wal.visible=c.broken>.004;W.uBrk.value=c.broken>.004?1:0;
  /* gold: cracks, filigree, skin */
  const hb=Math.max(0,(t-at(17))/(bar/2)),cr=t<at(17)?0:t<at(20)?.045*(Math.floor(hb)+E.out5(clamp(fract(hb)*3))):t<at(21)?.27+.012*(S.steps('snare',t,.12)-S.n('snare',at(20)-.03)):t<at(37)?.44+.56*Math.min(1,(S.steps('snare',t,.16)-S.n('snare',at(21)-.03))/26):1,off=1-sm(at(69,4),at(72,8),t);
  W.uFa.value=at(53);W.uRe.value=at(65,12);W.uCo.value=t<at(70)?999:mix(112,-4,clamp((t-at(70))/(at(73)-at(70))));W.uCrack.value=cr*off;W.uGrow.value=(t<at(13)?0:t<at(17)?.16*(t-at(13))/(4*bar):t<at(21)?.16+.16*(t-at(17))/(4*bar):.32+.68*sm(at(21),at(29),t))*(1-sm(at(69),at(72),t));
  W.uGild.value=t<at(45)?0:t<at(49)?.84*sm(at(45),at(48,12),t):t<at(53)?.84:t<at(69)?.46:.46*(1-sm(at(69),at(71,8),t));
  /* embers */
  const ig=t>=at(21)?Math.exp(-(t-at(21))*1.6):0,q9=clamp((t-at(73,8))/(230.1-at(73,8)));let emb=t<at(21)?0:t<at(37)?.95+.55*kick+.25*bass+1.6*ig:t<at(41)?.45+.25*voc:t<at(45)?.8+.4*kick:t<at(49)?.40+.2*voc:t<at(52,12)?.8+.5*kick:t<at(53)?1.5:t<at(69)?1+.7*kick:1-sm(at(69),at(70,8),t);if(end)emb=(.24+1.25*Math.pow(q9,1.6))*sm(.0,.10,q9);if(sh.m==='exit')emb*=mix(.42,1,sm(0,.9,t-sh.t0));W.uEmb.value=emb;
  const brk=clamp(c.broken*2.2),core=d2?brk*(1.0+.5*kick):0;c.coal.forEach(m=>{m.visible=emb>.01&&brk<.5});c.gl.forEach(m=>{m.visible=emb>.01&&brk<.9;m.material.uniforms.uA.value=.20*emb*(1-brk);m.material.uniforms.uS.value=5.4});c.el.forEach(l=>l.intensity=17*emb*(1-brk));
  c.core.visible=c.coreG.visible=core>.01;c.core.scale.setScalar(.01+core);c.coreG.material.uniforms.uA.value=.75*core;c.cl.intensity=430*core;
  /* halo, horns, crown */
  const hk=E.in5(clamp((t-at(34,8))/(at(34,12)-at(34,8)))),hx=d2?E.out5(clamp((t-at(53))/1.8))*(1-E.in5(clamp((t-(at(66,6)-.5))/.5))):0,hf=t>at(69,8)?(t-at(69,8)):0;c.halo.visible=t>=at(34,8)&&hf<3.2;c.halo.position.set(0,.34-.35*hf*hf,-.42-2.6*(1-hk)+.0*hf);c.halo.scale.setScalar(1+.5*(1-hk));c.halo.rotation.set(-.25*hf*hf*.4,0,(1-hk)*1.8+(d2?hx*.10*(t-at(53)):0));W.uHx.value=hx;c.ring.scale.setScalar(1+hx*1.1);c.ring2.scale.setScalar(1+hx*.8);
  W.uHalo.value=(.06+.85*voc)*(drop?1:.8)*(out?1-sm(at(69),at(70),t):1);[1,-1].forEach((s,i)=>{const h=hornAt(t,S,s),g=c.horn[i];g.visible=h.v;g.position.copy(h.p).multiplyScalar(1/Q);g.rotation.set(...h.r)});
  const cw=crownAt(t,S);c.crown.visible=cw.v&&!(t>=at(69));c.crown.position.copy(cw.p).multiplyScalar(1/Q);c.crown.rotation.set(cw.r[0],cw.r[1],cw.r[2],'YXZ');
  /* stairs */
  const ft=W.uFT.value;if(sh.fall){if(!c.kf)c.kf=S.list('kick',at(41),at(45));for(let i=0;i<24;i++)ft[i]=c.kf[i]??1e5;W.uFE.value=70}else W.uFE.value=9999;const lk=lastHit(S,'kick',t);W.uWv.value=126-(t-lk)*95;W.uWk.value=t>at(20)&&!out?(sh.fall?1.1:.55)*Math.exp(-(t-lk)*1.2):0;
  /* dust and smoke */
  const du=c.du,H=c.R.domElement.height,storm=sm(at(56,12),at(57,4),t)*(1-sm(at(61),at(63),t));du.uC.value.copy(cam.position);du.uB.value=X?16:storm>0||d2?46:34;du.uPx.value=H*.5/Math.tan(cam.fov*PI/360)*(X?.55:1.25);du.uO.value.set(-9*Math.max(0,Math.min(t,at(61))-at(57)),-.55*w-(out?1.6*(t-at(69)):0),4*Math.max(0,Math.min(t,at(61))-at(57)));du.uSw.value=0;
  du.uN.value=t<at(9)?.10:t<at(21)?.14:t<at(37)?.35:t<at(41)?.65:t<at(53)?.22:t<at(69)?.35+.65*storm:.85*(1-sm(at(71),at(73),t));du.uA.value=(t<at(37)?.55:t<at(41)?.9:.7)+1.0*storm+(drop?.5*kick:0)+(out?.8:0);if(sh.dark)du.uA.value=0;
  W.uSd.value=Math.min(1,55/o.mm);c.smoke.visible=o.mm<94;c.sm.uA.value=sh.dark?0:(.035+.05*bass)*clamp((95-o.mm)/50)*(out?1-sm(at(70),at(73),t):1);
  /* light */
  let env=.28,be=.6,ke=1.2,az=-43,kh=.8,rim=.4,fog=.0085;if(t<at(9)){env=.34;ke=.5;rim=0}else if(t<at(13)){const k=sm(at(9),at(11),t);env=.30;be=.10+.12*k;ke=0;rim=2.4*k}else if(t<at(17)){env=.24;be=.60;ke=4.6;az=-80;kh=.40;rim=.5}else if(t<at(21)){const k=(t-at(17))/(4*bar);env=.26+.1*k;be=.6+.3*k;ke=2.6;az=mix(-80,-46,k);kh=.55}else if(d1){env=.52+.12*kick;be=1.05+.2*kick;ke=2.3+.7*kick;rim=.8}else if(t<at(41)){env=.36;be=.7;ke=1.5;rim=.6;kh=1.1}else if(t<at(45)){env=.40;be=.4;ke=.9;rim=.2}else if(t<at(49)){env=.34;be=.7;ke=2.0;az=-72;kh=.45;rim=.35}else if(t<at(53)){env=.40+.10*kick;be=.8;ke=1.7;rim=.5}else if(d2){env=.50+.12*kick;be=.95;ke=1.7+.5*kick;rim=.9}else{const f=1-sm(at(70),at(72,8),t),g=sm(at(70),at(72),t)*(1-sm(at(72,8),at(73,4),t));env=.02+.28*f;be=.04+.61*f;ke=.03+1.57*f;az=-70;rim=.35*f+1.5*g}
  if(sh.dark){env=.004;be=.012;ke=0;rim=0;if(sh.dark>1)c.el.forEach(l=>l.intensity*=.45)}if(X){env=.30+.08*kick;be=.7;ke=0;rim=0;fog=.012}
  scene.environmentIntensity=env;scene.environmentRotation.set(0,t*.05+Math.atan2(cam.position.x-o.l.x,cam.position.z-o.l.z),0);for(const m of c.bm)m.envMapIntensity=m.envMap===c.envC?Math.max(.4,be)*(t<at(9)?3.4:2.6)*(sh.dark?.02:1):be,m.envMapRotation.copy(scene.environmentRotation);scene.fog.density=fog;
  const f=o.l.clone(),onS=sh.m==='climb'||t<at(9)||sh.fall||sh.on==='land'||sh.m==='dive'&&t>at(67),R_=onS?15:19;if(!onS)f.set(0,1,0);else f.copy(cam.position).add(o.l.clone().sub(cam.position).normalize().multiplyScalar(11));const vd=cam.position.clone().sub(f).setY(0).normalize(),kd=vd.clone().applyAxisAngle(V(0,1,0),az*D2);c.key.target.position.copy(f);c.key.position.copy(f).addScaledVector(kd,30).add(V(0,30*kh,0));c.key.intensity=ke;const k=c.key.shadow.camera;if(k.right!==R_){k.left=k.bottom=-R_;k.right=k.top=R_;k.near=1;k.far=90;k.updateProjectionMatrix()}
  c.rim.target.position.set(0,1,0);c.rim.position.copy(t<at(13)?V(-26,16,-20):vd.clone().applyAxisAngle(V(0,1,0),2.5).multiplyScalar(30).add(V(0,14,0)));c.rim.intensity=rim*2.2;
  c.flA.value=sh.dark?0:(drop?.8:1)*(out?1-sm(at(70),at(73),t):1);
  /* dome */
  c.wl.forEach((q,i)=>{const p=.8+.5*kick+.3*voc;q.o.material.uniforms.uA.value=p*.75;q.b.material.uniforms.uA.value=.35*p});c.ocu.material.uniforms.uA.value=.9+.5*sn;c.xl.intensity=X?9+7*kick:0;
  /* picture */
  L.shutter=X?.010:.016;L.mmPer=X?170:sh.on==='land'?260:onS?240:200;L.aoR=X?.9:onS?.8:1.6;L.aoFar=200;L.expo=1.12;L.sat=1.05;L.bloom=.085+.03*(drop?kick:0);L.streak=.05+.05*(drop?sn:0);L.ca=drop?.35:.2;
  if(t>=at(21)&&t<at(21)+.8)L.expo*=1+.9*Math.exp(-(t-at(21))*6)*(c.calm?.3:1);if(t>=at(53)&&t<at(53)+.8)L.expo*=1+1.1*Math.exp(-(t-at(53))*6)*(c.calm?.3:1);
  L.fade=sm(0,2.4,t)*(t>230.12?0:1);
}
const FZ=[[22,3.05],[26,3.1],[54,3.1],[58,3.1]];
/* the lyrics: fill: how much of the screen's width the text takes (wide screen, phone); rows of every line, [number of words, width of the row]; tall: for phones held upright; cuts: words are gone at once */
const LY={fill:[.416,.546],cuts:[110.593,161.883],sheen:[.64,.53,.47],shade:.84,calm:3.6,
  rows:{'Did I walk too far to turn around? (round)':[[5,1],[3,1],[1,.42]],'Did I walk too far to turn around?':[[5,1],[3,1]],'too far to turn around, round':[[2,.5],[3,1],[1,.5]],'too far to turn around':[[2,.5],[3,1]],
    'Step by step by step by step by':[[4,1],[4,1]],'In a circle through the wretched':[[3,.72],[2,.78],[1,.6]],'all because they assumed this,':[[3,1],[2,.9]],'even mattered, trapped beneath':[[2,1],[2,1]]},
  tall:{'Did I walk too far to turn around? (round)':[[3,.9],[2,.72],[2,.72],[1,.84],[1,.62]],'Did I walk too far to turn around?':[[3,.9],[2,.72],[2,.72],[1,.84]],'too far to turn around, round':[[2,.72],[2,.72],[1,.84],[1,.6]],'too far to turn around':[[2,.72],[2,.72],[1,.8]],
    'Step by step by step by step by':[[2,.76],[2,.75],[2,.75],[2,.75]],'In a circle through the wretched':[[3,.95],[2,1],[1,.88]],'all because they assumed this,':[[2,1],[2,1],[1,.42]],'even mattered, trapped beneath':[[1,.46],[1,.94],[1,.74],[1,.82]]}};
/* a held last word stays while it is sung, as long as the next line still gets .8 seconds. The big moments stay free: the words have burned away when the next scene starts (bars 33, 65 and the landing of the crown) */
const free=(S,R)=>{R.forEach((r,i)=>{const n=R[i+1];if(!n||n.in>r.out+r.dOut)return;const x=Math.min(r.L[r.L.length-1][1],n.L[0][0]-.8-.55*r.dOut);if(x>r.out){r.out=x;n.in=x+.55*r.dOut;n.dIn=Math.min(.6,.75*(n.L[0][0]-n.in))}});
  for(const x of[S.at(33),S.at(65),S.at(68,8)]){const r=R.findLast(r=>r.L[0][0]<x),z=r.L[r.L.length-1];r.out=z[1]+(z[2]||0);r.dOut=x-.01-r.out}};
const build0=build,build1=c=>{build0(c);c.bm=[];c.scene.traverse(m=>{if(m.material&&(m.material.envMap===c.envB||m.material.envMap===c.envC)&&!c.bm.includes(m.material))c.bm.push(m.material)});c.ly=LYRICS.make(c,LY);free(c.S,c.ly.runs)};
VJ.run({song:'Step by Step',title:'Gilded Skull',still:110.2,look:{mmPer:200,aoR:1.4},freeze:S=>FZ.map(([b,s])=>[S.at(b,s),S.at(b,4)]),build:build1,update:(t,c)=>{update(t,c);c.ly.update(t)},over:(t,c,g)=>c.gate?null:c.ly.draw(g),shots,moves});
})();
