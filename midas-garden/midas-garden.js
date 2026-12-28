/* Midas Garden: The First Wish. You get your wish; everything you touch turns to gold. */
'use strict';
(()=>{
const {T,V,PI,TAU,clamp,mix,sm,hash,rng,E,num,l3,mat,mesh,M4,envMap}=VJ,{Geo,scroll,mirror,palmette,bigLeaf,ornTex,GROW}=ORN;
const RED=new T.Color('#b3122e'),v3=c=>`vec3(${c})`,GOLD='vec3(.95,.60,.20)',BRONZE='vec3(.30,.15,.045)';
/* the wish: uWc/uWr = centre and radius of the golden wave, uCreep = how far gold has crawled along the path before the drop, uFront = glow of the edge */
const W={uWc:{value:V()},uWr:{value:-99},uCreep:{value:99},uFront:{value:0},uOpen:{value:.4},uK0:{value:9},uK1:{value:9},uFlake:{value:0},uCam:{value:V()},uRed:{value:1},uLine:{value:50},uNear:{value:1}};
const FN=`uniform vec3 uWc;uniform float uWr,uCreep,uFront,uK0,uK1;
float wave(vec3 p){return uWr-distance(p,uWc)+(fbm(p*.55)-.5)*3.2;}
float ring(vec3 p){float d=distance(p,uWc),a=d-uK0*15.,b=d-uK1*15.;return (exp(-a*a*5.)*exp(-uK0*1.6)+exp(-b*b*5.)*exp(-uK1*1.6))*(.25+1.5*vn(p*5.));}
float edge(float w){return exp(-w*w*16.)*uFront*.8;}
const vec3 HOT=vec3(1.,.30,.045);\n`;
const D={};                                     // times
const FLOWER=[0,2.9,0],TILT=.8,TOW=200,LACE=-200; // tower and lace tunnel stand far away from the garden

const PETAL=`attribute vec4 iP;uniform float uOpen;varying vec2 vQ;varying vec4 vP;
vec3 petal(vec2 q){float k=iP.x,s=iP.z,op=clamp((iP.w>900.?.20+k*.16:uOpen)*1.35-(1.-k)*.42,0.,1.),v=q.y*(1.-.2*pow(abs(q.x),3.)),L=mix(.62,1.75,pow(k,.85))*(1.+.16*(s-.5));
 float a0=mix(.03,mix(.2,.72,k),op),b=mix(-.62+.3*k,mix(-.28,1.2,k),op);b=abs(b)<.02?.02:b;
 float r=.04+.17*k+L*(cos(a0)-cos(a0+b*v))/b,y=L*(sin(a0+b*v)-sin(a0))/b,c=smoothstep(.62,1.,v);r+=c*c*.24*L*op*(.25+k);y-=c*c*.12*L*op*(.2+k);
 float w=L*mix(.60,.70,k)*pow(clamp(1.-pow(1.-v,2.3),0.,1.),.72)*(1.-.10*c+.05*sin(s*50.)),cu=mix(2.1,.8,k*op)/L,be=q.x*w*cu;
 float ru=(sin(q.x*4.6+s*40.)*.055+sin(q.x*10.+s*70.)*.02+sin(q.x*21.+s*90.)*.007)*v*v*L*mix(.35,1.,k);
 vec3 p=vec3(sin(be)/cu,y+ru*.4,r-(1.-cos(be))/cu+ru);float ca=cos(iP.y),sa=sin(iP.y);return vec3(p.x*ca+p.z*sa,p.y,p.z*ca-p.x*sa);}\n`;

/* the same petal shape in JavaScript, to aim the camera: petal i, across u (-1..1), along v (0..1) -> world position */
function petalAt(i,u,v0,open){const k=i/45,s=hash(i+5),op=clamp(open*1.35-(1-k)*.42),v=v0*(1-.2*Math.abs(u)**3),L=mix(.62,1.75,k**.85)*(1+.16*(s-.5)),a0=mix(.03,mix(.2,.72,k),op);let b=mix(-.62+.3*k,mix(-.28,1.2,k),op);if(Math.abs(b)<.02)b=.02;
  const c=sm(.62,1,v);let r=.04+.17*k+L*(Math.cos(a0)-Math.cos(a0+b*v))/b+c*c*.24*L*op*(.25+k),y=L*(Math.sin(a0+b*v)-Math.sin(a0))/b-c*c*.12*L*op*(.2+k);const w=L*mix(.6,.7,k)*clamp(1-(1-v)**2.3)**.72*(1-.1*c+.05*Math.sin(s*50)),cu=mix(2.1,.8,k*op)/L,be=u*w*cu,x=Math.sin(be)/cu;r-=(1-Math.cos(be))/cu;const an=i*2.39996+.4;
  return V(x*Math.cos(an)+r*Math.sin(an),y,r*Math.cos(an)-x*Math.sin(an)).applyAxisAngle(V(1,0,0),TILT).add(V(...FLOWER))}
const AIM={};
function petalFace(i,u,v,o){const n=petalAt(i,u+.05,v,o).sub(petalAt(i,u-.05,v,o)).cross(petalAt(i,u,v+.04,o).sub(petalAt(i,u,v-.04,o))).normalize(),out=petalAt(i,u,v,o).sub(V(0,2.75,-.1));return n.dot(V(0,.8,.7))<0?n.negate():n}
function build(c){
  const {scene,R,S}=c;scene.fog=new T.FogExp2(0x030202,.034);
  D.drop=S.at(25);D.stop=S.at(24);D.out=S.at(41);
  c.envA=envMap(R,[[-70,30,1.1,9,'#fff0d8',9],[-48,20,.35,11,'#fff4e4',9],[60,25,.8,11,'#fff6e8',11],[84,10,.3,9,'#ffe2b8',8],[175,55,9,.8,'#ffdcae',8],[20,-28,7,.4,'#ffb880',3],[120,5,.4,8,'#ffe9cf',8],[-140,15,.5,9,'#ffd9a4',8]],260,5);
  scene.environment=c.envA;
  const orn=ornTex(R,{size:2048,q:1}),r=rng(11),mel=S.ev.melody.t,note=t=>mel[clamp(S.find(mel,t)+1,0,mel.length-1)];
  const sA=c.sA=new T.Group(),sC=c.sC=new T.Group(),sD=c.sD=new T.Group();scene.add(sA,sC,sD);

  /* gold that grows: scrolls */
  const goldFr=`float wv=smoothstep(-.2,.6,wave(vWP)),n_=vn(vWP*4.);diffuseColor.rgb=mix(${BRONZE},${GOLD},wv);roughnessFactor=mix(.46,mix(.17,.36,n_),wv);metalnessFactor=1.;`,
    goldFe=`float w_=wave(vWP);totalEmissiveRadiance+=HOT*(7.*(1.-vG)*step(.002,vG)+3.*edge(w_)+.8*ring(vWP)*wv)*mix(.05,1.,smoothstep(3.,14.,length(vViewPosition)));`;
  const gold=mat({metalness:1,side:T.DoubleSide},{u:W,vd:GROW.vd,vp:GROW.vp,fd:FN+GROW.fd,fr:goldFr,fn:'normal=bumpN(normal,vn(vOP*24.)*.0028+vn(vOP*70.)*.0006);',fe:goldFe});
  const poli=mat({metalness:1,side:T.DoubleSide},{u:W,fd:FN,fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.10,.26,vn(vWP*6.));`,fe:'totalEmissiveRadiance+=HOT*.5*ring(vWP);'});

  /* arches: tall croziers lean together over the path */
  const tall=[scroll({q:1,lead:3.4,r0:.72,turns:1.42,leaves:13,kids:[[.10,.62,.9],[.24,.5,.85],[.44,.36,.8]]})],tallM=mirror(tall[0]),sc=scroll({q:1}),scM=mirror(sc),pal=palmette({q:1,n:9,spread:1.5});
  const L={a:[],b:[],c:[],d:[],p:[]},I={a:[],b:[],c:[],d:[],p:[]};
  const put=(k,m,t,d=1.6)=>{L[k].push(m);I[k].push(t,d,0,r())};
  function arch(z,k,t0,dt,yaw=0,cx=0){const P=(x,y,zz,rz,s,ry=0)=>new T.Matrix4().makeRotationY(yaw).multiply(M4([cx+x*k,y*k,z+zz*k],[0,ry,rz,'YZX'],s*k)),n=i=>note(t0+i*dt);
    put('a',P(2.05,-.1,0,-.10,1),n(0),2.4);put('b',P(-2.05,-.1,0,.10,1),n(1),2.4);
    put('d',P(2.2,.0,.12,-.5,.95),n(2));put('c',P(-2.2,.0,.12,.5,.95),n(3));
    put('d',P(2.35,1.7,-.1,-.95,.62),n(4));put('c',P(-2.35,1.7,-.1,.95,.62),n(5));
    put('c',P(1.95,.1,-.15,-.05,.55),n(6));put('d',P(-1.95,.1,-.15,.05,.55),n(7));
    put('p',P(0,3.72,0,PI,.75),n(8));put('p',P(0,4.0,0,0,1.05),n(9))}
  const zs=[9.6,13.6,17.6,21.6,25.6,29.6,33.6,37.6,41.6];zs.forEach((z,i)=>arch(z,1.05,Math.max(0,(46-z)/1.5-11.5),.42));
  {const S0=ORN.spiral({lead:3.4,r0:.72,turns:1.42,n:84}).pop();zs.forEach((z,i)=>{const k=1.05;AIM['v'+i]=V(S0.x,S0.y,S0.z).applyAxisAngle(V(0,0,1),-.10).add(V(2.05,-.1,0)).multiplyScalar(k).add(V(0,0,z));AIM['w'+i]=AIM['v'+i].clone().setX(-AIM['v'+i].x);AIM['k'+i]=V(0,3.9*k,z)})}
  [[-4,1.15],[-7.2,1.5],[-11,1.95],[-15.5,2.5]].forEach(([z,k],i)=>arch(z,k,S.at(17,0)+i*S.bar*.92,.16));
  const nA=L.a.length;
  c.arch=['a','b','c','d','p'].map(k=>{const o=mesh({a:tall[0],b:tallM,c:sc,d:scM,p:pal}[k],gold,L[k],{iA:[4,I[k]]});sA.add(o);return o});
  /* three more arms of arches: the cross in the big pattern (block 4 and outro) */
  c.arms=new T.Group();for(let j=1;j<4;j++)for(const o of c.arch.slice(0,2)){const q=o.clone();q.rotation.y=j*PI/2;q.customDepthMaterial=o.customDepthMaterial;c.arms.add(q)}sA.add(c.arms);
  /* rosette on the ground around the flower */
  {const a=[],b=[],ia=[],ib=[];for(const[n,rad,s,t0,dt]of[[10,1.5,.62,S.at(9),.9],[16,4.4,1.25,D.drop+.4,.012],[24,8.6,1.75,D.drop+.9,.02],[32,14.6,2.5,D.drop+1.5,.02],[40,23.5,3.6,D.drop+2.2,.02]])for(let i=0;i<n;i++){const an=(i+.5)/n*TAU,m=new T.Matrix4().makeRotationY(an).multiply(M4([0,.02,rad],[PI/2-.12,0,0],s)),t=t0<D.drop?note(t0+i*dt):t0+i*dt*.3;if(rad>4&&Math.abs(((an/(PI/2)+.5)%1)-.5)<.035)continue;(i%2?a:b).push(m);(i%2?ia:ib).push(t,1.5,0,r())}
    c.ros=[mesh(sc,gold,a,{iA:[4,ia]}),mesh(scM,gold,b,{iA:[4,ib]})];sA.add(...c.ros)}

  /* the garden: black lacquer, gold only where the wish has touched it */
  const lac={u:W,fd:FN+'float creep(vec3 p){return smoothstep(0.,1.4,p.z-uCreep+(vn(p*1.3)-.5)*3.-max(0.,p.y-2.)*.55);}\n',
    fr:`float w_=wave(vWP),wv=smoothstep(-.1,.5,w_),cr=creep(vWP)*step(uWr,0.),gm=max(wv,ve*cr);diffuseColor.rgb=mix(vec3(.0045,.005,.006),mix(${BRONZE}*1.5,${GOLD},wv),gm);metalnessFactor=gm;roughnessFactor=mix(.2,mix(.2,.38,vn(vWP*3.)),gm);`,
    fe:'totalEmissiveRadiance+=HOT*(3.2*edge(w_)+.7*ring(vWP)*wv+ve*1.6*exp(-pow((vWP.z-uCreep-1.)*.8,2.))*step(uWr,0.));'};
  const leafM=mat({side:T.DoubleSide,clearcoat:.4,clearcoatRoughness:.22,specularIntensity:.5},{...lac,vd:'varying vec2 vQ;',vp:'vQ=uv;transformed.z+=sin(uW*.7+instanceMatrix[3].x+instanceMatrix[3].z)*.02*uv.y*uv.y;',fd:lac.fd+'varying vec2 vQ;',
    fc:'float q_=abs(vQ.x*2.-1.),sv=abs(fract(9.*(vQ.y-.16*q_))-.5)*2.,ve=max(max(smoothstep(.07,.03,q_),smoothstep(.90,.95,q_)),smoothstep(.90,.96,sv)*smoothstep(1.,.2,q_));'});
  const stemM=mat({clearcoat:.25,clearcoatRoughness:.35,specularIntensity:.35},{...lac,fc:'float ve=smoothstep(.62,.72,vn(vec3(vOP.xz*90.,vOP.y*16.)));'});
  const sg=new Geo(),sp=[];for(let i=0;i<=40;i++){const y=i/40;sp.push([Math.sin(y*5)*.03,y,Math.cos(y*4)*.03])}sg.tube(sp,v=>.028*(1-v*.55)*(1+.5*Math.exp(-v*30)),12,{prof:a=>1+.07*Math.cos(a*5)});
  for(let i=0;i<22;i++){const y=.02+i/22*.9,p=sp[Math.round(y*40)],a=i*2.4,r0=.026*(1-y*.5),dx=Math.cos(a),dz=Math.sin(a),l=.035+.02*hash(i),q=[];for(let j=0;j<=5;j++){const v=j/5;q.push([p[0]+dx*(r0*.7+l*v),p[1]-l*.55*v*v,p[2]+dz*(r0*.7+l*v)])}sg.tube(q,v=>.011*Math.pow(1-v,.8)+.0002,6)}
  const stemG=sg.build(),sm_=[],lm=[];
  for(let i=0;i<46;i++){const sd=i%2?1:-1,z=-22+i*1.55+r()*1.2,x=sd*(4.3+r()*r()*11),h=15+r()*16;if(z>-10&&z<9.5&&Math.abs(x)<9.6)continue;sm_.push(M4([x,-.3,z],[r()*.16-.08,r()*TAU,r()*.16-.08],h));
    for(let j=0;j<3;j++){const y=2.5+j*4.2+r()*3,s=3.4+r()*4.6;if(z>-10&&z<9.5&&s>4.4&&y<9)continue;lm.push(M4([x,y,z],[.75+r()*.7,(sd>0?-PI/2:PI/2)+(r()-.5)*2.2,0],[s*1.1,s,s]))}}
  for(let i=0;i<20;i++){const sd=i%2?1:-1,z=11.4+i*1.75;lm.push(M4([sd*(3.5+r()*.9),-.1,z],[.02+r()*.22,sd>0?-PI/2+(r()-.5)*.8:PI/2+(r()-.5)*.8,0],[2.8+r(),3.0+r()*1.3,1.8+r()*.9]))} // low leaves lean over the path
  const bl=bigLeaf();sA.add(mesh(stemG,stemM,sm_),mesh(bl,leafM,lm));

  /* ground: wet black lacquer that mirrors the garden, with an inlaid ornament */
  const gm=mat({specularIntensity:.05,envMap:c.envA,envMapIntensity:.22},{u:{...W,tM:c.mir.tM,mM:c.mir.mM,tO:{value:orn}},fd:FN+`uniform sampler2D tM,tO;uniform mat4 mM;uniform float uLine;`,
    fc:`vec2 p=vWP.xz;float rr=length(p),x0=sin(p.y*.42)*.34*smoothstep(2.,8.,p.y),dx=abs(p.x-x0),ln=smoothstep(.055,.03,dx)*step(1.2,p.y);
     vec4 o1=texture2D(tO,vec2(atan(p.x,p.y)/6.2831853*10.,log(max(rr,.2))*1.5915+.12)),o2=texture2D(tO,vec2(p.x-x0,p.y)*.42+vec2(.5,0.));
     float fr_=smoothstep(0.,.7,p.y-uLine),near_=smoothstep(1.3,.5,dx+(1.-smoothstep(0.,6.,p.y-uLine))*1.1)*step(1.4,p.y),w_=wave(vWP),wv=smoothstep(-.1,.5,w_);
     float pre=max(ln,o2.r*near_)*fr_*step(uWr,0.),om=max(pre,o1.r*wv),he=max(o2.g*pre,o1.g*wv);`,
    fr:`diffuseColor.rgb=mix(vec3(.004,.0042,.005),mix(${BRONZE}*1.6,${GOLD}*.8,wv),om);metalnessFactor=om;roughnessFactor=mix(.24,.34,om);`,fn:'normal=bumpN(normal,he*.03+vn(vWP*2.2)*.012*(1.-om));',
    fe:`vec4 mc=mM*vec4(vWP,1.);vec2 dn=(vec2(vn(vWP*3.),vn(vWP*3.+9.))-.5)*.02;float fz=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.5);
     if(tMok>0.)totalEmissiveRadiance+=textureLod(tM,mc.xy/mc.w+dn,1.2).rgb*(.07+.8*fz)*(1.-om*.8);
     totalEmissiveRadiance+=HOT*((ln*(.16+.5*pow(.5+.5*sin(p.y*2.2+uT*5.),6.)*(.4+uMel))+o2.r*near_*.03)*fr_*step(uWr,0.)+2.6*edge(w_)+.6*ring(vWP)*om*wv+(ln+o2.r*near_)*2.4*exp(-pow((p.y-uLine-.4)*1.1,2.))*step(uWr,0.));`.replace('if(tMok>0.)','')});
  const fl=new T.Mesh(new T.PlaneGeometry(150,150),gm);fl.rotation.x=-PI/2;fl.receiveShadow=true;sA.add(fl);c.floor=fl;

  /* the flower */
  const hits=[...new Set([...S.list('kick',S.at(21),D.stop+.3),...S.list('snare',S.at(21),D.stop+.3)].sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>.08))],N=46,GA=2.39996,ip=[],order=[...Array(N).keys()].sort((a,b)=>hash(a*3.1)-hash(b*3.1));
  const last=c.last=34,cutT=[21,22,23].flatMap(b=>[0,7,10].map(x=>S.at(b,x))),front=[...Array(N).keys()].filter(i=>i!==last&&i>13&&Math.cos(i*GA+.4)>.05).sort((a,b)=>hash(a*7.7)-hash(b*7.7)).slice(0,9),rest=order.filter(i=>i!==last&&!front.includes(i)),gt=[];
  FRONT=front;CUT=cutT;gt[last]=D.drop-.01;front.forEach((i,j)=>gt[i]=cutT[j]+.10);const hr=hits.filter(h=>!cutT.some(x=>Math.abs(x-h)<.05));rest.forEach((i,j)=>gt[i]=hr[Math.floor(j/rest.length*hr.length)]);
  for(let i=0;i<N;i++)ip.push(i/(N-1),i*GA+.4,hash(i+5),gt[i]);
  const pg=new Geo().grid(22,30,(u,v)=>[u*2-1,v,0]).build();
  const PF=`uniform float uRed;varying vec2 vQ;varying vec4 vP;`,petM=c.petM=mat({side:T.DoubleSide,sheen:.10,sheenRoughness:.5,sheenColor:new T.Color('#c01020')},{u:W,vd:PETAL,
    vn:'{vec2 q=position.xy;vec3 a=petal(q+vec2(.012,0.))-petal(q-vec2(.012,0.)),b=petal(q+vec2(0.,.012))-petal(q-vec2(0.,.012));objectNormal=normalize(cross(a,b)+vec3(0.,1e-6,0.));}',vp:'transformed=petal(position.xy);vQ=position.xy;vP=iP;',fd:FN+PF,
    fc:`float g_=(uT-vP.w)/.3,gm=smoothstep(0.,.14,g_*1.25-vQ.y+(vn(vec3(vQ*6.,vP.z*9.))-.5)*.25),ve_=sin((vQ.x*(1.4-.5*vQ.y))*74.+sin(vQ.y*9.+vP.z*20.)*1.4)*smoothstep(1.02,.55,vQ.y);
      diffuseColor.rgb=mix(mix(vec3(.10,.0008,.003),vec3(.30,.004,.011),smoothstep(.1,1.,vQ.y)),${GOLD},gm);`,
    fr:'metalnessFactor=gm;roughnessFactor=mix(.52,mix(.16,.3,vn(vWP*5.)),gm);',fn:'normal=bumpN(normal,ve_*mix(.0004,.0007,gm)+(vn(vWP*7.)*.005+vn(vWP*26.)*.0028)*gm+vn(vWP*70.)*.0004);',
    fe:'float ins=exp(-vQ.y*1.9);totalEmissiveRadiance+=vec3(.42,.006,.014)*(1.-gm)*uRed*(.04+.55*ins*(.35+uVoc))+HOT*(9.*gm*(1.-gm)*step(0.,g_)+.22*ring(vWP)*gm);'});
  const flower=(k,parent)=>{const g=new T.Group();g.position.set(...FLOWER);g.rotation.x=TILT;parent.add(g);return g};
  const F=c.flower=flower(1,sA);c.pet=mesh(pg,petM,[...Array(N)].map(()=>new T.Matrix4()),{iP:[4,ip]});c.pet.frustumCulled=false;F.add(c.pet);
  /* stamens, core, sepals, stem */
  const st=new Geo();{const q=[];for(let i=0;i<=10;i++){const v=i/10;q.push([0,v*.5,.12*v*v])}st.tube(q,v=>.006,6);st.ball([0,.51,.125],.026,10,1,1.7)}
  const stm=[];for(let i=0;i<70;i++){const k=Math.sqrt(i/70);stm.push(new T.Matrix4().makeRotationY(i*GA).multiply(M4([0,.12,.02+k*.10],[k*.8,0,0],.42+.2*hash(i))))}F.add(mesh(st.build(),poli,stm));
  const co=new Geo();co.ball([0,.12,0],.12,20,0,1);for(let i=0;i<90;i++){const y=1-i/90,q=Math.sqrt(1-y*y);co.ball([Math.cos(i*GA)*q*.13,.12+y*.13,Math.sin(i*GA)*q*.13],.017,6)}F.add(mesh(co.build(),poli));
  const fs=new Geo(),q=[];for(let i=0;i<=30;i++){const v=i/30;q.push([Math.sin(v*3)*.12*(1-v),v*2.95,-1.5*(1-v)**2*.5-.05+.03*v])}fs.tube(q,v=>.10-.035*v+.06*sm(.93,1,v),12,{prof:a=>1+.06*Math.cos(a*5)});
  for(let i=0;i<9;i++){const v=.1+i*.09,p=q[Math.round(v*30)],a=i*2.2,d=[];for(let j=0;j<=6;j++){const u=j/6,l=.2;d.push([p[0]+Math.cos(a)*(.06+l*u),p[1]-l*.6*u*u,p[2]+Math.sin(a)*(.06+l*u)])}fs.tube(d,u=>.05*Math.pow(1-u,.8)+.0006,8)}
  sA.add(new T.Mesh(fs.build(),mat({clearcoat:1,clearcoatRoughness:.2},{...lac,fc:'float ve=smoothstep(.55,.7,vn(vOP*vec3(26.,3.,26.)));'})));
  const se=new Geo();for(let i=0;i<7;i++)se.blade([0,0,0],i/7*TAU,1.05,{w:.17,b1:0,b2:.25,lift:-.1,hook:.5,lobes:3,nu:8,nv:20});const sem=new T.Mesh(se.build(),mat({side:T.DoubleSide,clearcoat:1,clearcoatRoughness:.2},{...lac,vd:'varying vec2 vQ;',vp:'vQ=uv;',fd:lac.fd+'varying vec2 vQ;',fc:'float q_=abs(vQ.x*2.-1.),ve=max(smoothstep(.12,.05,q_),smoothstep(.86,.93,q_));'}));sem.rotation.x=-PI/2;sem.position.y=.03;F.add(sem);
  /* the red bud that is left at the end */
  {const n=16,a=[];for(let i=0;i<n;i++)a.push(i/(n-1),i*GA,hash(i+40),999);const B=c.bud=new T.Group();B.position.set(.62,.95,31.2);B.rotation.set(.25,0,-.12);B.scale.setScalar(.30);const bm=mesh(pg,petM,[...Array(n)].map(()=>new T.Matrix4()),{iP:[4,a]});bm.frustumCulled=false;B.add(bm);sA.add(B);
    const g=new Geo(),d=[];for(let i=0;i<=16;i++){const v=i/16;d.push([.75-.13*v*v,v*.96,31.2])}g.tube(d,v=>.028-.008*v+.02*sm(.9,1,v),10);c.budStem=new T.Mesh(g.build(),stemM);sA.add(c.budStem)}
  /* heavy petals fall in the outro; beads of molten gold hang from the flower */
  {const f=[],m=S.list('melody',D.out,S.at(47));for(let i=0;i<18;i++)f.push(m[Math.floor(i/18*m.length)],hash(i)*TAU,.7+hash(i+9)*1.9,hash(i+3));
    c.fall=mesh(new Geo().grid(10,14,(u,v)=>{const w=.36*Math.pow(Math.sin(PI*Math.pow(v*.95+.03,.7)),.7),q=u*2-1;return[q*w,(v-.5)*.9,.16*q*q*w*2+.12*(v-.5)*(v-.5)*4+.02*Math.sin(q*9)*v]}).build(),mat({metalness:1,side:T.DoubleSide},{u:W,vd:`attribute vec4 iF;vec3 fallR(vec3 p){float x=max(0.,uT-iF.x),y0=3.3+iF.w,tl=sqrt(y0/2.2),k=min(x,tl);vec3 a=normalize(vec3(iF.w-.5,.4,hashS(iF.y)-.5));float an=k*(2.+iF.w*2.);an=mix(an,an,1.);mat3 M=rotA(a,an+iF.y);if(x>=tl)M=rotA(vec3(0,1,0),iF.y)*rotA(vec3(1,0,0),1.5708+.12*(iF.w-.5));return M*p;}\n`.replace('hashS','h11'),vn:'objectNormal=fallR(normal);',vp:`{float x=uT-iF.x,y0=3.3+iF.w,tl=sqrt(y0/2.2),k=clamp(x,0.,tl);transformed=fallR(position)*step(0.,x);float r_=mix(.7,iF.z+.6,k/tl);transformed+=vec3(cos(iF.y)*r_,max(.07,y0-2.2*k*k),sin(iF.y)*r_+.4);}`,fd:FN,fr:`diffuseColor.rgb=${GOLD};roughnessFactor=mix(.14,.3,vn(vOP*9.));`}),[...Array(18)].map(()=>new T.Matrix4()),{iF:[4,f]});c.fall.frustumCulled=false;sA.add(c.fall)}

  /* tower: the main stem, scrolls grow around it as we spiral up */
  {const g=new Geo(),q=[];for(let i=0;i<=220;i++)q.push([0,i*.55-6,0]);g.tube(q,()=>1.5,56,{prof:(a,v)=>1+.07*Math.cos(a*7+v*70)+.03*Math.cos(a*14-v*50)});const o=new T.Mesh(g.build(),mat({clearcoat:1,clearcoatRoughness:.2},{...lac,fc:'float ve=0.;',fn:'normal=bumpN(normal,(vn(vOP*vec3(3.,.8,3.))*.05+vn(vOP*14.)*.006));'}));o.position.x=TOW;o.castShadow=o.receiveShadow=true;sC.add(o);
    const a=[],b=[],ia=[],ib=[],th=[];for(let i=0;i<150;i++){const y=-3+i*.56,an=i*1.02+(i%3)*2.09,s=1.1+.75*hash(i),m=new T.Matrix4().makeTranslation(TOW,0,0).multiply(new T.Matrix4().makeRotationY(an)).multiply(M4([0,y,1.42],[0,-.35+.7*hash(i+2),(i%2?-1:1)*(.5+.5*hash(i+7)),'YXZ'],s));(i%2?a:b).push(m);(i%2?ia:ib).push(y,1,0,r())}
    c.tow=[mesh(sc,gold,a,{iA:[4,ia]},true),mesh(scM,gold,b,{iA:[4,ib]},true)];c.towY=[ia,ib];sC.add(...c.tow);
    const lo=scroll({q:0}),fa=[],fi=[],ft=[];for(let k=0;k<9;k++){const A=k/9*TAU+.3,R0=9+k%3*3.5,X=TOW+Math.sin(A)*R0,Z=Math.cos(A)*R0;ft.push(M4([X,-4,Z],[0,k,0],[95,74,95]));for(let i=0;i<34;i++){const an=i*1.9+k,s=1.7+.9*hash(i+k);fa.push(new T.Matrix4().makeTranslation(X,0,Z).multiply(new T.Matrix4().makeRotationY(an)).multiply(M4([0,i*1.55,2.0],[0,-.3,(i%2?.6:-.6),'YXZ'],s)));fi.push(i*1.55,1,0,r())}}
    c.tow.push(mesh(lo,gold,fa,{iA:[4,fi]},false));c.towY.push(fi);sC.add(c.tow[2],mesh(stemG,stemM,ft,null,false))}
  /* lace tunnel: rings of scrolls, a hole passes on every hit */
  {const P='X..X ...X ..X. ....',hs=[33,34,35,36].flatMap(b=>S.pat(b,P)),a=[],b=[],ia=[],ib=[],p=[],ip2=[];c.hits=hs;const all=[];hs.forEach((h,i)=>{all.push([h,1]);if(i%4===3){all.push([h+S.step*4,0]);}});
    for(let i=1;i<5;i++)all.push([S.at(37)+i*.5,0]);for(let i=0;i<4;i++)all.push([S.at(33)-.45-i*.5,0]);
    c.gateT=all;all.forEach(([h],g)=>{const pos=lacePos(S,h),d=lacePos(S,h+.02).sub(lacePos(S,h-.02)).normalize(),qn=new T.Quaternion().setFromUnitVectors(V(0,0,-1),d),n=g%2?8:6,R0=g%2?2.15:1.9;
      const base=new T.Matrix4().compose(pos,qn,V(1,1,1));for(let i=0;i<n*2;i++){const an=(i>>1)/n*TAU+(i%2?.02:-.02),m=base.clone().multiply(new T.Matrix4().makeRotationZ(an)).multiply(M4([0,R0,0],[0,0,(i%2?-1:1)*.62],n===8?1.0:1.22));(i%2?b:a).push(m);(i%2?ib:ia).push(S.at(33)-3+0*g,.01,g,r())}
      for(let i=0;i<n;i++){p.push(base.clone().multiply(new T.Matrix4().makeRotationZ((i+.5)/n*TAU)).multiply(M4([0,R0+.05,.05],[0,0,PI],.52)));ip2.push(0,.01,g,r());p.push(base.clone().multiply(new T.Matrix4().makeRotationZ((i+.5)/n*TAU)).multiply(M4([0,R0+2.0,.0],[0,0,0],1.5)));ip2.push(0,.01,g,r())}});
    const spin=mat({metalness:1,side:T.DoubleSide},{u:{...W,uTun:c.uTun={value:0}},vd:GROW.vd.replace('float grown(){','uniform float uTun;float grown(){'),vp:'vG=1.;vAT=aT;vI=iA;',fd:FN+GROW.fd,fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.16,.34,vn(vWP*4.));`,fn:'normal=bumpN(normal,vn(vOP*24.)*.0028);',fe:'totalEmissiveRadiance+=HOT*.35*uKick*exp(-vAT*2.);'});
    sD.add(mesh(sc,spin,a,{iA:[4,ia]},false),mesh(scM,spin,b,{iA:[4,ib]},false),mesh(pal,spin,p,{iA:[4,ip2]},false))}

  /* gold leaf and dust in the air: they fill a box around the camera */
  {const n=1400,s=[];for(let i=0;i<n;i++)s.push(r(),r(),r(),r());const box='14.';
    c.flk=mesh(new Geo().grid(2,2,(u,v)=>[(u-.5)*.05,(v-.5)*.07,.012*Math.sin(u*3+v*4)]).build(),mat({metalness:1,side:T.DoubleSide},{u:W,vd:`attribute vec4 iS;uniform vec3 uCam;uniform float uFlake,uNear;mat3 fR(){return rotA(normalize(iS.xyz-.5+1e-3),uW*(1.5+iS.w*4.)+iS.x*40.);}\n`,vn:'objectNormal=fR()*normal;',
      vp:`{vec3 b=vec3(${box}),c=iS.xyz*b+vec3(sin(uW*.6+iS.w*30.)*.5,-uW*(.35+iS.w*.5),cos(uW*.5+iS.x*30.)*.5);c=mod(c-uCam,b)-b*.5+uCam;float e=length(c-uCam);transformed=fR()*position*step(iS.w,uFlake)*(.5+iS.y)*smoothstep(.5*uNear,1.4*uNear,e)+c;}`,fr:`diffuseColor.rgb=${GOLD};roughnessFactor=.22;`}),[...Array(n)].map(()=>new T.Matrix4()),{iS:[4,s]},false);c.flk.frustumCulled=false;scene.add(c.flk);
    const d=[];for(let i=0;i<900;i++)d.push(r(),r(),r(),r());const g=c.shallow?0:VJ.shallow(new T.PlaneGeometry(1,1)),ig=new T.InstancedBufferGeometry();ig.index=g.index;ig.setAttribute('position',g.attributes.position);ig.setAttribute('uv',g.attributes.uv);ig.setAttribute('iS',new T.InstancedBufferAttribute(new Float32Array(d),4));ig.instanceCount=900;
    c.dust=new T.Mesh(ig,new T.ShaderMaterial({uniforms:{uW:VJ.U.uW,uCam:W.uCam,uA:{value:1},uC:{value:new T.Color(1,.62,.28)}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      vertexShader:'attribute vec4 iS;uniform float uW;uniform vec3 uCam;varying vec2 q;varying float a;void main(){vec3 b=vec3(12.),c=iS.xyz*b+vec3(sin(uW*.3+iS.w*40.),uW*.10*(iS.w-.3)*3.,cos(uW*.23+iS.x*40.))*.6;c=mod(c-uCam,b)-b*.5+uCam;vec4 v=viewMatrix*vec4(c,1.);float z=-v.z;q=position.xy*2.;a=smoothstep(.4,1.2,z)*smoothstep(6.,3.,z)*(.3+.7*iS.w)*(.6+.4*sin(uW*2.+iS.y*50.));v.xy+=position.xy*(.012+.018*iS.y);gl_Position=projectionMatrix*v;}',
      fragmentShader:'uniform vec3 uC;uniform float uA;varying vec2 q;varying float a;void main(){float d=max(0.,1.-dot(q,q));gl_FragColor=vec4(uC*uA*a*d*d*1.4,0.);}'}));c.dust.frustumCulled=false;scene.add(c.dust)}
  /* the wish itself: a small light that flies ahead of us, lays the golden line and circles the flower */
  {const mk=(k,a)=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{uA:{value:a},uC:{value:new T.Color(1,.62,.24)}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 uC;uniform float uA;varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(uC*uA*(exp(-d*d*9.)*.12+exp(-d*d*320.)*9.)*smoothstep(1.,.5,d),0.);}'}));m.scale.setScalar(k);return m};
    c.wish=mk(2.2,1);sA.add(c.wish);c.wishL=new T.PointLight('#ffc070',0,15,1.5);sA.add(c.wishL)}
  c.back=new T.PointLight('#ffcf90',0,26,1.4);c.back.position.set(0,5.2,-8.5);sA.add(c.back);
  /* glow behind the flower */
  const gl=c.glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{uC:{value:new T.Color(1,.05,.08)},uA:{value:.2}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uC;uniform float uA;varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(uC*uA*(exp(-d*d*5.)*.5+exp(-d*d*30.)*.5)*smoothstep(1.,.6,d),0.);}'}));sA.add(gl);

  /* lights */
  const key=c.key=new T.DirectionalLight('#ffe9c8',2.4);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.03;scene.add(key,key.target);
  c.rim=new T.DirectionalLight('#ffd9a0',1.2);scene.add(c.rim,c.rim.target);c.red=new T.PointLight(RED,30,14,1.6);sA.add(c.red);c.head=new T.PointLight('#ffdca0',0,16,1.4);scene.add(c.head);
}

