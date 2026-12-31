// Actual scene composite; QA only.
export default (function composite(scene,swirl,ring,W,H,t){
t=t-Math.floor(t);
const p=new Uint8Array(W*H*3),scale=W/1024,theta=t*2*Math.PI,cy=(236+5*Math.sin(theta))*scale,cx=512*scale,Rd=93*scale,Rr=208*scale,tilt=-.27+.06*Math.sin(theta),squash=.56+.04*Math.cos(theta);
function samp(d,x,y){let c=d.pixels.length/(d.w*d.h),ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,s=[0,0,0,0];if(x<0||y<0||x>=d.w-1||y>=d.h-1)return s;for(let v=0;v<2;v++)for(let u=0;u<2;u++){let j=((iy+v)*d.w+ix+u)*c,w=(u?fx:1-fx)*(v?fy:1-fy),a=c===4?d.pixels[j+3]/255:1;w*=a;s[3]+=w;for(let k=0;k<3;k++)s[k]+=d.pixels[j+k]*w}return s}
for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=samp(scene,(x+.5)*scene.w/W-.5,(y+.5)*scene.h/H-.5),j=(y*W+x)*3;for(let k=0;k<3;k++)p[j+k]=Math.round(a[k]||scene.pixels[Math.min(scene.pixels.length-3,(Math.floor(y*scene.h/H)*scene.w+Math.floor(x*scene.w/W))*3)+k])}
function draw(d,radius,tilt,squash,phase,half){let cs=Math.cos(tilt),sn=Math.sin(tilt),cp=Math.cos(phase),sp=Math.sin(phase);for(let y=Math.max(0,Math.floor(cy-radius-5));y<Math.min(H,cy+radius+5);y++)for(let x=Math.max(0,Math.floor(cx-radius-5));x<Math.min(W,cx+radius+5);x++){
 let dx=x+.5-cx,dy=y+.5-cy,xx=cs*dx+sn*dy,yy=(-sn*dx+cs*dy)/squash;
 if(half===-1&&yy>=0||half===1&&yy<0)continue;
 let u=1023.5+(cp*xx+sp*yy)*926/radius,v=1023.5+(-sp*xx+cp*yy)*926/radius,s=samp(d,u,v),j=(y*W+x)*3;if(!s[3])continue;for(let c=0;c<3;c++)p[j+c]=Math.round(s[c]+p[j+c]*(1-s[3]))}
}
// Soft contact shadow on the QA stage only; not part of either transparent texture.
for(let y=Math.max(0,Math.floor(351*scale));y<Math.min(H,394*scale);y++)for(let x=Math.max(0,Math.floor(390*scale));x<Math.min(W,635*scale);x++){let a=.15*Math.exp(-.5*((x-cx)/(78*scale))**2-.5*((y-368*scale)/(8*scale))**2),j=(y*W+x)*3;for(let c=0;c<3;c++)p[j+c]=Math.round(p[j+c]*(1-a)+[159,83,89][c]*a)}
draw(ring,Rr,tilt,squash,-theta,-1);draw(swirl,Rd,0,1,theta,0);draw(ring,Rr,tilt,squash,-theta,1);
return p
});
