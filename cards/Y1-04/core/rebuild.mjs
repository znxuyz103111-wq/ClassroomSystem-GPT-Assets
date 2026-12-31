// Offline exact render of the two textures and diagnostic orbit. No game changes.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../scene-4k/tools/png-codec-dynamic.mjs";
import renderCandy from "./candy-render.mjs";
import composite from "./scene-composite.mjs";
import animate from "./orbit-render.mjs";
const base=new URL("./",import.meta.url),m=JSON.parse(readFileSync(new URL("manifest.json",base),"utf8"));
function sha(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}
function read(s){let b=readFileSync(new URL(s.path||s.file,base));if(sha(b)!==s.gitBlob)throw Error("Source mismatch "+(s.path||s.file));return codec.decode(b.toString("base64"))}
const ref=read(m.source),scene=read(m.sceneQA);
const out=["disc","ring"].map(k=>{const d=renderCandy(ref,k,2048);return codec.encode(d.W,d.H,4,d.p)});
for(let i=0;i<out.length;i++)if(sha(out[i])!==m.assets[i].gitBlob)throw Error("Asset mismatch "+m.assets[i].file);
const [swirl,ring]=out.map(b=>codec.decode(codec.b64encode(b)));
const anim=animate(codec,composite,scene,swirl,ring);if(sha(anim.apng)!==m.motion.gitBlob)throw Error("Orbit mismatch");
for(let i=0;i<out.length;i++)writeFileSync(new URL(m.assets[i].file.replace(".png",".rebuilt.png"),base),out[i]);
writeFileSync(new URL("QA-core-orbit.rebuilt.png",base),anim.apng);
console.log("Exact two textures and orbit.");
