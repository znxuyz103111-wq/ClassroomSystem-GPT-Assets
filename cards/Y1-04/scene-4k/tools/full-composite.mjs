// Offline exact reproduction only; not used by the game.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import codec from "./png-codec-dynamic.mjs";
const root = new URL("../", import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("full-manifest.json",root),"utf8"));
function sha(bytes){return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")}
let rgb;
for (const [i,src] of manifest.order.entries()) {
  const bytes=readFileSync(new URL(src.file,root));
  if(sha(bytes)!==src.gitBlob) throw Error("Source hash mismatch: "+src.file);
  const d=codec.decode(bytes.toString("base64"));
  if(d.w!==manifest.width||d.h!==manifest.height) throw Error("Source size mismatch");
  if(i===0) {if(d.pixels.length!==d.w*d.h*3) throw Error("Sky not RGB");rgb=d.pixels;continue}
  if(d.pixels.length!==d.w*d.h*4)throw Error("Layer not RGBA");
  for(let j=0;j<d.w*d.h;j++){const a=d.pixels[j*4+3];if(a===0)continue;
    for(let c=0;c<3;c++)rgb[j*3+c]=Math.round(d.pixels[j*4+c]*a/255+rgb[j*3+c]*(1-a/255));
  }
}
const result=codec.encode(manifest.width,manifest.height,3,rgb);
if(sha(result)!==manifest.full.gitBlob) throw Error("Full hash mismatch; no file written");
writeFileSync(new URL("Y1-04-full.rebuilt.png",root),result);
console.log("Exact Git blob:",sha(result));
