// Deterministic offline gate composition, not runtime code.
export default (function render([gate,wings,cloud,marble,foundation]){
const W=2560,H=1440,p=new Uint8Array(W*H*3),q=(x)=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,z)=>{let t=q((z-a)/(b-a));return t*t*(3-2*t)},G=(x,y,sx,sy)=>Math.exp(-.5*((x/sx)**2+(y/sy)**2));
const gateScale=.90,gw=gate.w*gateScale,gh=gate.h*gateScale,gx=(W-gw)/2,gy=-34,baseY=gy+gh;
function blend(i,r,g,b,a){if(a<=0)return;for(let c=0;c<3;c++)p[i+c]=Math.round(mix(p[i+c],[r,g,b][c],q(a)))}
function clean(a){return a<=8?0:a>=250?1:(a-8)/242}
function sample(d,x,y,cleanup=false){
if(x<0||x>d.w-1||y<0||y>d.h-1)return [0,0,0,0];
let c=d.pixels.length/(d.w*d.h),ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,vals=[0,0,0,0];
for(let v=0;v<2;v++)for(let u=0;u<2;u++){let i=(Math.min(iy+v,d.h-1)*d.w+Math.min(ix+u,d.w-1))*c,w=(u?fx:1-fx)*(v?fy:1-fy),a=c===4?(cleanup?clean(d.pixels[i+3]):d.pixels[i+3]/255):1;vals[3]+=w*a;for(let k=0;k<3;k++)vals[k]+=d.pixels[i+k]*w*a}
if(vals[3])for(let k=0;k<3;k++)vals[k]/=vals[3];return vals}
function layer(d,x0,y0,s=1,clip=null,cleanup=false){
for(let y=Math.max(0,Math.ceil(y0));y<Math.min(H,y0+d.h*s);y++)for(let x=Math.max(0,Math.ceil(x0));x<Math.min(W,x0+d.w*s);x++){
let a=sample(d,(x-x0)/s,(y-y0)/s,cleanup);let k=clip?clip(x,y):1;if(a[3]*k>0)blend((y*W+x)*3,a[0],a[1],a[2],a[3]*k)}
}
// Light through the open arch, pink-violet dusk outside.
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
let v=y/H,t=G(x-1280,y-600,590,590),h=G(x-1280,y-590,415,400),s=q(.30*v+.55*t),i=(y*W+x)*3;
let bg=[mix(166,249,s),mix(127,212,s),mix(187,224,s)];
for(let k=0;k<3;k++)p[i+k]=Math.round(mix(bg[k],[255,249,241][k],q(h*.85)));
}
// Same cloud source. Lower pink clouds establish depth behind the arch.
layer(cloud,194,550,1,(x,y)=>smooth(550,700,y)* (1-smooth(1170,1270,y))*.82,true);
// Original independent castle wings, one visible crop from each, never upsampled.
// Continuous behind gate, let the cropped mid-sections extend beyond outer screen edges.
// Wing projection is done after computing the true gate opening.

