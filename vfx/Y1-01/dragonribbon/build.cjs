const fs=require('node:fs');
const l=require('../cloudburst/codec.cjs'),c=require('../cloudburst/compressor.cjs'),r=require('./renderer.cjs');
const head=r.prep(l.decode(fs.readFileSync(__dirname+'/sources/dragon-head.png')),l,'head');
const body=r.prep(l.decode(fs.readFileSync(__dirname+'/sources/dragon-body.png')),l,'body');
const W=4096,N=512,atlas=new Uint8Array(W*W*4),metrics=[];
for(let i=0;i<64;i++){let im=r.render(head,body,i,N),s=l.stats(im),edge=0,card=0,sum=0,max=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=im.rgba[(y*N+x)*4+3];sum+=a;max=Math.max(max,a);if(x===0||x===N-1||y===0||y===N-1)edge+=a;if(Math.abs(x+.5-256)<=73&&Math.abs(y+.5-256)<=106)card+=a;} metrics.push({frame:i+1,angleRad:im.theta,headPosition:im.headPosition,headDirectionRad:im.headAngle,trailArcRad:im.trailLen,bbox:s.bbox,alphaSum:sum,maxAlpha:max,edgeAlphaSum:edge,cardSafeZoneAlphaSum:card});for(let y=0;y<N;y++)atlas.set(im.rgba.subarray(y*N*4,(y+1)*N*4),((Math.floor(i/8)*N+y)*W+(i%8)*N)*4);}
const png=c.encodeRGBA(W,W,atlas),d=l.decode(png);if(!atlas.every((v,i)=>v===d.rgba[i]))throw Error('round-trip mismatch');
fs.writeFileSync(__dirname+'/Y1-01-fx-dragonribbon.png',png);fs.writeFileSync(__dirname+'/frame-metrics.json',JSON.stringify(metrics,null,2));
console.log(png.length,l.gitHash(png));