// Exact rendered orbit preview; QA only.
export default (function animate(codec,composite,scene,swirl,ring){
const W=640,H=320,N=18,frames=[],contact=new Uint8Array(W*2*H*2*3);
for(let i=0;i<N;i++){let p=composite(scene,swirl,ring,W,H,i/N);frames.push(codec.encode(W,H,3,p));let at=[0,4,9,13].indexOf(i);if(at>=0)for(let y=0;y<H;y++)contact.set(p.subarray(y*W*3,(y+1)*W*3),((Math.floor(at/2)*H+y)*(W*2)+(at%2)*W)*3)}
const u32=x=>Uint8Array.of(x>>>24,x>>>16&255,x>>>8&255,x&255),u16=x=>Uint8Array.of(x>>>8&255,x&255),cat=(...a)=>{let o=new Uint8Array(a.reduce((s,v)=>s+v.length,0)),n=0;for(let v of a){o.set(v,n);n+=v.length}return o};
const table=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let k=0;k<8;k++)v=v&1?(0xedb88320^(v>>>1)):(v>>>1);table[i]=v>>>0}function crc(b){let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(type,d){let b=cat(Uint8Array.from([...type].map(x=>x.charCodeAt(0))),d);return cat(u32(d.length),b,u32(crc(b)))}
function parse(p){let a=[],off=8;while(off<p.length){let l=(p[off]<<24|p[off+1]<<16|p[off+2]<<8|p[off+3])>>>0,type=String.fromCharCode(...p.slice(off+4,off+8));a.push([type,p.slice(off+8,off+8+l)]);off+=l+12}return a}
let first=parse(frames[0]),parts=[frames[0].slice(0,8),...first.filter(([t])=>t==="IHDR"||t==="sRGB").map(([t,d])=>chunk(t,d)),chunk("acTL",cat(u32(N),u32(0)))];
let seq=0;for(let i=0;i<N;i++){parts.push(chunk("fcTL",cat(u32(seq++),u32(W),u32(H),u32(0),u32(0),u16(1),u16(12),Uint8Array.of(0,0))));for(const [t,d] of parse(frames[i]).filter(([t])=>t==="IDAT"))parts.push(i===0?chunk("IDAT",d):chunk("fdAT",cat(u32(seq++),d)))}parts.push(chunk("IEND",new Uint8Array(0)));
const apng=cat(...parts);let crcBad=0,off=8;for(let [t,d] of parse(apng)){let l=d.length,o=off+8+l,expected=(apng[o]<<24|apng[o+1]<<16|apng[o+2]<<8|apng[o+3])>>>0;if(crc(apng.slice(off+4,o))!==expected)crcBad++;off+=l+12}
const end=composite(scene,swirl,ring,W,H,1),start=composite(scene,swirl,ring,W,H,0);let loopDiff=0;for(let i=0;i<end.length;i++)loopDiff+=end[i]!==start[i];
return {apng,contact:codec.encode(W*2,H*2,3,contact),meta:{w:W,h:H,frames:N,fps:12,seconds:N/12,bytes:apng.length,crcBad,loopDiff,discRadius:93,ringRadius:208,ringHoleRadius:208*.54,unprojectedClearance:208*.54-93}}
});
