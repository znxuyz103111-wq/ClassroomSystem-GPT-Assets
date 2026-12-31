// Native-source downsample via exact source pixel footprint, straight RGBA output.
export default (function make(s){
let W=1600,H=480,scale=Math.min(1520/s.w,416/s.h),w=s.w*scale,h=s.h*scale,x0=(W-w)/2,y0=(H-h)/2,p=new Uint8Array(W*H*4);
for(let y=Math.floor(y0);y<Math.ceil(y0+h);y++)for(let x=Math.floor(x0);x<Math.ceil(x0+w);x++){let u0=(x-x0)/scale,u1=(x+1-x0)/scale,v0=(y-y0)/scale,v1=(y+1-y0)/scale,a=0,R=0,G=0,B=0;
for(let v=Math.max(0,Math.floor(v0));v<Math.min(s.h,Math.ceil(v1));v++)for(let u=Math.max(0,Math.floor(u0));u<Math.min(s.w,Math.ceil(u1));u++){let j=(v*s.w+u)*4,weight=Math.max(0,Math.min(u1,u+1)-Math.max(u0,u))*Math.max(0,Math.min(v1,v+1)-Math.max(v0,v)),aa=s.p[j+3]*weight;a+=aa;R+=s.p[j]*aa;G+=s.p[j+1]*aa;B+=s.p[j+2]*aa;}
let j=(y*W+x)*4,v=Math.round(a*scale*scale);if(v){p[j]=Math.round(R/a);p[j+1]=Math.round(G/a);p[j+2]=Math.round(B/a);p[j+3]=v}}
return {p,W,H,scale,placement:[x0,y0,w,h]};
});