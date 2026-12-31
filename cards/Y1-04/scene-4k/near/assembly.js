// Offline art assembly, not game runtime.
export default (lib,src,sz=1)=>{
let W=Math.round(4096*sz),H=Math.round(2048*sz),p=new Uint8Array(W*H*4),floor=lib.decode(src.floor),podium=lib.decode(src.podium),pillar=lib.decode(src.pillar);
function smooth(a,b,v){let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
function clean(a){return a<=8?0:a>=250?255:Math.round((a-8)*255/242)}
function over(i,r,g,b,a){if(a<=0)return;let old=p[i+3]/255,na=a/255,oa=na+old*(1-na);if(oa<1e-6)return;let f=old*(1-na);p[i]=Math.round((r*na+p[i]*f)/oa);p[i+1]=Math.round((g*na+p[i+1]*f)/oa);p[i+2]=Math.round((b*na+p[i+2]*f)/oa);p[i+3]=Math.round(oa*255)}
function hash(x,y){let n=Math.imul(x+1001,374761393)^Math.imul(y+1007,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0}
function tex(x,y){let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,r=0,g=0,b=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){let q=((iy+dy)*floor.w+ix+dx)*3,w=(dy?fy:1-fy)*(dx?fx:1-fx);r+=floor.pixels[q]*w;g+=floor.pixels[q+1]*w;b+=floor.pixels[q+2]*w}return [r,g,b]}
for(let y=Math.floor(1295*sz);y<H;y++){let Y=(y+.5)/sz,d=Y-720;if(d<1)continue;for(let x=0;x<W;x++){let X=(x+.5)/sz,xn=Math.abs(X-2048)/2048,top=1395+105*Math.pow(xn,1.6)-60*Math.exp(-Math.pow((X-2048)/550,2)),dist=Y-top;if(dist<-3)continue;let center=1-smooth(350,750,Math.abs(X-2048)),a=(1-center)*smooth(-1,2,dist)+center*smooth(0,100,dist);if(a<=0)continue;
let u=(X-2048)/d*2.2,v=(1/d-1/1328)*4500,iu=Math.floor(u),iv=Math.floor(v),fu=u-iu,fv=v-iv,h=hash(iu,iv);let tx=h%510+(h&1?1-fu:fu)*720,ty=(h>>>9)%510+(h&2?1-fv:fv)*720;let col=tex(tx,ty),warm=.15*Math.exp(-Math.pow((X-2048)/1550,2)),fade=.10*(1-smooth(1370,2048,Y));
col=[Math.min(255,col[0]*(1-warm)+255*warm),col[1]*(1-warm)+229*warm,col[2]*(1-warm)+208*warm];col=col.map((c,k)=>c*(1-fade)+[252,220,204][k]*fade);
let lx=Math.min(fu,1-fu)*d/2.2,ly=Math.min(fv,1-fv)*d*d/4500,l=Math.min(lx,ly);let seam=Math.exp(-l*l/5.5),glint=Math.exp(-Math.pow((l-2.2)/1.5,2))*.45;for(let k=0;k<3;k++){col[k]=col[k]*(1-.48*seam)+[176,120,76][k]*.48*seam;col[k]=col[k]*(1-glint)+[255,239,203][k]*glint}
if(dist<12&&center<.9){let band=1-smooth(3,12,dist),aa=band*(1-center);let edgeColor=dist<3?[211,151,100]:[255,233,191];for(let k=0;k<3;k++)col[k]=col[k]*(1-aa)+edgeColor[k]*aa}
over((y*W+x)*4,col[0],col[1],col[2],a*255)}}
function shadow(cx,cy,rx,ry,opacity){for(let y=Math.max(0,Math.floor((cy-ry*2.7)*sz));y<Math.min(H,(cy+ry*2.7)*sz);y++)for(let x=Math.max(0,Math.floor((cx-rx*2.7)*sz));x<Math.min(W,(cx+rx*2.7)*sz);x++){let i=(y*W+x)*4;if(!p[i+3])continue;let a=opacity*Math.exp(-1.7*Math.pow((x/sz-cx)/rx,2)-1.7*Math.pow((y/sz-cy)/ry,2))*p[i+3]/255;over(i,132,68,75,a)}}
shadow(2048,1860,1030,125,86);shadow(2048,1863,780,47,92);shadow(228,1515,260,55,107);shadow(3868,1515,260,55,107);shadow(703,1467,300,34,72);shadow(3393,1467,300,34,72);
function draw(im,X,Y,width,height,flip=false){let x0=Math.max(0,Math.floor(X*sz)),y0=Math.max(0,Math.floor(Y*sz)),x1=Math.min(W,Math.ceil((X+width)*sz)),y1=Math.min(H,Math.ceil((Y+height)*sz));for(let y=y0;y<y1;y++){let v=((y+.5)/sz-Y)*im.h/height-.5,iy=Math.floor(v),fv=v-iy;for(let x=x0;x<x1;x++){let u=((x+.5)/sz-X)*im.w/width-.5;if(flip)u=im.w-1-u;let ix=Math.floor(u),fu=u-ix,r=0,g=0,b=0,a=0;for(let dy=0;dy<2;dy++){let yy=iy+dy;if(yy<0||yy>=im.h)continue;let wy=dy?fv:1-fv;for(let dx=0;dx<2;dx++){let xx=ix+dx;if(xx<0||xx>=im.w)continue;let q=(yy*im.w+xx)*4,aa=clean(im.pixels[q+3]),w=wy*(dx?fu:1-fu)*aa;r+=im.pixels[q]*w;g+=im.pixels[q+1]*w;b+=im.pixels[q+2]*w;a+=w}}if(a>0)over((y*W+x)*4,r/a,g/a,b/a,a)}}}
draw(podium,1148,1280,1800,600);draw(pillar,0,0,1024,1536);draw(pillar,3072,0,1024,1536,true);
return {w:W,h:H,c:4,pixels:p}
};
