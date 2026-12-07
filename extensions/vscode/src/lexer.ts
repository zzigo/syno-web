// SPDX-License-Identifier: 0BSD
import {syntaxSpans} from '../../../src/editor/syntax';
import {visualRanges} from '../../../src/visuals/visual-ranges';
import {worldRanges} from '../../../src/packages/world/ranges';
import palette from '../generated/palette.json';

/** Same source offsets and overlap policy as highlightScoreHtml, in UTF-16. */
export function lex(source:string){
 const visual=visualRanges(source),world=worldRanges(source);
 const tokens:{from:number;to:number;type:string}[]=[];
 let cursor=0;
 for(const span of syntaxSpans(source)){
  if(span.from<cursor)continue;
  const domain=visual.some(r=>span.from<r.to&&span.to>r.from)?'visual':world.some(r=>span.from<r.to&&span.to>r.from)?'world':'audio';
  const role=span.cls.replace(/^syno-/,'');
  const styles=palette as Record<string,{id:string}>;
  const style=styles[`${domain}:${role}`]??styles[`audio:${role}`];
  if(style){
   let from=span.from;
   while(from<span.to){
    const newline=source.indexOf('\n',from),end=newline<0?span.to:Math.min(newline,span.to);
    const to=end>from&&source[end-1]==='\r'?end-1:end;
    if(to>from)tokens.push({from,to,type:style.id});
    from=end<span.to?end+1:span.to;
   }
  }
  cursor=span.to;
 }
 return {tokens,visual,world};
}
