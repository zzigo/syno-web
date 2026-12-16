// SPDX-License-Identifier: 0BSD
// Admission coordinator for the EXISTING append protocol and transport commit.
import {HybridProcess} from './hybrid-process';
import {admitGrowth,defaultRails,initialGrowth,type Rails,type GrowthGraph,type Scaffold,type GrowthIntent} from './growth-rails';
import type {CompiledScore} from './types';
import type {MutationRegion} from './mutation';

export interface HybridTicket {
  readonly run:number;
  readonly source:string;readonly seed:number;readonly process:number;readonly regime:number;
  readonly tick:number;readonly epoch:number;readonly revision:number;
  readonly parent:string;readonly id:string;readonly operator:string;
}
export interface HybridAgentRecord {
  run:number;
  process:number;tick:number;regime:number;revision:number;parent:string;id:string;
  requestTick:number;requestSource:string;seed:number;
  accepted:boolean;reason:string;addition:string;events?:number[];
}
interface OwnedProcess { controller:HybridProcess;scaffold:Scaffold;rails:Rails;graph:GrowthGraph }
const freezeGraph=(g:GrowthGraph):GrowthGraph=>Object.freeze({...g,nodes:Object.freeze(g.nodes.map(n=>Object.freeze({...n})))});
const epoch=(s:ReturnType<HybridProcess['inspect']>)=>s.tick-Math.round(s.age/.01);

/** Reads an already compiled window. No replay or state mutation in the UI loop. */
export function hybridRegionActive(score:CompiledScore,region:MutationRegion,cycleTime:number):boolean {
  if(!region.hybrid)return true;
  const h=score.hybrids?.find(h=>h.id===region.hybrid!.process&&h.agent);
  if(!h||cycleTime<h.t||cycleTime>=h.t+h.duration)return false;
  const tick=Math.floor((h.window.origin+cycleTime-h.t)/h.window.config.dt+1e-8);
  let q=h.window.start.q;
  for(const edge of h.window.transitions){if(edge.tick>tick)break;q=edge.regime;}
  return q===region.hybrid.regime;
}

/** State/policy/tickets are host-owned. Model strings supply only append code.
 * Manual source/seed changes rebase the authored scaffold; known host commits
 * update the binding without losing genealogy. */
