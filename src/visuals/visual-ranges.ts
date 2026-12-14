// SPDX-License-Identifier: 0BSD
import {lyricRanges} from '../core/lyrics';
import {worldRanges} from '../packages/world/ranges';
import {isMusicalSharp} from '../core/chords';

export interface VisualRange {from:number;to:number;closed:boolean}

/** Shared lexical recognition for native visual blocks.
 * A statement-level v[] opens the visual domain. Attached audio volume controls,
 * scalar formulas and bare control references retain their existing meaning. */
export function visualRanges(source:string):VisualRange[]{
 const protectedRanges=[...lyricRanges(source),...worldRanges(source)],ranges:VisualRange[]=[];
 const controls=new Set([...source.matchAll(/(?:^|[\s;])([a-z_][A-Za-z_0-9]*)\s*=\s*(?:\[=|[-+]?\d|\.\d)/g)].map(m=>m[1]));
 let depth=0;
 for(let i=0;i<source.length;i++){
  const protectedRange=protectedRanges.find(r=>i>=r.from&&i<r.to);
  if(protectedRange){i=protectedRange.to-1;continue;}
  if(source[i]==='#'&&!isMusicalSharp(source,i,depth>0)){const end=source.indexOf('\n',i);if(end<0)break;i=end;continue;}
  if(!depth&&source.startsWith('v[',i)&&(i===0||/[\s;\\=]/.test(source[i-1]))){
   const from=i;let end=i+2,nested=1;
   for(;end<source.length;end++){
    if(source[end]==='#'){const nl=source.indexOf('\n',end);if(nl<0){end=source.length;break;}end=nl;continue;}
    if(source[end]==='[')nested++;else if(source[end]===']'&&--nested===0){end++;break;}
   }
   const closed=nested===0,body=source.slice(i+2,closed?end-1:end).replace(/#[^\n]*/g,'').trim();
   const reference=body.match(/^([a-z_][A-Za-z_0-9]*)(?:\s*;\s*[a-z_][A-Za-z_0-9]*)?$/);
   const atom=/^[staqnpb]!?(?:\d|\.\d)/.test(body);
   const onsetAtom=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[snpb]!?|[SMR])(?:\d|\.\d|\[)/.test(body)||/^(?:\d+(?:\.\d*)?|\.\d+)[KDOW]/.test(body)||/^(?:\d+(?:\.\d*)?|\.\d+)\(/.test(body);
   const scalar=!onsetAtom&&(/^(?:=|[-+]?\d|\.\d)/.test(body)||!!reference&&(!atom||controls.has(reference[1])));
   if(!scalar){ranges.push({from,to:end,closed});i=end-1;continue;}
  }
  if(source[i]==='[')depth++;else if(source[i]===']')depth=Math.max(0,depth-1);
 }
 return ranges;
}
