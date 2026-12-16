// SPDX-License-Identifier: 0BSD
// EXPERT mode: score comments disappear from view (the text is untouched), leaving only live-coding text.
import {StateField,type EditorState,type Range} from '@codemirror/state';
import {Decoration,EditorView,type DecorationSet} from '@codemirror/view';

/** A `#` opens a comment at a line start or after whitespace (as the parser reads it; `c#4` is a sharp). `#>` lines are console commands and stay. */
export function commentRanges(text:string){
  const out:{from:number;to:number;line:boolean}[]=[];let at=0;
  for(const line of text.split('\n')){
    if(/^\s*#(?!>)/.test(line))out.push({from:at,to:at+line.length,line:true});
    else{const m=line.match(/\s+#(?!>).*$/);if(m)out.push({from:at+m.index!,to:at+line.length,line:false});}
    at+=line.length+1;
  }
  return out;
}
const build=(state:EditorState):DecorationSet=>{
  const marks:Range<Decoration>[]=commentRanges(state.doc.toString()).map(r=>(r.line?Decoration.replace({block:true}):Decoration.replace({})).range(r.from,r.to));
  return Decoration.set(marks,true);
};
export const hideComments=StateField.define<DecorationSet>({
  create:build,
  update:(value,tr)=>tr.docChanged?build(tr.state):value,
  provide:f=>EditorView.decorations.from(f),
});
