// SPDX-License-Identifier: 0BSD
import {lyricRanges} from '../../core/lyrics';
import {chordRanges,isMusicalSharp} from '../../core/chords';
/** Spatial declarations are a typed domain, not musical numeric controls.
 * Keep incomplete blocks selectable while ignoring literals, samples and comments. */
export function worldRanges(source:string):{from:number;to:number}[]{
  const protectedRanges=[...lyricRanges(source),...chordRanges(source)],ranges:{from:number;to:number}[]=[];
  let depth=0;
  for(let i=0;i<source.length;i++){
    const literal=protectedRanges.find(r=>i>=r.from&&i<r.to);
    if(literal){i=literal.to-1;continue;}
    if(source[i]==='#'&&!isMusicalSharp(source,i,depth>0)){const end=source.indexOf('\n',i);if(end<0)break;i=end;continue;}
    if(!depth&&source.startsWith('x[',i)&&!/[A-Za-z0-9_]/.test(source[i-1]??'')){
      const from=i;let nested=1;i+=2;
      for(;i<source.length;i++){
        if(source[i]==='#'){const end=source.indexOf('\n',i);if(end<0){i=source.length;break;}i=end;continue;}
        if(source[i]==='[')nested++;
        else if(source[i]===']'&&--nested===0){i++;break;}
      }
      ranges.push({from,to:i});i--;continue;
    }
    if(source[i]==='[')depth++;else if(source[i]===']')depth=Math.max(0,depth-1);
  }
  return ranges;
}
