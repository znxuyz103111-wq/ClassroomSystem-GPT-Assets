// Encode 8-second 12fps diagnostic APNG with exact sparse RGBA deltas.
// Each delta is decoded and replayed before delivery. Not a WebM.
export default (function preview(codec,render,base,allowed){
const W=base.w,H=base.h,N=96,FPS=12;
const u32=x=>Uint8Array.of(x>>>24,x>>>16&255,x>>>8&255,x&255),u16=x=>Uint8Array.of(x>>>8&255,x&255),cat=(...a)=>{let o=new Uint8Array(a.reduce((s,v)=>s+v.length,0)),n=0;for(let v of a){o.set(v,n);n+=v.length}return o};
const table=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let k=0;k<8;k++)v=v&1?(0xedb88320^(v>>>1)):(v>>>1);table[i]=v>>>0}function crc(b){let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function chunk(type,d){let b=cat(Uint8Array.from([...type].map(x=>x.charCodeAt(0))),d);return cat(u32(d.length),b,u32(crc(b)))}
function parse(p){let a=[],off=8;while(off<p.length){let l=(p[off]<<24|p[off+1]<<16|p[off+2]<<8|p[off+3])>>>0,type=String.fromCharCode(...p.slice(off+4,off+8));a.push([type,p.slice(off+8,off+8+l)]);off+=l+12}return a}
const parts=[],metrics=[],hashes=[];let seq=0,prev=null,firstFrame=null,roundtripMismatch=0,illegalChanges=0;
for(let f=0;f<N;f++){let cur=render(f/FPS),x0=W,y0=H,x1=-1,y1=-1,deltaN=0,byRegion=[0,0,0,0],baseChanges=0,h=2166136261;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let k=(y*W+x)*3,j=y*W+x;let change=cur[k]!==base.pixels[k]||cur[k+1]!==base.pixels[k+1]||cur[k+2]!==base.pixels[k+2];if(change){baseChanges++;byRegion[allowed[j]]++;if(!allowed[j])illegalChanges++}if(!prev||cur[k]!==prev[k]||cur[k+1]!==prev[k+1]||cur[k+2]!==prev[k+2]){deltaN++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}for(let c=0;c<3;c++)h=Math.imul(h^cur[k+c],16777619)>>>0}
 if(!deltaN){x0=0;y0=0;x1=0;y1=0}
 let w=x1-x0+1,hg=y1-y0+1,p=new Uint8Array(w*hg*4);
 for(let y=0;y<hg;y++)for(let x=0;x<w;x++){let k=((y+y0)*W+x+x0)*3,j=(y*w+x)*4;if(!prev||cur[k]!==prev[k]||cur[k+1]!==prev[k+1]||cur[k+2]!==prev[k+2]){p[j]=cur[k];p[j+1]=cur[k+1];p[j+2]=cur[k+2];p[j+3]=255}}
 let png=codec.encode(w,hg,4,p),v=codec.decode(codec.b64encode(png));let replay=prev?new Uint8Array(prev):new Uint8Array(cur.length);for(let y=0;y<hg;y++)for(let x=0;x<w;x++){let k=((y+y0)*W+x+x0)*3,j=(y*w+x)*4;if(v.pixels[j+3])replay.set(v.pixels.subarray(j,j+3),k)}
 for(let j=0;j<replay.length;j++)if(replay[j]!==cur[j])roundtripMismatch++;
 let chunks=parse(png);
 if(f===0){firstFrame=cur;parts.push(png.slice(0,8),...chunks.filter(([t])=>t==="IHDR"||t==="sRGB").map(([t,d])=>chunk(t,d)),chunk("acTL",cat(u32(N),u32(0))))}
 parts.push(chunk("fcTL",cat(u32(seq++),u32(w),u32(hg),u32(x0),u32(y0),u16(1),u16(FPS),Uint8Array.of(0,f?1:0))));
 for(let [t,d] of chunks)if(t==="IDAT")parts.push(f===0?chunk(t,d):chunk("fdAT",cat(u32(seq++),d)));
 metrics.push({frame:f+1,time:f/FPS,deltaPixels:deltaN,changedFromBase:baseChanges,changedByRegion:byRegion,bbox:[x0,y0,x1,y1],encodedBytes:png.length});hashes.push(h.toString(16));prev=cur;
}
parts.push(chunk("IEND",new Uint8Array(0)));let apng=cat(...parts),off=8,crcBad=0,frames=0,sequenceBad=0,expect=0;
while(off<apng.length){let l=(apng[off]<<24|apng[off+1]<<16|apng[off+2]<<8|apng[off+3])>>>0,typ=String.fromCharCode(...apng.slice(off+4,off+8)),val=(apng[off+l+8]<<24|apng[off+l+9]<<16|apng[off+l+10]<<8|apng[off+l+11])>>>0;if(crc(apng.slice(off+4,off+l+8))!==val)crcBad++;if(typ==="fcTL")frames++;if(typ==="fcTL"||typ==="fdAT"){let v=(apng[off+8]<<24|apng[off+9]<<16|apng[off+10]<<8|apng[off+11])>>>0;if(v!==expect)sequenceBad++;expect++}off+=l+12}
let end=render(8),seamMismatch=0,lastToFirstPixels=0;for(let j=0;j<end.length;j++)if(end[j]!==firstFrame[j])seamMismatch++;for(let j=0;j<end.length;j+=3)if(prev[j]!==firstFrame[j]||prev[j+1]!==firstFrame[j+1]||prev[j+2]!==firstFrame[j+2])lastToFirstPixels++;
return {apng,meta:{width:W,height:H,frames,fps:FPS,durationSeconds:8,loop:true,plays:0,crcBad,sequenceBad,roundtripMismatch,illegalChanges,distinct:new Set(hashes).size,seamMismatch,lastToFirstPixels,bytes:apng.length},metrics,hashes}
});