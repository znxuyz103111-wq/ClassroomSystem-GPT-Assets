// Original Y1-04 one-shot cinematic reference, only user-project assets.
// No actual cards, probabilities, UI mutations or audio. Timing is illustrative.
export const TIMELINE={enter:[0,1.3],dive:[1.3,2.75],exit:[2.75,3.15],pack:[3.15,3.88],tear:[3.88,4.43],gather:[4.18,5.45],charge:[5.45,6.65],cream:[6.65,6.65+64/24],confetti:[6.88,6.88+64/24],end:10,rankPulse:[5.45,5.87,6.29]};
export default (function prepare(inputs,W=512,H=288){
 const {scene,gate,pack,top,body,swirl,ring,cream,confetti,sugarstar,title}=inputs,T=2*Math.PI,CX=W/2,S=W/512,cl=v=>Math.max(0,Math.min(1,v)),sm=(a,b,v)=>{let t=cl((v-a)/(b-a));return t*t*(3-2*t)},ease=v=>1-Math.pow(1-cl(v),3);
 let bounds=0;
 function sample(d,x,y,fx0=0,fy0=0,fw=d.w,fh=d.h){x=Math.max(0,Math.min(fw-1.00001,x));y=Math.max(0,Math.min(fh-1.00001,y));let X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,c=d.c,z=[0,0,0,0];for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){let j=((fy0+Math.min(fh-1,Y+dy))*d.w+fx0+Math.min(fw-1,X+dx))*c,a=(dx?u:1-u)*(dy?v:1-v)*(c===4?d.pixels[j+3]/255:1);for(let k=0;k<3;k++)z[k]+=d.pixels[j+k]*a;z[3]+=a}return z}
 function camera(d,fx,fy,z,roll){let spanH=d.h/z,spanW=spanH*W/H,cs=Math.cos(roll),sn=Math.sin(roll),rx=(Math.abs(cs)*spanW+Math.abs(sn)*spanH)/2,ry=(Math.abs(sn)*spanW+Math.abs(cs)*spanH)/2;if(rx>d.w/2||ry>d.h/2){let k=Math.min(d.w/(2*rx),d.h/(2*ry))*.999;spanH*=k;spanW*=k;rx*=k;ry*=k}let cx=Math.max(rx,Math.min(d.w-rx,fx*d.w)),cy=Math.max(ry,Math.min(d.h-ry,fy*d.h)),out=new Uint8Array(W*H*3);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let u=((x+.5)/W-.5)*spanW,v=((y+.5)/H-.5)*spanH,X=cx+u*cs-v*sn,Y=cy+u*sn+v*cs;if(X<0||X>=d.w||Y<0||Y>=d.h)bounds++;let a=sample(d,X,Y),j=(y*W+x)*3;for(let k=0;k<3;k++)out[j+k]=Math.round(a[k])}return out}
 const stage=camera(scene,.5,.56,1.18,0);
 function over(p,x,y,r,g,b,a){if(a<.002||x<0||y<0||x>=W||y>=H)return;let j=(y*W+x)*3,k=1-a;p[j]=Math.round(p[j]*k+r*a);p[j+1]=Math.round(p[j+1]*k+g*a);p[j+2]=Math.round(p[j+2]*k+b*a)}
 function glow(p,cx,cy,sx,sy,col,op){if(op<.002)return;cx*=S;cy*=S;sx*=S;sy*=S;for(let y=Math.max(0,Math.ceil(cy-3*sy));y<=Math.min(H-1,cy+3*sy);y++)for(let x=Math.max(0,Math.ceil(cx-3*sx));x<=Math.min(W-1,cx+3*sx);x++){let rr=((x-cx)/sx)**2+((y-cy)/sy)**2;if(rr<9)over(p,x,y,...col,op*Math.exp(-rr*.5))}}
 function sprite(p,d,cx,cy,w,h,angle=0,op=1,frame=null,half=null){if(op<.002||w<.2||h<.2)return;cx*=S;cy*=S;w*=S;h*=S;let cs=Math.cos(angle),sn=Math.sin(angle),rx=(Math.abs(cs*w)+Math.abs(sn*h))/2+2,ry=(Math.abs(sn*w)+Math.abs(cs*h))/2+2;
 let fw=frame===null?d.w:d.w/(d.w===512?4:8),fh=frame===null?d.h:d.h/(d.h===512?4:8),cols=frame===null?1:d.w/fw,fx0=frame===null?0:frame%cols*fw,fy0=frame===null?0:Math.floor(frame/cols)*fh;
 for(let y=Math.max(0,Math.ceil(cy-ry));y<=Math.min(H-1,cy+ry);y++)for(let x=Math.max(0,Math.ceil(cx-rx));x<=Math.min(W-1,cx+rx);x++){let dx=x-cx,dy=y-cy,u=(dx*cs+dy*sn)/w+.5,v=(-dx*sn+dy*cs)/h+.5;if(u<0||u>=1||v<0||v>=1)continue;if(half==="back"&&v>=.5||half==="front"&&v<.5)continue;let z=sample(d,u*(fw-1),v*(fh-1),fx0,fy0,fw,fh);if(z[3]>.002)over(p,x,y,z[0]/z[3],z[1]/z[3],z[2]/z[3],z[3]*op)}
 }
 function portal(a,b,t,phase){let o=new Uint8Array(a.length),p=cl(t);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let u=(x+.5-W/2)/(W/2),v=(y+.5-H*.46)/(H/2),rad=Math.hypot(u,v),m=p>=1?1:p<=0?0:sm(0,1,(p*1.55-rad*.44)/.82),g=(phase==="exit"?.42:.26)*Math.sin(Math.PI*p)*Math.exp(-2.4*rad*rad),j=(y*W+x)*3;for(let k=0;k<3;k++){let z=a[j+k]*(1-m)+b[j+k]*m;o[j+k]=Math.round(z*(1-g)+[255,236,227][k]*g)}}return o}
 function render(t){bounds=0;let p,phase="";
 if(t<1.3){phase="enter";let u=ease(t/1.3),bounce=Math.sin(cl(t/1.3)*Math.PI)*.016;p=camera(scene,.418+u*.082,.50,1.18-.06*u,-.07*(1-u)+bounce);let v=sm(.12,.42,t)*(1-sm(1.02,1.3,t));sprite(p,title,98,29,170,51,0,v);return {p,phase,bounds}}
 if(t<2.75){phase="dive";let u=sm(1.3,2.75,t),cam=camera(scene,.5,.5-.264*u,1.12+2.08*u,.42*u),close=camera(gate,.5,.46,1.13+.1*u,.29*(1-u));p=portal(cam,close,sm(.65,1,u),"dive");return {p,phase,bounds}}
 if(t<3.15){phase="exit";let u=sm(2.75,3.15,t);p=portal(camera(gate,.5,.46,1.23,0),stage,u,"exit");glow(p,256,135,70,48,[255,241,229],.18*Math.sin(Math.PI*u));return {p,phase,bounds}}
 p=new Uint8Array(stage);let dim=(.21*sm(4.55,5.25,t)+.13*sm(6.46,6.76,t))*(1-sm(8.55,9.48,t));if(dim>.002){for(let y=0;y<H;y++)for(let x=0;x<W;x++){let q=((x-W/2)/(W/2))**2+((y-H*.48)/(H/2))**2,k=1-dim*(.74+.21*Math.min(2,q));let j=(y*W+x)*3;p[j]=Math.round(p[j]*k);p[j+1]=Math.round(p[j+1]*k*.99);p[j+2]=Math.round(p[j+2]*k+(1-k)*9)}}phase=t<3.88?"pack":t<4.43?"tear":t<5.45?"gather":t<6.65?"charge":t<9.55?"burst":"hold";
 let packRise=sm(3.15,3.56,t),bw=80*(.76+.24*packRise),bh=bw*1.48,py=228-61*packRise+2*Math.sin(T*1.25*(t-3.15))*sm(3.15,3.5,t)*(1-sm(3.5,3.88,t));
 if(t<4.43){
   let pa=1-sm(4.14,4.43,t),pGlow=sm(3.15,3.65,t);glow(p,256,py+bh*.44,34,10,[255,205,146],.22*pGlow*pa);
   if(t<3.88)sprite(p,pack,256,py,bw,bh,-.055*Math.sin(T*(t-3.15))* (1-packRise),pa);
   else{let a=sm(3.88,4.32,t),tH=bh*192/1480,bH=bh*1288/1480,bY=py-bh/2+tH+bH/2,tY=py-bh/2+tH/2;glow(p,256,tY+tH/2,36,3.8,[255,244,215],.78*sm(3.88,3.98,t)*(1-sm(4.1,4.28,t)));sprite(p,body,256,bY,bw,bH,0,pa);sprite(p,top,256+65*a,tY-45*a-11*Math.sin(Math.PI*a),bw,tH,.6*a,1-sm(4.10,4.43,t))}
 }
 let appear=sm(4.18,4.68,t),fade=1-sm(6.65,7.03,t),core=appear*fade;
 if(core>.002){let q=t-4.18,cy=180-43*appear+2.7*Math.sin(q*T*.72)*appear,disc=96*(.38+.62*appear),ovalW=212*(.28+.72*appear),ovalH=ovalW*(.48+.06*Math.sin(q*T*.52)),roll=-.25+.29*Math.sin(q*T*.34);
 let pulse=0;for(let time of TIMELINE.rankPulse)pulse+=Math.exp(-Math.pow((t-time)/.12,2));let k=1+.09*pulse;
 glow(p,256,cy,43*k,36*k,[255,187,221],(.25+.24*pulse)*core);glow(p,256,cy,21*k,20*k,[255,240,187],(.22+.14*pulse)*core);
 sprite(p,ring,256,cy+7,ovalW*k,ovalH*k,roll,core,null,"back");
 sprite(p,swirl,256,cy,disc*k,disc*k,q*T*.24,core);
 sprite(p,ring,256,cy+7,ovalW*k,ovalH*k,roll,core,null,"front");
 let sf=Math.floor(Math.max(0,q)*12)%16;let sOp=.7*core*sm(4.4,4.8,t);sprite(p,sugarstar,256+77*Math.cos(q*2.4),cy-32+20*Math.sin(q*2.4),48,48,0,sOp,sf)
 }
 let f1=Math.floor((t-6.65)*24+1e-6),f2=Math.floor((t-6.88)*24+1e-6);
 if(f1>=0&&f1<64){let light=.18*Math.exp(-Math.pow((t-7.03)/.2,2));glow(p,256,138,86,63,[255,229,209],light);sprite(p,cream,256,139,258,258,0,.90,f1)}
 if(f2>=0&&f2<64)sprite(p,confetti,256,139,280,280,0,.98,f2);
 if(t>8.55){let a=sm(8.55,8.95,t)*(1-sm(9.7,9.98,t)),f=Math.floor(t*12)%16;sprite(p,sugarstar,175,92,43,43,0,.63*a,f);sprite(p,sugarstar,336,98,43,43,.18,.63*a,(f+5)%16)}
 if(t>9.3){let a=sm(9.3,9.7,t);sprite(p,title,98,29,170,51,0,a)}
 return {p,phase,bounds};
 }
 return {render,W,H};
});