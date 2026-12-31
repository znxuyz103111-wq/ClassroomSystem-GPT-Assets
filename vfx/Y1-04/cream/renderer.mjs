// Actual one-frame cream effect renderer, offline.
export default (function renderFrame(sprites,f){
const N=512,C=255.5,TAU=Math.PI*2,p=new Float32Array(N*N*4),q=x=>Math.max(0,Math.min(1,x)),sm=(a,b,x)=>{let t=q((x-a)/(b-a));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
if(f===63)return new Uint8Array(N*N*4);
function over(x,y,R,G,B,a){if(x<0||y<0||x>=N||y>=N||a<=.0001)return;let j=(y*N+x)*4;let t=1-q(a);p[j]=R*a+p[j]*t;p[j+1]=G*a+p[j+1]*t;p[j+2]=B*a+p[j+2]*t;p[j+3]=a+p[j+3]*t}
function glow(x0,y0,sx,sy,color,a,rot=0){if(a<=0)return;let r=Math.ceil(Math.max(sx,sy)*3.6),co=Math.cos(rot),si=Math.sin(rot);for(let y=Math.max(0,Math.floor(y0-r));y<Math.min(N,y0+r);y++)for(let x=Math.max(0,Math.floor(x0-r));x<Math.min(N,x0+r);x++){let dx=x-x0,dy=y-y0,u=co*dx+si*dy,v=-si*dx+co*dy;let g=Math.exp(-.5*((u/sx)**2+(v/sy)**2));let t=a*g;if(t>.001)over(x,y,...color,t)}}
function ring(r,w,a,col,wiggle=0){if(a<=.001)return;let lim=Math.ceil(r+4*w+wiggle);for(let y=Math.max(0,Math.floor(C-lim));y<Math.min(N,C+lim);y++)for(let x=Math.max(0,Math.floor(C-lim));x<Math.min(N,C+lim);x++){let dx=x-C,dy=y-C,rr=Math.hypot(dx,dy),th=Math.atan2(dy,dx),d=rr-r-wiggle*(Math.sin(5*th+.06*f)*.62+Math.sin(9*th-.12*f)*.38);let g=Math.exp(-.5*(d/w)**2);if(g*a>.001)over(x,y,...col,g*a)}}
function draw(s,x0,y0,ang,width,length,bend,a,flip=1,tint=[255,244,231],tintA=.06){
 if(a<=.002||width<.6||length<.6)return;let sx=width/s.w,sy=length/s.h,[ax,ay]=s.anchor,co=Math.cos(ang),si=Math.sin(ang);
 let lim=Math.ceil(Math.hypot(width,Math.max(length,Math.abs(s.h-ay)*sy))+Math.abs(bend)+3);
 for(let y=Math.max(0,Math.floor(y0-lim));y<Math.min(N,y0+lim);y++)for(let x=Math.max(0,Math.floor(x0-lim));x<Math.min(N,x0+lim);x++){
   let dx=x+.5-x0,dy=y+.5-y0,xx=co*dx+si*dy,yy=-si*dx+co*dy,v=ay+yy/sy,U=q((ay-v)/s.h);
   let u=ax+flip*(xx-bend*U*U)/sx;if(u<0||v<0||u>=s.w-1||v>=s.h-1)continue;
   let ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,sum=[0,0,0,0];
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){let k=((iy+j)*s.w+ix+i)*4,wt=(i?fx:1-fx)*(j?fy:1-fy)*s.p[k+3]/255;sum[3]+=wt;for(let c=0;c<3;c++)sum[c]+=s.p[k+c]*wt}
   if(sum[3]>.0001){let alpha=sum[3]*a;over(x,y,lerp(sum[0]/sum[3],tint[0],tintA),lerp(sum[1]/sum[3],tint[1],tintA),lerp(sum[2]/sum[3],tint[2],tintA),alpha)}
 }
}
function star(x0,y0,r,a,tint){if(a<=0)return;let rr=Math.ceil(r*2.8);for(let y=Math.max(0,Math.floor(y0-rr));y<Math.min(N,y0+rr);y++)for(let x=Math.max(0,Math.floor(x0-rr));x<Math.min(N,x0+rr);x++){let dx=Math.abs(x-x0),dy=Math.abs(y-y0),g=Math.max(Math.exp(-.5*((dx/r)**2+(dy/(.18*r+.4))**2)),Math.exp(-.5*((dy/r)**2+(dx/(.18*r+.4))**2)));let alpha=g*a;if(alpha>.003)over(x,y,...tint,alpha)}}
if(f<=2){glow(C,C,1.6+.95*f,1.6+.95*f,[255,247,229],.95);let o=new Uint8Array(N*N*4);for(let i=0;i<p.length;i+=4)if(p[i+3]>.003){o[i+3]=Math.round(p[i+3]*255);if(o[i+3]>0)for(let c=0;c<3;c++)o[i+c]=Math.round(p[i+c]/p[i+3])}return o}
// 1. Expanding warm cream-lit bloom, tucked behind the actual fluid.
let e=sm(1,13,f)*(1-sm(23,42,f)),g=sm(1,19,f);
glow(C,C,12+58*g,12+58*g,[247,139,193],.50*e);
glow(C,C,9+34*g,9+34*g,[255,212,207],.30*e);
if(f<11)glow(C,C,3.5+2.2*(f-2),3.5+2.2*(f-2),[255,246,230],.84*(1-sm(6,11,f)));
glow(C,C,7+23*g,7+23*g,[255,249,222],.65*e);
let wave=sm(3,10,f)*(1-sm(17,36,f)),radius=16+Math.min(165,(f-2)*6);
ring(radius,4.5+4*g,.24*wave,[255,217,208],3.5*wave);
ring(radius+9,2.1,.26*wave,[255,251,229],2.0);
// Three champagne-pink wet-lumen arcs follow the expanding cream, not a second explosion.
let streak=sm(7,14,f)*(1-sm(20,33,f));
for(let k=0;k<3;k++){let rr=28+Math.max(0,f-4)*5.8+k*12,a0=-1.6+k*TAU/3+.045*f,span=.55+.10*k;for(let j=0;j<26;j++){let z=j/25,aa=a0+(z-.5)*span,fade=Math.sin(Math.PI*z)**1.3;glow(C+rr*Math.cos(aa),C+rr*Math.sin(aa),2.1+2.6*fade,.65+1.0*fade,k===1?[255,249,230]:[255,188,218],.15*streak*fade,aa+Math.PI/2)}}
// 2. Distinct curved cream jets; nonlinear bend increases as the cream stretches out.
const jets=[
 [0,-1.47,2,118,150,1,15],[1,-.87,5,48,172,-1,23],
 [2,-.18,4,106,128,1,-20],[1,.38,3,45,171,1,24],
 [0,1.02,5,101,143,-1,-15],[2,1.67,2,102,125,1,20],
 [1,2.27,6,46,163,-1,-23],[0,2.86,3,113,146,1,14],
 [1,3.51,4,46,169,-1,21],[2,4.02,5,100,120,-1,-20]
];
function jet(i){
 let [kind,a0,start,width,len,flip,bend]=jets[i];if(f<start)return;
 let grow=sm(start,19,f),peel=sm(19,43,f),out=sm(start,42,f),a=a0+.10*Math.sin(i*1.7)+(.15+.05*Math.sin(i))*peel*(flip>0?1:-1);
 let r=6+54*grow+47*peel,alpha=sm(start,start+6,f)*(1-sm(19,43+(i%3)*2,f));
 let w=width*(.14+.86*grow)*(.99-.45*peel),l=len*(.10+.83*grow)*(.99-.56*peel);
 let cx=C+Math.cos(a)*r,cy=C+Math.sin(a)*r+5*peel*peel;
 draw(sprites[kind],cx,cy,a+Math.PI/2,w,l,bend*(.3+.7*grow)+flip*18*peel,alpha*.92,flip,i%3===0?[234,172,190]:i%3===1?[255,243,214]:[234,247,237],.15);
}
// rear group, with taper glow behind each source fork
for(let i of [1,3,6,8,2])jet(i);
// 3. Swelling folded volume at core. Irregular shapes in opposite directions, not a fixed ring.
let coreGrow=sm(1,15,f),coreA=sm(2,9,f)*(1-sm(14,30,f)),t=sm(10,32,f);
draw(sprites[2],C-9,C+18,.53+.28*t,24+77*coreGrow,25+100*coreGrow,-9*t,coreA*.81,1,[255,235,224],.07);
draw(sprites[2],C+15,C-11,3.28-.26*t,24+82*coreGrow,25+92*coreGrow,10*t,coreA*.73,-1,[255,220,228],.08);
draw(sprites[0],C+8,C+25,-.25+.36*t,20+76*coreGrow,22+82*coreGrow,8*t,coreA*.65,-1,[255,246,226],.06);
for(let i of [0,4,5,7,9])jet(i);
// 4. Real independent cream droplets, each with velocity, gravity, spin and drag.
// They originate near the jets and gradually vanish rather than teleport.
let state=41028;
function rnd(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
for(let i=0;i<83;i++){
 let a=rnd()*TAU,start=3+rnd()*14,life=23+rnd()*28,vel=4.7+rnd()*4.8,startR=10+rnd()*55,sz=6+rnd()*26,spin=(rnd()-.5)*.22,kind=3+Math.floor(rnd()*7),flip=rnd()>.5?1:-1;
 let dt=f-start;if(dt<0||dt>=life)continue;let pr=dt/life,travel=startR+vel*dt*(1-.34*pr),x=C+Math.cos(a)*travel,y=C+Math.sin(a)*travel+.060*dt*dt;
 let r=Math.hypot(x-C,y-C),alpha=sm(0,3,dt)*(1-sm(.53,1,pr))*(1-sm(205,239,r));
 if(alpha<=.002)continue;let width=sz*(1-.35*pr),height=width*(1.15+.45*(1-pr));if(kind===3||kind===6)height*=.72;
 // Low warm glint under the material to preserve edge visibility on dark scenes.
 if(i%3===0)glow(x,y,width*.47,width*.52,[255,188,213],.21*alpha);
 draw(sprites[kind],x,y,a+Math.PI/2+spin*dt,width,height,0,alpha*.95,flip,i%3?[255,243,226]:[255,203,223],.06);
 if(i%6===0&&pr<.75){star(x-3,y-3,2.0+width*.14,alpha*.59,[255,255,235])}
}
// 5. Last tiny syrup-glints. Keep them subordinate to cream and do not use star-shaped candy.
for(let i=0;i<28;i++){
 let a=rnd()*TAU,start=9+rnd()*15,life=12+rnd()*26,vel=2.9+rnd()*3.7,dt=f-start;
 if(dt<0||dt>=life)continue;let pr=dt/life,r=36+vel*dt,x=C+Math.cos(a)*r,y=C+Math.sin(a)*r+.055*dt*dt;
 let alpha=sm(0,2,dt)*(1-sm(.42,1,pr))*(1-sm(205,235,Math.hypot(x-C,y-C)));
 glow(x,y,.75+1.5*(1-pr),.75+1.5*(1-pr),[255,245,228],.63*alpha);
}
// Four tiny actual cream beads persist into the last visible frames, then fade fully.
if(f>35){let pr=sm(35,62,f);for(let k=0;k<4;k++){let a0=[.85,2.05,3.25,5.08][k],r=111+35*pr+k*10,x=C+r*Math.cos(a0),y=C+r*Math.sin(a0)+31*pr;draw(sprites[7+k%3],x,y,a0+pr*.65,7.2-k*.7,9.1-k*.7,0,.39*sm(35,41,f)*(1-.39*sm(43,58,f)),k%2?1:-1,[255,237,225],.04)}}
const o=new Uint8Array(N*N*4);
let tail=1-sm(54,63,f);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){let j=(y*N+x)*4,a=p[j+3],mask=1-sm(226,246,Math.hypot(x-C,y-C));if(Math.min(x,y,N-1-x,N-1-y)<6)mask=0;
 let A=Math.round(255*q(a*tail*mask));if(A>0&&a>.0001){o[j+3]=A;for(let c=0;c<3;c++)o[j+c]=Math.max(0,Math.min(255,Math.round(p[j+c]/a)))}}
return o
});