// Connected native opening mask, excluding top seam from mirrored source.
// Flood only from bottom inside the gate; source alpha controls edges.
const n=gate.w*gate.h, mask=new Uint8Array(n),queue=new Int32Array(n);
let qHead=0,qTail=0,seedI=(gate.h-1)*gate.w+Math.floor(gate.w/2),cutY=270;
mask[seedI]=1;queue[qTail++]=seedI;
while(qHead<qTail){let i=queue[qHead++],x=i%gate.w,y=Math.floor(i/gate.w);
 for(let j of [x>0?i-1:-1,x<gate.w-1?i+1:-1,y>cutY?i-gate.w:-1,y<gate.h-1?i+gate.w:-1])if(j>=0&&!mask[j]&&gate.pixels[j*4+3]<110){mask[j]=1;queue[qTail++]=j}
}
const rows=new Array(gate.h);for(let y=cutY;y<gate.h;y++){let l=gate.w,r=-1;for(let x=0;x<gate.w;x++)if(mask[y*gate.w+x]){l=Math.min(l,x);r=Math.max(r,x)}if(r-l>120)rows[y]=[l,r]}
const aperture=new Array(H);
function inside(x,y){let u=Math.round((x-gx)/gateScale),v=Math.round((y-gy)/gateScale);return u>=0&&u<gate.w&&v>=cutY&&v<gate.h&&mask[v*gate.w+u]===1}
for(let y=0;y<Math.min(H,Math.ceil(baseY));y++){
 const v=Math.round((y-gy)/gateScale),ap=rows[v];if(ap)aperture[y]=[gx+ap[0]*gateScale,gx+ap[1]*gateScale]
}
// Use actual FAR projected original wing coordinates. Slightly softened native wing texture
// is intentional peripheral depth-of-field, not new native detail. Keep opening clear.
const zoom=gw/660, farY=(y)=>297+(y-gy)/zoom,farX=(x)=>2048+(x-W/2)/zoom;
layer(wings,1280+(1320.5-2048)*zoom,gy+(10-297)*zoom,1455/wings.w*zoom,(x,y)=>{
return inside(x,y)?0:1
},true);
// Warm white-pink light and unbroken glow placed only in open area.
for(let y=0;y<Math.min(H,baseY);y++){let ap=aperture[y];if(!ap)continue;const [l,r]=ap;for(let x=Math.max(0,Math.ceil(l));x<Math.min(W,r);x++){
if(!inside(x,y))continue;let d=Math.min(x-l,r-x),inner=smooth(0,60,d),rad=G(x-1280,y-630,450,455),
  gleam=G(x-1280,y-675,230,280);
let glow=(.09+rad*.19+gleam*.15)*inner*smooth(290,525,y);
blend((y*W+x)*3,255,248,244,glow)
}}
// Native sugar-stone texture, mapped in perspective onto foreground floor. Projection
// below the threshold of the gate, no pedestal or other revealed object in passage.
const floorTop=baseY-28;function mirror(v,n){v=((v%(2*n))+2*n)%(2*n);return v<n?v:2*n-1-v}
for(let y=Math.max(0,Math.floor(floorTop));y<H;y++)for(let x=0;x<W;x++){
let d=(y-floorTop)/(H-floorTop),sx=(x-1280)*(2.15-d*.95)+marble.w*.5,sy=70+680*(1-Math.exp(-2.5*d));
let a=sample(marble,mirror(sx,marble.w),Math.min(marble.h-1,sy));let idx=(y*W+x)*3;
let halo=G(x-1280,y-baseY,620,110),tint=.20+.12*(1-d),ref=.28*halo;
let c=a.slice(0,3).map((v,i)=>Math.round(mix(mix(v,[255,220,193][i],tint),[255,243,230][i],ref)));
let projected=sample(foundation,farX(x)-962,farY(y)-563,true);
if(projected[3]>.8){for(let k=0;k<3;k++)c[k]=mix(projected[k],c[k],.23);}
let tx=(x-1280)/(0.38+.62*d);let jx=Math.abs(((tx+95000+200)%400)-200);
let jy=Math.min(Math.abs(d-.16),Math.abs(d-.44),Math.abs(d-.86));
let joint=0;
for(let k=0;k<3;k++)c[k]=mix(c[k],[215,156,125][k],joint);
blend(idx,c[0],c[1],c[2],smooth(floorTop,floorTop+24,y))
}
// Contact shadows where the column bases and castle wall meet stone.
for(let y=Math.floor(baseY-28);y<Math.min(H,baseY+85);y++)for(let x=0;x<W;x++){
let a=(G(x-(gx+230),y-baseY,200,18)+G(x-(gx+gw-230),y-baseY,200,18))*.37;
blend((y*W+x)*3,137,79,76,Math.min(.42,a));
}
// Exact shared gate image; only uniform downscale and translation.
// The identical primary door is rendered above the matching far projection.
layer(gate,gx,gy,gateScale);
// Screen-space sugar-powder dust, generated deterministically; tiny grains and 
// crystal highlights stay in the opening, never a hard square or foreground obstruction.
let seed=41025;function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function sparkle(x,y,r,a,star){let ap=aperture[Math.floor(y)];if(!ap||x<ap[0]+18||x>ap[1]-18)return;let R=Math.ceil(r*3.6);for(let yy=Math.max(0,Math.floor(y-R));yy<Math.min(H,y+R);yy++)for(let xx=Math.max(0,Math.floor(x-R));xx<Math.min(W,x+R);xx++){
let dx=Math.abs(xx-x),dy=Math.abs(yy-y),g=Math.exp(-(dx*dx+dy*dy)/(r*r*2.2));if(star)g=Math.max(g*.55,Math.exp(-(dx/(r*2.5)+dy/(r*.30))),Math.exp(-(dy/(r*2.5)+dx/(r*.30))));let ap2=aperture[yy];if(ap2&&inside(xx,yy))blend((yy*W+xx)*3,255,255,242,q(g*a));}}
for(let i=0;i<410;i++){let y=330+rnd()*810,ap=aperture[Math.floor(y)];if(!ap)continue;let x=mix(ap[0]+20,ap[1]-20,rnd());let central=G(x-1280,y-630,240,300);if(rnd()<central*.64)continue;let r=.8+rnd()*2.5;let star=i%19===0;if(star)r=2.8+rnd()*3.8;sparkle(x,y,r,.27+rnd()*.55,star)}
return {p,W,H,gate:{x:gx,y:gy,scale:gateScale,width:gw,height:gh,baseY},aperture}
});
