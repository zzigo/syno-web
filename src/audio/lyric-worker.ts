/// <reference lib="webworker" />
import {KokoroTTS} from 'kokoro-js';
import {env,Tensor} from '@huggingface/transformers';
import {ESPEAK_LANG,type VoiceLang} from '../core/voices';
const MODEL_ID='onnx-community/Kokoro-82M-v1.0-ONNX';
let model:Promise<KokoroTTS>|undefined;
const scope=self as unknown as DedicatedWorkerGlobalScope;
env.allowLocalModels=false;
const wasm=env.backends.onnx.wasm!;
wasm.numThreads=1;wasm.proxy=false;wasm.wasmPaths=new URL('/voice-runtime/',scope.location.origin).href;
const styles=new Map<string,Promise<Float32Array>>();
let queue=Promise.resolve();
interface Request {id:number;text:string;voice?:string;lang?:VoiceLang;native?:boolean;speed?:number}

/** espeak-ng (wasm, ≈18 MB, loaded on the first phrase kokoro-js cannot read itself) → IPA, as in seshat's reader. */
async function phonemize(text:string,lang:VoiceLang){
 const {default:createESpeak}=await import('espeak-ng');
 const output=`syno-${Math.random().toString(36).slice(2)}`;
 const espeak=await createESpeak({arguments:['--phonout',output,'--sep=""','-q','-b=1','--ipa=3','-v',ESPEAK_LANG[lang],text]});
 const phonemes=String(espeak.FS.readFile(output,{encoding:'utf8'})||'').replace(/\s+/g,' ').trim();
 if(!phonemes)throw new Error(`No phonemes for ${lang}.`);
 return phonemes;
}
/** Style vectors (510 × 256 floats) of one Kokoro voice, fetched once per worker. */
function style(voice:string){
 let pending=styles.get(voice);
 if(!pending){
  pending=fetch(`https://huggingface.co/${MODEL_ID}/resolve/main/voices/${voice}.bin`).then(async response=>{
   if(!response.ok)throw new Error(`Voice ${voice} could not be downloaded.`);return new Float32Array(await response.arrayBuffer());
  });
  pending.catch(()=>styles.delete(voice));styles.set(voice,pending);
 }
 return pending;
}
scope.onmessage=({data}:{data:Request})=>{
 queue=queue.then(async()=>{
  const {id,text}=data;const voice=data.voice??'af_heart',speed=data.speed??1;
  try{
   scope.postMessage({id,status:'Voice · loading Kokoro · first use ≈95 MB'});
   model??=KokoroTTS.from_pretrained(MODEL_ID,{dtype:'q8',device:'wasm',progress_callback:p=>{
    if(p.status==='progress')scope.postMessage({id,status:`Voice · loading ${Math.round(p.progress)}%`});
   }}).catch(error=>{model=undefined;throw error;});
   const tts=await model;
   if(data.native!==false){
    scope.postMessage({id,status:'Voice · synthesizing locally'});
    const audio=await tts.generate(text,{voice:voice as 'af_heart',speed});
    const samples=new Float32Array(audio.audio);
    scope.postMessage({id,samples,sampleRate:audio.sampling_rate},[samples.buffer]);return;
   }
   const lang=data.lang??'en';
   scope.postMessage({id,status:`Voice · phonemes ${lang} (espeak-ng)`});
   const [phonemes,vectors]=await Promise.all([phonemize(text,lang),style(voice)]);
   const {input_ids}=tts.tokenizer(phonemes,{truncation:true});
   const offset=256*Math.min(Math.max(Number(input_ids.dims.at(-1))-2,0),509);
   scope.postMessage({id,status:`Voice · ${voice} speaking ${lang}`});
   const {waveform}=await tts.model({input_ids,style:new Tensor('float32',vectors.slice(offset,offset+256),[1,256]),speed:new Tensor('float32',[speed],[1])});
   const samples=new Float32Array(waveform.data as Float32Array);
   scope.postMessage({id,samples,sampleRate:24000},[samples.buffer]);
  }catch(error){scope.postMessage({id,error:error instanceof Error?error.message:String(error)});}
 });
};
