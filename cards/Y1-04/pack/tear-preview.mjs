// Offline actual-slice tear preview. Not game runtime.
export default (function tearPreview(codec,full,top,body){
const W=480,H=760,N=16,s=.4,bx=40,by=105;
const bg=[70,51,77],frames=[];
function draw(p,img,x0,y0,angle=0){
const cx=img.w*s/2,cy=img.h*s/2,cos=Math.cos(angle),sin=Math.sin(angle);
let xMin=Math.max(0,Math.floor(x0-40)),xMax=Math.min(W,Math.ceil(x0+img.w*s+40)),yMin=Math.max(0,Math.floor(y0-40)),yMax=Math.min(H,Math.ceil(y0+img.h*s+40));
for(let y=yMin;y<yMax;y++)for(let x=xMin;x<xMax;x++){
let dx=x+.5-x0-cx,dy=y+.5-y0-cy,u=Math.floor((cos*dx+sin*dy+cx)/s),v=Math.floor((-sin*dx+cos*dy+cy)/s);if(u<0||v<0||u>=img.w||v>=img.h)continue;let j=(v*img.w+u)*4,k=(y*W+x)*3,alpha=img.pixels[j+3]/255;for(let c=0;c<3;c++)p[k+c]=Math.round(img.pixels[j+c]*alpha+p[k+c]*(1-alpha));}
}
function make(i){let p=new Uint8Array(W*H*3);for(let j=0;j<p.length;j+=3)p.set(bg,j);let t=Math.min(1,Math.max(0,(i-2)/10)),e=t*t*(3-2*t);if(e===0)draw(p,full,bx,by);else {draw(p,body,bx,by+top.h*s);draw(p,top,bx-8*e,by-61*e,-.085*e)}return p}
let contact=new Uint8Array(W*3*H*3),bodyDiff=0,first=make(0);for(let i=0;i<N;i++){
const p=make(i);for(let y=Math.ceil(by+top.h*s+3);y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<3;c++)bodyDiff+=p[(y*W+x)*3+c]!==first[(y*W+x)*3+c];
frames.push(codec.encode(W,H,3,p));const at=[0,7,15].indexOf(i);if(at>=0)for(let y=0;y<H;y++)contact.set(p.subarray(y*W*3,(y+1)*W*3),(y*(W*3)+at*W)*3);}
const u32=x=>Uint8Array.of(x>>>24,x>>>16&255,x>>>8&255,x&255),u16=x=>Uint8Array.of(x>>>8&255,x&255),cat=(...a)=>{let o=new Uint8Array(a.reduce((s,v)=>s+v.length,0)),n=0;for(let v of a){o.set(v,n);n+=v.length}return o};
const table=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let k=0;k<8;k++)v=v&1?(0xedb88320^(v>>>1)):(v>>>1);table[i]=v>>>0}function crc(b){let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(type,d){let b=cat(Uint8Array.from([...type].map(x=>x.charCodeAt(0))),d);return cat(u32(d.length),b,u32(crc(b)))}
function parse(p){let a=[],off=8;while(off<p.length){let l=(p[off]<<24|p[off+1]<<16|p[off+2]<<8|p[off+3])>>>0,type=String.fromCharCode(...p.slice(off+4,off+8));a.push([type,p.slice(off+8,off+8+l)]);off+=l+12}return a}
let firstPng=parse(frames[0]),parts=[frames[0].slice(0,8),...firstPng.filter(([t])=>t==="IHDR"||t==="sRGB").map(([t,d])=>chunk(t,d)),chunk("acTL",cat(u32(N),u32(1)))];
let seq=0;for(let i=0;i<N;i++){parts.push(chunk("fcTL",cat(u32(seq++),u32(W),u32(H),u32(0),u32(0),u16(i===N-1?5:1),u16(12),Uint8Array.of(0,0))));for(const [t,d] of parse(frames[i]).filter(([t])=>t==="IDAT"))parts.push(i===0?chunk("IDAT",d):chunk("fdAT",cat(u32(seq++),d)))}parts.push(chunk("IEND",new Uint8Array(0)));
const apng=cat(...parts);let crcBad=0,off=8;for(const [t,d] of parse(apng)){let l=d.length,o=off+8+l,expected=(apng[o]<<24|apng[o+1]<<16|apng[o+2]<<8|apng[o+3])>>>0;if(crc(apng.slice(off+4,o))!==expected)crcBad++;off+=l+12}return {apng,contact:codec.encode(W*3,H,3,contact),meta:{w:W,h:H,frames:N,fps:12,seconds:20/12,bytes:apng.length,crcBad,bodyDiff}}
});
