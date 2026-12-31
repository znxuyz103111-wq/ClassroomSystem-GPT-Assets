// Offline art assembly, not game runtime.
export default (lib,src,sz=1)=>{
let W=Math.round(4096*sz),H=Math.round(2048*sz),p=new Uint8Array(W*H*3);
function smooth(a,b,v){let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const stops=[[0,148,122,189],[380,194,149,206],[850,249,195,210],[1250,255,217,216],[2048,236,207,230]];
function grad(y){let i=0;while(i<stops.length-2&&y>stops[i+1][0])i++;const a=stops[i],b=stops[i+1];let t=smooth(a[0],b[0],y);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]}
function blend(i,r,g,b,a){p[i]=Math.round(p[i]*(1-a)+r*a);p[i+1]=Math.round(p[i+1]*(1-a)+g*a);p[i+2]=Math.round(p[i+2]*(1-a)+b*a)}
for(let y=0;y<H;y++){let Y=(y+.5)/sz,col=grad(Y);for(let x=0;x<W;x++){let X=(x+.5)/sz,dx=(X-2048)/1600,dy=(Y-670)/770,sun=.64*Math.exp(-1.5*dx*dx-1.6*dy*dy),vignette=.06*Math.pow(Math.abs(X-2048)/2048,1.7);let i=(y*W+x)*3;p[i]=Math.round((col[0]*(1-sun)+255*sun)*(1-vignette));p[i+1]=Math.round((col[1]*(1-sun)+231*sun)*(1-vignette*.7));p[i+2]=Math.round((col[2]*(1-sun)+205*sun)*(1-vignette*.25));}}
const imgs={};for(const [k,v] of Object.entries(src))imgs[k]=lib.decode(v);
function draw(im,X,Y,sw=im.w,sh=im.h,sx=0,sy=0,opacity=1,edge=0){let x0=Math.max(0,Math.floor(X*sz)),y0=Math.max(0,Math.floor(Y*sz)),x1=Math.min(W,Math.ceil((X+sw)*sz)),y1=Math.min(H,Math.ceil((Y+sh)*sz));for(let y=y0;y<y1;y++){let v=(y+.5)/sz-Y+sy-.5,iy=Math.floor(v),fv=v-iy;for(let x=x0;x<x1;x++){let u=(x+.5)/sz-X+sx-.5,ix=Math.floor(u),fu=u-ix,r=0,g=0,b=0,a=0;for(let dy=0;dy<2;dy++){let yy=iy+dy;if(yy<sy||yy>=sy+sh||yy>=im.h)continue;let wy=dy?fv:1-fv;for(let dx=0;dx<2;dx++){let xx=ix+dx;if(xx<sx||xx>=sx+sw||xx>=im.w)continue;let q=(yy*im.w+xx)*4,aa=im.pixels[q+3],al=aa<=4?0:aa>=252?255:(aa-4)*255/248,w=wy*(dx?fu:1-fu)*al;r+=im.pixels[q]*w;g+=im.pixels[q+1]*w;b+=im.pixels[q+2]*w;a+=w}}if(a>0)blend((y*W+x)*3,r/a,g/a,b/a,Math.min(1,a/255*opacity)*(edge?smooth(0,edge,(x+.5)/sz-X)*smooth(0,edge,X+sw-(x+.5)/sz):1))}}}
draw(imgs.cirrus,962,-120,2172,724,0,0,.78);
const bands=[[1.050,255,134,155],[1.032,255,181,131],[1.014,255,227,141],[.996,170,237,170],[.978,146,227,231],[.960,154,179,240],[.942,203,174,245]];
for(let y=0;y<Math.min(H,Math.ceil(1360*sz));y++)for(let x=0;x<W;x++){let X=(x+.5)/sz,Y=(y+.5)/sz,dx=(X-2048)/1690,dy=(Y-1360)/1220,dist=Math.sqrt(dx*dx+dy*dy);if(dist<.90||dist>1.10)continue;let r=0,g=0,b=0,w=0;for(const band of bands){let d=(dist-band[0])/.0125,v=Math.exp(-d*d*1.25);w+=v;r+=v*band[1];g+=v*band[2];b+=v*band[3]}if(w>0.005){let a=Math.min(.78,w*.47)*smooth(1370,1060,Y);blend((y*W+x)*3,r/w,g/w,b/w,a)}}
draw(imgs.left,-76,390,2172,724,0,0,.96);draw(imgs.right,2000,332,2172,724,0,0,.96);
draw(imgs.center,962,900,2172,724,0,0,.96,220);
draw(imgs.low,0,1165,1086,724,0,0,.85);draw(imgs.low,3010,1165,1086,724,1086,0,.85);
return {w:W,h:H,c:3,pixels:p}
};
