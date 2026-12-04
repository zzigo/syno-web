import {readVoice,writeVoice,VOICE_SPEED} from './lyric-cache';
import {DEFAULT_SPEC,nativeEnglish,phraseKey,type VoiceSpec} from '../core/voices';
/** Same local Kokoro model/PCM path used by the reader. No text is sent to a service.
    Rendered phrases persist in IndexedDB (lyric-cache.ts); the model loads only for new text. */
export class LyricSpeech {
 private worker?:Worker;private serial=0;
 private cache=new Map<string,{samples:Float32Array;sampleRate:number}>();
 private pending=new Map<number,{resolve:(v:{samples:Float32Array;sampleRate:number})=>void;reject:(e:Error)=>void;report?:(status:string)=>void}>();
 has(text:string,spec:VoiceSpec=DEFAULT_SPEC){return this.cache.has(phraseKey(text,spec));}
 async synthesize(text:string,report?:(status:string)=>void,spec:VoiceSpec=DEFAULT_SPEC){
  const key=phraseKey(text,spec);
  const cached=this.cache.get(key);if(cached)return cached;
  const stored=await readVoice(text,spec);
  if(stored){report?.('Voice · cached');this.remember(key,stored);return stored;}
  if(spec.engine==='say'){
   const said=await sayPhrase(text,spec,report);
   if(said){this.remember(key,said);void writeVoice(text,said,spec);return said;}
   report?.('Voice · no system voice here · Kokoro');spec={...spec,engine:undefined};
   const fallback=this.cache.get(phraseKey(text,spec));if(fallback)return fallback;
  }
  if(!this.worker){
   this.worker=new Worker(new URL('./lyric-worker.ts',import.meta.url),{type:'module'});
   this.worker.onmessage=({data})=>{const request=this.pending.get(data.id);if(!request)return;if(data.status){request.report?.(data.status);return;}this.pending.delete(data.id);if(data.error)request.reject(new Error(`Voice: ${data.error}`));else request.resolve({samples:data.samples,sampleRate:data.sampleRate});};
   this.worker.onerror=()=>this.cancel('Voice worker could not start.');
  }
  const id=++this.serial;
  const audio=await new Promise<{samples:Float32Array;sampleRate:number}>((resolve,reject)=>{this.pending.set(id,{resolve,reject,report});this.worker!.postMessage({id,text,voice:spec.voice,lang:spec.lang,native:nativeEnglish(spec),speed:spec.speed??VOICE_SPEED});});
  this.remember(key,audio);void writeVoice(text,audio,spec);return audio;
 }
 private remember(key:string,audio:{samples:Float32Array;sampleRate:number}){if(this.cache.size>=64)this.cache.delete(this.cache.keys().next().value!);this.cache.set(key,audio);}
 cancel(message='Voice preparation stopped.'){
  if(!this.pending.size)return;
  this.worker?.terminate();this.worker=undefined;for(const request of this.pending.values())request.reject(new Error(message));this.pending.clear();
 }
 dispose(){this.cancel();this.worker?.terminate();this.worker=undefined;this.cache.clear();}
}

/** macOS `say` through the dev server (scripts/say-voice.mjs); undefined where it is not available. */
let sayAvailable:boolean|undefined;
async function sayPhrase(text:string,spec:VoiceSpec,report?:(status:string)=>void){
 if(sayAvailable===false)return undefined;
 try{
  report?.('Voice · system voice');
  const response=await fetch('/api/say',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,lang:spec.lang,voice:spec.voice,speed:spec.speed??1})});
  if(response.status===404){sayAvailable=false;return undefined;}
  if(!response.ok)throw Error(await response.text());
  sayAvailable=true;return parseFloatWav(await response.arrayBuffer());
 }catch(error){report?.(`Voice · system voice failed: ${error instanceof Error?error.message:String(error)}`);return undefined;}
}
/** 32-bit float mono/first-channel WAV → samples. */
export function parseFloatWav(buffer:ArrayBuffer){
 const view=new DataView(buffer);let at=12,sampleRate=24000,channels=1,bits=32,format=3;
 while(at+8<=view.byteLength){
  const id=String.fromCharCode(view.getUint8(at),view.getUint8(at+1),view.getUint8(at+2),view.getUint8(at+3)),size=view.getUint32(at+4,true);
  if(id==='fmt '){format=view.getUint16(at+8,true);channels=view.getUint16(at+10,true);sampleRate=view.getUint32(at+12,true);bits=view.getUint16(at+22,true);}
  if(id==='data'){
   const frames=Math.floor(Math.min(size,view.byteLength-at-8)/(bits/8)/channels),samples=new Float32Array(frames);
   for(let i=0;i<frames;i++){const o=at+8+i*channels*(bits/8);samples[i]=format===3&&bits===32?view.getFloat32(o,true):bits===16?view.getInt16(o,true)/32768:0;}
   return {samples,sampleRate};
  }
  at+=8+size+(size&1);
 }
 throw Error('The system voice returned no audio.');
}
