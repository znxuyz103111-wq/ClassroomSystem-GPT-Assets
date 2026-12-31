
function clamp(v,lo=0,hi=1){return Math.max(lo,Math.min(hi,v))}
function sm(a,b,v){let t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function mix(a,b,t){return a+(b-a)*t}
function hash(i){return ((Math.sin(i*127.1+9.3)*43758.5453)%1+1)%1}
function prep(im,lib,type){
 let b=lib.stats(im,2).bbox;let padding=type==="head"?16:12,x0=Math.max(0,b[0]-padding),y0=Math.max(0,b[1]-padding),x1=Math.min(im.w,b[2]+padding),y1=Math.min(im.h,b[3]+padding);
 if(type==='head')x0=Math.max(x0,Math.round(b[0]+.13*(b[2]-b[0])));
 const w=type==="head"?768:1024,h=Math.round(w*(y1-y0)/(x1-x0));let rgba=new Float32Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let sx=x0+(x+.5)*(x1-x0)/w-.5,sy=y0+(y+.5)*(y1-y0)/h-.5,ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,aa=0,r=0,g=0,bl=0;
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){let tx=ix+i,ty=iy+j;if(tx<0||tx>=im.w||ty<0||ty>=im.h)continue;let p=(ty*im.w+tx)*4,t=(i?fx:1-fx)*(j?fy:1-fy)*im.rgba[p+3]/255;aa+=t;r+=t*im.rgba[p]/255;g+=t*im.rgba[p+1]/255;bl+=t*im.rgba[p+2]/255}
   let u=x/(w-1),v=y/(h-1),edge=sm(0,.018,v)*(1-sm(.982,1,v));
   if(type==="body")edge*=sm(0,.025,u)*(1-sm(.95,1,u));else edge*=sm(0,.07,u)*(1-sm(.982,1,u));
   let p=(y*w+x)*4;rgba[p]=r*edge;rgba[p+1]=g*edge;rgba[p+2]=bl*edge;rgba[p+3]=aa*edge
 }
 return {w,h,rgba,bbox:[x0,y0,x1,y1]}
}
function render(head,body,frame,N=512){
 const fb=new Float32Array(N*N*4),k=N/512,C=N/2,TAU=2*Math.PI;
 const tilt=-.12,ct=Math.cos(tilt),st=Math.sin(tilt),rx=174,ry=168;
 const t=clamp(frame/56),progress=t-.048*Math.sin(TAU*t),theta0=2.54,theta=theta0+TAU*progress,appear=sm(0,6,frame),end=1-sm(51,63,frame);
 const trailLen=(.20+4.65*sm(1,26,frame))*(1-.18*sm(43,63,frame));
 const stream=appear*end, headFade=appear*(1-sm(52,63,frame));
 function mod(a){return (a%TAU+TAU)%TAU}
 function pos(ang,off=0){let u=(rx+off)*Math.cos(ang),v=(ry+off)*Math.sin(ang);return [256+u*ct-v*st,256+u*st+v*ct]}
 function tangent(ang){let a=-rx*Math.sin(ang),b=ry*Math.cos(ang);return Math.atan2(a*st+b*ct,a*ct-b*st)}
 function over(p,r,g,b,a){if(a<.0001)return;let inv=1-a;fb[p]=r+fb[p]*inv;fb[p+1]=g+fb[p+1]*inv;fb[p+2]=b+fb[p+2]*inv;fb[p+3]=a+fb[p+3]*inv}
 function sample(tex,u,v){
  if(u<0||u>=1||v<0||v>=1)return [0,0,0,0];
  let x=u*(tex.w-1),y=v*(tex.h-1),ix=Math.min(tex.w-2,Math.floor(x)),iy=Math.min(tex.h-2,Math.floor(y)),fx=x-ix,fy=y-iy,p=(iy*tex.w+ix)*4,p2=p+4*tex.w,a=(1-fx)*(1-fy),b=fx*(1-fy),c=(1-fx)*fy,d=fx*fy,aa=tex.rgba;
  return [aa[p]*a+aa[p+4]*b+aa[p2]*c+aa[p2+4]*d,aa[p+1]*a+aa[p+5]*b+aa[p2+1]*c+aa[p2+5]*d,aa[p+2]*a+aa[p+6]*b+aa[p2+2]*c+aa[p2+6]*d,aa[p+3]*a+aa[p+7]*b+aa[p2+3]*c+aa[p2+7]*d]
 }
 function glow(x,y,wx,wy,rot,col,a,hard=2){
  if(a<.0001)return;x*=k;y*=k;wx*=k;wy*=k;let cos=Math.cos(rot),sin=Math.sin(rot),ext=Math.max(wx,wy);
  for(let j=Math.max(0,Math.floor(y-ext));j<=Math.min(N-1,Math.ceil(y+ext));j++)for(let i=Math.max(0,Math.floor(x-ext));i<=Math.min(N-1,Math.ceil(x+ext));i++){let u=i+.5-x,v=j+.5-y,du=(u*cos+v*sin)/wx,dv=(-u*sin+v*cos)/wy,q=du*du+dv*dv;if(q>=1)continue;let g=a*Math.pow(1-q,hard);over((j*N+i)*4,col[0]*g,col[1]*g,col[2]*g,g)}
 }
 // Curved stream: sample golden-scale artwork along the travelled ellipse.
 // Variable perspective (front lower part larger/brighter), fine curved energy filaments.
 if(stream>.001)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let dx=(x+.5-C)/k,dy=(y+.5-C)/k,X=dx*ct+dy*st,Y=-dx*st+dy*ct;
  let angle=Math.atan2(Y/ry,X/rx),dist=mod(theta-angle);
  if(dist>trailLen+.07)continue;
  let u=1-dist/trailLen;if(u<0)continue;
  let radial=(Math.sqrt((X/rx)**2+(Y/ry)**2)-1)*((rx+ry)/2);
  let depth=.86+.14*Math.sin(angle),ripple=3.5*Math.sin(angle*3-frame*.10)+1.5*Math.sin(angle*7+frame*.08);
  let w=(76+11*Math.sin(angle))*(.88+.12*sm(0,.6,u)),v=.5+(radial-ripple)/w;
  let p=(y*N+x)*4,vis=stream*depth*sm(0,.07,u);
  // extended translucent aura around the illuminated body, weighted by distance from its head
  let z=(radial-ripple)/(40+12*u),g=(1-sm(.12,1,Math.abs(z)))*vis*(.10+.17*u);
  if(g>.001)over(p,.99*g,.58*g,.13*g,g);
  // A secondary braided filament follows independently inside the main ribbon.
  let u2=1-(dist+.32)/(trailLen*.97),v2=.5+(radial-ripple-(-16+9*Math.sin(4*angle+frame*.09)))/(38+4*Math.cos(angle));
  if(u2>0&&u2<1&&v2>=0&&v2<1){let a2=sample(body,u2,v2),f=vis*.45*sm(0,.16,u2);over(p,a2[0]*f*.95,a2[1]*f,a2[2]*f*.82,a2[3]*f)}
  if(v>=0&&v<1){const a=sample(body,u,v);let a0=vis;
   if(a[3]*a0>.001)over(p,a[0]*a0,a[1]*a0,a[2]*a0,a[3]*a0)
  }
  // independently bending filaments, not featureless rings
  const coreOff=(7.4*Math.sin(6*angle-frame*.12)+4*Math.sin(11*angle+frame*.16))*(.35+.65*u);
  for(let j=0;j<3;j++){
    let d=radial-ripple-coreOff-(j-1)*(7+4*Math.sin(3*angle+j));let ww=(j===1?1.8:.95)*(1+.4*u);
    let gl=vis*(.21+.22*u)*(1-sm(.25,1,Math.abs(d)/ww))*(.56+.44*Math.sin(angle*5+frame*.15+j)**2);
    if(gl>.001)over(p,gl,.85*gl,.52*gl,gl);
  }
 }
 // Head and neck in same tangent direction. Anchor where the trailing mane attaches.
 let [hx,hy]=pos(theta),rot=tangent(theta),depth=.86+.14*Math.sin(theta);
 let headW=(164+17*Math.sin(theta))*(.26+.74*appear),headH=headW*head.h/head.w;
 glow(hx,hy,41*(.65+.35*appear),31*(.65+.35*appear),rot,[1,.64,.19],.32*headFade,2);
 if(headFade>.0001){
  let cx=hx*k,cy=hy*k,hw=headW*k,hh=headH*k,c=Math.cos(rot),s=Math.sin(rot),ext=Math.ceil(.83*Math.max(hw,hh));
  for(let y=Math.max(0,Math.floor(cy-ext));y<=Math.min(N-1,Math.ceil(cy+ext));y++)for(let x=Math.max(0,Math.floor(cx-ext));x<=Math.min(N-1,Math.ceil(cx+ext));x++){
    let dx=x+.5-cx,dy=y+.5-cy,u=.49+(dx*c+dy*s)/hw,v=.53+(-dx*s+dy*c)/hh;
    if(u<0||u>=1||v<0||v>=1)continue;let a=sample(head,u,v),g=headFade*(.85+.15*depth);
    over((y*N+x)*4,a[0]*g,a[1]*g,a[2]*g,a[3]*g)
  }
 }
 // Initial point, then gold sparks from the flowing mane and trailing body.
 let spark0=(1-sm(4,10,frame));glow(hx,hy,3+11*appear,3+11*appear,0,[1,.91,.66],.95*spark0,2.2);
 for(let i=0;i<64;i++){
  let u=hash(i+21),d=trailLen*u;if(d<=0||frame<4)continue;let angle=theta-d+.022*Math.sin(i*2.1+frame*.11),dr=(hash(i+70)-.5)*(24+38*u)+5*Math.sin(frame*.10+i),[x,y]=pos(angle,dr);
  let al=stream*(.3+.6*hash(i+94))*(.45+.55*Math.sin(frame*.14+i*2.17)**2)*(1-.75*u);
  let size=.85+2.2*hash(i+111),dir=tangent(angle);
  glow(x,y,size*2.7,size*2.7,0,[1,.64,.19],al*.4,2);
  glow(x,y,size*.95,size*.95,0,[1,.94,.72],al,1.4);
  if(i%8===0)glow(x,y,5+size*2,.7+size*.24,dir,[1,.88,.50],al*.72,1.8)
 }
 // Final exit flare dissipates physically near end of orbit; no reset jump.
 let finish=sm(48,52,frame)*(1-sm(53,63,frame));
 if(finish>0){let [x,y]=pos(theta);glow(x,y,18,18,0,[1,.75,.32],finish*.45,2);glow(x,y,27,1.7,rot,[1,.94,.71],finish*.58,2)}
 const rgba=new Uint8Array(N*N*4);let maxA=0;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const p=(y*N+x)*4,a=fb[p+3],dx=Math.abs((x+.5-C)/k),dy=Math.abs((y+.5-C)/k);
  const edge=1-sm(237,255,Math.max(dx,dy));
  // Preserve portrait card safe zone (146 x 212) with a smooth 13 px falloff.
  let cardSdf=Math.max(dx-73,dy-106),cardMask=sm(0,13,cardSdf);
  let aa=a*edge*cardMask;if(frame===63||aa<.004)continue;
  rgba[p]=Math.round(clamp(fb[p]/a)*255);rgba[p+1]=Math.round(clamp(fb[p+1]/a)*255);rgba[p+2]=Math.round(clamp(fb[p+2]/a)*255);rgba[p+3]=Math.round(clamp(aa)*255)
 }
 return {w:N,h:N,rgba,theta,headPosition:[hx,hy],headAngle:rot,trailLen}
}
module.exports={prep,render};