/* flight line through the lace: 1 bar = 26 units, winding */
function lacePos(S,t){const x=(t-S.at(33))/S.bar,z=-x*31;return V(LACE+Math.sin(x*2.9)*6.4,Math.sin(x*2.1+1)*4.2,z)}
/* spiral around the tower */
function towY(S,t){const a=S.at(29),x=clamp((t-a)/(S.bar*4)),f=.0;return 1.5+44*(x-.28*x*x*x*x)}
function towCam(S,t){const y=towY(S,t),an=y*.42+.5,r=3.5-.5*Math.sin(y*.2);return V(TOW+Math.sin(an)*r,y,Math.cos(an)*r)}

E.settle=x=>{x=Math.min(1,x/.66);return x*x*(3-2*x)*.985+.015*x};
const moves={
  lace(s,e,t,x,c){const S=c.S,f=freeze(S,t),p=lacePos(S,f),d=s.rear?-.42:.40,l=lacePos(S,f+d),k=lacePos(S,f+.3).x-lacePos(S,f-.3).x;return{p,l,r:(s.rear?1:-1)*k*3.2+num(s.roll||0,x)}},
  aim(s,e,t,x,c){const a=AIM[s.to],mm=num(s.mm,e),d=l3(s.d,e).normalize();return{p:a.clone().add(d.multiplyScalar(s.k*mm)),l:a,mm}},
  /* straight back; the focus goes from the big flower to the red bud when the bud comes into view */
  rack(s,e,t,x,c){const p=l3(s.p,e);return{p,l:l3(s.l,e),f:1/mix(1/p.distanceTo(V(0,3,.6)),1/Math.max(.6,p.distanceTo(V(.62,1.14,31.42))),sm(.51,.66,x))}},
  petal(s,e,t,x,c){const o=s.o||.79,a=petalAt(s.i,0,s.v||.72,o),d=petalFace(s.i,0,s.v||.72,o).multiplyScalar(s.face??.8).add(V(s.side,s.up??.1,.75)).normalize(),mm=num(s.mm,e);return{p:a.clone().add(d.multiplyScalar(s.k*mm)),l:a,mm}},
  tower(s,e,t,x,c){const S=c.S,f=freeze(S,t),p=towCam(S,f),q=towCam(S,f+.62),l=V(TOW,towY(S,f)+8.5,0).lerp(q,.12);return{p,l,r:22*Math.sin(f*.9)}},
  back(s,e,t,x,c){const z=mix(1.25,43,E.out(x)*.55+x*.45);return{p:V(Math.sin(x*5)*.55*sm(0,.25,x),mix(3.55,1.55,sm(0,.35,x))+.9*sm(.45,1,x),z),l:V(0,mix(2.95,2.3,x),mix(0,z-9,sm(.25,.8,x)*.7)),r:Math.sin(x*PI*1.5)*28*sm(.06,.4,x)}},
  dive(s,e,t,x,c){const k=E.in2(x)*.6+x*.4,z=mix(41,3.6,k);return{p:V(Math.sin(k*5.2)*.35*(1-k),mix(3.2,1.5,sm(0,.3,k))+mix(0,1.75,sm(.6,1,k)),z),l:V(0,mix(2.2,3.1,k),mix(8,0,k)),r:mix(-50,0,sm(0,.45,x))+Math.sin(x*PI*2)*12}},
  rise(s,e,t,x,c){const y=num(s.y,e);return{p:V(.001,y,.35+.02*y),l:V(0,0,0),up:V(Math.sin(num(s.tw||0,e)),0,-Math.cos(num(s.tw||0,e))),r:0}},
};
const freeze=(S,t)=>{const a=S.at(33)-S.step*2.6,b=S.at(33);return t<a?t:t<b?a:t}; // the short gap at 1:25.0

