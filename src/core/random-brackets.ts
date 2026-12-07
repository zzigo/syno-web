import {chordRanges} from './chords';
import {lyricRanges} from './lyrics';
/** A bound may travel: ?[300:3000>100] — the upper bound moves from 3000 to 100 across the
 *  span that reads it (a cloud's duration: a tendency mask, The SuperCollider Book ch. 16). */
export type RangePath={lo:number[];hi:number[]};
export type RandomSpec={choices:number[]}|{range:[number,number];open?:[boolean,boolean];path?:RangePath};
/** The band at u ∈ [0,1]; the bounds may cross, the band is always [min,max]. */
export function rangeAt(path:RangePath,u:number):[number,number]{
 const at=(points:number[])=>{if(points.length===1)return points[0];const x=Math.max(0,Math.min(1,u))*(points.length-1),i=Math.min(points.length-2,Math.floor(x));return points[i]+(points[i+1]-points[i])*(x-i);};
 const a=at(path.lo),b=at(path.hi);return [Math.min(a,b),Math.max(a,b)];
}
const numeric=(text:string)=>/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text.trim())?Number(text):NaN;
export function randomBracket(body:string,defaults:[number,number],legal:[number,number]):RandomSpec{
 const valid=(v:number)=>Number.isFinite(v)&&v>=legal[0]&&v<=legal[1];
 if(body.includes(':')&&body.includes('>')){const parts=body.split(':');if(parts.length!==2)throw Error('A continuous random interval uses one colon: ?[110:880].');
  const side=(text:string,fallback:number)=>text.trim()?text.split('>').map(numeric):[fallback];const lo=side(parts[0],defaults[0]),hi=side(parts[1],defaults[1]);
  if(lo.length>16||hi.length>16)throw Error('A moving bound has at most 16 points.');
  if([...lo,...hi].some(v=>!valid(v)))throw Error('Moving random bounds must stay inside the parameter range, e.g. ?[300:3000>100].');
  const all=[...lo,...hi];return{range:[Math.min(...all),Math.max(...all)],open:[!parts[0].trim(),!parts[1].trim()],path:{lo,hi}};}
 if(body.includes(':')){const parts=body.split(':');if(parts.length!==2)throw Error('A continuous random interval uses one colon: ?[110:880].');const lo=parts[0].trim()?numeric(parts[0]):defaults[0],hi=parts[1].trim()?numeric(parts[1]):defaults[1];if(!valid(lo)||!valid(hi)||lo>hi)throw Error('Random interval endpoints must be ordered and inside the parameter range; open ends use its default random bounds.');return{range:[lo,hi],open:[!parts[0].trim(),!parts[1].trim()]};}
 const choices=body.trim().split(/[\s,]+/).map(numeric);if(!body.trim()||choices.length>128||choices.some(v=>!valid(v)))throw Error('Random choices need 1–128 legal numeric values, separated by spaces or commas. Use a:b for an interval.');return{choices};
}
/** Old two-bound lists were continuous ranges. Migrate only executable numeric lists. */
export function migrateRandomRanges(source:string){
 const literals=[...lyricRanges(source),...chordRanges(source)],number='-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)',pattern=new RegExp('\\?\\[\\s*('+number+')(?:\\s*,\\s*|\\s+)('+number+')\\s*\\]','g');
 return source.replace(pattern,(match,a,b,offset:number)=>{const line=source.lastIndexOf('\n',offset)+1;if(literals.some(r=>offset>=r.from&&offset<r.to)||[...source.slice(line,offset).matchAll(/#/g)].some(m=>!literals.some(r=>line+m.index!>=r.from&&line+m.index!<r.to)))return match;return`?[${a}:${b}]`;});
}
