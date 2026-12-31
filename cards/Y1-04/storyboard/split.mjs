// Split a large APNG into independently playable contiguous acts, preserving decoded pixels.
export default (function split(codec,png,starts){
 const u32=x=>Uint8Array.of(x>>>24,x>>>16&255,x>>>8&255,x&255),u16=x=>Uint8Array.of(x>>>8&255,x&255),cat=(...a)=>{let o=new Uint8Array(a.reduce((s,v)=>s+v.length,0)),n=0;for(let v of a){o.set(v,n);n+=v.length}return o},read=(p,j)=>(p[j]<<24|p[j+1]<<16|p[j+2]<<8|p[j+3])>>>0;
 const table=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let k=0;k<8;k++)v=v&1?(0xedb88320^(v>>>1)):(v>>>1);table[i]=v>>>0}function crc(b){let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0}
 function chunk(type,d){let b=cat(Uint8Array.from([...type].map(x=>x.charCodeAt(0))),d);return cat(u32(d.length),b,u32(crc(b)))}
 function parse(p){let a=[],off=8;while(off<p.length){let l=read(p,off),type=String.fromCharCode(...p.slice(off+4,off+8));a.push([type,p.slice(off+8,off+8+l)]);off+=l+12}return a}
 const ch=parse(png),ihdr=ch.find(([t])=>t==="IHDR")[1],W=read(ihdr,0),H=read(ihdr,4),header=png.slice(0,8),srgb=ch.filter(([t])=>t==="sRGB").map(([t,d])=>chunk(t,d));let frames=[];
 for(let [t,d] of ch){if(t==="fcTL"){frames.push({w:read(d,4),h:read(d,8),x:read(d,12),y:read(d,16),delay:d.slice(20,24),idat:[],blend:d[25]})}else if(t==="IDAT")frames.at(-1).idat.push(d);else if(t==="fdAT")frames.at(-1).idat.push(d.slice(4))}
 let current=new Uint8Array(W*H*4),groupParts=[],seq=0,gi=0,outs=[],hashes=[],replayMismatch=0,local=null;
 for(let f=0;f<frames.length;f++){const v=frames[f],subIHDR=cat(u32(v.w),u32(v.h),ihdr.slice(8)),sub=cat(header,chunk("IHDR",subIHDR),...srgb,...v.idat.map(d=>chunk("IDAT",d)),chunk("IEND",new Uint8Array(0))),d=codec.decode(codec.b64encode(sub));
 for(let y=0;y<v.h;y++)for(let x=0;x<v.w;x++){let k=(y*v.w+x)*4,j=((y+v.y)*W+x+v.x)*4;if(!v.blend||d.pixels[k+3]===255)current.set(d.pixels.subarray(k,k+4),j);else if(d.pixels[k+3]!==0)throw Error("Unexpected non-binary delta alpha")}
 if(f===starts[gi]){seq=0;let first=codec.encode(W,H,4,current),parsed=parse(first),v=codec.decode(codec.b64encode(first));local=new Uint8Array(v.pixels);groupParts=[header,...parsed.filter(([t])=>t==="IHDR"||t==="sRGB").map(([t,d])=>chunk(t,d)),chunk("acTL",cat(u32(starts[gi+1]-starts[gi]),u32(1))),chunk("fcTL",cat(u32(seq++),u32(W),u32(H),u32(0),u32(0),u16(1),u16(12),Uint8Array.of(0,0))),...parsed.filter(([t])=>t==="IDAT").map(([t,d])=>chunk(t,d))]}
 else{groupParts.push(chunk("fcTL",cat(u32(seq++),u32(v.w),u32(v.h),u32(v.x),u32(v.y),v.delay,Uint8Array.of(0,v.blend))));for(let d0 of v.idat)groupParts.push(chunk("fdAT",cat(u32(seq++),d0)));for(let y=0;y<v.h;y++)for(let x=0;x<v.w;x++){let k=(y*v.w+x)*4,j=((y+v.y)*W+x+v.x)*4;if(!v.blend||d.pixels[k+3]===255)local.set(d.pixels.subarray(k,k+4),j)}}
 let h=2166136261;for(let j=0;j<current.length;j+=4){for(let k=0;k<3;k++)h=Math.imul(h^current[j+k],16777619)>>>0;for(let k=0;k<4;k++)if(local[j+k]!==current[j+k])replayMismatch++}hashes.push(h.toString(16));
 if(f+1===starts[gi+1]){groupParts.push(chunk("IEND",new Uint8Array(0)));outs.push(cat(...groupParts));gi++}
 }
 return {outs,hashes,replayMismatch};
});