let FRONT=[],CUT=[];
const shots=S=>{
  const F=FLOWER,cut=(bar,list,p='X..X ...X ..X. ....')=>{const h=[];for(let b=bar;h.length<list.length;b++)h.push(...S.pat(b,p));return list.map((s,i)=>({at:h[i],...s,x:i%2}))};
  return[
  /* 0:00 intro: straight forward, low under the leaves */
  {at:0,m:'dolly',p:[[0,.95,46],[0,1.25,14]],l:[[.1,1.35,36],[0,2.3,4]],mm:35,n:5,set:'A'},
  /* 0:21 verse: one slow circle, coming closer */
  {at:[9],m:'orbit',c:[0,3.15,.35],a:[-68,34],d:[9.2,4.9],y:[2.6,4.5],mm:50,n:6,fo:-.45,set:'A'},
  /* 0:43 build: dolly zoom, closing in */
  {at:[17],m:'zoom',l:[0,3.3,.3],d:[[.55,-.10,1],[.25,-.06,1]],k:.165,mm:[24,58],e:'io',n:7,set:'A'},
  {at:[19],m:'zoom',l:[0,3.35,.3],d:[[.5,-.05,1],[.25,-.03,1]],k:.142,mm:[46,84],e:'io',n:9,set:'A'},
  {at:[20],m:'zoom',l:[0,3.35,.3],d:[[.1,-.06,1],[.03,-.05,1]],k:.112,mm:[72,135],e:'in2',n:12,set:'A'},
  /* 0:53 pre-drop: close cuts on the heavy hits, petals harden one by one */
  ...FRONT.map((i,j)=>({at:CUT[j],m:'petal',i,side:[.5,-.6,.15,-.3,.7,-.1,.45,-.7,.2][j],k:[.040,.030,.052][j%3],mm:[108,114],hit:['kick','snare'],zs:.05,shake:.3,n:12,fo:-[.18,.12,.17,.13,.09,.10,.25,.17,.11][j],set:'A',x:j%3===2})),
  /* 1:01 the drums stop: one red petal is left */
  {at:[24],m:'petal',i:34,side:0,up:.02,face:1,v:.86,k:.066,mm:[190,206],n:9,set:'A',hold:1},
  /* 1:04 drop, block 1: the touch */
  {at:[25],m:'back',mm:[14,20],shake:1,punch:.03,n:4,set:'A'},
  {at:[26],m:'dive',mm:[26,14],e:'io',shake:.9,punch:.05,n:4,set:'A'},
  ...cut(27,[
    {m:'orbit',c:[.2,3.3,.6],a:[20,34],d:[2.0,1.7],y:[4.2,4.0],mm:40,shake:.7,punch:.04,n:7,fo:.18,set:'A'},
    {m:'orbit',c:[0,5.5,22],a:[150,172],d:[3.4,3.0],y:[.5,.7],mm:15,shake:.7,punch:.04,r:[-12,4],set:'A'},
    {m:'aim',to:'v1',d:[[-.35,-.1,-1],[-.2,-.05,-1]],k:.036,mm:[92,84],n:6,shake:.5,set:'A'},
    {m:'orbit',c:[0,2.6,0],a:[7,-4],d:[8.2,7.2],y:[.6,.8],mm:28,shake:.7,punch:.05,set:'A'},
    {m:'orbit',c:[0,3.0,0],l:[0,3.05,.1],a:[26,44],d:[2.5,2.2],y:[1.0,1.15],mm:26,shake:.6,punch:.04,r:[-8,3],n:9,fo:-.52,set:'A'},
    {m:'dolly',p:[[-1.02,.52,25.6],[-.72,.57,22.9]],l:[[1.5,5,15.6],[1.5,4.6,12.2]],mm:14,shake:.8,punch:.05,r:[14,2],set:'A'},
    {m:'aim',to:'k2',d:[[.5,-.5,-1],[.35,-.4,-1]],k:.055,mm:[64,58],n:6,shake:.6,set:'A'},
    {m:'orbit',c:[0,2.2,0],a:[40,75],d:[6.4,5.2],y:[6.4,7.2],mm:20,shake:.8,punch:.05,set:'A'}]),
  /* 1:15 block 2: corkscrew up the main stem */
  {at:[29],m:'tower',mm:[15,17],shake:.6,punch:.03,n:4,set:'C'},
  /* 1:25 block 3: full speed through the gold lace */
  {at:[33],m:'lace',mm:14,shake:.7,punch:.05,n:4,set:'D'},
  {at:[34,10],m:'lace',mm:[13,15],rear:1,shake:.7,punch:.05,n:4,set:'D',x:1},
  {at:[35,3],m:'lace',mm:[17,12.5],shake:.8,punch:.06,roll:[0,360],e:'lin',n:4,set:'D'},
  {at:[36,3],m:'lace',mm:[13,14],rear:1,shake:.8,punch:.06,roll:[0,-90],n:4,set:'D',x:1},
  {at:[36,7],m:'lace',mm:[28,12],e:'out',shake:.8,punch:.06,n:4,set:'D'},
  /* 1:36 block 4: the pattern. Up, then cuts between the top view and the ground */
  {at:[37],m:'rise',y:[5.4,46],tw:[-1.1,0],mm:[14,30],e:'whip',shake:.4,set:'A',top:1,n:8},
  ...cut(38,[
    {m:'rise',y:[44,41],tw:[0,.16],mm:[34,35],shake:.3,punch:.05,set:'A',top:1,n:8},
    {m:'orbit',c:[0,3,0],a:[8,-8],d:[6.2,5.4],y:[.45,.6],mm:18,shake:.8,punch:.05,set:'A',top:1},
    {m:'rise',y:[23,21],tw:[.5,.66],mm:[40,42],shake:.3,punch:.05,set:'A',top:1,n:8},
    {m:'dolly',p:[[1.6,.5,13],[.8,.55,10]],l:[[-1,3.6,2],[-.6,3.4,0]],mm:16,shake:.8,punch:.05,r:[-10,4],set:'A',top:1},
    {m:'rise',y:[58,54],tw:[1.2,1.34],mm:[34,34],shake:.3,punch:.05,set:'A',top:1,n:8},
    {m:'orbit',c:[0,3.1,.4],a:[-50,-30],d:[3.3,2.9],y:[3.6,3.9],mm:35,shake:.7,punch:.05,n:6,fo:-.42,set:'A',top:1},
    {m:'rise',y:[13,11.5],tw:[-.6,-.35],mm:[35,36],shake:.3,punch:.05,set:'A',top:1,n:8},
    {m:'orbit',c:[0,3.6,0],a:[170,200],d:[9,8],y:[1.0,1.2],mm:20,shake:.8,punch:.05,set:'A',top:1},
    {m:'rise',y:[32,30],tw:[0,.3],mm:[28,30],shake:.3,punch:.05,set:'A',top:1,n:8},
    {m:'orbit',c:[0,2.4,0],a:[60,85],d:[5.6,5],y:[5.8,6.4],mm:20,shake:.7,punch:.05,set:'A',top:1},
    {m:'rise',y:[24,62],tw:[.3,1.25],mm:[24,34],e:'out',set:'A',top:1,n:8}]),
  /* 1:46 outro: straight back along the path; the focus ends on the red bud */
  {at:[41],m:'rack',p:[[0,2.5,7.4],[.34,1.16,34.5]],l:[[0,2.9,0],[.30,1.1,20]],mm:[35,85],e:'settle',n:11,set:'A',end:1},
]};

