// SPDX-License-Identifier: 0BSD
import type {VisualRange} from './visual-ranges';
/** Lexical ranges for inline expressions and bracketed references within an already identified v[]. */
export function visualControlRanges(source:string,visual:VisualRange){
 const ranges:{from:number;to:number}[]=[];
 for(let at=visual.from+2;at<visual.to-1;at++){
  if(source[at]==='#'){const end=source.indexOf('\n',at);if(end<0)break;at=end;continue;}
  if(source[at]!=='[')continue;
  const from=at;let level=1;for(at++;at<visual.to&&level;at++){if(source[at]==='[')level++;else if(source[at]===']')level--;}
  ranges.push({from,to:at});at--;
 }
 return ranges;
}
