/* Our own masks, sculpted as height fields: half sun / half moon, stag, moth, a face with no mouth, and the face of the sun. */
'use strict';
window.MASKS=(()=>{
const {T,PI,TAU,clamp,mix,sm,hash}=VJ,{Geo}=ORN;
const G=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2)-(((y-cy)/sy)**2)),pw=(x,p)=>Math.pow(Math.max(0,x),p);
/* eyes: centre x, centre y, half length, height above, height below, tilt */
const EYE={main:[.292,.150,.150,.070,.046,.20],stag:[.300,.300,.128,.060,.050,.42],moth:[.330,.170,.150,.098,.080,.10],volto:[.285,.150,.155,.058,.050,.10],sun:[.290,.150,.150,.001,.001,.12]};
/* a human face; o.lips 0-1, o.nose, o.closed for sleeping eyes */
function face(x,y,o={}){
  const a=Math.abs(x),lips=o.lips??1,ns=o.nose??1;
  let z=.62*Math.sqrt(Math.max(.02,1.03-(x/.80)**2-((y-.02)/1.36)**2));
  z+=.030*G(a,y,.20,.62,.26,.22)-.035*G(a,y,.64,.36,.14,.22);                                  // forehead, temples
  z-=.150*G(a,y,.275,.150,.150,.098)+.055*G(a,y,.135,.175,.062,.085);                          // eye sockets
  {const t=clamp((a-.055)/.50),b=.318+.070*Math.sin(t*PI*.86)-.03*t;z+=(.066*(1-t*.55))*Math.exp(-(((y-b)/(.050+.02*t))**2))*sm(.02,.10,a)*(1-sm(.50,.66,a))}   // brow
  if(o.closed){z+=.098*G(a,y,.285,.140,.125,.074);const c=.118-.046*Math.cos(clamp((a-.285)/.15,-1,1)*PI*.5);z-=.040*Math.exp(-(((y-c)/.021)**2))*sm(.175,.11,Math.abs(a-.285));z+=.012*Math.exp(-(((y-c+.034)/.022)**2))*sm(.175,.11,Math.abs(a-.285))}
  else z+=.026*Math.exp(-(((Math.hypot((a-.29)/.165,(y-.15)/.085)-1)/.30)**2));                  // raised lids
  {const t=clamp((.30-y)/.49),h=mix(.050,.245,pw(t,1.25))*ns*sm(.40,.22,y)*sm(-.262,-.198,y),w=mix(.050,.074,t);                 // nose
   z+=h*(.80*Math.exp(-pw(a/w,2.3)*.8)+.20*Math.exp(-((a/(w*2.3))**2)));z+=ns*(.078*G(a,y,.083,-.176,.040,.040)+.030*G(x,y,0,-.155,.050,.055)-.05*G(a,y,.045,-.232,.026,.018))}
  z+=.060*G(a,y,.43,-.015,.19,.13)-.034*G(a,y,.44,-.36,.16,.17);                               // cheekbones, hollows
  z+=lips*.052*G(x,y,0,-.43,.25,.17);
  if(lips>0){const my=-.428+.016*Math.cos(clamp(a/.2)*PI*1.6)*.6-.010*G(x,y,0,-.43,.05,.2),tp=pw(1-(a/.215)**2,.9),ub=my+.047-.020*(a/.2)**2-.014*G(x,0,0,0,.028,1);   // lips
    z+=lips*tp*(.054*Math.exp(-(((y-ub)/.030)**2))+.066*(1-.12*G(x,0,0,0,.02,1))*Math.exp(-(((y-(my-.054+.03*(a/.2)**2))/.040)**2))-.060*Math.exp(-(((y-my)/.0115)**2)));z-=lips*.026*G(a,y,.218,-.425,.030,.030);
    z-=lips*(.016*G(x,y,0,-.318,.020,.052)-.007*G(a,y,.036,-.318,.016,.05))}
  z+=.088*G(x,y,0,-.775,.17,.125)-lips*.044*G(x,y,0,-.592,.13,.048);                            // chin
  return z}
const wF=y=>.735*pw(1-pw(Math.abs((y-.20)/(y>.20?.84:1.20)),y>.20?2.5:1.85),y>.2?.5:.60);
/* stag: long muzzle, wide eyes */
function stag(x,y){const a=Math.abs(x);let z=.50*Math.sqrt(Math.max(.02,1.03-(x/.74)**2-((y-.25)/1.5)**2));const t=clamp((.55-y)/1.45);
  z+=mix(.10,.50,pw(t,1.2))*Math.exp(-pw(a/mix(.19,.225,t),2.8))*sm(.85,.45,y);z-=.13*G(a,y,.29,.30,.15,.12);z+=.09*G(a,y,.27,.47,.17,.07)+.07*G(a,y,.40,.13,.14,.12)-.07*G(a,y,.33,-.22,.13,.30);
  z+=.026*Math.exp(-(((Math.hypot((a-.30)/.14,(y-.30-.4*(a-.3))/.075)-1)/.30)**2));z+=.10*G(x,y,0,-.86,.21,.11)-.09*G(a,y,.105,-.83,.045,.030)-.05*G(x,y,0,-.99,.016,.10);z+=.030*G(x,y,0,.62,.05,.26);return z}
