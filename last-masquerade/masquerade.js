/* The Last Masquerade: Sunburn. Everyone came in gold to be close to the sun. Then the masks began to melt, and nobody was behind them. */
'use strict';
(()=>{
const {T,V,PI,TAU,clamp,mix,sm,hash,rng,E,num,l3,mat,mesh,M4,envMap}=VJ,{Geo,scroll,mirror,palmette,ornTex}=ORN,MK=MASKS;
const GOLD='vec3(.95,.60,.20)',RB=13,BAY=24,TY=[3.1,6.5,9.9,13.3,16.7],DX=300,EX=-300,SUNY=11.4,KINDS=['main','stag','moth','volto'];
const W={uTurn:{value:0},uSn:{value:0},uMelt:{value:0},uLook:{value:V()},uOpen:{value:new Float32Array(8)},uSun:{value:1},uCrack:{value:0},uStep:{value:0},uFloor:{value:0},uTier:{value:1},uEye:{value:0},uHatN:{value:0},uRiv:{value:0},uRim:{value:0},uRp:{value:1},uGl:{value:1},uOrn:{value:null},uFall:{value:0},uDim:{value:1},uCam:{value:V()},uDuel:{value:0},uGone:{value:0}};
const at_=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r],bayA=i=>(i+.5)/BAY*TAU,openBay=i=>i<2||i>=BAY-2;

/* ---------- masks: every one turns its head in the shader ---------- */
const HEAD=`attribute vec4 iA;uniform float uTurn,uSn,uMelt,uStep,uFloor,uTier,uDuel;uniform vec3 uLook;
vec3 iP(){return(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;}
mat3 iR(){if(iA.z>.5&&iA.z<1.5)return mat3(1.);vec3 d=uLook-iP();float s=fract(iA.y*7.13),g=s>.5?1.:-1.,k=smoothstep(s*.4,s*.4+.6,uTurn);k+=.12*sin(k*3.14159)*g;float y=atan(d.x,d.z)+3.14159*(1.-k)*g+uSn*g*.45+.05*sin(uW*.7+s*40.),p=-atan(d.y,length(d.xz))*clamp(k,0.,1.)*.9,r=uSn*.18*g+.04*sin(uW*.9+s*70.);
 float a=cos(y),b=sin(y),c=cos(p),e=sin(p),f=cos(r),h=sin(r);return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,e,0.,-e,c)*mat3(f,h,0.,-h,f,0.,0.,0.,1.);}
float iS(){float x=clamp((uW-iA.x)/.32,0.,1.),nr=iA.z>1.5&&iA.z<2.5||iA.z<.5?smoothstep(.7,1.9,distance(uLook,iP())):1.;x=x>=1.?1.:1.+2.7*pow(x-1.,3.)+1.7*pow(x-1.,2.);return x*nr*(iA.z>1.5&&iA.z<2.5?uFloor:iA.z<.5?uTier:iA.z>2.5&&iA.z<3.5?uDuel:1.);}
vec3 melt(vec3 p){float m=uMelt*(.45+.75*fract(iA.y*3.71)),lo=smoothstep(.55,-1.,p.y),q=vn(vec3(p.x*6.5+iA.y*9.,1.5,2.));p.y-=m*lo*(.22+1.9*q*q*q*smoothstep(.15,.9,length(p.xy))*smoothstep(1.32,.98,length(p.xy)));p.x*=1.-.10*m*lo;p.z-=m*lo*.10;return p;}\n`;
const headV={vd:HEAD,vn:'objectNormal=iR()*objectNormal;',vp:'{vec3 o=iR()*melt(transformed)*iS();float s=length(instanceMatrix[0].xyz);if(iA.z>1.5&&iA.z<2.5){vec3 d=uLook-iP();o+=normalize(vec3(d.x,0.,d.z))*uStep*(.6+.5*fract(iA.y*5.))/s;}o.y+=.05*sin(uW*1.1+iA.y*50.)*(iA.z>.5&&iA.z<1.5?0.:1.);transformed=o;}'};
const INSIDE='if(!gl_FrontFacing){diffuseColor.rgb=vec3(.105,.006,.016)*(.6+.8*vn(vOP*60.));metalnessFactor=0.;roughnessFactor=.95;}';
const CRACK=`float crk(vec2 p){p*=3.1;vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h13(vec3(i+g,1.)),h13(vec3(i+g,7.)));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}\n`;
function skins(c){
  const base={u:W,...headV},fd=k=>'uniform sampler2D uOrn;uniform float uMelt,uCrack,uEye,uDim,uGone;varying vec4 vA;\n'+MK.glE(k)+CRACK+`vec3 riv(vec3 p){float f=p.y*1.3+uW*.55,a=vn(vec3(p.x*9.,f,p.z*9.)),b=1.-abs(a*2.-1.);return vec3(smoothstep(.80,.97,b)*smoothstep(.02,.4,uMelt),b,f);}\n`;
  const V2={vd:HEAD+'varying vec4 vA;\n',vp:headV.vp+'vA=iA;',vn:headV.vn};
  const eyeCut='float ey=eye_(vOP.xy);if(ey<0.||vOP.y*.42+.5+.34*(vn(vOP*4.)-.5)<uGone*1.45-.2)discard;float ck=crk(vOP.xy+vA.y*5.),cl=(1.-smoothstep(.0,.05,ck))*uCrack;vec3 rv=riv(vOP);',tail=`${INSIDE}`,fe='if(gl_FrontFacing)totalEmissiveRadiance+=vec3(1.,.42,.08)*cl*2.2;else totalEmissiveRadiance+=vec3(1.,.55,.18)*uEye*.02;',fo='gl_FragColor.rgb*=uDim;\n';
  const S={};
  S.main=mat({side:T.DoubleSide,clearcoat:.35,clearcoatRoughness:.1,specularIntensity:.5},{...base,...V2,fd:fd('main'),fo,
    fc:eyeCut+`float sp=vOP.x-.040*sin(vOP.y*3.6+.4),mo=smoothstep(-.004,.004,sp),ln=1.-smoothstep(.011,.017,abs(sp));vec4 ot=texture2D(uOrn,vOP.xy*vec2(.62,.62)+vec2(.07,.31));
     float keep=smoothstep(.02,.10,length((vOP.xy-vec2(.292,.15))/vec2(1.5,1.))-.12)*smoothstep(.24,.34,length((vOP.xy-vec2(0.,-.43))*vec2(1.,1.35)))*smoothstep(.10,.20,vOP.x);
     vec2 sg=vOP.xy*11.;vec2 si=floor(sg),sf=sg-si-.5;float sh=h13(vec3(si,3.));sf-=(vec2(sh,fract(sh*17.))-.5)*.4;float st=smoothstep(.02,.0,abs(sf.x)*abs(sf.y)-.0035*step(.62,sh))*smoothstep(.34,.10,length(sf))*step(.62,sh);
     float o_=max(max(1.-mo,ln),mo*max(ot.r*keep,st*(1.-ot.r)));o_=max(o_,rv.x);`,
    fr:`diffuseColor.rgb=mix(vec3(.0045,.0048,.0075),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.13,.21+.10*vn(vOP*14.),o_);`+tail,
    fn:`{vec2 q=vOP.xy-vec2(-.292,.15);float a=atan(q.y,q.x),r=length(q),en=(1.-mo)*smoothstep(.20,.34,r)*smoothstep(.95,.5,r)*smoothstep(.10,.2,-vOP.x);normal=bumpN(normal,mo*ot.g*keep*.016+ln*.010+en*.0042*sin(a*46.)+rv.x*.02+vn(vOP*24.)*.0012);}`,fe});
  S.stag=mat({side:T.DoubleSide,metalness:1},{...base,...V2,fd:fd('stag'),fo,fc:eyeCut+'float fu=vn(vec3(vOP.x*70.,vOP.y*9.,vOP.z*30.)),dk=smoothstep(.16,.05,abs(vOP.x)-.02)*smoothstep(.75,.3,vOP.y);',
    fr:`diffuseColor.rgb=mix(${GOLD},vec3(.30,.13,.035),fu*.55*(1.-dk));metalnessFactor=1.;roughnessFactor=mix(.24,.40,fu)-.06*dk;`+tail,fn:'normal=bumpN(normal,fu*.0045*(1.-dk)+rv.x*.02);',fe});
  S.moth=mat({side:T.DoubleSide,clearcoat:.3,clearcoatRoughness:.15,specularIntensity:.5},{...base,...V2,fd:fd('moth'),fo,
    fc:eyeCut+`vec2 q=vec2(abs(vOP.x),vOP.y);float r=length(q),a=atan(q.y,q.x),vein=smoothstep(.90,.985,cos(a*22.))*smoothstep(.12,.3,r),rg=max(smoothstep(.10,.0,abs(ey-.55)),smoothstep(.16,.0,abs(ey-1.7))*step(.5,fract(a*0.+atan(q.y-.17,q.x-.33)*6.)));
     float du=smoothstep(.75,.1,r)*smoothstep(.45,.8,vn(vec3(q*46.,3.))),sc=smoothstep(.5,.62,sin(r*46.-cos(a*22.)*1.6))*smoothstep(.62,.95,r),o_=max(max(vein,rg),max(du,sc*.85));o_=max(o_,rv.x);`,
    fr:`diffuseColor.rgb=mix(vec3(.006,.0045,.006),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.30,.25,o_);`+tail,fn:'normal=bumpN(normal,(vein+rg)*.006+vn(vOP*60.)*.0018+rv.x*.02);',fe});
  S.volto=mat({side:T.DoubleSide,clearcoat:.7,clearcoatRoughness:.05,specularIntensity:.6},{...base,...V2,fd:fd('volto'),fo,
    fc:eyeCut+`float gd=step(.5,vA.w),l1=(1.-smoothstep(.006,.010,abs(vOP.x)))*step(.30,vOP.y),tr=(1.-smoothstep(.010,.016,abs(abs(vOP.x)-.29)))*step(vOP.y,.09)*smoothstep(-.62,-.60,vOP.y);vec2 td=vec2(abs(vOP.x)-.29,(vOP.y+.62)*.72);tr=max(tr,1.-smoothstep(.030,.036,length(td)));
     float o_=max(gd,max(l1,tr));o_=max(o_,rv.x);`,
    fr:`diffuseColor.rgb=mix(vec3(.005,.005,.006),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.09,.20+.08*vn(vOP*9.),o_);`+tail,fn:'normal=bumpN(normal,(1.-gd)*(l1+tr)*.006+rv.x*.02);',fe});
  S.gold=mat({side:T.DoubleSide,metalness:1},{...base,fd:'uniform float uDim,uRim;\n',fo,fe:'totalEmissiveRadiance+=vec3(1.,.56,.19)*uRim;',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.17,.30,vn(vOP*8.));`,fn:'normal=bumpN(normal,vn(vOP*30.)*.0012);'});
  return S}

let build=function(c){
  const {scene,R,S}=c,at=S.at;scene.fog=new T.FogExp2(0x040203,.014);
  c.envA=scene.environment=envMap(R,[[-70,28,1,9,'#fff0d8',9],[-46,14,.3,11,'#ffffff',8],[62,24,.8,11,'#fff6e8',11],[88,10,.3,9,'#ffe2b8',7],[175,55,9,.8,'#ffe6c4',8],[20,-30,8,.4,'#ffd0a0',3],[118,5,.4,8,'#fff2df',8],[-140,15,.5,9,'#ffe0b4',8],[0,80,5,5,'#ffd9a0',3]],300,12);
  W.uOrn.value=ornTex(R,{size:1024});
  const H=c.H=new T.Group(),D=c.D=new T.Group(),Q=c.Q=new T.Group();D.position.x=DX;Q.position.x=EX;scene.add(H,D,Q);
  const goldM=c.goldM=mat({metalness:1,side:T.DoubleSide},{u:W,fd:'uniform float uDim;\n',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.17,.32,vn(vWP*5.));`,fn:'normal=bumpN(normal,vn(vWP*22.)*.0018);',fo:'gl_FragColor.rgb*=uDim;\n'});
  const RIV=`float ang=atan(vWP.x,vWP.z),fl=vWP.y*.30+uRiv*1.0,nn=vn(vec3(ang*26.,fl,1.))*.65+vn(vec3(ang*61.,fl*1.9,5.))*.35,rb=1.-abs(nn*2.-1.),rv=smoothstep(.93-.42*uMelt,1.02-.36*uMelt,rb)*step(.001,uMelt);`;
  /* black lacquer that rivers of gold run over when everything melts */
  const lacM=c.lacM=mat({clearcoat:.5,clearcoatRoughness:.12,specularIntensity:.5,side:T.DoubleSide},{u:W,fd:'uniform float uMelt,uRiv,uDim;\n',fc:RIV,fr:`diffuseColor.rgb=mix(vec3(.0055,.005,.006),${GOLD},rv);metalnessFactor=rv;roughnessFactor=mix(.22,.17,rv);`,fn:'normal=bumpN(normal,rv*.05+vn(vWP*3.)*.002);',fo:'gl_FragColor.rgb*=uDim;\n'});
  const velM=c.velM=mat({side:T.DoubleSide,sheen:1,sheenRoughness:.42,sheenColor:new T.Color('#a3122a'),color:'#22020a',roughness:.95},{u:W,fd:'uniform float uDim;\n',fc:'diffuseColor.rgb*=.75+.5*vn(vWP*24.);',fo:'gl_FragColor.rgb*=uDim;\n'});

  /* ---------- the hall ---------- */
  const A0=2/BAY*TAU,arc=(pr,seg,m,sh=true)=>{const g=new Geo();g.grid(seg,pr.length-1,(u,v)=>{const a=A0+(TAU-2*A0)*u,q=pr[Math.round(v*(pr.length-1))];return[Math.sin(a)*q[0],q[1],Math.cos(a)*q[0]]});return mesh(g.build(),m,null,null,sh)};
  const par=[[15.6,-.35],[13.5,-.35],[13.36,-.28],[13.32,-.15],[13.45,-.05],[13.25,.10],[13.07,.35],[13.0,.6],[13.07,.85],[13.2,1.0],[13.1,1.06],[13.0,1.12],[13.0,1.2],[13.2,1.25],[13.6,1.25],[13.6,.1],[15.6,.1]],rail=(r,y,q)=>[...Array(11)].map((_,i)=>{const a=i/10*TAU;return[r+Math.cos(a)*q,y+Math.sin(a)*q]});
  const railM=mat({metalness:1,side:T.DoubleSide},{u:W,fd:'uniform float uHatN,uDim,uGl;\n',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=.21;`,fe:'{float a=atan(vWP.x,vWP.z),g=pow(max(0.,cos(a*5.-uHatN*1.9+vWP.y*.7)),90.);totalEmissiveRadiance+=vec3(1.,.72,.34)*g*uHat*uGl*2.4;}',fo:'gl_FragColor.rgb*=uDim;\n'});
  for(const y of TY){for(const[pr,m]of[[par,lacM],[rail(13.02,1.16,.10),railM],[rail(13.30,-.16,.11),railM],[rail(13.05,.93,.035),railM],[rail(13.18,.12,.035),railM]]){const o=arc(pr,120,m);o.position.y=y;H.add(o)}}
  H.add(arc([[15.6,0],[15.6,21]],80,velM,false));
  const s0=scroll({q:0}),s1=mirror(s0),pal=palmette({q:0,n:7,spread:1.5}),b0=[],b1=[],bp=[],cm=[],dl=[],dr=[],sw=[],cnd=[],kn=[];
  for(const y of TY)for(let i=2;i<=BAY-2;i++){const ab=i/BAY*TAU,a=bayA(i),q=(an,r,yy,ry=0,sc=1)=>M4(at_(an,r,yy),[0,an+PI+ry,0],sc);cm.push(q(ab,13.28,y+1.25));cnd.push([ab,12.72,y+.62]);if(i<BAY-2){b0.push(q(a,12.93,y+.18).multiply(M4([-.34,0,0],[0,0,0],.50)));b1.push(q(a,12.93,y+.18).multiply(M4([.34,0,0],[0,0,0],.50)));bp.push(q(a,12.90,y+.22,0,.34));dl.push(q(a,13.75,y+1.2));dr.push(q(a,13.75,y+1.2).multiply(M4([0,0,0],[0,0,0],[-1,1,1])));sw.push(q(a,13.62,y+3.0));kn.push(q(ab,13.1,y+2.95,0,.3))}}
  H.add(mesh(s0,goldM,b0),mesh(s1,goldM,b1),mesh(pal,goldM,bp),mesh(pal,goldM,kn));
  H.add(mesh(new Geo().lathe([[0,0],[.17,0],[.17,.08],[.11,.13],[.085,.3],[.10,.7],[.085,1.35],[.10,1.45],[.16,1.55],[.13,1.62],[.20,1.72],[.20,1.8],[0,1.8]],14,{prof:a=>1+.05*Math.cos(a*8)}).build(),goldM,cm));
  const drape=new Geo().grid(30,16,(u,v)=>{const tie=.42,w=v>tie?mix(.34,1.05,Math.pow((v-tie)/(1-tie),1.5)):mix(.34,.52,1-v/tie),x=1.62-w*u,p=Math.sin(u*PI*9+v*1.2)*(.05+.03*v);return[x,1.75*v,p+.05*Math.sin(v*5)]}).build();H.add(mesh(drape,velM,dl),mesh(drape,velM,dr));
  H.add(mesh(new Geo().grid(40,10,(u,v)=>{const x=(2*u-1)*1.68,h=.42*(1-Math.abs(2*u-1)**2.2)+.10;return[x,.12-h*v,.14*Math.sin(v*PI*3.2)*(1-Math.abs(2*u-1)**4)-.05*v]}).build(),velM,sw));
  /* dome with gold ribs */
  const dome=[[13.8,20.0],[13.3,20.5],[12.9,21.6],[11.8,23.4],[9.9,25.1],[7.2,26.4],[4.2,27.2],[1.8,27.5]];{const pr=[],cv=new T.CatmullRomCurve3(dome.map(p=>V(p[0],p[1],0)));for(let i=0;i<=30;i++){const p=cv.getPoint(i/30);pr.push([p.x,p.y])}
    H.add(mesh(new Geo().lathe(pr,120).build(),mat({clearcoat:.4,clearcoatRoughness:.15,side:T.DoubleSide},{u:W,fd:'uniform sampler2D uOrn;uniform float uMelt,uRiv,uDim;\n',fc:RIV+'float r_=length(vWP.xz);vec4 ot=texture2D(uOrn,vec2(ang*3.8197,(27.6-vWP.y)*.16+r_*.10));float o_=max(ot.r,rv);',fr:`diffuseColor.rgb=mix(vec3(.007,.005,.006),${GOLD},o_);metalnessFactor=o_;roughnessFactor=mix(.25,.24,o_);`,fn:'normal=bumpN(normal,ot.g*.05+rv*.05);',fo:'gl_FragColor.rgb*=uDim;\n'})));
    const rb=new Geo();rb.tube(pr.map(([r,y])=>[r-.06,y,0]),v=>.13-.07*v,8);H.add(mesh(rb.build(),goldM,[...Array(BAY)].map((_,i)=>M4([0,0,0],[0,(i)/BAY*TAU+PI/2,0]))));for(const[r,y,q]of[[13.35,20.35,.22],[13.6,19.95,.12],[4.2,27.1,.10],[1.8,27.4,.16]])H.add(mesh(new Geo().lathe(rail(r,y,q),120).build(),goldM));
    const dm=[];for(let i=0;i<BAY;i++){const a=bayA(i);dm.push(M4(at_(a,12.55,20.75),[-.55,a+PI,0],1.15))}H.add(mesh(palmette({q:0,n:9,spread:1.7}),goldM,dm))}
  /* mirrored black floor with a gold compass */
  const fm=mat({specularIntensity:.05,envMapIntensity:.18},{u:{...W,tM:c.mir.tM,mM:c.mir.mM},fd:'uniform sampler2D tM;uniform mat4 mM;uniform float uMelt,uRiv,uDim,uRp;\n',
    fc:`vec2 p=vec2(mod(vWP.x+150.,300.)-150.,vWP.z);float r=length(p),a=atan(p.x,p.y),sg=TAU_/16.,m=mod(a,sg)/sg,k=abs(m-.5)*2.,e=fwidth(r)+.004,big=mod(floor(a/sg+16.),2.),rs=mix(big>.5?5.6:4.2,1.9,pow(1.-k,.62));
     float o_=(1.-smoothstep(rs-e,rs+e,r))*step(.5,m)*smoothstep(1.9-e,1.9+e,r)*step(k,1.);for(int i=0;i<5;i++){float q=i==0?1.62:i==1?1.82:i==2?6.1:i==3?6.32:11.6,w=i==3||i==1?.028:.05;o_=max(o_,1.-smoothstep(w,w+e,abs(r-q)));}
     float dt=length(vec2((fract(a/TAU_*96.)-.5)*TAU_/96.*r,r-6.21));o_=max(o_,1.-smoothstep(.035,.035+e,dt));o_*=step(r,13.);float pn=vn(vec3(p*.5,uRiv*.3))*.7+vn(vec3(p*1.7,uRiv*.4))*.3,pd=smoothstep(1.-.62*uMelt,1.03-.62*uMelt,pn)*step(.001,uMelt);o_=max(o_,pd);`.replaceAll('TAU_','6.2831853'),
    fr:`diffuseColor.rgb=mix(vec3(.0035,.003,.0035),${GOLD}*.8,o_);metalnessFactor=o_;roughnessFactor=mix(.3,.26,o_);`,fn:'normal=bumpN(normal,pd*.04+vn(vWP*2.2)*.0008);',
    fe:`{vec4 mc=mM*vec4(vWP,1.);float fz=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);vec2 dn=(vec2(vn(vWP*2.4),vn(vWP*2.4+9.))-.5)*.012*uRp;totalEmissiveRadiance+=textureLod(tM,mc.xy/mc.w+dn,1.1).rgb*(.10+.72*fz+.30*(1.-uRp))*(1.-o_*.75);}`,fo:'gl_FragColor.rgb*=uDim;\n'});
  const fl=c.floor=mesh(new T.PlaneGeometry(1400,260).rotateX(-PI/2),fm);scene.add(fl);

  /* ---------- curtains: layers of red velvet that open one after another ---------- */
  {const g=new Geo().grid(150,14,(u,v)=>[u,v,0]).build();g.computeBoundingSphere();const m=[],a=[];for(let k=5;k>=0;k--)for(const s of[-1,1]){m.push(M4([0,0,14.2+k*4.4]));a.push(s,k)}
   const PF=`attribute vec2 iC;uniform float uOpen[8];vec3 cur(vec2 q){float o=uOpen[int(iC.y+.5)],u=q.x,v=q.y,h=17.5,t=smoothstep(0.,.42,v),pull=o*mix(mix(.90,1.02,smoothstep(.34,.0,v)*0.+.0),.70,smoothstep(.30,1.,v)),in_=mix(-.25,7.4,pull),x=mix(8.6,in_,u),n=26.,am=(.17+.30*o)*(.55+.45*sin(u*7.+iC.y*2.)),w=u*n*3.14159+iC.y+.35*sin(v*3.+uW*.5+u*4.)+uBass*.5*sin(v*6.-uW*3.);return vec3(iC.x*x,v*h,sin(w)*am+.12*sin(w*2.3+1.)*am+.25*sin(uW*.6+u*3.+iC.y)*(1.-v)+uBass*.10*sin(u*12.-uW*5.)*(1.-v));}\n`;
   c.cur=mesh(g,mat({side:T.DoubleSide,sheen:1,sheenRoughness:.45,sheenColor:new T.Color('#c0182e'),color:'#3a040c',roughness:.9},{u:W,vd:PF+'varying vec2 vQ;\n',vn:'{vec2 q=position.xy;vec3 a=cur(q),b=cur(q+vec2(.0015,0.)),d=cur(q+vec2(0.,.01));vec3 n=cross(b-a,d-a);objectNormal=normalize(n);}',vp:'transformed=cur(position.xy);vQ=position.xy;',fd:'varying vec2 vQ;uniform float uDim;\n',
     fc:`float fr_=max(smoothstep(.036,.032,vQ.y),max(smoothstep(.968,.972,vQ.x)*smoothstep(.995,.990,vQ.x),(1.-smoothstep(.002,.003,abs(vQ.y-.045)))));diffuseColor.rgb*=.80+.4*vn(vWP*vec3(120.,40.,120.));diffuseColor.rgb=mix(diffuseColor.rgb,${GOLD}*(.5+.5*step(.4,fract(vQ.x*420.))),fr_);`,fr:'metalnessFactor=fr_;roughnessFactor=mix(.95,.36,fr_);',fo:'gl_FragColor.rgb*=uDim;\n'}),m,{iC:[2,a]});c.cur.frustumCulled=false;scene.add(c.cur);
   /* gold frame around the opening */
   const f=new Geo(),pt=[];for(let i=0;i<=60;i++){const v=i/60;pt.push(v<.3?[-6.9,v/.3*9.5,0]:v>.7?[6.9,(1-v)/.3*9.5,0]:[-6.9*Math.cos((v-.3)/.4*PI),9.5+5.2*Math.sin((v-.3)/.4*PI),0])}f.tube(pt,()=>.34,14,{prof:a=>1+.16*Math.cos(a*6)});f.tube(pt.map(([x,y,z])=>[x*1.075,y*1.03,z]),()=>.12,8);const fr=[];for(const z of[13.0,24.9])fr.push(M4([0,0,z]));H.add(mesh(f.build(),goldM,fr));const fs=[],ft=[];for(const z of[12.6])for(let i=2;i<59;i+=4){const p=pt[i],n=Math.atan2(p[1]-5,p[0]);(i<30?fs:ft).push(M4([p[0]+Math.cos(n)*.15,p[1]+Math.sin(n)*.15,z],[0,PI,-(n)+PI/2,'YXZ'],.72))}H.add(mesh(s0,goldM,fs),mesh(s1,goldM,ft))}

  /* ---------- masks ---------- */
  const SK=c.SK=skins(c),N0=c.N0={},hero=c.hero={},add=(par,k,q,mats,at4)=>{const a=mesh(MK.shell(k,q),SK[k],mats,{iA:[4,at4]}),b=mesh(MK.gold(k,q),SK.gold,mats,{iA:[4,at4]});a.frustumCulled=b.frustumCulled=false;par.add(a,b);return[a,b]};
  const kicks=[...S.list('kick',at(17),at(24))],T0=[],F0=[];let n=0;for(let t=0;t<5;t++)for(let i=2;i<BAY-2;i++){const a=bayA(i),k=['volto','moth','stag','volto','main'][Math.floor(hash(t*31+i*7.7)*5)];T0.push({k,p:at_(a,12.35,TY[t]+2.05),s:.80,o:hash(i*3.3+t*17)});}
  T0.sort((a,b)=>a.o-b.o).forEach((m,i)=>m.b=kicks[Math.min(kicks.length-1,Math.floor(i/T0.length*Math.min(20,kicks.length)))]);
  c.tierList=T0;c.duel=[];for(let i=0;i<12;i++){const a=i*TAU*.381966+.5,r=2.35;c.duel.push(a);F0.push({k:KINDS[[0,1,2,3,2,0,3,1,0,2,1,3][i]],p:at_(a,r,2.55),s:.82,b:-9,md:3})}
  for(const[r,m,y]of[[4.9,9,2.5],[7.2,15,2.9],[9.9,20,3.6]])for(let i=0;i<m;i++){const a=(i+.5*hash(r))/m*TAU+hash(i+r)*.12;F0.push({k:['volto','stag','moth','volto','main'][Math.floor(hash(i*5.1+r)*5)],p:at_(a,r+.5*hash(i*9.1),y+1.1*(hash(i*2.7+r)-.5)),s:.85+.35*hash(i*4.4),b:-9,md:2})}
  for(const k of KINDS){const L=[...T0.map(m=>({...m,md:0})),...F0].filter(m=>m.k===k);const M=L.map(m=>M4(m.p,[0,0,0],m.s)),at4=L.flatMap((m,i)=>[m.b,hash(m.p[0]*3.1+m.p[1]*7.7+m.p[2]),m.md,hash(m.p[0]*5.5+m.p[2])>.55?1:0]);N0[k]=add(H,k,.42,M,at4)}
  /* one big, finely made mask of every kind for the portraits */
  c.HP={main:[0,3.3,0],stag:[-4.6,2.7,-2.6],moth:[4.8,3.0,-2.2],volto:[.6,2.7,-6.4]};for(const k of KINDS)hero[k]=add(H,k,1,[M4(c.HP[k],[0,0,0],1.25)],[-9,.37,1,0]);
  /* light in the eyes of the main mask */
  const beamM=o=>new T.ShaderMaterial({uniforms:{uA:{value:0},uW:VJ.U.uW,uC:{value:new T.Color(o.c)}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'varying vec3 p,n,v;varying float h;void main(){vec4 q=modelViewMatrix*vec4(position,1.);h=uv.y;n=normalize(normalMatrix*normal);v=-q.xyz;p=position;gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float uA,uW;uniform vec3 uC;varying vec3 p,n,v;varying float h;void main(){float f=abs(dot(normalize(v),normalize(n)));gl_FragColor=vec4(uC*uA*pow(max(f,1e-4),2.2)*pow(clamp(h,1e-4,1.),1.6)*(.8+.2*sin(p.y*3.+uW)),0.);}'});
  {const e=MK.EYE.main,g=new T.ConeGeometry(.55,5,40,1,true);g.translate(0,-2.5,0);g.rotateX(-PI/2);c.eyeB=[-1,1].map(s=>{const m=new T.Mesh(g,beamM({c:'#ffb14a'}));m.scale.set(1,.5,1);m.position.set(s*e[0],e[1],.30);H.add(m);return m});c.eyeG=[-1,1].map(s=>{const m=new T.Mesh(new T.CircleGeometry(.17,24),new T.MeshBasicMaterial({color:0}));H.add(m);return m});
    const b2=new T.ConeGeometry(4.6,SUNY,60,1,true);b2.translate(0,-SUNY/2,0);c.beam=new T.Mesh(b2,beamM({c:'#ffc270'}));c.beam.position.y=SUNY;H.add(c.beam)}

  /* ---------- the sun ---------- */
  {const s=c.sun=new T.Group(),sg=c.sunG=mat({metalness:1,side:T.DoubleSide},{u:W,fd:'uniform float uSun,uDim;\n',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=mix(.19,.32,vn(vOP*6.));`,fn:'{float a=atan(vOP.y,vOP.x),r=length(vOP.xy);normal=bumpN(normal,smoothstep(1.0,1.04,r)*smoothstep(1.2,1.16,r)*.008*sin(a*96.)+vn(vOP*22.)*.0015);}',fe:'totalEmissiveRadiance+=vec3(1.,.50,.12)*max(0.,uSun-1.)*(.16+.5*smoothstep(1.3,.4,length(vOP.xy)));',fo:'gl_FragColor.rgb*=mix(.05,1.,min(uSun,1.));\n'});
   const face=mesh(MK.shell('sun',1),sg);face.scale.set(1.02,1.02,.92);s.add(face,mesh(MK.gold('sun'),sg));const d=new Geo();d.lathe([[.3,-.12],[1.0,-.05],[1.17,.02],[1.24,.10],[1.28,.04],[1.22,-.08]],120);s.add(mesh(d.build().rotateX(PI/2),sg));const bd=new Geo();for(let i=0;i<64;i++){const a=i/64*TAU;bd.ball([Math.cos(a)*1.12,Math.sin(a)*1.12,.075],.034,8,0,1)}s.add(mesh(bd.build(),sg));
   c.ray2=mesh(MK.gold('sun'),sg);c.ray2.scale.set(.86,.86,1);c.ray2.position.z=-.14;c.ray2.rotation.z=PI/32;s.add(c.ray2);
   c.ecl=new T.Mesh(new T.CircleGeometry(1.36,120),new T.MeshBasicMaterial({color:0x000000}));c.ecl.position.z=1.0;s.add(c.ecl);
   c.cor=new T.Mesh(new T.PlaneGeometry(9,9),new T.ShaderMaterial({uniforms:{uA:{value:0},uE:{value:0},uW:VJ.U.uW},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'uniform float uA,uE,uW;varying vec2 q;float h(float n){return fract(sin(n)*43758.5);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(mod(i,64.)),h(mod(i+1.,64.)),f);}void main(){float r=length(q),a=atan(q.y,q.x)/6.2831853+.5,x=r/1.36;float st=.55*n1(a*64.+uW*.15)+.45*n1(a*192.-uW*.2);float g=exp(-max(0.,x-1.)*mix(2.2,3.2+4.*st,uE))*step(1.,x)*(.35+1.3*st);float ring=exp(-abs(x-1.01)*70.)*uE*6.;float soft=exp(-r*r*.35)*(1.-uE);gl_FragColor=vec4((vec3(1.,.52,.16)*(g*.55+soft*.9)+vec3(1.,.80,.48)*ring)*uA*smoothstep(4.4,2.6,r),0.);}'}));c.cor.position.z=-.3;s.add(c.cor);
   s.position.set(0,SUNY,0);s.scale.setScalar(2.1);H.add(s);const ch=new Geo();ch.tube([[0,14.6,0],[0,20,0],[0,27.4,0]],()=>.05,6);c.chn=mesh(ch.build(),goldM);H.add(c.chn)}
  /* crystals on strings from the sun up to the dome; they light up with the melody */
  {const m=[],a=[],mel=S.ev.melody.t,q=new T.OctahedronGeometry(1,0);q.scale(.6,1.25,.6);let k=0;for(let i=0;i<20;i++){const an=(i+.5)/20*TAU;for(let j=0;j<15;j++){const v=j/14,r=mix(1.2,11.6,v),y=mix(16.6,19.9,v)-3.0*Math.sin(v*PI)*(.9);m.push(M4(at_(an,r,y),[0,an,0],.10+.07*Math.sin(v*PI)+(j%3===0?.05:0)));a.push(hash(k*1.7),k%23,at(9)+hash(k*2.3)*S.bar*8,0);k++}}
   c.cry=mesh(q,mat({roughness:.04,metalness:0,clearcoat:1,envMapIntensity:1.3,specularIntensity:1,color:'#0b0805',flatShading:true},{u:W,vd:'attribute vec4 iK;varying vec4 vK;\n',vp:'vK=iK;transformed*=smoothstep(2.,5.5,length((modelViewMatrix*instanceMatrix[3]).xyz));',fd:'varying vec4 vK;uniform float uDim;\n',fe:'{float o=smoothstep(vK.z,vK.z+.2,uW),g=pow(max(0.,sin(uW*2.+vK.x*60.)),6.);totalEmissiveRadiance+=vec3(1.,.74,.42)*o*(.10+.35*g+.5*uMel*step(.8,fract(vK.x*9.+uMel*0.+floor(uW*3.)*.37)));}',fo:'gl_FragColor.rgb*=uDim;\n'}),m,{iK:[4,a]},false);H.add(c.cry)}
  /* candles */
  {const cu=[],fa=[],mel=S.list('melody',at(9),at(17));cnd.sort((a,b)=>hash(a[0]*9+a[2])-hash(b[0]*9+b[2])).forEach(([a,r,y],i)=>{cu.push(M4(at_(a,r,y),[0,a+PI,0]));fa.push(...at_(a,r,y+.86),mel[Math.floor(i/cnd.length*mel.length)]??0)});
   const g=new Geo();g.tube([[0,-.25,-.32],[0,-.32,-.12],[0,-.18,.0],[0,.05,.0]],v=>.035,8);g.lathe([[0,0],[.04,.0],[.16,.10],[.17,.14],[.07,.15],[.07,.2],[0,.2]],16);H.add(mesh(g.build(),goldM,cu));H.add(mesh(new T.CylinderGeometry(.05,.055,.52,12).translate(0,.44,0),mat({color:'#d8c7a4',roughness:.6},{u:W,fd:'uniform float uDim;\n',fe:'totalEmissiveRadiance+=vec3(1.,.45,.12)*.10;',fo:'gl_FragColor.rgb*=uDim;\n'}),cu));
   c.flM=flames(c,H,fa,.17)}
  /* drops of gold: they fall from everything in the second half and hang still during the eclipse */
  {const m=[],a=[];for(let i=0;i<520;i++){const an=hash(i*1.3)*TAU,r=1.2+11*Math.sqrt(hash(i*2.9));m.push(M4(at_(an,r,0),[0,0,0],.035+.10*hash(i*7.1)**3));a.push(hash(i*3.7),2.2+2.6*hash(i*5.9),hash(i*8.3),0)}
   c.drop=mesh(new Geo().lathe([[0,-1],[.42,-.86],[.70,-.5],[.74,-.1],[.55,.35],[.28,.85],[.10,1.4],[0,2.0]],14).build(),mat({metalness:1},{u:{...W,...(c.dropU={uDt:{value:0},uDa:{value:0}})},vd:'attribute vec4 iD;uniform float uDt,uDa;\n',vp:'transformed*=uDa*smoothstep(1.6,4.5,length((modelViewMatrix*vec4(instanceMatrix[3].xyz+vec3(0.,mod(iD.x*20.-uDt*iD.y,20.),0.),1.)).xyz));transformed.y+=(mod(iD.x*20.-uDt*iD.y,20.)+.2)/max(length(instanceMatrix[0].xyz),1e-3);',fr:`diffuseColor.rgb=${GOLD};metalnessFactor=1.;roughnessFactor=.13;`}),m,{iD:[4,a]},false);c.drop.frustumCulled=false;H.add(c.drop)}

  /* ---------- the mirror hall ---------- */
  {const fr=new Geo(),L=26,step=4.2;const pr=[];for(let i=0;i<=84;i++){const v=i/84;pr.push(v<.32?[-3.3,v/.32*3.4,0]:v>.68?[3.3,(1-v)/.32*3.4,0]:[-3.3*Math.cos((v-.32)/.36*PI),3.4+1.9*Math.sin((v-.32)/.36*PI),0])}fr.tube(pr,()=>.15,14,{prof:a=>1+.18*Math.cos(a*6)});fr.tube(pr.map(([x,y])=>[x*.93,y*.97,.05]),()=>.045,6);
   const fm_=[],sc0=[],sc1=[],pm=[],ms={main:[[],[]],stag:[[],[]],moth:[[],[]],volto:[[],[]]},fa=[];for(let z=0;z<L;z++)for(const X of[0,-1,1,-2,2]){const x=X*7.0,zz=-z*step;fm_.push(M4([x,0,zz]));for(const s of[-1,1]){fa.push(x+s*2.78,2.15,zz,-9)}pm.push(M4([x,5.05,zz+.1],[0,0,0],.75));for(const s of[-1,1]){const mir_=Math.abs(X)%2===1?-1:1,sd=s*mir_,k=KINDS[(z*3+(sd>0?1:0)+z*z)%4];ms[k][0].push(M4([x+s*2.45,1.95+.18*Math.sin(z*2+sd),zz-step/2],[0,0,0],.92));ms[k][1].push(-9,hash(z*7+sd),4,z%2)}}
   D.add(mesh(fr.build(),goldM,fm_),mesh(pal,goldM,pm));for(const k of KINDS)add(D,k,.42,ms[k][0],ms[k][1]);c.flD=flames(c,D,fa,.15);const cb=[],cg=new Geo();cg.lathe([[0,-.6],[.05,-.6],[.05,-.1],[.14,0],[.05,.04],[0,.04]],12);for(let i=0;i<fa.length;i+=4)cb.push(M4([fa[i],fa[i+1]-.12,fa[i+2]]));D.add(mesh(cg.build(),goldM,cb,null,false))}

  /* ---------- through the eye: mask behind mask ---------- */
  {const ms=[],a4=[];c.eyeP=[];for(let i=0;i<6;i++){const s=2.6+i*.5,sd=i%2?1:-1,z=-i*15-9,e=MK.EYE.main;ms.push(M4([0,0,z],[0,0,0],s));a4.push(-9,.2+i*.13,1,0);c.eyeP.push([sd*e[0]*s,e[1]*s,z+.45*s])}add(Q,'main',.9,ms,a4);
   const g=new Geo();g.grid(72,16,(u,v)=>{const a=u*TAU,q=par[Math.round(v*16)];return[Math.sin(a)*q[0],q[1],Math.cos(a)*q[0]]});const rs=[],ra=[],sr=[],s2=[],fk={stag:[[],[]],moth:[[],[]],volto:[[],[]]},fa=[];for(let i=0;i<36;i++){const z=6-i*2.6,k=.40;rs.push(M4([0,0,z],[PI/2,0,0],k));for(let j=0;j<12;j++){const a=(j+(i%2)*.5)/12*TAU,q=new T.Matrix4().makeRotationZ(a);(j%2?sr:s2).push(q.clone().multiply(M4([0,-5.12,z+.12],[-PI/2,0,0],.52)));if(i%2===0&&j%2===0){const kk=['volto','moth','stag'][(i/2+j/2)%3];fk[kk][0].push(q.clone().multiply(M4([0,-4.0,z-1.3])).multiply(M4([0,0,0],[0,0,0],.62)));fk[kk][1].push(-9,hash(i*3+j),4,j%4?1:0)}if(j%3===0)fa.push(...V(0,-4.9,z-1.2).applyMatrix4(q).toArray(),-9)}}
   Q.add(mesh(g.build(),lacM,rs));for(const[r,y,w]of[[13.02,1.16,.13],[13.30,-.16,.14]])Q.add(mesh(new Geo().lathe(rail(r,y,w),72).build(),goldM,rs));Q.add(mesh(s0,goldM,sr),mesh(s1,goldM,s2));for(const k in fk)add(Q,k,.42,fk[k][0].map(m=>{const p=V().setFromMatrixPosition(m);return M4(p.toArray(),[0,0,0],.62)}),fk[k][1]);c.flQ=flames(c,Q,fa,.16)}

  /* ---------- light ---------- */
  c.key=new T.DirectionalLight('#ffe9c8',2);c.key.castShadow=true;c.key.shadow.mapSize.set(2048,2048);c.key.shadow.bias=-.0006;c.key.shadow.normalBias=.03;scene.add(c.key,c.key.target);c.pl=new T.PointLight('#ffb65a',0,34,1.3);c.pl2=new T.PointLight('#ffb65a',0,16,1.5);scene.add(c.pl,c.pl2);
  c.spot=new T.SpotLight('#ff2a24',0,60,.72,.35,.9);c.spot.castShadow=true;c.spot.shadow.mapSize.set(2048,2048);c.spot.shadow.bias=-.0004;c.spot.shadow.camera.near=.6;c.spot.shadow.camera.far=40;c.spot.position.set(0,1.0,11.6);c.spot.target.position.set(0,6.2,-13);scene.add(c.spot,c.spot.target);
}
/* candle flames: small soft lights that always face us */
function flames(c,par,a,sz){const g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1);g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('iF',new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=a.length/4;
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uW:VJ.U.uW,uA:{value:1},uS:{value:sz}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'attribute vec4 iF;uniform float uW,uS;varying vec2 q;varying float k;void main(){q=position.xy*2.;float s=fract(iF.x*7.3+iF.z*3.1+iF.y);k=smoothstep(iF.w,iF.w+.25,uW)*(.82+.18*sin(uW*(9.+s*5.)+s*50.)*sin(uW*4.3+s*20.));vec4 v=modelViewMatrix*vec4(iF.xyz,1.);v.xy+=position.xy*uS*6.*vec2(1.,1.);gl_Position=projectionMatrix*v;}',
    fragmentShader:'uniform float uA;varying vec2 q;varying float k;void main(){vec2 p=q*vec2(6.,3.2);p.y+=.25;float w=.55*(1.-clamp(p.y*.5+.3,0.,1.))+.08,f=smoothstep(1.,.2,length(vec2(p.x/w,(p.y)/1.25)));float r=length(q),h=exp(-r*r*7.)*smoothstep(1.,.6,r);gl_FragColor=vec4((vec3(1.,.72,.34)*f*5.+vec3(1.,.42,.10)*h*.20)*k*uA,0.);}'}));m.frustumCulled=false;par.add(m);return m.material.uniforms.uA}

