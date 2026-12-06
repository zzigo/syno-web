// SPDX-License-Identifier: 0BSD
// Verify the files actually delivered, not only the browser's in-memory state.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]??'');if(!process.argv[2])throw Error('Usage: node tools/fulldome/verify-package.mjs /path/to/completed-render');
const manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));assert.equal(manifest.status,'complete');
const hash=async(file)=>{const h=createHash('sha256');for await(const data of createReadStream(file))h.update(data);return h.digest('hex');};
const local=file=>{const path=resolve(dir,file);if(!path.startsWith(dir+sep))throw Error('Manifest path escapes the render directory.');return path;};
assert.equal(await hash(join(dir,'score.syn')),manifest.sourceHash);
assert.equal(manifest.frames.length,manifest.frameCount);assert.equal(manifest.frameCount,manifest.duration*manifest.fps);
assert.equal((await readdir(join(dir,'frames'))).filter(f=>f.endsWith('.png')).length,manifest.frameCount);
for(let i=0;i<manifest.frameCount;i++){
 const frame=manifest.frames[i];assert.equal(frame.file,`frames/dome_${String(i).padStart(6,'0')}.png`);
 assert.equal(await hash(local(frame.file)),frame.sha256,frame.file);
 const data=await readFile(local(frame.file));assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(data.readUInt32BE(16),manifest.width);assert.equal(data.readUInt32BE(20),manifest.height);
}
for(const entry of manifest.audioFiles)assert.equal(await hash(local(entry.file)),entry.sha256,entry.file);
const wav=await readFile(join(dir,'audio/mix-5.1.wav')),frames=manifest.duration*48000;
assert.equal(wav.readUInt16LE(20),0xfffe);assert.equal(wav.readUInt16LE(22),6);assert.equal(wav.readUInt32LE(24),48000);assert.equal(wav.readUInt16LE(34),24);assert.equal(wav.readUInt32LE(40),manifest.audio.channelMask);assert.equal(wav.readUInt32LE(64),frames*18);
const pcm=wav.subarray(68,68+frames*18),monoMatches={};
for(const [ch,name] of ['L','R','C','LFE','Ls','Rs'].entries()){
 const mono=await readFile(join(dir,'audio',name+'.wav'));assert.equal(mono.readUInt16LE(20),1);assert.equal(mono.readUInt16LE(22),1);assert.equal(mono.readUInt32LE(24),48000);assert.equal(mono.readUInt16LE(34),24);assert.equal(mono.readUInt32LE(40),frames*3);
 for(let sample=0;sample<frames;sample++){const a=sample*18+ch*3,b=44+sample*3;if(pcm[a]!==mono[b]||pcm[a+1]!==mono[b+1]||pcm[a+2]!==mono[b+2])throw Error(`Mono ${name} differs at sample ${sample}.`);}
 monoMatches[name]=true;
}
let preview;
if(manifest.preview){
 assert.equal(await hash(local(manifest.preview.file)),manifest.preview.sha256);
 const result=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,r_frame_rate,channels,duration,nb_frames','-show_entries','format=duration','-of','json',local(manifest.preview.file)],{encoding:'utf8'});if(result.error)throw result.error;assert.equal(result.status,0,result.stderr);
 preview=JSON.parse(result.stdout);const video=preview.streams.find(s=>s.codec_name==='h264'),audio=preview.streams.find(s=>s.codec_name==='aac');assert.ok(video&&audio);assert.equal(video.width,2048);assert.equal(video.height,2048);assert.equal(video.r_frame_rate,`${manifest.fps}/1`);assert.equal(Number(video.nb_frames),manifest.frameCount);assert.equal(audio.channels,2);assert.equal(Number(video.duration),manifest.duration);assert.equal(Number(audio.duration),manifest.duration);
}
const report={pass:true,sourceHash:manifest.sourceHash,frameCount:manifest.frameCount,size:[manifest.width,manifest.height],fps:manifest.fps,duration:manifest.duration,audioFrames:frames,monoMatches,allArtifactHashesVerified:true,preview,venueValidated:false};
await writeFile(join(dir,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
