// Recreate exact title from original source using generic alpha extraction and area resampling.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../scene-4k/tools/png-codec-dynamic.mjs";
import extract from "../../../vfx/Y1-04/confetti/extract.mjs";
import make from "./resample.mjs";
const base=new URL("./",import.meta.url),m=JSON.parse(readFileSync(new URL("manifest.json",base),"utf8"));
function sha(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}
const src=readFileSync(new URL(m.source.file,base));if(sha(src)!==m.source.gitBlob)throw Error("Source mismatch");
const o=extract(codec.decode(src.toString("base64")),m.clean.seeds),clean=codec.encode(o.W,o.H,4,o.clean);if(sha(clean)!==m.clean.gitBlob)throw Error("Clean mismatch");
const a=make(o.sprites[0]),out=codec.encode(a.W,a.H,4,a.p);if(sha(out)!==m.asset.gitBlob)throw Error("Title mismatch");
writeFileSync(new URL("Y1-04-title.rebuilt.png",base),out);console.log("Exact title PNG.");
