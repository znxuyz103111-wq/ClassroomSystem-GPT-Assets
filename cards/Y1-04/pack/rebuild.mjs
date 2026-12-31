// Offline exact reconstruction of pack and tear proof.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../scene-4k/tools/png-codec-dynamic.mjs";
import assemble from "./assembly.mjs";
import tearPreview from "./tear-preview.mjs";
const base=new URL("./",import.meta.url),m=JSON.parse(readFileSync(new URL("manifest.json",base),"utf8"));
function sha(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}
const source=readFileSync(new URL(m.source.path,base));
if(sha(source)!==m.source.gitBlob)throw Error("Source mismatch");
const a=assemble(codec.decode(source.toString("base64")));
const outputs=[codec.encode(a.W,a.H,4,a.p),codec.encode(a.W,a.cut,4,a.top),codec.encode(a.W,a.H-a.cut,4,a.body)];
for(const [i,o] of outputs.entries())if(sha(o)!==m.assets[i].gitBlob)throw Error("Asset mismatch "+m.assets[i].path);
const [full,top,body]=outputs.map(b=>codec.decode(codec.b64encode(b)));
const motion=tearPreview(codec,full,top,body);
if(sha(motion.apng)!==m.tearPreview.gitBlob)throw Error("Tear preview mismatch");
for(const [i,b] of outputs.entries())writeFileSync(new URL(m.assets[i].path.replace(".png",".rebuilt.png"),base),b);
writeFileSync(new URL("QA-pack-tear.rebuilt.png",base),motion.apng);
console.log("Exact source, three pack images and tear proof.");
