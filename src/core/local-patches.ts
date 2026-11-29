import {patchSnapshot,type PatchSnapshot} from './shared-patch';
export const LOCAL_PATCHES_KEY='syno.lab.patches.v1';
export interface LocalPatch extends PatchSnapshot {id:string;savedAt:string}
type StorageAccess=Pick<Storage,'getItem'|'setItem'>;
export function readLocalPatches(storage:StorageAccess):LocalPatch[]{
 const raw=storage.getItem(LOCAL_PATCHES_KEY);if(!raw)return [];
 const data=JSON.parse(raw);if(!Array.isArray(data))throw Error('The local patch library cannot be read.');
 return data.map(entry=>{const patch=patchSnapshot(entry);if(typeof entry.id!=='string'||entry.id.length>80||typeof entry.savedAt!=='string')throw Error('The local patch library contains an invalid entry.');return {...patch,id:entry.id,savedAt:entry.savedAt} as LocalPatch;});
}
export function saveLocalPatch(storage:StorageAccess,value:PatchSnapshot):LocalPatch{
 const patch=patchSnapshot(value),patches=readLocalPatches(storage),same=patches.find(p=>p.title===patch.title&&p.source===patch.source&&p.seed===patch.seed&&p.loop===patch.loop);if(same)return same;
 const entry={...patch,id:crypto.randomUUID(),savedAt:new Date().toISOString()};storage.setItem(LOCAL_PATCHES_KEY,JSON.stringify([entry,...patches]));return entry;
}
export function updateLocalPatch(storage:StorageAccess,id:string,updates:Partial<PatchSnapshot>):LocalPatch{
 const patches=readLocalPatches(storage),index=patches.findIndex(p=>p.id===id);
 if(index<0)throw Error('Patch not found in local library.');
 const current=patches[index];
 const updatedSnapshot=patchSnapshot({...current,...updates});
 const updated:LocalPatch={...updatedSnapshot,id:current.id,savedAt:new Date().toISOString()};
 const next=[...patches];next[index]=updated;
 storage.setItem(LOCAL_PATCHES_KEY,JSON.stringify(next));
 return updated;
}
export function deleteLocalPatch(storage:StorageAccess,id:string):boolean{
 const patches=readLocalPatches(storage),next=patches.filter(p=>p.id!==id);
 if(next.length===patches.length)return false;
 storage.setItem(LOCAL_PATCHES_KEY,JSON.stringify(next));
 return true;
}
