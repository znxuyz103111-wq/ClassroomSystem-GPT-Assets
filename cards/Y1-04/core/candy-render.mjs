// Native-resolution candy textures, offline rendering.
export default (function renderCandy(reference,kind,size=2048){
const N=size,C=(N-1)/2,R=N*.4521484375,PI=Math.PI,TAU=2*PI,p=new Uint8Array(N*N*4),q=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,frac=x=>x-Math.floor(x),sq=x=>x*x,sm=(a,b,x)=>{let t=q((x-a)/(b-a));return t*t*(3-2*t)};
function hash(x,y,seed){let a=Math.imul(x+374761393,668265263)^Math.imul(y+seed*69,1274126177);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295}
function noise(x,y,s){let ix=Math.floor(x),iy=Math.floor(y),fx=sm(0,1,frac(x)),fy=sm(0,1,frac(y));return mix(mix(hash(ix,iy,s),hash(ix+1,iy,s),fx),mix(hash(ix,iy+1,s),hash(ix+1,iy+1,s),fx),fy)}
// Original reference contributes only native, high-pass sugar grain. No scaled source object.
// Five candidate 96px patches inside the generated disc/ring, sample at 1:1 in screen space.
const T=128,patchStarts=[[196,366],[360,565],[252,217],[646,425],[1288,126]],patches=[];
for(let [ax,ay] of patchStarts){let lum=new Float32Array(T*T),integ=new Float32Array((T+1)*(T+1));for(let y=0;y<T;y++){let row=0;for(let x=0;x<T;x++){let j=((ay+y)*reference.w+ax+x)*4;let a=reference.pixels[j+3]/255;lum[y*T+x]=a>.9?(.2126*reference.pixels[j]+.7152*reference.pixels[j+1]+.0722*reference.pixels[j+2]):128;row+=lum[y*T+x];integ[(y+1)*(T+1)+x+1]=row+integ[y*(T+1)+x+1]}}
let hi=new Float32Array(T*T);for(let y=0;y<T;y++)for(let x=0;x<T;x++){let x0=Math.max(0,x-3),x1=Math.min(T,x+4),y0=Math.max(0,y-3),y1=Math.min(T,y+4);let avg=(integ[y1*(T+1)+x1]-integ[y1*(T+1)+x0]-integ[y0*(T+1)+x1]+integ[y0*(T+1)+x0])/((x1-x0)*(y1-y0));hi[y*T+x]=Math.max(-35,Math.min(35,lum[y*T+x]-avg))}
patches.push(hi)}
function sugarTexture(x,y,seed){
let gx=Math.floor(x/T),gy=Math.floor(y/T),fx=x%T,fy=y%T;let a=patches[Math.floor(hash(gx,gy,seed)*patches.length)],b=patches[Math.floor(hash(gx+41,gy-7,seed)*patches.length)];let ox=Math.floor(hash(gx,gy,seed+7)*T),oy=Math.floor(hash(gx,gy,seed+17)*T);let u=(fx+ox)%T,v=(fy+oy)%T;if(hash(gx,gy,seed+4)>.5)u=T-1-u;if(hash(gx,gy,seed+6)>.5){let t=u;u=v;v=t}
let t=sm(0,12,fx)*sm(0,12,fy)*sm(0,12,T-1-fx)*sm(0,12,T-1-fy);
return a[v*T+u]*t+b[(y%T)*T+x%T]*(1-t)
}
const colors=kind==="disc"?[[232,92,144],[243,220,193],[87,187,171]]:[[219,68,119],[246,220,190],[86,181,166]];
function band(t){let a=frac(t),edges=[0,.39,.70,1],k=a<edges[1]?0:a<edges[2]?1:2,lo=edges[k],hi=edges[k+1],d=Math.min(a-lo,hi-a),mixT=0,c=colors[k].slice();
if(a-lo<.025){mixT=.5*(1-sm(0,.025,a-lo));let s=colors[(k+2)%3];for(let i=0;i<3;i++)c[i]=mix(c[i],s[i],mixT)}
else if(hi-a<.025){mixT=.5*(1-sm(0,.025,hi-a));let s=colors[(k+1)%3];for(let i=0;i<3;i++)c[i]=mix(c[i],s[i],mixT)}
return [c,d,(a-lo)/(hi-lo)]}
function norm(x,y,z){let n=Math.hypot(x,y,z);return [x/n,y/n,z/n]}
const L=norm(-.55,-.70,.60),L2=norm(.62,.46,.64),L3=norm(-.55,.54,.60),H1=norm(L[0],L[1],L[2]+1),H2=norm(L2[0],L2[1],L2[2]+1),H3=norm(L3[0],L3[1],L3[2]+1);
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function ellipt(x,y,sx,sy){return Math.exp(-.5*(sq(x/sx)+sq(y/sy)))}
let alphaCount=0;
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
let ux=(x-C)/R,uy=(y-C)/R,r=Math.hypot(ux,uy),t=Math.atan2(uy,ux)/(TAU),radAlpha=q((1-r)*R+.5);
let inner=kind==="ring"?.54:0;if(kind==="ring")radAlpha*=q((r-inner)*R+.5);if(radAlpha<=0)continue;
let theta=t*TAU,rx=ux/Math.max(.00001,r),ry=uy/Math.max(.00001,r);
let phase,nx,ny,nz,local,baseMix,bandNorm;
if(kind==="disc"){
 phase=3*t+.92*r+.17*r*r;
 // A low convex dome with restrained rounded optical seams; geometry remains an exact circle.
 let r0=Math.min(.9995,r),s=Math.sqrt(Math.max(.0001,1-r0*r0));
 let dzdr=-.56*r0/s,phi=TAU*(phase*3),env=sm(.04,.22,r)*(.65+.35*r)*(1-.60*sm(.92,1,r));
 let slope=-.024*TAU*3*Math.sin(phi)*env,pr=.92+.34*r,pt=3/TAU/Math.max(.08,r);
 nx=-(dzdr*rx+slope*(pr*rx-pt*ry));ny=-(dzdr*ry+slope*(pr*ry+pt*rx));nz=1;local=r;bandNorm=1;
}else{
 let mid=(1+inner)/2,tube=(1-inner)/2,rr=Math.max(-.9995,Math.min(.9995,(r-mid)/tube));let zz=Math.sqrt(Math.max(.00001,1-rr*rr));
 phase=9*t+.36*Math.asin(rr)/1.57;
 // Rounded tube; stripe twists smoothly inward through the depth.
 nx=rr*rx;ny=rr*ry;nz=zz;local=Math.abs(rr);bandNorm=zz;
 let a=.035*Math.sin(TAU*phase*3)*zz;nx-=a*ry;ny+=a*rx;
}
let n=norm(nx,ny,nz),[base,dist,u]=band(phase),nv=n[2],d1=Math.max(0,dot(n,L)),d2=Math.max(0,dot(n,L2)),h1=Math.max(0,dot(n,H1)),h2=Math.max(0,dot(n,H2)),h3=Math.max(0,dot(n,H3));
let depth=kind==="disc"?r:local,shade=(.60+.34*d1+.12*d2)*(kind==='ring'?(.73+.27*nv):1),translucency=(.23+.13*nv)*(1-.35*depth);
let soft=.28*Math.pow(h1,13)+.19*Math.pow(h2,10),hard=.84*Math.pow(h1,105)+.66*Math.pow(h2,125)+.44*Math.pow(h3,100);
// Broad softbox, sharp elongated white source and refracted outer streaks.
let sx=n[0]-H1[0],sy=n[1]-H1[1],long=(sx+sy)*.7071,short=(sx-sy)*.7071;
hard+=.47*ellipt(long,short,.17,.027);
function arc(r0,t0,radW,tW){let ad=Math.atan2(Math.sin(theta-t0),Math.cos(theta-t0));return Math.exp(-.5*(sq((r-r0)/radW)+sq(ad/tW)))}
if(kind==="disc"){
  hard+=.70*arc(.78,-2.32,.023,.19)+.44*arc(.60,-2.52,.018,.13)+.78*arc(.84,-1.26,.020,.13)
       +.58*arc(.85,.89,.021,.16)+.60*arc(.62,.39,.018,.10)+.40*arc(.44,-2.79,.021,.20);
  soft+=.22*arc(.76,-2.32,.058,.30)+.17*arc(.83,.89,.055,.25);
}else{
  const ad=(a)=>Math.atan2(Math.sin(theta-a),Math.cos(theta-a));
  hard+=.78*ellipt((r-.77),ad(-2.18),.013,.18)+.54*ellipt(r-.80,ad(-1.03),.015,.14)
        +.67*ellipt(r-.765,ad(.74),.015,.17)+.44*ellipt(r-.73,ad(2.72),.017,.16);
  soft+=.22*ellipt(r-.77,ad(-2.18),.045,.38)+.18*ellipt(r-.765,ad(.74),.05,.32);
}
let f=Math.pow(Math.max(0,1-nv),2.2),seam=Math.exp(-sq(dist/.008)),groove=Math.exp(-sq((dist-.017)/.007));
let glassLine=.28*seam*(.45+.55*d1)+.14*f; if(kind==='ring')glassLine+=.10*Math.exp(-sq((local-.85)/.09))*(.28+.72*d1);
let eR=kind==="disc"?r:local,edge=Math.exp(-sq((eR-.974)/.013)),edgeCut=Math.exp(-sq((eR-.997)/.008));
let grain=sugarTexture(x,y,kind==="disc"?24:35),micro=noise(x/12,y/12,17)-.5,coarse=noise(x/77,y/77,55)-.5;
let sparkHash=hash(x,y,77),noiseFine=(sparkHash-.5)*2.0,texture=(grain*.18+micro*4.0+coarse*8+noiseFine)*(.55+.45*(1-hard));
let clearColor=[255,246,225],hiColor=[255,253,244],color=[0,0,0];
for(let k=0;k<3;k++){
 let v=base[k]*shade;
 v=mix(v,clearColor[k],translucency*.42);
 v-=groove*9.0;
 v=mix(v,clearColor[k],.09*Math.pow(1-Math.sin(Math.PI*u),1.7));
 v=mix(v,clearColor[k],q(glassLine+edge*.39*(.35+.65*d1)));
 v=mix(v,hiColor[k],q(soft+hard+edge*.28*d1));
 v+=texture;
 // Pink and champagne transmission near lower rim; dark microscopic rim at silhouette.
 v=mix(v,[255,197,157][k],q(.08*f*(1-d1)+.08*edge));
 v=mix(v,[168,88,101][k],edgeCut*.21*(1-.65*d1));
 if(kind==='disc')v=mix(v,[255,249,222][k],.24*Math.exp(-sq((r-.952)/.004))*(.4+.6*d1));
 else {v=mix(v,[255,249,230][k],.33*Math.exp(-sq((local-.94)/.024))*(.45+.55*d1));v=mix(v,[255,230,192][k],.12*Math.exp(-sq((local-.79)/.042))*(.35+.65*d2));}
 color[k]=Math.round(Math.max(0,Math.min(255,v)));
}
let j=(y*N+x)*4;p[j+3]=Math.round(radAlpha*255);if(p[j+3]){p[j]=color[0];p[j+1]=color[1];p[j+2]=color[2];alphaCount++}
}
// Fine faceted sugar grains embedded within the candy, not outside sparkle sprites.
// Each crystal is a tiny irregular polygon with a cut-glass bright facet and darker underside.
let seed=kind==="disc"?410409:410410;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const gain=N/2048;const count=kind==="disc"?2600:1650;
for(let i=0;i<count;i++){let u=(rnd()*2-1),v=(rnd()*2-1),r=Math.hypot(u,v);if(r>.958||(kind==="ring"&&r<.58))continue;let cx=C+u*R,cy=C+v*R,rad=(1.15+Math.pow(rnd(),2.0)*9.0)*gain,rot=rnd()*TAU,cos=Math.cos(rot),sin=Math.sin(rot),bright=.22+rnd()*.49;
 let shape=rnd(),elong=.70+rnd()*.60,ss=Math.ceil(rad*1.65);
 for(let y=Math.max(0,Math.floor(cy-ss));y<Math.min(N,cy+ss);y++)for(let x=Math.max(0,Math.floor(cx-ss));x<Math.min(N,cx+ss);x++){let dx=(x-cx)/rad,dy=(y-cy)/rad,a1=(dx*cos+dy*sin),a2=(-dx*sin+dy*cos)*elong;let dist=shape>.45?Math.abs(a1)+Math.abs(a2):Math.hypot(a1,a2);if(dist>1.12)continue;let w=1-sm(.75,1.12,dist),j=(y*N+x)*4;if(p[j+3]!==255)continue;
 let side=a1+a2,fac=side<-.12?bright:side>.30?-.28*bright:bright*.12;
 if(shape>.76){let ring=Math.exp(-sq((dist-.82)/.13));fac=ring*(side<0?bright:-.24*bright)+.035;}
 if(Math.abs(side+.10)<.17&&dist<.9)fac=bright*.82;
 for(let k=0;k<3;k++)p[j+k]=Math.round(fac>0?mix(p[j+k],[255,253,235][k],w*fac):mix(p[j+k],[124,63,64][k],-w*fac));
 }
}
// Several buried tiny jewel-like glints, not protruding spikes.
seed=kind==="disc"?710:880;for(let i=0;i<36;i++){let u=(rnd()*2-1),v=(rnd()*2-1),r=Math.hypot(u,v);if(r>.92||(kind==="ring"&&r<.61))continue;let cx=C+u*R,cy=C+v*R,rad=(2.2+rnd()*2.7)*gain;for(let y=Math.floor(cy-rad*4);y<cy+rad*4;y++)for(let x=Math.floor(cx-rad*4);x<cx+rad*4;x++){if(x<0||y<0||x>=N||y>=N)continue;let j=(y*N+x)*4;if(p[j+3]!==255)continue;let dx=Math.abs(x-cx)/rad,dy=Math.abs(y-cy)/rad,a=.43*Math.max(Math.exp(-dx*1.9-dy*7),Math.exp(-dy*1.9-dx*7));for(let k=0;k<3;k++)p[j+k]=Math.round(mix(p[j+k],[255,255,247][k],a))}}
return {W:N,H:N,p,R,inner:kind==='ring'?.54:0,alphaCount}
});
