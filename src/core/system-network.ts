// SPDX-License-Identifier: 0BSD
import type {CompiledScore,ModLink} from './types';
export interface SystemNode {id:string;label:string;kind:'signal'|'voice'|'audio'|'bus'|'feedback';depth:number;functions:string[];control?:number}
export interface SystemEdge {from:string;to:string;feedback?:boolean}
/** Explicit compiled dependencies only. No regime-name guessing or DSP re-evaluation. */
export function systemNetwork(score:CompiledScore){
 const nodes:SystemNode[]=[],edges:SystemEdge[]=[];
 const add=(id:string,label:string,kind:SystemNode['kind'],functions:string[]=[])=>{if(!nodes.some(n=>n.id===id))nodes.push({id,label,kind,depth:0,functions});};
 const edge=(from:string,to:string,feedback=false)=>{if(!edges.some(e=>e.from===from&&e.to===to))edges.push({from,to,...(feedback?{feedback:true}:{})});};
 const functions=(expr:any):string[]=>{const names=new Set<string>();const visit=(n:any)=>{if(!n||typeof n!=='object')return;if(n.kind==='call')names.add(n.name==='Y'?'Y'+n.args.slice(2).map((a:any)=>a.value).join(''):n.name);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);};visit(expr);return [...names];};
 const input=(i:any,to:string)=>{const id=i.kind==='living'?'s:'+i.name:i.kind==='voice'?'v:'+i.name:'i:'+i.channel;add(id,i.name??'i'+i.channel,i.kind==='living'?'signal':'voice');edge(id,to);};
 for(const s of score.livingSignals??[]){add('s:'+s.name,s.name,'signal',functions(s.expression));if(s.expression.kind==='number'&&!s.inputs.length)nodes.at(-1)!.control=s.expression.value;s.inputs.forEach(i=>input(i,'s:'+s.name));}
 const link=(m:ModLink,to:string)=>{if(m.kind==='living'||m.kind==='voice'||m.kind==='input')input(m,to);else if(m.kind==='formula')m.inputs.forEach(i=>input(i,to));else if(m.kind==='osc'&&m.next)link(m.next,to);};
 for(const e of score.events){const id=e.voiceName?'v:'+e.voiceName:'a:'+e.id;add(id,e.voiceName??e.wave+Math.round(e.freq.start),'audio');for(const m of e.paramMods??[])link(m.link,id);if(e.feedbackBus!==undefined)edge(id,'f:'+e.feedbackBus);else if(e.outputBus!==undefined)edge(id,'b:'+e.outputBus);}
 for(const b of score.outputBuses){const id='b:'+b.id;add(id,b.effects.map(e=>({reverb:'r',volume:'v',filter:'f',limit:'l',delay:'d'} as Record<string,string>)[e.kind]??e.kind).join('·')||'Σ','bus');if(b.parent!==undefined)edge(id,'b:'+b.parent);for(const e of b.effects)if(e.mod)link(e.mod,id);}
 for(const f of score.feedback){const id='f:'+f.id;add(id,f.feedForward?'d→g':'g↻d','feedback');edge(id,id,true);if(f.outputBus!==undefined)edge(id,'b:'+f.outputBus);}
 for(let pass=0;pass<nodes.length;pass++){let changed=false;for(const e of edges){if(e.feedback)continue;const from=nodes.find(n=>n.id===e.from),to=nodes.find(n=>n.id===e.to);if(from&&to&&to.depth<from.depth+1){to.depth=from.depth+1;changed=true;}}if(!changed)break;}
 return {nodes,edges};
}
