// Offline exact reconstruction of the candy effect (no cream visual components).
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../../../cards/Y1-04/scene-4k/tools/png-codec-dynamic.mjs";
import extract from "./extract.mjs";
import render from "./renderer.mjs";
import assemble from "../cream/atlas.mjs";
import motion from "../cream/preview.mjs";
const base=new URL("./",import.meta.url),m=JSON.parse(readFileSync(new URL("manifest.json",base),"utf8"));
function sha(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}
const b=readFileSync(new URL(m.source.file,base));if(sha(b)!==m.source.gitBlob)throw Error("Source mismatch");
const r=extract(codec.decode(b.toString("base64")),m.clean.seeds),clean=codec.encode(r.W,r.H,4,r.clean);if(sha(clean)!==m.clean.gitBlob)throw Error("Clean components mismatch");
const a=assemble(render,r.sprites),atlas=codec.encode(4096,4096,4,a.atlas);if(sha(atlas)!==m.asset.gitBlob)throw Error("Atlas mismatch");
const qa=motion(codec,codec.decode(codec.b64encode(atlas)));if(sha(qa.apng)!==m.motion.gitBlob)throw Error("APNG mismatch");
writeFileSync(new URL("Y1-04-fx-confetti.rebuilt.png",base),atlas);writeFileSync(new URL("QA-animation.rebuilt.png",base),qa.apng);console.log("Exact candy atlas and APNG.");
