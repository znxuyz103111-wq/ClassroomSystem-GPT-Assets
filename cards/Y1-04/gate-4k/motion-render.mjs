// Raster QA motion test, not runtime code.
export default (function motion(codec,f,sky,near,m){
const W=640,H=360,N=18,clamp=x=>Math.max(0,Math.min(1,x)),ss=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function rgb(d,x,y){let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,c=d.pixels.length/(d.w*d.h),o=[0,0,0,0];for(let v=0;v<2;v++)for(let u=0;u<2;u++){let j=(Math.min(d.h-1,Math.max(0,iy+v))*d.w+Math.min(d.w-1,Math.max(0,ix+u)))*c,wt=(u?fx:1-fx)*(v?fy:1-fy),a=c===4?d.pixels[j+3]/255:1;wt*=a;o[3]+=wt;for(let k=0;k<3;k++)o[k]+=d.pixels[j+k]*wt}return o}
let frames=[],frameMeta=[],contact=new Uint8Array(W*2*H*2*3);
for(let i=0;i<N;i++){
 let t=i/(N-1),z=2.2+1.4*ss(0,1,t),progress=ss(2.2,m.zoom,z),flash=ss(3.30,3.60,z)*.30,px=new Uint8Array(W*H*3);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let u=(x+.5)*2560/W,v=(y+.5)*1440/H,xf=m.cx+(u-1280)/z,yf=m.cy+(v-720)/z,bg=rgb(sky,xf,yf),a=rgb(f,xf,yf),un=1280+(u-1280)*m.zoom/z,vn=720+(v-720)*m.zoom/z,valid=un>=0&&un<near.w&&vn>=0&&vn<near.h;
 let rad=Math.hypot((u-1280)/1280,(v-720)/720),r=valid?rgb(near,un,vn):null;
 let feather=1-ss(.50+progress*.90,.78+progress*.90,rad);
 let ed=Math.min(un,near.w-1-un,vn,near.h-1-vn),edge=ss(0,Math.max(1,260*(1-progress)),ed);
 let alpha=valid?(z>=m.zoom?1:progress*feather*edge):0;
 let light=flash*Math.exp(-.6*((u-1280)/850)**2-.5*((v-640)/600)**2);
 for(let k=0;k<3;k++){let far=a[k]+bg[k]*(1-a[3]),v=far*(1-alpha)+(r?r[k]:0)*alpha;px[(y*W+x)*3+k]=Math.round(v*(1-light)+[255,248,242][k]*light)}
 }
 frames.push(codec.encode(W,H,3,px));frameMeta.push({frame:i+1,zoom:z,closeupProgress:progress,flash});
 const at=[0,6,11,17].indexOf(i);if(at>=0)for(let y=0;y<H;y++)contact.set(px.subarray(y*W*3,(y+1)*W*3),((Math.floor(at/2)*H+y)*(W*2)+(at%2)*W)*3);
}
const u32=x=>Uint8Array.of(x>>>24,x>>>16&255,x>>>8&255,x&255),u16=x=>Uint8Array.of(x>>>8&255,x&255),cat=(...a)=>{let o=new Uint8Array(a.reduce((s,v)=>s+v.length,0)),n=0;for(let v of a){o.set(v,n);n+=v.length}return o};
const table=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let k=0;k<8;k++)v=v&1?(0xedb88320^(v>>>1)):(v>>>1);table[i]=v>>>0}function crc(b){let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(type,d){let b=cat(Uint8Array.from([...type].map(x=>x.charCodeAt(0))),d);return cat(u32(d.length),b,u32(crc(b)))}
function parse(p){let a=[],off=8;while(off<p.length){let l=(p[off]<<24|p[off+1]<<16|p[off+2]<<8|p[off+3])>>>0,type=String.fromCharCode(...p.slice(off+4,off+8));a.push([type,p.slice(off+8,off+8+l)]);off+=l+12}return a}
let first=parse(frames[0]),parts=[frames[0].slice(0,8),...first.filter(([t])=>t==="IHDR"||t==="sRGB").map(([t,d])=>chunk(t,d)),chunk("acTL",cat(u32(N),u32(1)))];
let seq=0;for(let i=0;i<N;i++){parts.push(chunk("fcTL",cat(u32(seq++),u32(W),u32(H),u32(0),u32(0),u16(i===N-1?4:1),u16(12),Uint8Array.of(0,0))));for(const [t,d] of parse(frames[i]).filter(([t])=>t==="IDAT"))parts.push(i===0?chunk("IDAT",d):chunk("fdAT",cat(u32(seq++),d)))}parts.push(chunk("IEND",new Uint8Array(0)));
const apng=cat(...parts);const parsed=parse(apng);let crcBad=0,off=8;for(const [t,d] of parsed){let l=d.length,o=off+8+l,expected=(apng[o]<<24|apng[o+1]<<16|apng[o+2]<<8|apng[o+3])>>>0;if(crc(apng.slice(off+4,o))!==expected)crcBad++;off+=l+12}
return {apng,contact:codec.encode(W*2,H*2,3,contact),meta:{w:W,h:H,frames:N,bytes:apng.length,crcBad,playedOnce:true,fps:12,approxSeconds:21/12,frameMeta}}
});