export class HybridAgentHost {
  private run=0;
  private source?:string;private initialSource?:string;private seed?:number;
  private processes=new Map<number,OwnedProcess>();
  private tickets=new WeakSet<object>();
  private records:HybridAgentRecord[]=[];
  constructor(private readonly policy:Rails=defaultRails()){
    this.policy=Object.freeze({...policy,kinds:Object.freeze([...policy.kinds])});
  }
  reset(){this.run++;this.source=undefined;this.initialSource=undefined;this.seed=undefined;this.processes.clear();this.tickets=new WeakSet();this.records=[];}
  matches(source:string,seed:number){return this.source===source&&this.seed===seed;}
  inspect(){return {run:this.run,source:this.source,initialSource:this.initialSource,seed:this.seed,processes:[...this.processes].map(([id,p])=>({id,rails:p.rails,scaffold:p.scaffold,graph:p.graph})),records:this.records.map(r=>({...r,...(r.events?{events:[...r.events]}:{})}))};}
  begin(source:string,seed:number,score:CompiledScore,region:MutationRegion,time:number):HybridTicket {
    if(this.source!==source||this.seed!==seed){this.reset();this.source=source;this.initialSource=source;this.seed=seed;}
    const ref=region.hybrid,h=score.hybrids?.find(h=>h.id===ref?.process&&h.agent);
    if(!ref||!h||h.operators?.[ref.regime]!==ref.operator)throw Error('Unknown hybrid scaffold');
    let p=this.processes.get(h.id);
    if(!p){
      const scaffold:Scaffold=Object.freeze({root:Object.freeze({id:'root',parent:null,depth:0,operator:'Y'}),
        regimes:Object.freeze(Object.fromEntries(h.operators!.map((op,q)=>[q,Object.freeze([op])])))});
      p={controller:new HybridProcess(h.window.config),scaffold,rails:this.policy,graph:freezeGraph(initialGrowth(scaffold))};
      this.processes.set(h.id,p);
    }
    const state=this.at(p,time);
    if(state.q!==ref.regime)throw Error('Hybrid regime is inactive');
    const parent=[...p.graph.nodes].reverse().find(n=>n.depth<p!.rails.maxDepth&&p!.graph.nodes.filter(c=>c.parent===n.id).length<p!.rails.maxChildren);
    if(!parent)throw Error('Hybrid genealogy has no admissible parent');
    const ticket:HybridTicket=Object.freeze({run:this.run,source,seed,process:h.id,regime:ref.regime,tick:state.tick,epoch:epoch(state),
      revision:p.graph.revision,parent:parent.id,id:'n'+(p.graph.revision+1),operator:ref.operator});
    this.tickets.add(ticket);return ticket;
  }
  private at(p:OwnedProcess,time:number){
    if(!Number.isFinite(time)||time<0)throw Error('Invalid hybrid transport time');
    return p.controller.advanceTo(Math.floor(time/p.controller.config.dt+1e-8));
  }
  check(ticket:HybridTicket,source:string,seed:number,time:number):string|undefined {
    if(!this.tickets.has(ticket)||source!==ticket.source||source!==this.source||seed!==ticket.seed||seed!==this.seed)return 'stale-source';
    const p=this.processes.get(ticket.process);if(!p)return 'missing-process';
    if(p.graph.revision!==ticket.revision)return 'stale-revision';
    let state:ReturnType<HybridProcess['inspect']>;
    try{state=this.at(p,time);}catch{return 'invalid-clock';}
    if(state.q!==ticket.regime||epoch(state)!==ticket.epoch)return 'inactive-regime';
    const intent:GrowthIntent={revision:ticket.revision,regime:ticket.regime,kind:'accretive',parent:ticket.parent,id:ticket.id,operator:ticket.operator};
    const result=admitGrowth(p.scaffold,p.rails,p.graph,intent,state.q,state.tick);
    return result.ok?undefined:result.reason;
  }
  reject(ticket:HybridTicket,time:number,reason:string,addition=''){
    this.records.push({run:ticket.run,process:ticket.process,tick:Math.floor(time/.01),regime:ticket.regime,revision:ticket.revision,
      requestTick:ticket.tick,requestSource:ticket.source,seed:ticket.seed,parent:ticket.parent,id:ticket.id,accepted:false,reason,addition});
  }
  commit(ticket:HybridTicket,source:string,candidate:string,seed:number,time:number,addition:string,events?:number[]):string|undefined {
    const reason=this.check(ticket,source,seed,time);if(reason){this.reject(ticket,time,reason,addition);return reason;}
    const p=this.processes.get(ticket.process)!,state=p.controller.inspect();
    const intent:GrowthIntent={revision:ticket.revision,regime:ticket.regime,kind:'accretive',parent:ticket.parent,id:ticket.id,operator:ticket.operator};
    const result=admitGrowth(p.scaffold,p.rails,p.graph,intent,state.q,state.tick);
    if(!result.ok)return result.reason;
    p.graph=freezeGraph(result.graph);this.source=candidate;this.tickets.delete(ticket);
    this.records.push({run:ticket.run,process:ticket.process,tick:state.tick,regime:state.q,revision:p.graph.revision,
      requestTick:ticket.tick,requestSource:ticket.source,seed:ticket.seed,parent:ticket.parent,id:ticket.id,accepted:true,reason:'adopted-at-boundary',addition,events});
    return undefined;
  }
}
export interface HybridAdmission {host:HybridAgentHost;ticket:HybridTicket;time:number;cycle?:number;elapsed?:number}
export function hybridBrief(ticket:HybridTicket){
  return `HYBRID HOST CONTRACT: process ${ticket.process}, active regime ${ticket.regime}, scaffold ${ticket.operator}, revision ${ticket.revision}, parent ${ticket.parent}. Return only {"append":"new audio layer"}. The host assigns identity/genealogy. No regime, policy, parent, revision, growth headers or agent markers in your response. Develop an accretive audio layer in this branch; the authored growth mechanism stays immutable. A regime transition before adoption rejects this attempt.`;
}
