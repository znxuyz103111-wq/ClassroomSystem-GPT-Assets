// Exact star candy atlas & preview rebuild. Generic extraction reused, not visual assets.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../../../cards/Y1-04/scene-4k/tools/png-codec-dynamic.mjs";
import extract from "../confetti/extract.mjs";
import render from "./renderer.mjs";
import assemble from "./atlas.mjs";
import preview from "./preview.mjs";
const base=new URL("./",import.meta.url),m=JSON.parse(readFileSync(new URL("manifest.json",base),"utf8"));
function sha(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}
const src=readFileSync(new URL(m.source.file,base));if(sha(src)!==m.source.gitBlob)throw Error("Source mismatch");
const o=extract(codec.decode(src.toString("base64")),m.clean.seeds),clean=codec.encode(o.W,o.H,4,o.clean);if(sha(clean)!==m.clean.gitBlob)throw Error("Clean mismatch");
const a=assemble(render,o.sprites),atlas=codec.encode(512,512,4,a.p);if(sha(atlas)!==m.asset.gitBlob)throw Error("Atlas mismatch");
const bg=readFileSync(new URL(m.blend.backgroundFile,base));if(sha(bg)!==m.blend.backgroundGitBlob)throw Error("Preview background mismatch");
const q=preview(codec,codec.decode(codec.b64encode(atlas)),codec.decode(bg.toString("base64")).pixels);if(sha(q.apng)!==m.motion.gitBlob||sha(q.blend)!==m.blend.gitBlob)throw Error("Preview mismatch");
writeFileSync(new URL("Y1-04-fx-sugarstar.rebuilt.png",base),atlas);writeFileSync(new URL("QA-animation.rebuilt.png",base),q.apng);console.log("Exact star candy atlas and APNG.");
