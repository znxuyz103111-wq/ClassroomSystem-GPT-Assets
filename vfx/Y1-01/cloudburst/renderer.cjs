
function clamp(x,a=0,b=1){return Math.max(a,Math.min(b,x))}
function smooth(a,b,x){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
function mix(a,b,t){return a+(b-a)*t}
function prep(im,lib,isRing=false){
 if(isRing){let a=im.rgba.slice(),cx=im.w/2,cy=im.h/2;for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){let p=(y*im.w+x)*4,d=Math.hypot((x+.5-cx)/cx,(y+.5-cy)/cy),edge=1-smooth(.74,1.0,d);a[p+3]=Math.round(a[p+3]*edge);if(a[p+3]===0)a[p]=a[p+1]=a[p+2]=0}im={...im,rgba:a}}
 const f=lib.fit(im,512,512,10,10);let data=new Float32Array(f.rgba.length);
 for(let i=0;i<data.length;i+=4){let a=f.rgba[i+3]/255;data[i]=f.rgba[i]/255*a;data[i+1]=f.rgba[i+1]/255*a;data[i+2]=f.rgba[i+2]/255*a;data[i+3]=a}
 return data
}
function render(wisp,ring,frame,N=512){
 const fb=new Float32Array(N*N*4), k=N/512, C=N/2,t=frame/63,age=frame,boom=19;
 const grow=smooth(0,19,age),dis=smooth(24,63,age),fade=(1-smooth(19,63,age)),on=smooth(0,8,age);
 function over(p,r,g,b,a){if(a<=0.0001)return;const inv=1-a;fb[p]=r+fb[p]*inv;fb[p+1]=g+fb[p+1]*inv;fb[p+2]=b+fb[p+2]*inv;fb[p+3]=a+fb[p+3]*inv}
 function glow(cx,cy,rx,ry,rot,rgba,hard=3){
   cx*=k;cy*=k;rx*=k;ry*=k;let c=Math.cos(rot),s=Math.sin(rot),ext=Math.ceil(Math.max(rx,ry)),x0=Math.max(0,Math.floor(cx-ext)),x1=Math.min(N-1,Math.ceil(cx+ext)),y0=Math.max(0,Math.floor(cy-ext)),y1=Math.min(N-1,Math.ceil(cy+ext));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let u=x+.5-cx,v=y+.5-cy,dx=(u*c+v*s)/rx,dy=(-u*s+v*c)/ry,d=dx*dx+dy*dy;if(d>=1)continue;let a=rgba[3]*Math.pow(1-d,hard);over((y*N+x)*4,rgba[0]*a,rgba[1]*a,rgba[2]*a,a)}
 }
 function stamp(tex,x,y,w,rot,alpha,tint=[1,1,1]){
   if(alpha<.001||w<2)return;x*=k;y*=k;w*=k;
   const c=Math.cos(rot),s=Math.sin(rot),ext=Math.ceil(w*.708),sc=512/w;
   for(let dy=Math.max(0,Math.floor(y-ext));dy<=Math.min(N-1,Math.ceil(y+ext));dy++)for(let dx=Math.max(0,Math.floor(x-ext));dx<=Math.min(N-1,Math.ceil(x+ext));dx++){
     let u=dx+.5-x,v=dy+.5-y,tx=255.5+(u*c+v*s)*sc,ty=255.5+(-u*s+v*c)*sc;
     if(tx<0||ty<0||tx>=511||ty>=511)continue;let ix=Math.floor(tx),iy=Math.floor(ty),fx=tx-ix,fy=ty-iy,p=(iy*512+ix)*4,p2=p+2048,b=(1-fx)*(1-fy),d=fx*(1-fy),e=(1-fx)*fy,f=fx*fy;
     let a=(tex[p+3]*b+tex[p+7]*d+tex[p2+3]*e+tex[p2+7]*f)*alpha;if(a<.0008)continue;
     let r=(tex[p]*b+tex[p+4]*d+tex[p2]*e+tex[p2+4]*f)*alpha*tint[0];
     let g=(tex[p+1]*b+tex[p+5]*d+tex[p2+1]*e+tex[p2+5]*f)*alpha*tint[1];
     let bl=(tex[p+2]*b+tex[p+6]*d+tex[p2+2]*e+tex[p2+6]*f)*alpha*tint[2];
     over((dy*N+dx)*4,Math.min(r,a),Math.min(g,a),Math.min(bl,a),a)
   }
 }
 function pseudo(i){return ((Math.sin(i*124.527+7.13)*43758.5453)%1+1)%1}
 // Broad, soft amber energy halo; no rectangular clipping.
 let rad=7+184*grow;let env=on*fade;
 glow(256,256,rad,rad,0,[1,.63,.20,.22*env],2.4);
 // Rear ethereal ring and broad sculpted swirls.
 let ringScale=(10+420*grow)*(1-.10*dis);
 stamp(ring,256,256,ringScale,-.25+age*.016,env*.82*(1-smooth(20,43,age)),[1,.95,.82]);
 // Deliberate asymmetric waves (front and back), a continuously animated sequence.
 for(let i=0;i<9;i++){
  let ph=2*Math.PI*i/9,offset=(pseudo(i+7)-.5)*9;
  let local=smooth(Math.max(0,2+offset*.25),19,age);
  let angle=ph+.32*grow+(.17+.30*pseudo(i+81))*dis+offset*.019;
  let r=(17+(122+22*pseudo(i+10))*local)*(1+(.025+.10*pseudo(i+91))*dis);
  let x=256+Math.cos(angle)*r,y=256+Math.sin(angle)*r;
  let width=(22+(128+32*pseudo(i+20))*local)*(1-.42*smooth(19,56,age))*(1+.05*Math.sin(age*.14+i));
  let strength=env*(.58+.22*pseudo(i+30))*(1-smooth(34+i%5,57+(i%3),age)*(.50+.20*pseudo(i+74)));
  stamp(wisp,x,y,width,angle-.38+.17*Math.sin(i+age*.12),strength,[1,.94-.04*(i%3),.86-.05*(i%2)]);
 }
 // Secondary small cloud filaments with distinct directions, visible only mid-burst.
 let secondary=smooth(9,19,age)*(1-smooth(30,55,age));
 for(let i=0;i<5;i++){
   let angle=2*Math.PI*(i+.36)/5+.39*grow+.21*dis;
   let r=99*grow;stamp(wisp,256+Math.cos(angle)*r,256+Math.sin(angle)*r,(17+79*grow),angle+1.3,secondary*.36,[1,.99,.94])
 }
 // Central energy core: rapid release leaves a readable hollow cloud wreath.
 const core=(1-smooth(14,26,age))*(.7+.3*Math.sin(Math.PI*grow/2));
 const q=2+40*smooth(1,13,age);glow(256,256,q*1.8,q*1.8,0,[1,.70,.22,.57*core],2.5);
 glow(256,256,q,q,0,[1,.91,.67,.97*core],2);
 glow(256,256,q*.7,q*.7,0,[1,1,.92,.9*core],2.0);
 let flare=smooth(7,13,age)*(1-smooth(14,27,age));
 glow(256,256,(12+123*grow),2.6+3*flare,0,[1,.91,.65,.82*flare],1.1);
 glow(256,256,3+1.5*flare,(9+85*grow),0,[1,.89,.58,.62*flare],1.3);
 // Golden dust, individual curved particle trails, not repeated cloned circles.
 for(let i=0;i<64;i++){
   let z=pseudo(i+120),start=4+13*z,life=28+16*pseudo(i+220);
   let p=clamp((age-start)/life);
   if(age<start||p>=1)continue;
   let radius=(22+(145+32*pseudo(i+320))*Math.min(smooth(0,.5,p),grow))*(1-.09*dis);
   let angle=2*Math.PI*pseudo(i+420)+.37*p;
   let x=256+radius*Math.cos(angle),y=256+radius*Math.sin(angle);
   let al=smooth(0,.16,p)*(1-smooth(.37,1,p))*fade*(.43+.57*z);let size=1.1+2.3*pseudo(i+520);
   if(i%5===0){glow(x,y,size+9*grow,size*.66,angle,[1,.70,.21,.58*al],2)}
   glow(x,y,size*2.6,size*2.6,0,[1,.61,.13,.48*al],2.7);
   glow(x,y,size,size,0,[1,.96,.76,.94*al],1.5);
   if(i%11===0){glow(x,y,size*3.9,.65*size,angle+.9,[1,.93,.55,.72*al],1.8)}
 }
 const out=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let p=(y*N+x)*4,a=fb[p+3];let edge=1-smooth(238,255,Math.max(Math.abs(x-C),Math.abs(y-C))/k);
  if(a*edge<.004||frame===63)continue;
  out[p]=Math.round(clamp(fb[p]/a)*255);out[p+1]=Math.round(clamp(fb[p+1]/a)*255);out[p+2]=Math.round(clamp(fb[p+2]/a)*255);out[p+3]=Math.round(clamp(a*edge)*255)
 }
 return {w:N,h:N,rgba:out}
}
module.exports={prep,render};
