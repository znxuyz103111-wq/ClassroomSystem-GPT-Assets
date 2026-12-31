// Offline exact diagnostic APNG rebuild from committed same-source layers.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../scene-4k/tools/png-codec-dynamic.mjs";
import resample from "./resample.mjs";
import prepare from "./motion.mjs";
import preview from "./preview.mjs";
const root=new URL("./",import.meta.url),m=JSON.parse(readFileSync(new URL("manifest.json",root),"utf8"));
function sha(b){return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")}
function read(p,id){const b=readFileSync(new URL(p,root));if(sha(b)!==id)throw Error("Source mismatch: "+p);return codec.decode(b.toString("base64"))}
const base=read(m.sources.qaFull.path,m.sources.qaFull.gitBlob),sky=read(m.sources.qaSky.path,m.sources.qaSky.gitBlob),native=read(m.sources.far.path,m.sources.far.gitBlob),far=resample(native,1024,512,120),p=codec.encode(far.w,far.h,4,far.pixels);if(sha(p)!==m.sources.farTop.gitBlob)throw Error("Derived FAR top mismatch");
const r=prepare(base,sky,far),q=preview(codec,r.render,base,r.allowed);if(sha(q.apng)!==m.preview.gitBlob)throw Error("APNG mismatch");writeFileSync(new URL("QA-loop.rebuilt.png",root),q.apng);console.log(q.meta);
