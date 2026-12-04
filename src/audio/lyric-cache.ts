// SPDX-License-Identifier: 0BSD
// Rendered l[] phrases persist in IndexedDB (not localStorage: binary PCM, hundreds of KB per phrase).
// Key = SHA-256 of model, voice, speed and the exact text, so a changed phrase misses and an
// unchanged one never reaches the model again. Least recently used phrases go first above the budget.
export const VOICE_MODEL='onnx-community/Kokoro-82M-v1.0-ONNX:q8',VOICE='af_heart',VOICE_SPEED=1;
export const VOICE_CACHE_BUDGET=160*1024*1024;
import {DEFAULT_SPEC,type VoiceSpec} from '../core/voices';
const DB_NAME='syno.voice.pcm.v1';
export interface VoicePcm {samples:Float32Array;sampleRate:number}
interface Row {key:string;text:string;voice:string;lang?:string;model:string;sampleRate:number;samples:Float32Array;bytes:number;used:number}
let database:Promise<IDBDatabase>|undefined;
function open(){
 if(typeof indexedDB==='undefined')return Promise.reject(Error('No IndexedDB'));
 database??=new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open(DB_NAME,1);
  request.onupgradeneeded=()=>{const store=request.result.createObjectStore('phrases',{keyPath:'key'});store.createIndex('used','used');};
  request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();database=undefined;};resolve(request.result);};
  request.onerror=()=>{database=undefined;reject(request.error);};request.onblocked=()=>{database=undefined;reject(Error('Voice cache blocked by another tab.'));};
 });
 return database;
}
const done=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
/** Key = model, voice, speed, text; a non-default voice or language adds the language, so the
    default English voice keeps the keys it had before voices could change. */
export async function voiceKey(text:string,spec:VoiceSpec=DEFAULT_SPEC){
 const speed=spec.speed??VOICE_SPEED;
 const fields=spec.engine?['say',spec.voice,speed,text,spec.lang]:spec.voice===DEFAULT_SPEC.voice&&spec.lang===DEFAULT_SPEC.lang&&speed===VOICE_SPEED?[VOICE_MODEL,VOICE,VOICE_SPEED,text]:[VOICE_MODEL,spec.voice,speed,text,spec.lang];
 const bytes=new TextEncoder().encode(JSON.stringify(fields));
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
}
/** Cached PCM for this exact text, or undefined. Touches its last-use time. */
export async function readVoice(text:string,spec:VoiceSpec=DEFAULT_SPEC):Promise<VoicePcm|undefined>{
 try{
  const db=await open(),key=await voiceKey(text,spec),tx=db.transaction('phrases','readwrite'),store=tx.objectStore('phrases');
  const row=await new Promise<Row|undefined>((resolve,reject)=>{const r=store.get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  if(row&&row.text===text){store.put({...row,used:Date.now()});await done(tx);return {samples:row.samples,sampleRate:row.sampleRate};}
  await done(tx);return undefined;
 }catch{return undefined;}
}
export async function writeVoice(text:string,pcm:VoicePcm,spec:VoiceSpec=DEFAULT_SPEC){
 try{
  const db=await open(),key=await voiceKey(text,spec),samples=new Float32Array(pcm.samples);
  const tx=db.transaction('phrases','readwrite');tx.objectStore('phrases').put({key,text,voice:spec.voice,lang:spec.lang,model:VOICE_MODEL,sampleRate:pcm.sampleRate,samples,bytes:samples.byteLength,used:Date.now()} satisfies Row);await done(tx);
  await trimVoices();
 }catch{/* memory cache still serves this session */}
}
/** Delete least recently used phrases until the store fits the budget. */
export async function trimVoices(budget=VOICE_CACHE_BUDGET){
 const db=await open(),tx=db.transaction('phrases','readwrite'),store=tx.objectStore('phrases');
 const rows=await new Promise<{key:string;bytes:number;used:number}[]>((resolve,reject)=>{const out:{key:string;bytes:number;used:number}[]=[];const cursor=store.index('used').openCursor();cursor.onsuccess=()=>{const c=cursor.result;if(!c){resolve(out);return;}const v=c.value as Row;out.push({key:v.key,bytes:v.bytes,used:v.used});c.continue();};cursor.onerror=()=>reject(cursor.error);});
 let total=rows.reduce((sum,row)=>sum+row.bytes,0);
 for(const row of rows){if(total<=budget)break;store.delete(row.key);total-=row.bytes;}
 await done(tx);
}
export async function voiceCacheStats(){
 try{const db=await open(),tx=db.transaction('phrases'),store=tx.objectStore('phrases');
  const rows=await new Promise<Row[]>((resolve,reject)=>{const r=store.getAll();r.onsuccess=()=>resolve(r.result as Row[]);r.onerror=()=>reject(r.error);});
  return {phrases:rows.length,bytes:rows.reduce((s,r)=>s+r.bytes,0)};}catch{return {phrases:0,bytes:0};}
}
export async function clearVoices(){const db=await open(),tx=db.transaction('phrases','readwrite');tx.objectStore('phrases').clear();await done(tx);}
