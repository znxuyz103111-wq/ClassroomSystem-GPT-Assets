// Offline exact asset/slow reference reproduction. Does not overwrite deliverables.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../scene-4k/tools/png-codec-dynamic.mjs";
import render from "./gate-render.mjs";
import motion from "./motion-render.mjs";
const base=new URL("./",import.meta.url);
const m=JSON.parse(readFileSync(new URL("manifest.json",base),"utf8"));
function sha(bytes){return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")}
const data=m.sourceFiles.map(s=>{const bytes=readFileSync(new URL(s.path,base));if(sha(bytes)!==s.gitBlob)throw Error("Source mismatch: "+s.path);return codec.decode(bytes.toString("base64"))});
const out=render(data.slice(0,5));const png=codec.encode(out.W,out.H,3,out.p);
if(sha(png)!==m.formalAsset.gitBlob)throw Error("Gate output hash mismatch");
const d=codec.decode(codec.b64encode(png));
const preview=motion(codec,data[5],data[6],d,{zoom:m.camera.zoomAtMatch,cx:m.camera.farCameraAnchor.x,cy:m.camera.farCameraAnchor.y});
if(sha(preview.apng)!==m.motion.gitBlob)throw Error("Motion output hash mismatch");
writeFileSync(new URL("Y1-04-gate.rebuilt.png",base),png);
writeFileSync(new URL("QA-gate-transition.rebuilt.png",base),preview.apng);
console.log("Exact gate and motion:",sha(png),sha(preview.apng));