/* where the wish flies: ahead of the camera, then around the flower and into its heart */
function wishAt(S,t){const z=mix(46,14,clamp(t/S.at(9))),a=V(Math.sin(t*1.3)*.55+Math.sin(z*.42)*.34,1.25+Math.sin(t*1.9)*.28,Math.max(3.2,z-7.5-2.5*sm(0,3,t))),n=(t-S.at(9))*.62,k=sm(S.at(9),S.at(11),t),r=mix(3.1,1.6,sm(S.at(11),S.at(20),t)),b=V(Math.sin(n+2.6)*r,3.3+Math.sin(n*1.7)*.7,Math.cos(n+2.6)*r+.4);return a.lerp(b,k).lerp(V(0,3.35,.45),sm(S.at(20,8),S.at(21),t))}
function update(t,c){
  const {S,L,scene,cam}=c,sh=c.shot,o=c.o,set=sh.set,d=D.drop,after=t>=d,kick=VJ.U.uKick.value;
  c.sA.visible=set==='A';c.sC.visible=set==='C';c.sD.visible=set==='D';c.mir.on=set==='A'&&cam.position.y<14;c.arms.visible=!!sh.top||t>D.out;
  W.uCam.value.copy(cam.position);W.uNear.value=Math.max(1,o.mm/30);const i=S.find(S.ev.kick.t,t);W.uK0.value=i>=0&&after?t-S.ev.kick.t[i]:9;W.uK1.value=i>=1&&after?t-S.ev.kick.t[i-1]:9;
  /* gold: a thin line in the intro, veins in the verse, the wave in the drop */
  const wi=wishAt(S,t);c.wish.position.copy(wi);c.wishL.position.copy(wi);c.wish.visible=t<S.at(21,1);c.wishL.intensity=t<S.at(21,1)?mix(6+5*VJ.U.uMel.value,2,sm(S.at(9),S.at(10),t))*sm(0,1.5,t):0;c.wish.material.uniforms.uA.value=sm(0,1,t)*(.8+.5*VJ.U.uMel.value);c.back.intensity=mix(0,30,sm(S.at(17),S.at(20),t))*(sh.hold?.4:1)+(after?14*kick:0);
  W.uLine.value=t<S.at(10)?Math.max(1.2,wi.z-.2):1.2;W.uCreep.value=mix(52,-8,sm(S.at(7),S.at(17),t));W.uFront.value=0;
  const x=(t-d)/S.bar;W.uWc.value.set(0,2.6,0);W.uWr.value=!after?-99:x<1?Math.max(.4,mix(1.25,43,E.out(x)*.55+x*.45)-2.4):90;if(x>=0&&x<1.02)W.uFront.value=1;
  if(set==='C'){const y=towY(S,freeze(S,t));W.uWc.value.set(TOW,-60,0);W.uWr.value=60+y+8.5;W.uFront.value=.8;c.towY.forEach((a,j)=>{const q=c.tow[j].geometry.attributes.iA;for(let k=0;k<a.length;k+=4)q.array[k]=t-clamp((y+10.5-a[k])/5,-.01,1)*1;q.needsUpdate=true})}
  if(set==='D'){W.uWr.value=999;W.uWc.value.set(LACE,0,0)}
  /* the flower breathes with the melody and opens towards the drop */
  W.uOpen.value=mix(mix(.34,.66,sm(S.at(9),S.at(17),t)),.79,sm(S.at(17),S.at(21),t))+.035*S.env('melody',t,.5)*(t<S.at(21)?1:0)+(after?.10*Math.exp(-(t-d)*1.2)+.08:0)-(t>D.out?0:0);
  W.uRed.value=after?0:mix(1.6,1,sm(0,S.at(10),t))*(1+.8*VJ.U.uMel.value*.4);if(sh.end){W.uRed.value=1.6;W.uOpen.value=.9}if(sh.hold)W.uRed.value=5+1.5*Math.sin((t-D.stop)*4.7)
  c.bud.visible=c.budStem.visible=t>D.out;c.pet.visible=true;
  /* light */
  const voc=VJ.U.uVoc.value,intro=1-sm(S.at(8),S.at(10),t),build=sm(S.at(17),S.at(21),t);
  let env=mix(.34,.42,sm(S.at(1),S.at(9),t));env=mix(env,.55,build);if(t>=S.at(21))env=.6;if(sh.hold)env=.5;if(after)env=.62+.16*kick;if(t>D.out)env=mix(.62,.17,sm(D.out,S.at(48),t));
  scene.environmentIntensity=env;scene.environmentRotation.set(0,t*.16+(after?t*.25:0),0);
  let ke=mix(1.5,2.2,sm(S.at(2),S.at(9),t));ke=mix(ke,2.4,build);if(sh.hold)ke=1.7;if(after)ke=2+.9*kick;if(t>D.out)ke=mix(1.6,.1,sm(D.out,S.at(46),t));
  const f=set==='A'?(sh.top&&cam.position.y>9?V(0,0,0):V().copy(o.l||V()).lerp(cam.position,.45)):cam.position.clone().lerp(o.l,.5),big=set==='A'?(sh.top&&cam.position.y>9?28:sh.m==='zoom'?6:13):9,an=.7+t*.05;
  c.key.position.copy(f).add(V(Math.sin(an)*14,18,Math.cos(an)*12));c.key.target.position.copy(f);c.key.intensity=ke;const k=c.key.shadow.camera;if(k.right!==big){k.left=k.bottom=-big;k.right=k.top=big;k.near=1;k.far=70;k.updateProjectionMatrix()}
  c.rim.position.copy(f).add(V(-9,6,-14));c.rim.target.position.copy(f);c.rim.intensity=ke*.8;
  c.red.position.set(0,3.35,.5);c.red.intensity=after?0:(4+9*voc+5*VJ.U.uMel.value*(1-build))*W.uRed.value*(sh.hold?.8:1);if(sh.end){c.red.position.copy(c.bud.position).add(V(-.05,.25,.25));c.red.intensity=1.3*sm(S.at(42),S.at(46),t)*(1+.6*VJ.U.uMel.value)}
  c.head.position.copy(cam.position).add(V(.6,1.1,0));c.head.intensity=after&&t<D.out?(set==='D'?3:set==='C'?1.6:0)*(1+.6*kick):0;
  c.glow.visible=set==='A'&&cam.position.y<14;c.glow.position.set(0,3.2,-.6);c.glow.scale.setScalar(after?26:16);c.glow.quaternion.copy(cam.quaternion);c.glow.material.uniforms.uC.value.setRGB(...(after?[1,.5,.14]:[1,.03,.06]));
  c.glow.material.uniforms.uA.value=after?(t>D.out?.05*(1-sm(D.out,S.at(46),t)):.025+.03*kick):.16*W.uRed.value*(.6+voc)*mix(1,.5,build);
  W.uFlake.value=after?(t>D.out?mix(.7,.05,sm(D.out,S.at(46),t)):1):sh.hold?0:sm(S.at(17),S.at(24),t)*.25;c.dust.material.uniforms.uA.value=after?1:.5;
  /* picture */
  scene.fog.density=set==='D'?.050:set==='C'?.03:sh.top?(cam.position.y>9?.004:.024):mix(.040,.030,sm(0,S.at(9),t));
  L.mmPer=set==='A'&&(sh.m==='zoom')?46:70;L.aoR=sh.top&&cam.position.y>9?1.6:.7;L.aoFar=120;
  L.sat=1.1;L.expo=mix(1.05,1.1,build);L.bloom=after?.10+.03*kick:.085;L.streak=after?.05+.05*VJ.U.uSnare.value:.03;L.ca=after?.35:.25;
  if(after&&t<d+.6)L.expo*=1+1.1*Math.exp(-(t-d)*9)*(c.calm?.3:1);
  L.fade=sm(0,2.2,t)*(1-sm(S.dur-7,S.dur-.8,t));
}
VJ.run({song:'The First Wish',title:'Midas Garden',still:30,mirror:{y:0},look:{mmPer:70,aoR:.7},freeze:S=>[[S.at(40,12),S.at(41)]],build,update,shots,moves});
})();
