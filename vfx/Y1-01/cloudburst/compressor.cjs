
function cat(...arr){const a=new Uint8Array(arr.reduce((n,x)=>n+x.length,0));let p=0;for(let x of arr){a.set(x,p);p+=x.length}return a}
function be(n){return Uint8Array.of(n>>>24,n>>>16,n>>>8,n)}
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xedb88320:c>>>1;return c});
function crc(a){let c=-1;for(let v of a)c=(c>>>8)^table[(c^v)&255];return(c^(-1))>>>0}
function chunk(t,a){let b=cat(Uint8Array.from([...t].map(c=>c.charCodeAt(0))),a);return cat(be(a.length),b,be(crc(b)))}
const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
function findCode(t,n){for(let i=t.length-1;i>=0;i--)if(n>=t[i])return i;return 0}
function rev(v,n){let r=0;while(n--){r=r*2+(v&1);v>>>=1}return r}
const litCode=new Uint16Array(288),litBits=new Uint8Array(288);
for(let i=0;i<288;i++){let n=i<144?8:i<256?9:i<280?7:8,v=i<144?0x30+i:i<256?0x190+i-144:i<280?i-256:0xc0+i-280;litCode[i]=rev(v,n);litBits[i]=n}
const lcode=Uint8Array.from({length:259},(_,n)=>findCode(lb,n)),dcode=Uint8Array.from({length:32769},(_,n)=>findCode(db,n));
function deflate(a){
 const target=new Uint8Array(Math.ceil(a.length*1.13)+1024);target[0]=0x78;target[1]=0x01;let out=2,v=0,bits=0;
 function put(x,k){v|=x<<bits;bits+=k;while(bits>=8){target[out++]=v&255;v>>>=8;bits-=8}}
 function sym(i){put(litCode[i],litBits[i])}
 put(3,3); // last and fixed Huffman
 let head=new Int32Array(1<<17).fill(-1),prev=new Int32Array(32768).fill(-1);const limit=a.length;
 function hash(p){return ((a[p]*251+a[p+1])*251+a[p+2])&131071}
 function add(i){if(i+2>=limit)return;let h=hash(i);prev[i&32767]=head[h];head[h]=i}
 for(let p=0;p<limit;){
  let best=0,offset=0,max=Math.min(258,limit-p);
  if(max>=3){let m=head[hash(p)],tries=0;while(m>=0&&p-m<=32768&&tries++<12){if(a[m]===a[p]&&a[m+1]===a[p+1]&&a[m+2]===a[p+2]&&(best<3||a[m+best-1]===a[p+best-1])){let q=3;while(q<max&&a[m+q]===a[p+q])q++;if(q>best){best=q;offset=p-m;if(q===max)break}}
  let j=prev[m&32767];if(j>=m)break;m=j}}
  if(best>=4||(best===3&&offset<=1024)){let li=lcode[best],di=dcode[offset];sym(257+li);put(best-lb[li],le[li]);put(rev(di,5),5);put(offset-db[di],de[di]);for(let j=0;j<best;j++)add(p+j);p+=best}else{sym(a[p]);add(p);p++}
 }
 sym(256);if(bits)target[out++]=v&255;
 let A=1,B=0;for(let i=0;i<a.length;i++){A+=a[i];B+=A;if((i&4095)===4095){A%=65521;B%=65521}}A%=65521;B%=65521;const ad=((B<<16)|A)>>>0;target.set(be(ad),out);out+=4;return target.slice(0,out)
}
function paeth(l,u,c){let p=l+u-c,pa=Math.abs(p-l),pb=Math.abs(p-u),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?l:pb<=pc?u:c}
function encodeRGBA(w,h,rgba){
 let stride=w*4,raw=new Uint8Array((stride+1)*h);let rs=Array.from({length:5},()=>new Uint8Array(stride));
 for(let y=0;y<h;y++){let p=y*stride,score=[0,0,0,0,0];for(let x=0;x<stride;x++){
  const q=rgba[p+x],l=x>=4?rgba[p+x-4]:0,u=y?rgba[p+x-stride]:0,c=y&&x>=4?rgba[p+x-stride-4]:0;
  let v0=q,v1=(q-l)&255,v2=(q-u)&255,v3=(q-((l+u)>>1))&255,v4=(q-paeth(l,u,c))&255;
  rs[0][x]=v0;rs[1][x]=v1;rs[2][x]=v2;rs[3][x]=v3;rs[4][x]=v4;
  score[0]+=Math.min(v0,256-v0);score[1]+=Math.min(v1,256-v1);score[2]+=Math.min(v2,256-v2);score[3]+=Math.min(v3,256-v3);score[4]+=Math.min(v4,256-v4)
 }let best=0;for(let i=1;i<5;i++)if(score[i]<score[best])best=i;raw[y*(stride+1)]=best;raw.set(rs[best],y*(stride+1)+1)}
 const d=require('node:zlib').deflateSync(raw,{level:9,memLevel:9});return cat(Uint8Array.of(137,80,78,71,13,10,26,10),chunk("IHDR",cat(be(w),be(h),Uint8Array.of(8,6,0,0,0))),chunk("sRGB",Uint8Array.of(0)),chunk("IDAT",d),chunk("IEND",new Uint8Array(0)))
}
module.exports={encodeRGBA,deflate,chunk,be,cat};
