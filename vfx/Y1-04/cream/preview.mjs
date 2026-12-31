// Create a 24fps one-shot diagnostic APNG from the delivered atlas.
export default (function motion(codec,atlas){
const W=320,H=320,N=64,frames=[];
for(let i=0;i<N;i++){let p=new Uint8Array(W*H*3),ax=i%8*512,ay=Math.floor(i/8)*512;for(let y=0;y<H;y++)for(let x=0;x<W;x++){let x0=Math.floor(x*512/W),x1=Math.floor((x+1)*512/W),y0=Math.floor(y*512/H),y1=Math.floor((y+1)*512/H),idx=(y*W+x)*3;for(let c=0;c<3;c++){let sum=0,n=0;for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){let j=((ay+v)*4096+ax+u)*4,a=atlas.pixels[j+3]/255;sum+=atlas.pixels[j+c]*a+[55,38,66][c]*(1-a);n++}p[idx+c]=Math.round(sum/n)}}
 frames.push(codec.encode(W,H,3,p))}
const u32=x=>Uint8Array.of(x>>>24,x>>>16&255,x>>>8&255,x&255),u16=x=>Uint8Array.of(x>>>8&255,x&255),cat=(...a)=>{let o=new Uint8Array(a.reduce((s,v)=>s+v.length,0)),n=0;for(let v of a){o.set(v,n);n+=v.length}return o};
const table=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let k=0;k<8;k++)v=v&1?(0xedb88320^(v>>>1)):(v>>>1);table[i]=v>>>0}function crc(b){let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(type,d){let b=cat(Uint8Array.from([...type].map(x=>x.charCodeAt(0))),d);return cat(u32(d.length),b,u32(crc(b)))}
function parse(p){let a=[],off=8;while(off<p.length){let l=(p[off]<<24|p[off+1]<<16|p[off+2]<<8|p[off+3])>>>0,type=String.fromCharCode(...p.slice(off+4,off+8));a.push([type,p.slice(off+8,off+8+l)]);off+=l+12}return a}
let first=parse(frames[0]),parts=[frames[0].slice(0,8),...first.filter(([t])=>t==="IHDR"||t==="sRGB").map(([t,d])=>chunk(t,d)),chunk("acTL",cat(u32(N),u32(1)))];
let seq=0;for(let i=0;i<N;i++){parts.push(chunk("fcTL",cat(u32(seq++),u32(W),u32(H),u32(0),u32(0),u16(1),u16(24),Uint8Array.of(0,0))));for(const [t,d] of parse(frames[i]).filter(([t])=>t==="IDAT"))parts.push(i===0?chunk("IDAT",d):chunk("fdAT",cat(u32(seq++),d)))}parts.push(chunk("IEND",new Uint8Array(0)));const apng=cat(...parts);let crcBad=0,off=8;const parsed=parse(apng);for(let [t,d] of parsed){let l=d.length,o=off+8+l,expected=(apng[o]<<24|apng[o+1]<<16|apng[o+2]<<8|apng[o+3])>>>0;if(crc(apng.slice(off+4,o))!==expected)crcBad++;off+=l+12}
return {apng,meta:{width:W,height:H,frames:parsed.filter(x=>x[0]==="fcTL").length,fps:24,seconds:N/24,bytes:apng.length,crcBad,loop:false}}
});
