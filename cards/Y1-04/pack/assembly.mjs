// Deterministic pack pixel assembly. Offline only.
export default (function assemble(d){
const W=1000,H=1480,scale=.98,dx=(W-d.w*scale)/2,dy=-10.5,cut=192,raw=d.pixels,w=d.w,h=d.h;
if(raw.length!==w*h*4)throw Error("Expected true RGBA source");
const n=w*h,connected=new Uint8Array(n),queue=new Int32Array(n);let a=0,b=0,seed=Math.floor(h/2)*w+Math.floor(w/2);
if(raw[seed*4+3]<=8)throw Error("Center must be pack");
connected[seed]=1;queue[b++]=seed;while(a<b){let i=queue[a++],x=i%w,y=Math.floor(i/w);for(let j of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(j>=0&&!connected[j]&&raw[j*4+3]>8){connected[j]=1;queue[b++]=j}}
const p=new Uint8Array(W*H*4);let removedIslands=0;
for(let i=0;i<n;i++)if(raw[i*4+3]>8&&!connected[i])removedIslands++;
function alpha(j){if(!connected[j])return 0;let a=raw[j*4+3];return a>=250?1:(a-8)/242}
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
let u=(x+.5-dx)/scale-.5,v=(y+.5-dy)/scale-.5,ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,s=[0,0,0,0];
for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++){let px=ix+xx,py=iy+yy;if(px<0||px>=w||py<0||py>=h)continue;let j=py*w+px,aa=alpha(j),weight=(xx?fx:1-fx)*(yy?fy:1-fy)*aa;s[3]+=weight;for(let c=0;c<3;c++)s[c]+=raw[j*4+c]*weight}
let k=(y*W+x)*4;p[k+3]=Math.round(s[3]*255);if(p[k+3]>0)for(let c=0;c<3;c++)p[k+c]=Math.round(s[c]/s[3]);
}
return {W,H,cut,scale,dx,dy,p,top:p.slice(0,W*cut*4),body:p.slice(W*cut*4),removedIslands,connectedPixels:b}
});
