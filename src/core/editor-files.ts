export interface EditorFile {id:string;name:string;title:string;source:string;seed?:number;loop?:boolean;key?:string}
export const FILES_KEY='syno.lab.editorFiles.v1';
export function fileName(name:string){return name.split('/').at(-1)||'score.syn';}
export function readEditorFiles(storage:Pick<Storage,'getItem'>):EditorFile[]{try{const data=JSON.parse(storage.getItem(FILES_KEY)||'[]');if(!Array.isArray(data))return [];return data.filter((d:EditorFile)=>typeof d.id==='string'&&/^(?:editor|file-\d+)$/.test(d.id)&&typeof d.source==='string'&&d.source.length<=64000&&typeof d.name==='string'&&typeof d.title==='string').slice(0,24);}catch{return [];}}
export function nextUntitledEditorFile(files:Pick<EditorFile,'name'|'title'>[]):{title:string;name:string}{
  const taken=new Set(files.map(f=>f.name.toLowerCase()));
  let n=1;
  while(taken.has(`untitled-${n}.syn`))n++;
  return {title:`Untitled ${n}`,name:`untitled-${n}.syn`};
}
export function emptyEditorShortcut(e:Pick<KeyboardEvent,'ctrlKey'|'metaKey'|'altKey'|'shiftKey'|'code'|'key'>):'tab'|'split'|undefined{
  if(!e.ctrlKey||e.metaKey||e.altKey)return undefined;
  if(e.code==='KeyN'||e.key.toLowerCase()==='n')return e.shiftKey?'split':'tab';
  return undefined;
}
