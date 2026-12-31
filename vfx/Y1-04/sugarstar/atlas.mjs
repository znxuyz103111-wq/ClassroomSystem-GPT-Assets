// Native 4x4 looping sprite atlas and temporal verification.
export default (function assemble(render,sprites){
let frames=[],p=new Uint8Array(512*512*4),metrics=[],hashes=[];
for(let f=0;f<16;f++){let d=render(sprites,f),sum=0,edge=0,n=0,x0=128,y0=128,x1=-1,y1=-1,h=2166136261;frames.push(d);for(let y=0;y<128;y++)for(let x=0;x<128;x++){let i=(y*128+x)*4,j=((Math.floor(f/4)*128+y)*512+(f%4)*128+x)*4;p.set(d.subarray(i,i+4),j);let a=d[i+3];sum+=a;if(a>=4){n++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}if(x<4||x>=124||y<4||y>=124)edge+=a;for(let k=0;k<4;k++)h=Math.imul(h^d[i+k],16777619)>>>0}metrics.push({frame:f+1,alphaSum:sum,visibleAlpha4:n,box:[x0,y0,x1,y1],edgeAlpha4px:edge});hashes.push(h.toString(16))}
function temporal(a,b){let sum=0,rgb=0;for(let i=0;i<a.length;i+=4){sum+=Math.abs(a[i+3]-b[i+3]);for(let k=0;k<3;k++)rgb+=Math.abs(a[i+k]*a[i+3]/255-b[i+k]*b[i+3]/255)}return {alphaMAE:sum/(128*128),premultRGBMAE:rgb/(128*128*3)}}
let or=render(sprites,16),seamMismatch=0;for(let i=0;i<or.length;i++)if(or[i]!==frames[0][i])seamMismatch++;
return {p,frames,metrics,hashes,temporal:frames.map((v,i)=>temporal(v,frames[(i+1)%16])),seamMismatch};
});