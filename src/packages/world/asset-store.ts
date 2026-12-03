// SPDX-License-Identifier: 0BSD
import {MAX_ASSET_BYTES,assetAlias,inspectGlbContainer,type LocalAsset,type AssetMetadata} from './asset-format';
const DB_NAME='syno.world.assets.v1';
/** GLBs shipped with the Library (same-origin static files). Bare aliases, no hash suffix; IndexedDB drops take precedence. */
export const BUNDLED_ASSETS:Record<string,string>={kunstfigur01:'library/world/assets/kunstfigur01.glb',spiralfigur01:'library/world/assets/spiralfigur01.glb',scheibenfigur01:'library/world/assets/scheibenfigur01.glb'};
const bundled=new Map<string,Promise<LocalAsset>>();
async function sha256(data:ArrayBuffer){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');}
function bundledAsset(alias:string){
 const file=BUNDLED_ASSETS[alias];if(!file)return undefined;
 if(!bundled.has(alias)){const promise=(async()=>{
  const response=await fetch(new URL(file,document.baseURI));if(!response.ok)throw Error('Library GLB '+alias+' is missing from this build.');
  const original=await response.arrayBuffer();inspectGlbContainer(original);const {inspectGlb}=await import('./gltf');
  return {id:await sha256(original),alias,filename:file.split('/').pop()!,original,metadata:await inspectGlb(original)};
 })();bundled.set(alias,promise);promise.catch(()=>bundled.delete(alias));}
 return bundled.get(alias);
}let database:Promise<IDBDatabase>|undefined,revision=0;
export function assetRevision(){return revision;}
function open(){
 if(!database)database=new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open(DB_NAME,1);
  request.onupgradeneeded=()=>{const store=request.result.createObjectStore('originals',{keyPath:'id'});store.createIndex('alias','alias',{unique:true});};
  request.onerror=()=>{database=undefined;reject(request.error);};request.onblocked=()=>reject(Error('Asset storage is blocked by another tab.'));
  request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();database=undefined;};resolve(request.result);};
 });return database;
}
export async function getLocalAsset(alias:string):Promise<LocalAsset|undefined>{
 let stored:LocalAsset|undefined;try{stored=await storedAsset(alias);}catch(error){if(!BUNDLED_ASSETS[alias])throw error;}
 return stored??bundledAsset(alias);
}
async function storedAsset(alias:string):Promise<LocalAsset|undefined>{const db=await open();return new Promise((resolve,reject)=>{const request=db.transaction('originals').objectStore('originals').index('alias').get(alias);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
export async function storeLocalAsset(filename:string,original:ArrayBuffer,metadata:AssetMetadata):Promise<LocalAsset>{
 inspectGlbContainer(original);
 const id=await sha256(original),record:LocalAsset={id,alias:assetAlias(filename,id),filename,original:original.slice(0),metadata};
 const db=await open();return new Promise((resolve,reject)=>{
  const tx=db.transaction('originals','readwrite'),store=tx.objectStore('originals'),existing=store.get(id);let saved=record;
  existing.onsuccess=()=>{if(existing.result)saved=existing.result;else store.put(record);};
  tx.oncomplete=()=>{revision++;resolve(saved);};tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Could not store original GLB.'));
 });
}
export async function importLocalAsset(file:File){
 if(!/\.glb$/i.test(file.name))throw Error('Choose a self-contained .glb file.');
 if(file.size>MAX_ASSET_BYTES)throw Error('GLB exceeds 50 MiB.');
 const original=await file.arrayBuffer();inspectGlbContainer(original);
 const {inspectGlb}=await import('./gltf');return storeLocalAsset(file.name,original,await inspectGlb(original));
}
