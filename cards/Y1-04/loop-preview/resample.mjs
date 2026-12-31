// Exact area reduction for original RGB/RGBA and cropped top rows.
// Premultiplied accumulation prevents transparent fringes.
export default (function resample(source,W,H,rows=H){
 let SX=source.w/W,SY=source.h/H,c=source.c,p=new Uint8Array(W*rows*c);
 for(let y=0;y<rows;y++)for(let x=0;x<W;x++){let x0=x*SX,x1=(x+1)*SX,y0=y*SY,y1=(y+1)*SY,A=0,R=0,G=0,B=0;for(let v=Math.floor(y0);v<Math.min(source.h,Math.ceil(y1));v++)for(let u=Math.floor(x0);u<Math.min(source.w,Math.ceil(x1));u++){let i=(v*source.w+u)*c,w=Math.max(0,Math.min(x1,u+1)-Math.max(x0,u))*Math.max(0,Math.min(y1,v+1)-Math.max(y0,v)),a=c===4?source.pixels[i+3]*w:w;A+=a;R+=a*source.pixels[i];G+=a*source.pixels[i+1];B+=a*source.pixels[i+2]}let j=(y*W+x)*c;if(c===4){let a=Math.round(A/(SX*SY));if(a){p[j]=Math.round(R/A);p[j+1]=Math.round(G/A);p[j+2]=Math.round(B/A);p[j+3]=a}}else{p[j]=Math.round(R/A);p[j+1]=Math.round(G/A);p[j+2]=Math.round(B/A)}}return {w:W,h:rows,c,pixels:p}
});