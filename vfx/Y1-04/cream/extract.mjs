// Original alpha component extraction, offline.
export default (function extract(source,seeds){
const W=source.w,H=source.h,raw=source.pixels,n=W*H,allMask=new Uint8Array(n),out=[];
for(let k=0;k<seeds.length;k++){
 let seed=seeds[k],seen=new Uint8Array(n),queue=new Int32Array(n),h=0,t=0;queue[t++]=seed;seen[seed]=1;let x0=W,y0=H,x1=-1,y1=-1;
 while(h<t){let i=queue[h++],x=i%W,y=Math.floor(i/W);x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1);for(let j of [x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(j>=0&&!seen[j]&&raw[j*4+3]>16){seen[j]=1;queue[t++]=j}}
 const minx=Math.max(0,x0-4),miny=Math.max(0,y0-4),maxx=Math.min(W-1,x1+4),maxy=Math.min(H-1,y1+4),w=maxx-minx+1,hh=maxy-miny+1,p=new Uint8Array(w*hh*4);
 let alphaCount=0,mx=0,my=0,baseX=0,baseW=0;
 for(let y=0;y<hh;y++)for(let x=0;x<w;x++){let X=minx+x,Y=miny+y,i=Y*W+X,j=(y*w+x)*4,a=raw[i*4+3];if(!seen[i]){let near=false;if(a>8)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let xx=X+dx,yy=Y+dy;if(xx>=0&&xx<W&&yy>=0&&yy<H&&seen[yy*W+xx])near=true}if(!near)continue}let aa=a>=250?255:a<=8?0:Math.round((a-8)*255/242);if(aa<=0)continue;p.set(raw.subarray(i*4,i*4+3),j);p[j+3]=aa;allMask[i]=aa;alphaCount+=aa;mx+=aa*x;my+=aa*y;if(y>hh*.82){baseX+=aa*x;baseW+=aa}}
 let anchor=k<3?[baseW?baseX/baseW:w/2,hh-5]:[mx/alphaCount,my/alphaCount];
 out.push({w,h:hh,p,anchor,sourceBox:[minx,miny,maxx,maxy],connected:t})
}
let clean=new Uint8Array(n*4);for(let i=0;i<n;i++){let a=allMask[i];if(a){clean.set(raw.subarray(i*4,i*4+3),4*i);clean[4*i+3]=a}}
return {sprites:out,clean,W,H}
});
