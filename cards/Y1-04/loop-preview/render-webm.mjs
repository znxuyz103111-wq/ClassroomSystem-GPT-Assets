// OPTIONAL native 1920x960 WebM production renderer. Not run in this batch.
// Run locally after reviewing true full scene, ffmpeg and ffprobe required.
import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {spawn,spawnSync} from "node:child_process";
import {once} from "node:events";
import codec from "../scene-4k/tools/png-codec-dynamic.mjs";
import resample from "./resample.mjs";
import prepare from "./motion.mjs";
const root=new URL("./",import.meta.url),meta=JSON.parse(readFileSync(new URL("manifest.json",root),"utf8"));
function read(p,id){const b=readFileSync(new URL(p,root)),sha=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(sha!==id)throw Error("Source mismatch: "+p);return codec.decode(b.toString("base64"))}
const W=1920,H=960,FPS=24,N=192,output=fileURLToPath(new URL("Y1-04-loop.webm",root)),qa=fileURLToPath(new URL("render-webm-QA.json",root));if(existsSync(output)||existsSync(qa))throw Error("Output already exists; preserve prior candidate");
const base=resample(read(meta.sources.full.path,meta.sources.full.gitBlob),W,H),sky=resample(read(meta.sources.sky.path,meta.sources.sky.gitBlob),W,H),far=resample(read(meta.sources.far.path,meta.sources.far.gitBlob),W,H,225),r=prepare(base,sky,far);
const first=r.render(0),period=r.render(8);let seamMismatch=0;for(let i=0;i<first.length;i++)if(first[i]!==period[i])seamMismatch++;if(seamMismatch)throw Error("Periodic seam mismatch");
const proc=spawn("ffmpeg",["-v","error","-n","-f","rawvideo","-pix_fmt","rgb24","-video_size",W+"x"+H,"-framerate",String(FPS),"-i","-","-an","-c:v","libvpx-vp9","-crf","24","-b:v","0","-pix_fmt","yuv420p","-r",String(FPS),"-frames:v",String(N),output],{stdio:["pipe","inherit","inherit"]});const done=once(proc,"close");
let illegalChanges=0,hashes=new Set();for(let f=0;f<N;f++){let p=r.render(f/FPS),h=2166136261;for(let i=0;i<p.length;i+=3){if(!r.allowed[i/3]&&(p[i]!==base.pixels[i]||p[i+1]!==base.pixels[i+1]||p[i+2]!==base.pixels[i+2]))illegalChanges++;for(let k=0;k<3;k++)h=Math.imul(h^p[i+k],16777619)>>>0}hashes.add(h);if(!proc.stdin.write(Buffer.from(p)))await once(proc.stdin,"drain")};proc.stdin.end();const [code]=await done;if(code!==0||illegalChanges)throw Error("Render or mask invariant failed");
const probe=spawnSync("ffprobe",["-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=codec_name,width,height,nb_read_frames,r_frame_rate:format=duration","-of","json",output],{encoding:"utf8"});if(probe.status!==0)throw Error("ffprobe failed");const data=JSON.parse(probe.stdout),v=data.streams[0];if(v.width!==W||v.height!==H||Number(v.nb_read_frames)!==N||Math.abs(Number(data.format.duration)-8)>.05)throw Error("WebM dimensions or length invalid");writeFileSync(qa,JSON.stringify({probe:data,sourceMaskCounts:r.counts,distinctRawFrames:hashes.size,seamMismatch,illegalChanges,visualReview:"pending; inspect encoded motion and seam in real game"},null,2));console.log("Candidate WebM generated; encoded visual and game QA still required.");