/* ---------- camera moves ---------- */
const yawTo=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
const moves={
  pan(s,e,t,x,c){const a=num(s.a,e)*PI/180,p=l3(s.p,e),y=num(s.dy||0,e);const g=p.x*Math.sin(a)+p.z*Math.cos(a);return{p,l:p.clone().add(V(Math.sin(a)*6,y,Math.cos(a)*6)),f:s.duel===2?Math.sqrt(g*g+2.35*2.35-p.x*p.x-p.z*p.z)-g-.45:0}},
  /* spins from mask to mask and lands on the hits */
  whip(s,e,t,x,c){const h=s.hits,D=c.duel,w=c.calm?.42:s.w||.20,idx=i=>D[(i*(s.st||5)+(s.i0||0))%12];let a=idx(0),n=0;for(let i=1;i<=h.length;i++){const k=E.io5(clamp((t-(h[i-1]-w*.62))/w));if(k<=0)break;a+=yawTo(idx(i-1),idx(i))*k+(i%4===0?TAU*(s.spin??1)*k:0);n=i}
    const hh=n?h[n-1]:s.t0,q=clamp((t-hh)/.5),v=n?E.io5(clamp((t-(hh-w*.62))/w)):1,mv=v*(1-v)*4;return{f:2.32,p:V(Math.sin(a)*-.45,2.50+.05*Math.sin(t*2),Math.cos(a)*-.45),l:V(Math.sin(a)*3,2.56,Math.cos(a)*3),mm:mix(s.mm0||24,(s.mm0||24)*1.12,E.out(q))*(1-.32*mv),r:(s.tilt||0)*(n%2?1:-1)*E.out(q)+mv*22*(c.calm?0:1)}},
  /* dives through one eye after another, one mask per bar */
  eye(s,e,t,x,c){const u=clamp((t-s.t0)/(s.per||c.S.bar),0,5.98),P=[[0,.2,5.5],...c.eyeP],f=v=>{const i=Math.floor(v),k=v-i,a=P[i],b=P[i+1]||P[i],w=mix(k,k*k*k,.55),m=Math.sin(k*PI);return V(mix(a[0],b[0],sm(.25,.9,k)),mix(a[1],b[1],sm(.25,.9,k)),mix(a[2],b[2],w)).add(V(0,-.25*m*(1-k),0))},k=u%1,p=f(u),i=Math.min(5,Math.floor(u)),q=c.eyeP[i],l=k<.93?V(...q):V(...q).add(V(0,0,-3));l.z-=2;return{p:p.add(V(c.EX||-300,0,0)),l:l.add(V(-300,0,0)),mm:mix(26,13,E.in2(k)),r:(i%2?1:-1)*40*E.io(k)*(c.calm?0:1)}},
  /* one full loop: floor, wall, ceiling, wall */
  loop(s,e,t,x,c){const f=v=>{const a=v*TAU,si=Math.sin(a),co=Math.cos(a),q=n=>Math.sign(n)*Math.pow(Math.abs(n),.72);return V(Math.sin(a*2)*1.3,13.1-11.9*q(co),-10.9*q(si))},v=mix(-.12,.845,E.io(x)*.35+x*.65),p=f(v),n=f(v+.045),up=V(0,13.1,0).sub(p).normalize();return{p,l:n.add(up.clone().multiplyScalar(.9)),up}},
  /* up in a spiral, into the light */
  spiral(s,e,t,x,c){const k=E.io(x)*.45+x*.55,a=.6+k*TAU*2.75,r=mix(8.8,.02,Math.pow(k,1.25)),y=mix(1.3,SUNY-.3,Math.pow(k,1.15)),p=V(Math.sin(a)*r,y,Math.cos(a)*r+.0),b=a+.55,q=V(Math.sin(b)*r*.8,y+1.6,Math.cos(b)*r*.8),z=sm(.12,.5,x),l=q.lerp(V(0,SUNY,0),z);return{p,l:l.add(V(0,0,1e-3)),r:mix(-18,0,x)}},
  orbz(s,e,t,x,c){const mm=num(s.mm,e),a=num(s.a,e)*PI/180,d=s.k*mm+(s.k0||0),l=l3(s.l,e);return{p:l.clone().add(V(Math.sin(a)*d,num(s.y,e),Math.cos(a)*d)),l,mm}},
};
const PA='X... X... ..X. X...',PB='.... X... ..X. X...';
const shots=S=>{const at=S.at,hits=(a,b)=>{const h=[];for(let i=a;i<b;i++)h.push(...S.pat(i,(i-a)%2?PB:PA));return h},cut=(bar,list)=>{const h=hits(bar,bar+4);return list.map((s,i)=>({at:h[i],...s,x:i%2}))},HX=x=>[DX+x[0],x[1],x[2]];
  const HP={main:[0,3.3,0],stag:[-4.6,2.7,-2.6],moth:[4.8,3.0,-2.2],volto:[.6,2.7,-6.4]},hero=(k,{up=0,y,...o})=>({m:'orbit',hero:k,mm:50,n:4,fo:-{main:.74,stag:.63,moth:.52,volto:.79}[k],c:[HP[k][0],0,HP[k][2]],l:[HP[k][0],HP[k][1]+.05+up,HP[k][2]],y,...o});
  return[
  /* 0:00 through the curtains */
  {at:0,m:'curt',p:[[0,2.5,45],[0,2.7,15.4]],l:[[0,3.4,30],[0,3.2,0]],mm:35,n:9,cur:1},
  /* 0:18.7 an empty ballroom, one mask in the light */
  {at:[9],m:'dolly',p:[[0,2.7,15.4],[0,3.1,7.0]],l:[[0,3.2,0],[0,3.35,0]],face:1,mm:[35,50],e:'out',n:4},
  {at:[11],m:'orbit',c:[0,3.3,0],l:[0,3.35,0],a:[0,-150],d:[7.0,5.6],y:[3.1,2.6],face:1,mm:50,e:'io',n:4},
  /* 0:36.9 the masks arrive, all facing away; the circle gets faster, the lens longer */
  {at:[17],m:'orbz',l:[0,3.6,0],a:[-150,-700],y:[-1.5,-.5],k:.112,face:1,mm:[24,92],e:'in',n:6},
  ...[0,4,8,12].map((st,i)=>({at:[23,st],m:'back',i:1,kind:['volto','moth','main','stag'][i],mm:[96+i*14,104+i*14],hit:['kick'],zs:.03,n:6,shake:.3,x:i%2})),
  /* 0:52.7 the sun goes black: a halo around the back of one mask */
  {at:[24],m:'dolly',p:[[0,1.6,60],[0,1.6,59]],l:[[0,8.6,17.2],[0,8.6,17.2]],mm:[122,136],hit:['snare'],zs:.006,zmax:20,n:9,halo:1},
  /* 0:55.0 drop 1: they turn */
  {at:[25],m:'pan',duel:2,p:[[0,2.45,.5],[0,2.5,-.3]],a:[196,-20],dy:[.2,.9],mm:[17,14],e:'io',shake:.8,punch:.05,n:7},
  ...cut(27,[
    {m:'tier',i:19,mm:[54,58],n:4.5,shake:.4},
    {m:'orbit',c:[0,7,0],l:[0,7.4,0],a:[30,44],d:[11.5,10.8],y:[1.2,1.6],mm:16,r:[-10,-3],shake:.7,punch:.05,n:10,fo:-7},
    {m:'tier',i:2,mm:[56,60],n:4.5,fo:.12,shake:.4},
    {m:'orbit',c:[0,0,0],l:[0,3.0,0],a:[-62,-76],d:[11.6,11.0],y:[6.3,5.9],mm:26,r:[4,-2],shake:.6,punch:.05,n:5},
    {m:'orbit',c:[0,13,0],l:[0,3.5,0],a:[100,114],d:[8.2,7.6],y:[17.5,16.8],mm:18,shake:.6,punch:.05,n:6},
    {m:'tier',i:16,mm:[54,58],n:4.5,shake:.4},
    {m:'pan',p:[[0,.5,2.0],[0,.6,1.4]],a:[176,190],dy:[4.4,4.8],mm:14,r:[8,2],shake:.7,punch:.05,n:6}]),
  /* 1:04 whip pans */
  {at:[29],m:'whip',hits:hits(29,33).slice(1),st:5,mm0:25,tilt:5,shake:.4,punch:.04,n:5.5,duel:1,calmKeep:1},
  /* 1:13.1 mirror hall */
  {at:[33],m:'path',pts:[[0,1.7,5],[.7,1.9,-8],[-.8,2.4,-20],[.6,1.7,-33],[0,2.2,-46],[0,2.2,-60]].map(HX),f:7,mm:[16,14],r:[0,360],re:'io',e:'lin',shake:.7,punch:.05,n:5,set:'D'},
  /* 1:22.1 through the eye, again and again */
  {at:[37],m:'eye',shake:.5,punch:.04,n:5,set:'Q'},
  /* 1:31.2 a slow waltz; the masks sweat gold */
  hero('main',{at:[41],a:[34,-26],d:[4.9,4.5],y:[3.7,3.2]}),
  hero('moth',{at:[43],a:[-30,34],d:[4.7,4.3],y:[2.6,3.2]}),
  hero('stag',{at:[45],a:[38,-22],d:[6.0,5.5],y:[2.4,3.0],up:.55}),
  hero('volto',{at:[47],a:[-36,24],d:[4.2,3.7],y:[3.0,2.6]}),
  /* 1:49.3 low red light, long shadows on the walls */
  {at:[49],m:'dolly',p:[[-7.0,1.5,4.0],[7.0,1.7,4.0]],l:[[-4.2,6.0,-13],[4.2,6.4,-13]],mm:28,n:5,red:1},
  /* 2:07.4 half-melted faces turn away; the other direction, closing in */
  {at:[57],m:'orbz',l:[0,3.3,0],a:[20,330],y:[-1.0,-.2],k:.092,k0:.5,face:1,mm:[24,100],e:'io',n:8},
  {at:[63],m:'back',i:2,kind:'main',mm:[120,132],hit:['kick'],zs:.03,n:5,shake:.4},
  /* 2:23.3 the sun comes down until it fills the picture */
  {at:[64],m:'dolly',p:[[0,3.0,13.0],[0,3.1,12.7]],l:[[0,3.45,0],[0,3.45,0]],mm:[62,80],hit:['snare'],zs:.010,zmax:24,n:8,fo:[-1.4,-2.0],down:1},
  /* 2:25.5 drop 2: the meltdown. One full loop over floor, wall and ceiling */
  {at:[65],m:'loop',mm:[13,15],shake:.8,punch:.05,n:6},
  /* 2:34.6 face to face, faster; masks crack and swap */
  {at:[69],m:'whip',hits:[69,70,71].flatMap(b=>[0,4,7,10,12,14].map(q=>at(b,q))).slice(1),st:7,i0:3,w:.15,spin:0,mm0:23,tilt:8,shake:.6,punch:.05,n:5.5,duel:1,crack:1},
  /* 2:41.4 eclipse: weightless circle through hanging gold */
  {at:[72],m:'orbit',c:[0,6,0],l:[0,8.8,0],a:[-20,-165],d:[10.4,8.6],y:[2.2,6.0],mm:24,e:'io',n:3.4,ecl:1},
  /* 2:48.2 last dance: every move comes back at once */
  {at:[75],m:'path',pts:[[0,1.7,-2],[.6,2.0,-13],[-.4,2.2,-26],[0,2.2,-38]].map(HX),f:7,mm:14,r:[-120,60],shake:.7,punch:.05,n:5,set:'D'},
  {at:[75,10],m:'eye',per:S.bar*.5,shake:.5,punch:.04,n:5,set:'Q'},
  {at:[76,4],m:'orbit',c:[0,3,0],l:[0,3.1,0],a:[150,120],d:[3.4,3.0],y:[2.3,2.6],mm:20,shake:.6,punch:.05,n:8,fo:2},
  {at:[76,10],m:'tier',i:9,mm:[56,60],n:4.5,shake:.4,x:1},
  {at:[77],m:'spiral',mm:[15,20],shake:.7,punch:.04,n:6},
  /* 3:01.8 one mask falls on every bar */
  {at:[81],m:'orbit',hero:'main',c:[0,3.2,0],l:[0,2.9,0],a:[-30,150],d:[5.6,6.6],y:[2.3,2.9],face:1,mm:42,n:4,fall:1},
  /* 3:19.9 straight back while the curtains close */
  {at:[89],m:'close',p:[[0,3.0,6.4],[0,2.5,46]],l:[[0,3.25,0],[0,3.4,30]],mm:[50,35],e:'io',n:4,cur:2,last:1},
]};
const nextCur=(z,end)=>{for(let k=5;k>=0;k--){const d=z-(14.2+k*4.4);if(d>.5)return Math.max(1.2,k?mix(d+4.4,d,sm(.7,2.0,d)):mix(end,d,sm(1.5,3.4,d)))}return end}; // distance to the next closed curtain
moves.curt=(s,e,t,x,c)=>{const p=l3(s.p,e);return{p,l:l3(s.l,e),f:nextCur(p.z,p.z)}};
moves.back=(s,e,t,x,c)=>{const m=c.T1.filter(q=>q.k===s.kind)[s.i],mm=num(s.mm,e),p=V(...m.p),o=V(p.x,0,p.z).normalize().multiplyScalar(-1);return{p:p.clone().add(o.multiplyScalar(.062*mm)).add(V(0,-.6,0)),l:p,mm,f:Math.hypot(.062*mm,.6)+(s.kind==='moth'?.28:.43)}};
moves.tier=(s,e,t,x,c)=>{const m=c.T1[(s.i*5+2)%c.T1.length],mm=num(s.mm,e),p=V(...m.p),o=V(p.x,0,p.z).normalize().multiplyScalar(-1).applyAxisAngle(V(0,1,0),.35-.12*e);return{p:p.clone().add(o.multiplyScalar(.092*mm)).add(V(0,-1.0,0)),l:p,mm,f:Math.hypot(.092*mm,1)-.43}};
moves.close=(s,e)=>{const p=l3(s.p,e);return{p,l:l3(s.l,e),f:nextCur(p.z,p.z-.7)}};

