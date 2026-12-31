// Original candy star twinkle, periodic frame16 equals frame0 (not stored).
// 2x spatial supersampling; real candy textures, not SVG or icons.
export default (function render(sprites,f){
const S=2,W=128*S,C=63.5*S,T=2*Math.PI,p=T*(f%16)/16,b=new Float32Array(W*W*4),cl=v=>Math.max(0,Math.min(1,v));
const color=[[255,125,185],[121,245,194],[255,218,102],[168,146,255]];
function over(x,y,r,g,bl,a){if(x<8||x>=W-8||y<8||y>=W-8||a<.002)return;let i=(y*W+x)*4,k=1-a;b[i]=r*a+b[i]*k;b[i+1]=g*a+b[i+1]*k;b[i+2]=bl*a+b[i+2]*k;b[i+3]=a+b[i+3]*k}
function glow(cx,cy,sx,sy,col,op,angle=0){cx*=S;cy*=S;sx*=S;sy*=S;let cs=Math.cos(angle),sn=Math.sin(angle),rx=Math.ceil(3.1*Math.hypot(cs*sx,sn*sy)),ry=Math.ceil(3.1*Math.hypot(sn*sx,cs*sy));for(let y=Math.max(8,Math.ceil(cy-ry));y<=Math.min(W-9,cy+ry);y++)for(let x=Math.max(8,Math.ceil(cx-rx));x<=Math.min(W-9,cx+rx);x++){let dx=x-cx,dy=y-cy,u=(dx*cs+dy*sn)/sx,v=(-dx*sn+dy*cs)/sy,q=u*u+v*v;if(q<9.61)over(x,y,...col,op*Math.exp(-q/2))}}
function glint(x,y,s,col,op,angle){glow(x,y,s,.3,col,op,angle);glow(x,y,s*.57,.34,[255,255,247],op*.93,angle+Math.PI/2);glow(x,y,.65,.65,[255,255,255],op)}
function draw(s,cx,cy,w,angle,foreshorten,op,shimmer){
cx*=S;cy*=S;w*=S;let k=w/Math.max(s.w,s.h),sx=k*foreshorten,sy=k,cs=Math.cos(angle),sn=Math.sin(angle),r=Math.ceil(Math.hypot(s.w*sx,s.h*sy)*.58)+4;
for(let y=Math.max(8,Math.ceil(cy-r));y<=Math.min(W-9,cy+r);y++)for(let x=Math.max(8,Math.ceil(cx-r));x<=Math.min(W-9,cx+r);x++){let dx=x-cx,dy=y-cy,u=(dx*cs+dy*sn)/sx+s.anchor[0],v=(-dx*sn+dy*cs)/sy+s.anchor[1];if(u<0||v<0||u>=s.w-1||v>=s.h-1)continue;let X=Math.floor(u),Y=Math.floor(v),aa=0,R=0,G=0,B=0;for(let iy=0;iy<2;iy++)for(let ix=0;ix<2;ix++){let j=((Y+iy)*s.w+X+ix)*4,t=(ix?u-X:1-u+X)*(iy?v-Y:1-v+Y)*s.p[j+3]/255;aa+=t;R+=s.p[j]*t;G+=s.p[j+1]*t;B+=s.p[j+2]*t}if(aa>.003){let hu=(u-s.anchor[0])/s.w,hv=(v-s.anchor[1])/s.h,shine=.22*Math.exp(-Math.pow((hu+.55*hv-shimmer)/.062,2)),r=R/aa,g=G/aa,bl=B/aa;over(x,y,r+(255-r)*shine,g+(255-g)*shine,bl+(255-bl)*shine,aa*op)}}}
// Fixed central anchor. Three colored candy stars circulate on a shallow oval,
// with back/front occlusion and foreshortening. Their motion is truly periodic.
const bob=1.9*Math.sin(p),z=.5+.5*Math.cos(p),main={x:63.5,y:63.5+bob,w:51+4*z,a:.12*Math.sin(p),sq:.91+.075*Math.cos(p+.3),kind:2,depth:0,op:1,shine:.39*Math.sin(p-.5)};
const sats=[0,1,3].map((kind,i)=>{let a=p+i*T/3+.43,depth=Math.sin(a),x=63.5+38*Math.cos(a),y=63.5+29*Math.sin(a)+bob*.55;return {kind,x,y,w:17+3*depth,a:.4+ .36*Math.sin(a+.7),sq:.76+.20*Math.abs(Math.cos(a+.8)),depth,op:.88+.1*depth,shine:.32*Math.sin(a-.8)}});
glow(main.x,main.y,15,14,color[2],.21+.19*z);glint(main.x+13,main.y+10,4.7,[255,241,175],.15+.78*Math.pow(.5+.5*Math.cos(p+1.2),5),-.44);
for(let q of sats)glow(q.x,q.y,6.2,5.7,color[q.kind],.2+.11*q.depth);
for(let q of [...sats,main].sort((a,b)=>a.depth-b.depth)){draw(sprites[q.kind],q.x,q.y,q.w,q.a,q.sq,q.op,q.shine);let sparkle=.3+.7*Math.pow(.5+.5*Math.cos(p*2+q.kind),3);glint(q.x-q.w*.18,q.y-q.w*.23,q.kind===2?4.8:2.1,color[q.kind],sparkle*(q.kind===2?.96:.84),q.a+.16)}
// Small, gentle orbiting sugar glints; no explosions or lightning.
for(let k=0;k<9;k++){let a=p+k*T/9+.25,r=46+1.5*Math.sin(k*3.1),x=63.5+r*Math.cos(a),y=63.5+(r-10)*Math.sin(a);let op=.12+.74*Math.pow(.5+.5*Math.cos(p*2+k*2.21),4);if(k%3===0)glint(x,y,2.3,color[k%4],op,a);else glow(x,y,.65,.65,color[k%4],op)}
const out=new Uint8Array(128*128*4);for(let y=0;y<128;y++)for(let x=0;x<128;x++){let j=(y*128+x)*4,r=0,g=0,bl=0,a=0;for(let v=0;v<2;v++)for(let u=0;u<2;u++){let i=((y*2+v)*W+x*2+u)*4;r+=b[i];g+=b[i+1];bl+=b[i+2];a+=b[i+3]}let v=Math.round(a*255/4);if(v){out[j]=Math.round(r/a);out[j+1]=Math.round(g/a);out[j+2]=Math.round(bl/a);out[j+3]=v}}
return out;
});