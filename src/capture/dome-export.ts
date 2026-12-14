// SPDX-License-Identifier: 0BSD
import {compile} from '../core/parser';
import {AudioEngine} from '../audio/engine';
import {encodeWav,protectPeak} from '../audio/render-file';
import {coveredDuration,domeOptions,validateDomeScore,exactAudio} from './dome';
import {NativeVisualMaster} from '../visuals/native-master';
export interface DomeFiles {video:boolean;surround:boolean;images:boolean;stereo:boolean;score:boolean}
export interface DomeExportRequest {source:string;seed:number;name:string;size:number;fps:number;master:number;files:DomeFiles;start?:number;end?:number}
export interface ExportDestination {
 write(path:string,blob:Blob):Promise<void>;
 videoStream?(path:string):Promise<FileSystemWritableFileStream>;
 finish():Promise<void>;
}
export function exportName(name:string){
 const value=name.trim();if(!value||value==='.'||value==='..'||/[\\/\x00-\x1f:*?"<>|]/.test(value)||/[. ]$/.test(value))throw Error('Choose a name without path separators or reserved filename characters.');return value;
}
/** Lo/Ro reduction: -3 dB centre and surrounds, LFE excluded, fixed headroom. */
export function stereoReduction(channels:Float32Array[]){
 if(channels.length!==6||channels.some(c=>c.length!==channels[0].length))throw Error('Stereo reduction needs six matching channels.');
 const [l,r,c,,ls,rs]=channels,k=Math.SQRT1_2,gain=1/(1+2*k),left=new Float32Array(l.length),right=new Float32Array(l.length);
 for(let i=0;i<l.length;i++){left[i]=(l[i]+k*c[i]+k*ls[i])*gain;right[i]=(r[i]+k*c[i]+k*rs[i])*gain;}return [left,right];
}
export async function directoryDestination(parent:FileSystemDirectoryHandle,name:string):Promise<ExportDestination>{
 name=exportName(name);
 try{await parent.getDirectoryHandle(name);throw Error('This export folder already exists. Choose a new name.');}catch(error){if(!(error instanceof DOMException&&error.name==='NotFoundError'))throw error;}
 const directory=await parent.getDirectoryHandle(name,{create:true});
 async function file(path:string){const parts=path.split('/'),base=parts.pop()!;let folder=directory;for(const part of parts)folder=await folder.getDirectoryHandle(part,{create:true});return folder.getFileHandle(base,{create:true});}
 return {async write(path,blob){const stream=await (await file(path)).createWritable();try{await stream.write(blob);await stream.close();}catch(error){await stream.abort().catch(()=>{});throw error;}},async videoStream(path){return (await file(path)).createWritable();},async finish(){}};
}
/** Portable fallback: one download, with the same named folder and selected files. */
export async function zipDestination(name:string,save:(blob:Blob,name:string)=>void):Promise<ExportDestination>{
 const {Zip,ZipPassThrough}=await import('fflate');const chunks:Uint8Array<ArrayBuffer>[]=[],limit=256*1024*1024;let bytes=0,failure:Error|undefined;
 const zip=new Zip((error,data)=>{if(error){failure=error;return;}bytes+=data.length;if(bytes>limit){failure=Error('ZIP exceeds 256 MiB. Use a browser with folder access for this export.');return;}chunks.push(new Uint8Array(data));});
 let manifest:Blob|undefined;
 async function append(path:string,blob:Blob){if(failure)throw failure;const entry=new ZipPassThrough(`${name}/${path}`);zip.add(entry);entry.push(new Uint8Array(await blob.arrayBuffer()),true);if(failure)throw failure;}
 return {async write(path,blob){if(path==='export.json'){manifest=blob;return;}await append(path,blob);},async finish(){if(manifest)await append('export.json',manifest);zip.end();if(failure)throw failure;save(new Blob(chunks,{type:'application/zip'}),`${name}.zip`);}};
}
const yieldUI=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
export async function exportDome(request:DomeExportRequest,destination:ExportDestination,signal:AbortSignal,progress:(message:string)=>void){
 const {source,seed,files,size,fps,master}=request,name=exportName(request.name),score=compile(source,seed);
 const check=()=>{if(signal.aborted)throw new DOMException('Export cancelled.','AbortError');};check();
 if(!Object.values(files).some(Boolean))throw Error('Select at least one output.');
 if(score.diagnostics.length)throw Error(score.diagnostics[0].message);
 const from=Math.max(0,Math.min(score.duration,request.start??0)),to=Math.max(from,Math.min(score.duration,request.end??score.duration));let duration=to-from;
 if(!(duration>0))throw Error('Choose an export interval with end after start.');
 const media=files.video||files.surround||files.stereo||files.images;
 const options=domeOptions({size,fps,master,duration});if(media)validateDomeScore(score,domeOptions({size,fps,master,duration:score.duration}));
 const sourceHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source))),b=>b.toString(16).padStart(2,'0')).join('');
 const manifest:Record<string,unknown>={version:1,sourceHash,status:'rendering',name,seed,duration,range:{from,to},size,fps,master,files,projection:'180-degree equidistant azimuthal fisheye',front:'bottom',visualSimulationFps:60,audio:{sampleRate:48000,bitDepth:24,channelOrder:['L','R','C','LFE','Ls','Rs'],stereo:'Lo/Ro: centre and surrounds -3 dB; LFE omitted; fixed gain 1/(1+sqrt(2))'},frameCount:Math.round(duration*fps)};
 const json=()=>new Blob([JSON.stringify(manifest,null,2)],{type:'application/json'});
 let renderer:NativeVisualMaster|undefined,host:HTMLDivElement|undefined,output:import('mediabunny').Output|undefined,encoderOutput:import('mediabunny').Output|undefined,stream:FileSystemWritableFileStream|undefined;
 try{
  // Check codec availability before expensive rendering or publishing media.
  const codec=files.video?await import('mediabunny'):undefined,videoBitrate=Math.max(8_000_000,Math.round(size*size*fps*.16));
  let videoCodec:'avc'|'hevc'='avc';
  if(codec){const videoSettings={width:size,height:size,frameRate:fps,bitrate:videoBitrate};
   if(!await codec.canEncodeVideo('avc',videoSettings)){if(await codec.canEncodeVideo('hevc',videoSettings))videoCodec='hevc';else throw Error('H.264/HEVC encoding is unavailable at this size in this browser. Choose a smaller size or export PNG + WAV.');}
   if(!await codec.canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:320_000}))throw Error('AAC encoding is unavailable in this browser. Export PNG + WAV instead.');
   manifest.videoCodec=videoCodec==='avc'?'H.264':'HEVC';
  }check();
  await destination.write('export.json',json());
  if(files.score)await destination.write(`${name}.syn`,new Blob([source],{type:'text/plain;charset=utf-8'}));
  let stereo:Float32Array<ArrayBuffer>[]|undefined;
  if(files.video||files.surround||files.stereo){
   progress('Rendering audio…');const result=await new AudioEngine().render(score,true,master,progress);check();
   const full=Array.from({length:6},(_,i)=>result.buffer.getChannelData(i));
   // An interval deliberately cuts the tail at To; a full-score export still requires the tail to fit.
   const rendered=to<score.duration-1e-9?full:exactAudio(full,Math.round(score.duration*48000));
   const mediaEnd=to>=score.duration-1/48000?coveredDuration(rendered[0].length,to,fps):to;
   duration=mediaEnd-from;manifest.duration=duration;manifest.frameCount=Math.round(duration*fps);manifest.tailSeconds=Math.max(0,mediaEnd-to);
   const startSample=Math.round(from*48000),endSample=Math.round(mediaEnd*48000),channels=rendered.map(channel=>{const out=new Float32Array(endSample-startSample);out.set(channel.subarray(startSample,Math.min(endSample,channel.length)));return out;});manifest.peakProtection=protectPeak(channels);
   if(files.video||files.stereo){stereo=stereoReduction(channels);protectPeak(stereo);}
   if(files.surround){progress('Writing 5.1 WAV…');await destination.write(`${name}-5.1.wav`,encodeWav(channels,48000,score.speakerLayout!.channelMask));check();}
   if(files.stereo){progress('Writing stereo WAV…');await destination.write(`${name}-ST.wav`,encodeWav(stereo!,48000,3));check();}
  }
  if(files.video||files.images){
   host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;width:1px;height:1px;pointer-events:none';document.body.append(host);
   renderer=new NativeVisualMaster(size,host,'gpu');await renderer.prepare(score);check();
   let video:import('mediabunny').CanvasSource|undefined,audio:import('mediabunny').AudioBufferSource|undefined,target:import('mediabunny').BufferTarget|undefined,encodedAudio:import('mediabunny').EncodedAudioPacketSource|undefined;
   let audioWrites=Promise.resolve();
   if(codec){
    stream=await destination.videoStream?.(`${name}-domemaster.mp4`);
    target=stream?undefined:new codec.BufferTarget();
    target?.on('write',({end})=>{if(end>256*1024*1024)throw Error('MP4 exceeds the ZIP fallback limit. Use a browser with folder access.');});
    output=new codec.Output({format:new codec.Mp4OutputFormat({fastStart:false}),target:stream?new codec.StreamTarget(stream):target!});
    video=new codec.CanvasSource(renderer.canvas,{codec:videoCodec,bitrate:videoBitrate,keyFrameInterval:2});
    // Encode through a null sink and forward priming-corrected packets to the real muxer.
    // Clip the final packet's presentation duration to omit codec padding from the movie.
    encodedAudio=new codec.EncodedAudioPacketSource('aac');
    audio=new codec.AudioBufferSource({codec:'aac',bitrate:320_000,onEncodedPacket(packet,meta){if(packet.timestamp>=duration)return;const clipped=packet.clone({duration:Math.min(packet.duration,duration-packet.timestamp)});audioWrites=audioWrites.then(()=>encodedAudio!.add(clipped,meta));}});
    encoderOutput=new codec.Output({format:new codec.AdtsOutputFormat(),target:new codec.NullTarget()});encoderOutput.addAudioTrack(audio);
    output.addVideoTrack(video,{frameRate:fps});output.addAudioTrack(encodedAudio);await output.start();await encoderOutput.start();
   }
   const count=Math.round(duration*fps),chunkFrames=48000;
   // Interleave audio and video: bounded mux queues, exact timestamps starting at zero.
   for(let frame=0;frame<count;frame++){
    check();renderer.renderFrame(score,frame,fps,from);
    if(video)await video.add(frame/fps,1/fps);
    if(audio&&stereo&&(frame%fps===0)){
     const start=Math.round(frame/fps*48000),length=Math.min(chunkFrames,stereo[0].length-start);
     const buffer=new AudioBuffer({numberOfChannels:2,length,sampleRate:48000});for(let c=0;c<2;c++)buffer.copyToChannel(stereo[c].subarray(start,start+length),c);await audio.add(buffer);await audioWrites;
    }
    if(files.images){const blob=await new Promise<Blob>((resolve,reject)=>renderer!.canvas.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed.')),'image/png'));await destination.write(`frames/${name}_${String(frame).padStart(6,'0')}.png`,blob);}
    if(frame%4===0||frame===count-1){progress(`Rendering frame ${frame+1} / ${count}`);await yieldUI();}
   }
   check();if(output){progress('Finalizing MP4…');video!.close();audio!.close();await encoderOutput!.finalize();await audioWrites;encodedAudio!.close();await output.finalize();if(target)await destination.write(`${name}-domemaster.mp4`,new Blob([target.buffer!],{type:'video/mp4'}));}
  }
  check();manifest.status='complete';await destination.write('export.json',json());check();await destination.finish();progress('Export complete.');return manifest;
 }catch(error){await encoderOutput?.cancel().catch(()=>{});await output?.cancel().catch(()=>{});await stream?.abort().catch(()=>{});manifest.status=signal.aborted?'cancelled':'failed';manifest.error=String(error);await destination.write('export.json',json()).catch(()=>{});throw error;}
 finally{renderer?.dispose();host?.remove();}
}