/* ---------- every frame ---------- */
function update(t,c){
  c.ly.update(t);
  const {S,L,scene,cam,U}=c,at=S.at,sh=c.shot,o=c.o,set=sh.set||'H',H=set==='H',kick=U.uKick.value,sn=U.uSnare.value,voc=U.uVoc.value,bar=S.bar,w=U.uW.value;
  const d1=t>=at(25)&&t<at(41),d2=t>=at(65)&&t<at(81),drop=d1||d2,ecl1=sm(at(23,8),at(24,2),t)*(t<at(25)?1:0),ecl2=sm(at(72),at(72,7),t)*(t<at(75)?1:0),ec=Math.max(ecl1,ecl2);
  c.H.visible=H;c.D.visible=set==='D';c.Q.visible=set==='Q';c.floor.visible=c.mir.on=set!=='Q';
  /* the crowd */
  W.uLook.value.copy(cam.position);W.uCam.value.copy(cam.position);
  W.uTurn.value=t<at(25)?0:t<at(57)?clamp((t-at(25))/.55):t<at(65)?1-sm(at(57),at(59),t):t<at(81)?clamp((t-at(65))/.5):1-sm(at(81),at(83),t);if(set!=='H')W.uTurn.value=1;
  const ns=S.steps('snare',t,.17,E.out5);W.uSn.value=Math.cos(ns*PI)*(drop?1:t>at(41)&&t<at(49)?.35:0);
  const blk=drop?S.at(Math.floor((t-S.first)/bar/4)*4+1):0;W.uStep.value=drop?Math.min(2.4,(S.steps('kick',t,.2,E.out5)-S.n('kick',blk-.05))*.26):0;
  W.uFloor.value=drop&&sh.duel!==1&&sh.m!=='tier'&&!ecl2?1:0;W.uDuel.value=sh.duel?1:0;W.uTier.value=t<at(81)?1:1-sm(at(81),at(88),t);
  const last=sm(at(89),at(96),t);W.uMelt.value=t<at(41)?0:t<at(57)?mix(.04,.26,(t-at(41))/(16*bar)):t<at(65)?mix(.30,.55,(t-at(57))/(8*bar)):t<at(81)?mix(.75,1.05,clamp((t-at(65))/(6*bar))):mix(.30,.34,clamp((t-at(81))/(8*bar)))+last*1.5;if(set!=='H')W.uMelt.value*=.8;
  W.uGone.value=sm(at(92),at(98),t);W.uRiv.value=w*.55;W.uHatN.value=S.steps('hat',t,.08);W.uCrack.value=sh.crack?.25+1.0*Math.max(kick,sn):0;W.uEye.value=voc;W.uGl.value=sh.red?0:1;W.uRp.value=set==='D'?.12:1;W.uRim.value=sh.halo?.10+.75*sn*sm(at(24),at(24,12),t):0;
  /* the big masks */
  const HP=c.HP,put=(k,p,r,s)=>{const m=M4(p,r,s);for(const q of c.hero[k])q.setMatrixAt(0,m),q.instanceMatrix.needsUpdate=true},show=(k,v)=>c.hero[k].forEach(q=>q.visible=v);
  const portrait=t>=at(41)&&t<at(49),bob=.06*Math.sin(t*.8);
  for(const k of['main','stag','moth','volto']){let v=portrait?k===sh.hero:k==='main'&&(t<at(23)||t>=at(57)&&t<at(63)||t>=at(81));const p=[HP[k][0],HP[k][1]+bob,HP[k][2]];let r=[0,.10*Math.sin(t*.5),.03*Math.sin(t*.7)],s=1.25;
    if(k==='main'&&t>=at(57)&&t<at(65))r[1]+=PI*sm(at(57),at(58,8),t);if(sh.halo&&k==='volto'){v=true;p[0]=0;p[1]=8.45;p[2]=17.2;s=1.12;r=[-.16,PI,0]}
    if(sh.red){v=true;const i=['main','stag','moth','volto'].indexOf(k),q=(t-sh.t0)/(sh.t1-sh.t0),x=mix(4.6,-4.6,((q*1.25+i*.29)%1.16)/1.16)*1.15;p[0]=x;p[1]=1.55+.25*Math.sin(t*.7+i*2);p[2]=7.2+.5*Math.sin(i*2.4);s=.62;r=[0,PI+.5*Math.sin(t*.45+i*1.7),.06*Math.sin(t+i)]}
    show(k,v);if(v)put(k,p,r,s);if(k==='main')c.mainM=[p,r,s]}
  /* falling masks: the balcony crowd loses one after another, eight of them close to us */
  if(!c.fallM){c.fallM=1}
  c.fal.forEach((f,i)=>{const v=!!sh.fall||t>=at(89)&&t<at(95);f.m.forEach(q=>q.visible=v);if(!v)return;const tb=at(81+i),d=t-tb,h0=f.p[1],g=9.5,tf=Math.sqrt(2*(h0-.42)/g);let y=h0+.06*Math.sin(t+i),rx=0,rz=0;if(d>0){y=d<tf?h0-.5*g*d*d:.42+.55*Math.abs(Math.sin((d-tf)*6.5))*Math.exp(-(d-tf)*3.2);const k=clamp(d/tf),b=E.out(clamp((d-tf)/.5));rx=-.5*k*k-1.0*b;rz=.35*k*(i%2?1:-1)}const nr=sm(3.0,4.6,Math.hypot(cam.position.x-f.p[0],cam.position.z-f.p[2]));const m=M4([f.p[0],y,f.p[2]],[rx,f.a+PI,rz],.95*Math.max(nr,1e-3));f.m.forEach(q=>{q.setMatrixAt(0,m);q.instanceMatrix.needsUpdate=true})});
  /* light out of the eyes of the main mask */
  {const[p,r,s]=c.mainM,m=M4(p,r,s),e=MK.EYE.main;
    /* focus on the side of the main mask that we see: face, cheek or inside */
    if(sh.face){const d=cam.position.clone().sub(V(...p)),k=V(0,0,1).transformDirection(m).dot(d.clone().normalize());c.o.f=d.length()-num(s,0)*(k>0?Math.hypot(.58*k,.6*Math.sqrt(1-k*k)):mix(.6,-.58,sm(0,.45,-k)))}
    const on=c.hero.main[0].visible&&!sh.red&&t<at(92);c.eyeB.forEach((b,i)=>{b.visible=on;const q=V((i?1:-1)*e[0],e[1],.40).applyMatrix4(m);b.position.copy(q);b.rotation.set(r[0]+.02,r[1]+(i?.10:-.10),0,'YXZ');b.scale.set(.42,.20,.75);b.material.uniforms.uA.value=.55*voc});c.eyeG.forEach((g,i)=>{g.visible=on;g.position.copy(V((i?1:-1)*e[0],e[1],.22).applyMatrix4(m));g.rotation.set(r[0],r[1],r[2],'YXZ');g.scale.set(1.3,.65,1);g.material.color.setRGB(3.2*voc+.02,1.7*voc+.008,.55*voc)})}
  /* the sun */
  const ig=t>=at(25)?Math.exp(-(t-at(25))*1.1):0,ig2=t>=at(65)?Math.exp(-(t-at(65))*1.1):0,end=sm(at(79,8),at(81),t)*(t<at(81)?1:0);
  let sun=t<at(9)?0:t<at(17)?mix(.10,.45,(t-at(9))/(8*bar)):t<at(24)?mix(.5,.95,(t-at(17))/(7*bar))+.35*kick:t<at(25)?0:t<at(41)?1.35+.75*kick+1.3*ig:t<at(49)?1.0+.25*kick:t<at(57)?.05:t<at(64)?mix(.4,1.1,(t-at(57))/(7*bar))+.3*kick:t<at(65)?1.25+.35*sn:t<at(81)?1.5+.9*kick+1.3*ig2:t<at(89)?.75+.2*kick:.6*(1-sm(at(89),at(97),t));sun=sun*(1-ec)+end*3.4;W.uSun.value=sun;
  const dn=sm(at(62),at(64,3),t)*(t<at(65)?1:0),sy=mix(SUNY,3.45,E.io(dn));c.sun.position.y=sy;c.chn.position.y=sy-SUNY;c.sun.scale.setScalar(mix(2.1,2.75,E.io(dn))*(1+.03*kick*(drop?1:.3)));const dx=cam.position.x,dz=cam.position.z,hd=Math.hypot(dx,dz);c.sun.rotation.set(H?Math.atan2(sy-cam.position.y,Math.max(hd,.8))*(sh.m==='spiral'?1:.75):0,H?Math.atan2(dx,dz):0,0,'YXZ');
  c.ray2.rotation.z=PI/32+(drop?S.steps('kick',t,.2,E.out5)*PI/32:t*.02);c.ecl.visible=ec>.001;c.ecl.position.x=(1-E.io(ec))*3.0;c.cor.material.uniforms.uA.value=Math.max(ec*1.15+ecl2*1.5,Math.min(1.6,sun*.42)+end*1.2);c.cor.material.uniforms.uE.value=ec;
  c.beam.visible=H&&!drop&&!ec&&t>at(9)&&t<at(49);c.beam.material.uniforms.uA.value=.085*sm(at(9),at(10,8),t);c.beam.position.y=sy;c.beam.scale.set(1,sy/SUNY,1);
  /* curtains */
  const op=W.uOpen.value,zp=z=>S.first+(45-z)/29.6*(at(9)-S.first);for(let k=0;k<6;k++){const z=14.2+k*4.4,tp=zp(z);let v=E.io(clamp((t-(tp-3.9))/3.1));if(t>at(89)){const u=clamp((t-at(89))/(S.dur-at(89)));let zz=mix(6.4,46,E.io(u));v=1-E.io(clamp((zz-z-1.6)/6.5))}op[k]=v*(1+.012*kick)}if(H&&sh.cur&&op[0]<.0015&&cam.position.z>14.7)c.H.visible=c.mir.on=false;c.cur.visible=H&&(t<at(11)||t>at(88)||cam.position.z<14&&!sh.down);
  /* drops of gold */
  const da=d2?sm(at(65),at(66),t):t>=at(89)?sm(at(90),at(93),t)*(1-sm(at(97),at(100),t))*.7:0,fz=at(72,3);c.drop.visible=H&&da>.01;c.dropU.uDa.value=da*(sh.ecl?1.6:1);c.dropU.uDt.value=t<fz?w:t<at(75)?S.wt(fz)+(t-fz)*.05:w;
  /* light in the hall */
  const red=sh.red?1:0;let env=.30,ke=.9,pl=26*Math.min(sun,3),dim=1;if(sh.cur===1){const q=sm(14.6,18.6,t);env=.24+.10*q;ke=.25+.7*q}if(t>=at(9)&&t<at(17)){env=mix(.16,.34,(t-at(9))/(8*bar));ke=mix(.5,1.2,(t-at(9))/(8*bar))}if(t>=at(17)&&t<at(24)){env=.38+.08*kick;ke=1.2}if(sh.halo){env=.20;ke=.30;pl=34}if(drop){env=.56+.12*kick;ke=1.8+.6*kick}if(portrait){env=.40;ke=1.7}if(red){env=.022;ke=.0}if(t>=at(57)&&t<at(65)){env=.40;ke=1.4}if(ecl2>0){env=mix(env,.30,ecl2);ke=mix(ke,.55,ecl2);pl=60*ecl2}if(sh.fall){env=.34;ke=1.3}if(sh.last){const f=1-sm(at(91),at(99),t);env=.04+.26*f;ke=.15+1.0*f}
  if(set!=='H'){env=.55+.12*kick;ke=1.5+.5*kick;pl=0}
  scene.environmentIntensity=env;scene.environmentRotation.set(0,t*.06+Math.atan2(cam.position.x-o.l.x,cam.position.z-o.l.z),0);W.uDim.value=dim;
  const vd=cam.position.clone().sub(o.l).setY(0).normalize().applyAxisAngle(V(0,1,0),-.75),f=set==='H'?V().copy(o.l).multiplyScalar(sh.m==='tier'||sh.m==='back'||sh.halo?1:.55):V().copy(o.l).lerp(cam.position,.3),R_=portrait||sh.halo||sh.fall||t<at(17)&&t>at(9)?6:sh.duel?5:13;c.key.target.position.copy(f);c.key.position.copy(f).addScaledVector(vd,14).add(V(0,11,0));if(set==='Q')c.key.position.copy(cam.position).add(V(2,3,3));c.key.intensity=ke;
  const k=c.key.shadow.camera;if(k.right!==R_){k.left=k.bottom=-R_;k.right=k.top=R_;k.near=1;k.far=50;k.updateProjectionMatrix()}
  c.pl.position.set(0,sy,0).addScaledVector(V(dx,0,dz).normalize(),2.4);c.pl.intensity=pl;c.pl2.position.copy(cam.position).add(V(0,sh.cur===1?5.5:2.2,sh.cur===1?-1.2:0));c.pl2.intensity=sh.cur===1?0:set==='D'?14:set==='Q'?20:sh.cur===2?6:0;if(set==='D')c.pl2.position.z-=5;if(set==='Q')c.pl2.position.z-=4;
  {const cu=sh.cur===1||sh.cur===2,sp=c.spot;sp.shadow.autoUpdate=!!(red||cu);if(red){sp.color.set('#ff2a24');sp.angle=.72;sp.penumbra=.35;sp.position.set(0,1.0,11.6);sp.target.position.set(0,6.0,-13);sp.intensity=120*sm(at(49),at(49,8),t)*(1-sm(at(56,8),at(57),t)*.6)}
   else if(cu){const z=cam.position.z;sp.color.set('#ffd6a0');sp.angle=.36;sp.penumbra=1;if(sh.cur===1)sp.position.set(-.9,3.6,z+.4);else sp.position.set(-1.6,4.6,z+.8);sp.target.position.set(.3*Math.sin(t*.4),2.75+.2*Math.sin(t*.3),z-5.5);sp.intensity=(sh.cur===1?74*sm(.4,3.2,t)*(1-.6*sm(15.8,17.4,t)):mix(26,85,sm(at(92),at(94),t))*(1-sm(at(97),at(101),t)))*(1+.10*kick)}else sp.intensity=0;}
  c.flM.value=(red?.18:1)*(sh.last?1-sm(at(90),at(98),t):1)*(ecl2?1-.7*ecl2:1);c.cry.visible=t>at(9);
  scene.fog.density=set==='D'?.030:set==='Q'?.028:.012;
  /* picture */
  L.mmPer=set==='H'?95:80;L.aoR=portrait||sh.duel?.35:.9;L.expo=1.12;L.sat=1.06;L.bloom=.085+.03*(drop?kick:0);L.streak=.05+.05*(drop?sn:0);L.ca=drop?.35:.2;
  if(t>=at(25)&&t<at(25)+.7)L.expo*=1+.9*Math.exp(-(t-at(25))*7)*(c.calm?.3:1);if(t>=at(65)&&t<at(65)+.7)L.expo*=1+1.0*Math.exp(-(t-at(65))*7)*(c.calm?.3:1);if(end>0)L.expo*=1+.7*end*end+1.6*end**8;if(t>=at(81)&&t<at(82))L.expo*=1+2.4*Math.exp(-(t-at(81))*3.4);
  L.fade=sm(0,2.6,t)*(1-sm(S.dur-7,S.dur-1,t));
}
/* the lyrics: fill: how much of the screen's width the text takes (wide screen, phone); rows of every line, [number of words, width of the row]; tall: for phones held upright */
const LY={fill:[.416,.546],rows:{"You're the one 'til my tan fades away":[[3,1],[5,1]],"Get on a train and we'll be strangers again":[[4,1],[3,.62],[2,1]],"We'll be strangers again":[[2,.5],[1,1],[1,.42]]},
  tall:{"You're the one 'til my tan fades away":[[3,1],[3,.8],[2,1]],"Get on a train and we'll be strangers again":[[4,1],[3,.8],[1,1],[1,.5]],"We'll be strangers again":[[2,.6],[1,1],[1,.5]]}};