const wS=y=>y>.42?.60*pw(1-pw((y-.42)/.60,2.4),.5):mix(.60,.262,sm(.42,-.55,y))*pw(1-pw(Math.max(0,-.72-y)/.36,2.6),.5);
/* moth: two pairs of wings, outline as radius over the angle */
const wM=a=>{const d=a*180/PI,g=(c,s,h)=>h*Math.exp(-(((d-c)/s)**2));return(.40+g(27,34,.80)+g(54,16,.13)+g(-46,24,.52)-g(-12,9,.10)+g(80,16,-.12))*(1+.014*Math.cos(d*.72))};
const moth=(x,y)=>{const r=Math.hypot(x,y),a=Math.atan2(y,Math.abs(x)),k=r/wM(a);return .40-.40*x*x-.05*y*y+.045*Math.cos(a*22)*k*k*.35-.05*G(Math.abs(x),y,.33,.17,.17,.12)+.03*Math.exp(-(((Math.hypot((Math.abs(x)-.33)/.17,(y-.17)/.11)-1)/.25)**2))+.10*Math.exp(-((x/.10)**2))*sm(.62,.1,Math.abs(y))};
const FN={main:face,volto:(x,y)=>face(x,y,{lips:0,nose:.82}),sun:(x,y)=>face(x,y,{closed:1}),stag,moth},WD={main:wF,volto:wF,sun:wF,stag:wS};
/* shell with 2 sides; the shader cuts the eyes and paints the inside */
function shell(k,q=1){const g=new Geo(),f=FN[k];if(k==='moth'){for(const s of[-1,1])g.grid(Math.round(70*q),Math.round(34*q),(u,v)=>{const a=(u-.5)*PI*.985,r=wM(a)*pw(v,.8)+.001,x=Math.cos(a)*r,y=Math.sin(a)*r;return[s*x,y,f(x,y)]},{flip:s>0});return g.build()}
  const w=WD[k],y0=k==='stag'?1.015:1.035,y1=k==='stag'?-1.075:-.995;return g.grid(Math.round(110*q),Math.round(150*q),(u,v)=>{const y=mix(y1,y0,.5-.5*Math.cos(v*PI)),x=(2*u-1)*w(y);return[x,y,f(x,y)]}).build()}
