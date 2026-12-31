import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import codec from "../scene-4k/tools/png-codec-dynamic.mjs";
import prepare from "./renderer.mjs";
const here=new URL("./",import.meta.url),root=new URL("../../../",here),m=JSON.parse(readFileSync(new URL("manifest.json",here),"utf8"));
function read(p,id){let b=readFileSync(new URL(p,root)),hash=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(hash!==id)throw Error("Source mismatch "+p);return codec.decode(b.toString("base64"))}
import encode from "./preview.mjs";import split from "./split.mjs";
const inputs={};for(let [k,v] of Object.entries(m.inputs))inputs[k]=read(v.path,v.sha);const r=prepare(inputs,480,270),p=encode(codec,r,480,270),s=split(codec,p.apng,[0,33,80,120]);if(s.replayMismatch||s.hashes.some((x,i)=>x!==p.hashes[i]))throw Error("APNG replay mismatch");for(let i=0;i<3;i++){let target=new URL("QA-act"+(i+1)+".rebuilt.png",here);if(existsSync(target))throw Error("Existing output");writeFileSync(target,s.outs[i])}let whole=new URL("QA-storyboard.rebuilt.png",here);if(!existsSync(whole))writeFileSync(whole,p.apng);console.log(p.meta);
