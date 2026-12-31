// Pack and verify all 64 actual 512x512 frames.
export default (function assembleAtlas(render,sprites){
const F=512,AW=4096,atlas=new Uint8Array(AW*AW*4),frames=[],raw=[];
for(let f=0;f<64;f++){const d=render(sprites,f);let a=0;for(let j=3;j<d.length;j+=4)a+=d[j];frames.push(d);raw.push(a)}
let peak=raw[19],kAfter=0,kBefore=0;for(let f=0;f<64;f++){if(f!==19&&raw[f]>=peak&&raw[f]>0){let k=Math.log(raw[f]/peak)/Math.abs(f-19)+.004;if(f>19)kAfter=Math.max(kAfter,k);else kBefore=Math.max(kBefore,k)}}
let metrics=[],hashes=[];
for(let f=0;f<64;f++){let d=frames[f],scale=Math.exp(-(f>19?kAfter:kBefore)*Math.abs(f-19)),sum=0,visible=0,edge=0,nonzero=0,x0=F,y0=F,x1=-1,y1=-1,h=2166136261;
for(let y=0;y<F;y++)for(let x=0;x<F;x++){let j=(y*F+x)*4,A=Math.round(d[j+3]*scale);d[j+3]=A;if(!A){d[j]=d[j+1]=d[j+2]=0}else{sum+=A;nonzero++;if(x<4||x>=F-4||y<4||y>=F-4)edge+=A;if(A>=4){visible++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}for(let k=0;k<4;k++)h=Math.imul(h^d[j+k],16777619)>>>0}
 for(let y=0;y<F;y++){let o=(((Math.floor(f/8)*F+y)*AW)+(f%8)*F)*4;atlas.set(d.subarray(y*F*4,(y+1)*F*4),o)}
 metrics.push({frame:f+1,alphaSum:sum,nonzero,visibleAlpha4:visible,box:visible?[x0,y0,x1,y1]:null,edgeAlpha4px:edge,fadeScale:scale,rawAlphaSum:raw[f]});hashes.push(h.toString(16));
}
return {atlas,frames,metrics,hashes,kBefore,kAfter,rawPeak:raw.indexOf(Math.max(...raw))+1}
});
