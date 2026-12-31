// Y1-04 same-scene ambient motion. No camera, no generated scene substitutions.
// Coordinates normalized against the approved 1024x512 QA composite; scale to 1920x960.
export const REGIONS={
 flags:[[511,2,542,22],[390,22,414,40],[643,26,666,42],[353,57,369,72],[428,42,445,59],[603,46,621,63],[675,46,692,63]],
 water:[
 {id:"caramel-top",kind:"caramel",poly:[[100,250],[124,254],[128,261],[125,268],[111,265],[100,261]]},
 {id:"caramel-fall",kind:"caramel",poly:[[139,295],[151,291],[163,294],[169,301],[168,325],[170,334],[149,334],[143,326],[140,311]]},
 {id:"frosting-fall",kind:"frosting",poly:[[901,284],[912,284],[921,290],[919,310],[914,321],[904,321],[901,310]]},
 {id:"frosting-pool",kind:"pool",poly:[[850,320],[878,321],[878,333],[849,332]]}
 ],
 clouds:[{id:"cirrus-west",ellipse:[316,15,48,13]},{id:"cirrus-east",ellipse:[697,15,59,14]},{id:"cream-cloud-east",ellipse:[879,151,28,17]}]
};
export default (function prepare(base,sky,far){
const W=base.w,H=base.h,S=W/1024,T=2*Math.PI,P=base.pixels,B=sky.pixels,F=far.pixels;
if(W!==sky.w||H!==sky.h||W!==far.w||base.c!==3||sky.c!==3||far.c!==4)throw Error("Aligned inputs required");
const cl=v=>Math.max(0,Math.min(1,v)),sm=(a,b,v)=>{let t=cl((v-a)/(b-a));return t*t*(3-2*t)};
function polyMask(x,y,poly){let inside=false,min=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let [ax,ay]=poly[i],[bx,by]=poly[j];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;let dx=bx-ax,dy=by-ay,t=cl(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)),d=Math.hypot(x-ax-t*dx,y-ay-t*dy);min=Math.min(min,d)}return inside?sm(0,2,min):0}
function bilinear3(p,x,y,hh=H){x=Math.max(0,Math.min(W-1.001,x));y=Math.max(0,Math.min(hh-1.001,y));let X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,z=[0,0,0];for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){let k=((Y+dy)*W+X+dx)*3,a=(dx?u:1-u)*(dy?v:1-v);for(let c=0;c<3;c++)z[c]+=p[k+c]*a}return z}
function farPixel(x,y){if(x<0||y<0||x>=W-1||y>=far.h-1)return [0,0,0,0];let X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,z=[0,0,0,0];for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){let k=((Y+dy)*W+X+dx)*4,a=(dx?u:1-u)*(dy?v:1-v)*F[k+3]/255;for(let c=0;c<3;c++)z[c]+=F[k+c]*a;z[3]+=a}return z}
function waterColor(kind,r,g,b){if(kind==="caramel")return sm(17,35,r-g)*sm(8,20,g-b)*sm(90,160,r);if(kind==="frosting")return sm(9,26,r-g)*sm(-6,12,b-g);return sm(6,25,r-g)*sm(-9,10,b-g)}
let water=[],clouds=[],flags=[],allowed=new Uint8Array(W*H);
for(let [ri,q] of REGIONS.water.entries()){let xs=q.poly.map(p=>p[0]),ys=q.poly.map(p=>p[1]);for(let y=Math.floor(Math.min(...ys)*S);y<=Math.ceil(Math.max(...ys)*S);y++)for(let x=Math.floor(Math.min(...xs)*S);x<=Math.ceil(Math.max(...xs)*S);x++){let k=(y*W+x)*3,m=polyMask(x/S,y/S,q.poly)*waterColor(q.kind,P[k],P[k+1],P[k+2]);if(m>.01){water.push({x,y,k,m,kind:q.kind,ri});allowed[y*W+x]=1}}}
for(let [ri,q] of REGIONS.clouds.entries()){let [cx,cy,rx,ry]=q.ellipse;for(let y=Math.max(0,Math.floor((cy-ry)*S));y<=Math.min(H-1,Math.ceil((cy+ry)*S));y++)for(let x=Math.max(0,Math.floor((cx-rx)*S));x<=Math.min(W-1,Math.ceil((cx+rx)*S));x++){let k=(y*W+x)*3,rr=((x/S-cx)/rx)**2+((y/S-cy)/ry)**2;let r=P[k],g=P[k+1],b=P[k+2],m=sm(0,.46,1-rr)*sm(9,30,r-b)*sm(100,170,g);if(m>.01){clouds.push({x,y,k,m,ri});allowed[y*W+x]=2}}}
for(let [ri,q] of REGIONS.flags.entries()){let [x0,y0,x1,y1]=q;for(let y=Math.max(0,Math.floor((y0-4)*S));y<=Math.min(H-1,Math.ceil((y1+4)*S));y++)for(let x=Math.ceil((x0+2.5)*S);x<=Math.min(W-1,Math.ceil((x1+1)*S));x++){let k=(y*W+x)*3,progress=sm(2.5,x1-x0-2,x/S-x0);if(progress>.002){flags.push({x,y,k,progress,ri});allowed[y*W+x]=3}}}
function render(seconds){
 const t=(seconds%8+8)%8/8,p=t*T,out=new Uint8Array(P);
 for(let q of clouds){let {x,y,k,m,ri}=q,dx=(ri===1?-1:1)*(3.8+ri*.45)*Math.sin(p+ri*.63)*S,dy=.75*Math.sin(p+ri*.8)*S;let z=bilinear3(P,x-dx*m,y-dy*m);for(let j=0;j<3;j++)out[k+j]=Math.round(P[k+j]+(z[j]-P[k+j])*m)}
 for(let q of water){let {x,y,k,m,kind,ri}=q,X=x/S,Y=y/S,flow=T*(Y/(kind==="pool"?5:12)-3*t+Math.sin(X*.18)*.23),flow2=T*(Y/7-5*t+X*.041);let dx=(kind==="pool"?1.0*Math.sin(flow):.35*Math.sin(flow2))*S,dy=(kind==="pool"?.25*Math.sin(flow2):(1.8*Math.sin(flow)+.72*Math.sin(flow2)))*S;let z=bilinear3(P,x+dx*m,y+dy*m);let safe=waterColor(kind,...z);let shimmer=(.3+.7*Math.pow(.5+.5*Math.sin(flow),4))*Math.max(0,Math.sin(flow2+.7));let delta=(kind==="caramel"?10:kind==="frosting"?8:7)*shimmer;for(let j=0;j<3;j++){let value=P[k+j]+(z[j]-P[k+j])*m*safe+delta*m*(j===2&&kind==="caramel"?.47:1);out[k+j]=Math.round(Math.max(0,Math.min(255,value)))}}
 for(let q of flags){let {x,y,k,progress,ri}=q,dy=(1.65*Math.sin(p*2-progress*3.4+ri*.83)+.55*Math.sin(p*3-progress*5.9+ri*.41))*progress*S,dx=.55*Math.sin(p*2-progress*2.2+ri*.7)*progress*S;let old=farPixel(x,y),v=farPixel(x-dx,y-dy);if(old[3]+v[3]<.002)continue;let adjust=Math.min(1,progress*6);if(adjust<.002)continue;for(let j=0;j<3;j++){let z=B[k+j]*(1-v[3])+v[j];out[k+j]=Math.round(P[k+j]+(z-P[k+j])*adjust)}}
 return out;
}
return {render,allowed,counts:{water:water.length,clouds:clouds.length,flagBounding:flags.length}};
});