/* gold: edge, eye rims and whatever grows out of the mask */
const ray=(g,a,r0,len,w,wave,z=.12,cx=0,cy=0)=>g.grid(4,18,(u,v)=>{const s=2*u-1,k=w*pw(1-v,.75)*(v<.12?mix(.75,1,v/.12):1),r=r0+len*v,o=wave*Math.sin(v*PI*2.1)*(.35+v*.65),x=r,y=o+s*k;return[cx+Math.cos(a)*x-Math.sin(a)*y,cy+Math.sin(a)*x+Math.cos(a)*y,z-.10*v+.055*(1-Math.abs(s))*(1-v*.6)]});
function gold(k,q=1){const g=new Geo(),f=FN[k],E=EYE[k],sd=q<.6?5:8,n=q<.6?40:120;
  if(k==='moth'){for(const s of[-1,1]){const p=[];for(let i=0;i<=n;i++){const a=(i/n-.5)*PI*.985,r=wM(a),x=Math.cos(a)*r,y=Math.sin(a)*r;p.push([s*x,y,f(x,y)])}g.tube(p,()=>.018,sd);
      const an=[];for(let i=0;i<=18;i++){const v=i/18;an.push([s*(.06+.62*v*v+.10*v),.42+.92*v-.10*v*v,.42+.20*v-.25*v*v])}g.tube(an,v=>.026*(1-v*.8),sd);if(q>.3)for(let i=3;i<18;i++){const p0=an[i],l=.17*Math.sin(i/18*PI)+.03;for(const e of[-1,1])g.tube([p0,[p0[0]+s*e*l*.6,p0[1]+l*.45,p0[2]],[p0[0]+s*e*l,p0[1]+l*.95,p0[2]-.02]],v=>.009*(1-v*.8),4)}}
    for(let i=0;i<9;i++){const v=i/8,y=mix(.44,-.66,v),r=.085*Math.sin((v*.86+.14)*PI)**.6+.012;g.ball([0,y,f(0,y)+.03],r,q<.6?8:14,0,.80)}}
  else{const w=WD[k],p=[],y0=k==='stag'?1.0198:1.0398,y1=k==='stag'?-1.0798:-.9998;for(let i=0;i<=n;i++){const a=i/n*TAU,y=mix(y1,y0,.5+.5*Math.cos(a)),x=Math.sign(Math.sin(a)||1)*w(y);p.push([x,y,f(x,y)-.004])}g.tube(p,()=>k==='sun'?.001:.017,sd)}
  if(k!=='sun')for(const s of[-1,1]){const p=[],m=q<.6?20:44;for(let i=0;i<=m;i++){const a=i/m*TAU,c=Math.cos(a),h=pw(1-c*c,.72)*(Math.sin(a)>0?E[3]:-E[4]),x=E[0]+E[2]*c,y=E[1]+h+E[5]*(x-E[0]);p.push([s*x,y,f(x,y)+.004])}g.tube(p,()=>.0125,sd)}
  if(k==='main'){ // left: the sun's rays. right: a horn of the moon with small stars
    const R=a=>{const y=Math.sin(a)*1.0,x=wF(clamp(y,-.97,1.0));return Math.hypot(x*Math.sign(Math.cos(a)||1)*Math.min(1,Math.abs(Math.cos(a))*3+.0),y)};
    for(let i=0;i<13;i++){const a=PI*.5+(i+.5)/13*PI*.98,y=Math.sin(a),x=-wF(clamp(y*.97,-.96,1.0)),l=Math.hypot(x,y*.97),b=Math.atan2(y*.97,x);ray(g,b,l-.04,i%2?.40:.62,i%2?.085:.10,i%2?0:.055,f(x*.98,y*.95)-.03)}
    const h=[],h2=[];for(let i=0;i<=44;i++){const v=i/44,a=mix(1.72,-1.52,v);h.push([.10+Math.cos(a)*1.10,Math.sin(a)*1.22,.10-.10*Math.cos(a)]);h2.push([.10+Math.cos(a)*(1.10+.10*Math.sin(v*PI)),Math.sin(a)*(1.22+.10*Math.sin(v*PI)),.16-.10*Math.cos(a)])}
    g.tube(h,v=>.005+.135*pw(Math.sin(v*PI),1.25),q<.6?8:18,{prof:a=>1-.32*pw(Math.cos(a+2.2),1.5)});g.tube(h2,v=>.004+.020*Math.sin(v*PI),6);
    if(q>.5)for(let i=0;i<5;i++){const a=1.05-i*.42,x=.10+Math.cos(a)*1.50,y=Math.sin(a)*1.58,r=.055+.03*hash(i*3.1);for(let j=0;j<4;j++)ray(g,j*PI/2+.0,.004,r*1.9,r*.34,0,.06,x,y);g.ball([x,y,.08],r*.42,8,0,1);g.tube([[.10+Math.cos(a)*1.24,Math.sin(a)*1.36,.08],[x,y,.07]],()=>.004,4)}}
  if(k==='stag')for(const s of[-1,1]){const T_=(p,r0,r1)=>g.tube(p.map(([x,y,z])=>[s*x,y,z]),v=>mix(r0,r1,v)*(1+.05*Math.sin(v*40)),q<.6?6:12,{prof:a=>1+.07*Math.cos(a*5)});
      const cr=(P,m=14)=>{const c=new T.CatmullRomCurve3(P.map(p=>new T.Vector3(...p)));return c.getPoints(m).map(v=>[v.x,v.y,v.z])};
      const b=[[.20,.86,.34],[.34,1.18,.26],[.66,1.52,.06],[.98,1.96,-.04],[.98,2.50,.02],[.74,2.98,.12]];T_(cr(b,34),.085,.012);
      T_(cr([[.27,1.02,.30],[.30,1.22,.54],[.24,1.48,.74]]),.052,.008);T_(cr([[.55,1.42,.12],[.52,1.72,.30],[.40,2.02,.42]]),.050,.007);T_(cr([[.86,1.78,.0],[1.16,1.98,.10],[1.32,2.32,.16]]),.048,.007);T_(cr([[1.0,2.20,-.02],[.82,2.40,.10],[.62,2.62,.16]]),.042,.006);T_(cr([[1.0,2.46,.0],[1.20,2.66,.04],[1.24,2.98,.10]]),.040,.006);g.ball([s*.20,.86,.33],.105,12,0,.7);
      g.grid(8,12,(u,v)=>{const w=.15*pw(Math.sin(pw(v,.8)*PI),.8),e=(2*u-1);return[s*(.52+.52*v-.05*v*v+e*w*.30),.62+.10*v+.16*v*v+e*w,.06+.14*v-.16*(1-e*e)*w/.15*.6]},{flip:s<0})}
  if(k==='sun')for(let i=0;i<32;i++){const a=(i+.5)/32*TAU,o=i%2;ray(g,a,1.16,o?.95:.62,o?.115:.135,o?.10:0,-.02)}
  return g.build()}
const glE=k=>{const e=EYE[k].map(v=>v.toFixed(4));return`float eye_(vec2 p){vec2 q=vec2(abs(p.x)-${e[0]},p.y-${e[1]});q.y-=${e[5]}*q.x;float h=1.-pow(q.x/${e[2]},2.);if(h<=0.)return 9.;h=pow(h,.72);return(q.y>0.?q.y/${e[3]}:-q.y/${e[4]})/h-1.;}\n`};
return{EYE,FN,WD,wM,face,shell,gold,glE,ray};
})();
