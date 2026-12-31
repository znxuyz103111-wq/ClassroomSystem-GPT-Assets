// Looping, exact-frame two-background APNG; no resampling atlas frames.
export default (function preview(codec,atlas,bkg){
const w=256,h=128,n=16,P=[],labels=["dark-normal","scene-normal","dark-additive","scene-additive"],stats=[];
let blend=new Uint8Array(256*256*3),sampleFrame=4;
for(let f=0;f<n;f++){let p=new Uint8Array(w*h*3),ax=f%4*128,ay=Math.floor(f/4)*128;
for(let y=0;y<128;y++)for(let x=0;x<128;x++){let j=((ay+y)*512+ax+x)*4,a=atlas.pixels[j+3]/255;for(let k=0;k<3;k++){let v=atlas.pixels[j+k];p[(y*w+x)*3+k]=Math.round(v*a+[55,38,66][k]*(1-a));p[(y*w+x+128)*3+k]=Math.round(v*a+bkg[(y*128+x)*3+k]*(1-a))}}
P.push(codec.encode(w,h,3,p));
if(f===sampleFrame){for(let m=0;m<4;m++){let visible=0,saturated=0;for(let y=0;y<128;y++)for(let x=0;x<128;x++){let j=((ay+y)*512+ax+x)*4,a=atlas.pixels[j+3]/255,z=[];for(let k=0;k<3;k++){let B=m%2?bkg[(y*128+x)*3+k]:[55,38,66][k],v=atlas.pixels[j+k];let o=Math.round(Math.min(255,m<2?v*a+B*(1-a):v*a+B));z.push(o);blend[((Math.floor(m/2)*128+y)*256+m%2*128+x)*3+k]=o}if(a>=4/255){visible++;if(Math.max(...z)>=254)saturated++}}stats.push({mode:labels[m],visible,saturated,percent:100*saturated/visible})}}
}
const u32=x=>Uint8Array.of(x>>>24,x>>>16&255,x>>>8&255,x&255),u16=x=>Uint8Array.of(x>>>8&255,x&255),cat=(...a)=>{let o=new Uint8Array(a.reduce((s,v)=>s+v.length,0)),n=0;for(let v of a){o.set(v,n);n+=v.length}return o};
const table=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let k=0;k<8;k++)v=v&1?(0xedb88320^(v>>>1)):(v>>>1);table[i]=v>>>0}function crc(b){let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function chunk(type,d){let b=cat(Uint8Array.from([...type].map(x=>x.charCodeAt(0))),d);return cat(u32(d.length),b,u32(crc(b)))}
function parse(p){let a=[],off=8;while(off<p.length){let l=(p[off]<<24|p[off+1]<<16|p[off+2]<<8|p[off+3])>>>0,type=String.fromCharCode(...p.slice(off+4,off+8));a.push([type,p.slice(off+8,off+8+l)]);off+=l+12}return a}
let first=parse(P[0]),parts=[P[0].slice(0,8),...first.filter(([t])=>t==="IHDR"||t==="sRGB").map(([t,d])=>chunk(t,d)),chunk("acTL",cat(u32(n),u32(0)))],seq=0;
for(let f=0;f<n;f++){parts.push(chunk("fcTL",cat(u32(seq++),u32(w),u32(h),u32(0),u32(0),u16(1),u16(12),Uint8Array.of(0,0))));for(let [t,d] of parse(P[f]))if(t==="IDAT")parts.push(f===0?chunk(t,d):chunk("fdAT",cat(u32(seq++),d)))}
parts.push(chunk("IEND",new Uint8Array(0)));let apng=cat(...parts),off=8,crcBad=0,frames=0;while(off<apng.length){let l=(apng[off]<<24|apng[off+1]<<16|apng[off+2]<<8|apng[off+3])>>>0,typ=String.fromCharCode(...apng.slice(off+4,off+8)),val=(apng[off+l+8]<<24|apng[off+l+9]<<16|apng[off+l+10]<<8|apng[off+l+11])>>>0;if(crc(apng.slice(off+4,off+l+8))!==val)crcBad++;if(typ==="fcTL")frames++;off+=l+12}
return {apng,blend:codec.encode(256,256,3,blend),stats,meta:{width:w,height:h,frames,fps:12,loop:true,plays:0,crcBad,bytes:apng.length,sampleFrameOneBased:sampleFrame+1}};
});