const FZ=[[25,8.4],[27,8.4],[29,8.4],[65,8.6],[67,8.1],[69,8.5],[75,8.5]];
const build0=build;build=c=>{build0(c);const T1=c.T1=c.tierList;c.fal=[...Array(8)].map((_,i)=>{const A=(-30+180*(i+.35)/8)*PI/180,sd=i%2?1:-1,X=-Math.sin(A)*2.3+Math.cos(A)*sd*(1.9+.4*hash(i*3.3)),Z=-Math.cos(A)*2.3-Math.sin(A)*sd*(1.9+.4*hash(i*3.3)),a=Math.atan2(-X,-Z)+PI,k=['volto','moth','stag','volto','moth','stag','volto','moth'][i],p=[X,3.0+1.0*hash(i*5.7),Z],SK=c.SK;const m=[mesh(MK.shell(k,.55),SK[k],[M4(p)],{iA:[4,[-9,hash(i),1,i%2]]}),mesh(MK.gold(k,.55),SK.gold,[M4(p)],{iA:[4,[-9,hash(i),1,i%2]]})];m.forEach(q=>{q.frustumCulled=false;c.H.add(q)});return{p,a:A-PI,m}})};
VJ.run({song:'Sunburn',title:'The Last Masquerade',still:21,mirror:{y:0},look:{mmPer:95,aoR:.8},freeze:S=>FZ.map(([b,s])=>[S.at(b,s),S.at(b,10)]),build:c=>{build(c);c.ly=LYRICS.make(c,LY)},update,over:(t,c,g)=>c.gate?null:c.ly.draw(g),shots,moves});
})();
