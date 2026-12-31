// Candy shard and sprinkle burst, authored specifically for Y1-04.
// Straight alpha output with linear spatial coverage; no cream flow or reused shapes.
export default (function render(sprites,f){
 const W=512,C=255.5,T=2*Math.PI,buf=new Float32Array(W*W*4),cl=(x)=>Math.max(0,Math.min(1,x)),sm=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)};
 if(f===63)return new Uint8Array(W*W*4);
 function over(x,y,r,g,b,a){if(x<4||x>507||y<4||y>507||a<.002)return;let j=(y*W+x)*4,ia=1-a;buf[j]=r*a+buf[j]*ia;buf[j+1]=g*a+buf[j+1]*ia;buf[j+2]=b*a+buf[j+2]*ia;buf[j+3]=a+buf[j+3]*ia}
 function glow(cx,cy,sx,sy,col,op,rot=0){if(op<.004||sx<.2||sy<.2)return;let cs=Math.cos(rot),sn=Math.sin(rot),rx=Math.ceil(3.1*Math.sqrt(sx*sx*cs*cs+sy*sy*sn*sn)),ry=Math.ceil(3.1*Math.sqrt(sx*sx*sn*sn+sy*sy*cs*cs));for(let y=Math.max(4,Math.ceil(cy-ry));y<=Math.min(507,cy+ry);y++)for(let x=Math.max(4,Math.ceil(cx-rx));x<=Math.min(507,cx+rx);x++){let dx=x-cx,dy=y-cy,u=(dx*cs+dy*sn)/sx,v=(-dx*sn+dy*cs)/sy,k=u*u+v*v;if(k<9.61)over(x,y,...col,op*Math.exp(-k*.5))}}
 function diamond(cx,cy,size,col,op,angle){glow(cx,cy,size,.67,col,op,angle);glow(cx,cy,size*.65,.65,[255,249,232],op*.9,angle+Math.PI/2);glow(cx,cy,1.35,1.35,[255,255,249],op)}
 function draw(s,cx,cy,size,angle,squash,opacity){if(opacity<.007||size<1)return;let k=size/Math.max(s.w,s.h),sx=k*squash,sy=k,cs=Math.cos(angle),sn=Math.sin(angle),r=Math.ceil(Math.hypot(s.w*sx,s.h*sy)*.56)+3;
 for(let y=Math.max(4,Math.ceil(cy-r));y<=Math.min(507,cy+r);y++)for(let x=Math.max(4,Math.ceil(cx-r));x<=Math.min(507,cx+r);x++){let dx=x-cx,dy=y-cy,u=(dx*cs+dy*sn)/sx+s.anchor[0],v=(-dx*sn+dy*cs)/sy+s.anchor[1]; if(u<0||v<0||u>=s.w-1||v>=s.h-1)continue;let X=Math.floor(u),Y=Math.floor(v),a=u-X,b=v-Y,aa=0,R=0,G=0,B=0;for(let iy=0;iy<2;iy++)for(let ix=0;ix<2;ix++){let j=((Y+iy)*s.w+X+ix)*4,p=(ix?a:1-a)*(iy?b:1-b)*s.p[j+3]/255;aa+=p;R+=s.p[j]*p;G+=s.p[j+1]*p;B+=s.p[j+2]*p}if(aa>.003)over(x,y,R/aa,G/aa,B/aa,aa*opacity)}}
 const colors=[[255,102,152],[105,245,214],[255,220,92],[199,151,255],[124,204,255],[255,162,145],[255,108,148],[140,255,200],[255,227,168]];
 let seed=869241;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // A tightly focused prismatic seed becomes six colored light fans, then clears.
 let core=sm(2,15,f)*(1-sm(19,35,f));
 if(f<4){glow(C,C,1.25+f*.75,1.25+f*.75,[255,213,181],.86);glow(C,C,.75+f*.3,.75+f*.3,[255,255,248],.95)}
 else{glow(C,C,19+core*22,19+core*22,[255,146,196],core*.31);glow(C-10,C+3,24,16,[119,246,205],core*.31,-.7);glow(C+12,C-5,16,24,[255,223,138],core*.29,.6);glow(C,C,8+11*core,8+11*core,[255,244,231],core*.92)}
 // Thin luminous fans, divergent and staggered. No opaque background plane.
 for(let i=0;i<24;i++){let a=T*i/24+(rnd()-.5)*.13,delay=3+rnd()*5,op=sm(delay,19,f)*(1-sm(19,33+rnd()*5,f));let rr=(27+77*sm(delay,22,f))*(.76+.48*rnd()),width=1.1+rnd()*3.9,col=colors[i%9];if(op>.001)glow(C+Math.cos(a)*rr,C+Math.sin(a)*rr,rr*.57,width,col,.38*op,a)}
 let particles=[];
 for(let i=0;i<174;i++){
   let hero=i<52, residual=i>=165;let a=T*(i*.61803398875%1)+(rnd()-.5)*.25,start=hero?2+rnd()*8:4+rnd()*12, speed=(hero?8.9:10.6)*(0.55+rnd()*.80),size=hero?22+rnd()*19:5.3+rnd()*10.8,life=hero?39+rnd()*21:30+rnd()*24;
   if(residual){start=12+rnd()*4;size=8+rnd()*6;life=63;speed=3.4+rnd()*1.8;a=Math.PI*(.1+rnd()*.8)}
   let kind=Math.floor(rnd()*9),spin=(rnd()-.5)*.29,ang=rnd()*T,phase=rnd()*T,depth=.72+rnd()*.35,dt=Math.max(0,f-start),rad=speed*dt*Math.exp(-dt*.013),cx=C+Math.cos(a)*rad,cy=C+Math.sin(a)*rad+.027*dt*dt;
   let gate=sm(start,start+5,f),fall=1-sm(18,life,f),op=gate*fall*(1-sm(211,244,Math.hypot(cx-C,cy-C))),scale=(.57+.43*sm(start,17,f))*(1-.59*sm(19,life,f));
   if(residual){fall=Math.pow(cl((63-f)/20),.8);op=gate*fall*(1-sm(217,248,Math.hypot(cx-C,cy-C)));scale=(.64+.36*sm(start,19,f))*(1-.35*sm(40,63,f))}
   if(op>.004)particles.push({hero,kind,cx,cy,dt,rad,a,ang:ang+spin*dt,sq:.52+.48*Math.abs(Math.cos(phase+spin*dt*.91)),op:Math.min(1,op*depth*1.1),size:size*scale,depth,speed});
 }
 // Chromatic sugar dust and streaks behind physical candy pieces.
 for(let q of particles){let col=colors[q.kind],op=q.op,trail=(q.hero?12:7)*(1-sm(21,39,f));if(trail>.5){glow(q.cx-Math.cos(q.a)*trail,q.cy-Math.sin(q.a)*trail,trail*.8,1.4+q.size*.035,col,op*.4,q.a)}if(q.hero)glow(q.cx,q.cy,q.size*.35,q.size*.35,col,op*.24)}
 // Draw from back to front, use genuine original textured components.
 particles.sort((a,b)=>a.depth-b.depth);
 for(let q of particles){draw(sprites[q.kind],q.cx,q.cy,q.size,q.ang,q.sq,q.op);if(q.hero&&q.op>.13){let sparkle=.22+.78*Math.pow(Math.max(0,Math.cos(f*.35+q.ang*2)),4);diamond(q.cx-q.size*.13,q.cy-q.size*.19,2.1+q.size*.055,colors[q.kind],q.op*sparkle*.84,q.ang+.25)}}
 // Tiny diffraction points, not substituted for the candy sprites.
 for(let i=0;i<76;i++){let a=rnd()*T,delay=3+rnd()*13,life=27+rnd()*25,r=(22+144*rnd())*sm(delay,19,f)+Math.max(0,f-19)*(.6+rnd()*1.5),op=sm(delay,19,f)*(1-sm(23,life,f)),cx=C+Math.cos(a)*r,cy=C+Math.sin(a)*r+Math.max(0,f-19)**2*.035;let pulse=.32+.68*Math.pow(Math.max(0,Math.cos(f*.41+i)),3);if(op>.03){let col=colors[i%9];glow(cx,cy,1.2,1.2,col,op*pulse*.84);if(i%4===0)diamond(cx,cy,3.4,col,op*pulse*.92,a)}}
 let out=new Uint8Array(W*W*4);for(let j=0;j<out.length;j+=4){let a=buf[j+3],px=(j/4)%W,py=Math.floor(j/4/W),edge=sm(4,28,Math.min(px,py,W-1-px,W-1-py)),v=Math.round(a*255*edge);if(v){out[j]=Math.round(buf[j]/a);out[j+1]=Math.round(buf[j+1]/a);out[j+2]=Math.round(buf[j+2]/a);out[j+3]=v}}return out
});