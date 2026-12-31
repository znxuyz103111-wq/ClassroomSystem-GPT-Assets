// Offline exact reconstruction of the cream effect and preview.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../../../cards/Y1-04/scene-4k/tools/png-codec-dynamic.mjs";
import extract from "./extract.mjs";
import render from "./renderer.mjs";
import assemble from "./atlas.mjs";
import motion from "./preview.mjs";
const base=new URL("./",import.meta.url),m=JSON.parse(readFileSync(new URL("manifest.json",base),"utf8"));
function sha(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}
const b=readFileSync(new URL(m.source.file,base));if(sha(b)!==m.source.gitBlob)throw Error("Source mismatch");
const ref=codec.decode(b.toString("base64")),r=extract(ref,m.clean.seeds),clean=codec.encode(r.W,r.H,4,r.clean);if(sha(clean)!==m.clean.gitBlob)throw Error("Clean components mismatch");
const a=assemble(render,r.sprites),atlas=codec.encode(4096,4096,4,a.atlas);if(sha(atlas)!==m.asset.gitBlob)throw Error("Atlas mismatch");
const qa=motion(codec,codec.decode(codec.b64encode(atlas)));if(sha(qa.apng)!==m.motion.gitBlob)throw Error("Animation mismatch");
writeFileSync(new URL("Y1-04-fx-cream.rebuilt.png",base),atlas);
writeFileSync(new URL("QA-animation.rebuilt.png",base),qa.apng);
console.log("Exact cream atlas and APNG.");
