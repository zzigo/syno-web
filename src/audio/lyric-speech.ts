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
