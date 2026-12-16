// SPDX-License-Identifier: 0BSD
import {autonomousStimulus, initHybrid, stepHybrid, type HybridConfig, type HybridState} from './hybrid-systems';
import {admitGrowth, initialGrowth, type Scaffold, type Rails, type GrowthGraph, type GrowthIntent} from './growth-rails';
import type {Ramp} from './types';

export const HYBRID_VERSION = 'Y/1';
export const MAX_HYBRID_TICKS = 1_000_000;
export const MAX_HYBRID_WINDOW = 120;
const snapshot = (s:HybridState):Readonly<HybridState> => Object.freeze({...s,weights:Object.freeze([...s.weights])});
const graphSnapshot = (g:GrowthGraph):GrowthGraph => Object.freeze({...g,nodes:Object.freeze(g.nodes.map(n=>Object.freeze({...n})))});
export interface HybridGrowthRecord {
  readonly tick:number; readonly regime:number; readonly intent:Readonly<GrowthIntent>;
  readonly accepted:boolean; readonly reason?:string; readonly revision:number;
}

/** One host-owned controller. Reading never advances time; proposals never supply
 * the clock, regime or policy. No model gateway or parallel musical runtime. */
export class HybridProcess {
  readonly config:Readonly<HybridConfig>;
  readonly scaffold?:Scaffold;
  readonly rails?:Rails;
  private state:Readonly<HybridState>;
  private graph?:GrowthGraph;
  private records:HybridGrowthRecord[]=[];
  constructor(config:HybridConfig, growth?:{scaffold:Scaffold;rails:Rails}) {
    this.config=Object.freeze({...config});
    this.state=snapshot(initHybrid(this.config));
    if(growth){
      this.scaffold=Object.freeze({root:Object.freeze({...growth.scaffold.root}),regimes:Object.freeze(
        Object.fromEntries(Object.entries(growth.scaffold.regimes).map(([q,ops])=>[q,Object.freeze([...ops])])))});
      this.rails=Object.freeze({...growth.rails,kinds:Object.freeze([...growth.rails.kinds])});
      this.graph=graphSnapshot(initialGrowth(this.scaffold));
    }
  }
  inspect(){return this.state;}
  inspectGrowth(){return this.graph;}
  history():readonly HybridGrowthRecord[]{return Object.freeze([...this.records]);}
  step(stimulus=autonomousStimulus(this.state.tick,this.config.dt)){
    this.state=snapshot(stepHybrid(this.config,this.state,stimulus));
    return this.state;
  }
  advanceTo(tick:number,context?:(tick:number)=>number){
    if(!Number.isSafeInteger(tick)||tick<this.state.tick||tick-this.state.tick>MAX_HYBRID_TICKS)
      throw new RangeError('Hybrid clock must advance by 0–1,000,000 integer ticks');
    while(this.state.tick<tick)this.step(context?.(this.state.tick));
    return this.state;
  }
  propose(intent:GrowthIntent){
    if(!this.scaffold||!this.rails||!this.graph)throw Error('This hybrid process has no growth scaffold');
    const admission=admitGrowth(this.scaffold,this.rails,this.graph,intent,this.state.q,this.state.tick);
    if(admission.ok)this.graph=graphSnapshot(admission.graph);
    const record:HybridGrowthRecord=Object.freeze({tick:this.state.tick,regime:this.state.q,
      intent:Object.freeze({...intent}),accepted:admission.ok,...(!admission.ok?{reason:admission.reason}:{}),revision:this.graph!.revision});
    this.records.push(record);
    return record;
  }
  reset(){
    this.state=snapshot(initHybrid(this.config));
    this.graph=this.scaffold?graphSnapshot(initialGrowth(this.scaffold)):undefined;
    this.records=[];
  }
}

export interface HybridWindow {
  readonly version:typeof HYBRID_VERSION;
  readonly origin:number;
  readonly config:Readonly<HybridConfig>;
  readonly start:Readonly<HybridState>; readonly end:Readonly<HybridState>;
  readonly transitions:readonly {tick:number;regime:number}[];
  /** Fixed-grid snapshots already produced by compilation, read-only for views. */
  readonly samples:readonly Readonly<HybridState>[];
  readonly ramps:readonly Ramp[];
}

/** Finite deterministic lowering to existing output-bus automation. State is
 * replayed on the transport's 100 Hz grid, including between musical gates.
 * Fractional boundaries interpolate the SAME adjacent snapshots in each window. */
export function hybridWindow(config:HybridConfig,startSeconds:number,duration:number):HybridWindow {
  if(!Number.isFinite(startSeconds)||startSeconds<0||!Number.isFinite(duration)||duration<=0||duration>MAX_HYBRID_WINDOW)
    throw new RangeError('Y needs a finite window of 0–120 seconds and a nonnegative transport origin');
  const process=new HybridProcess(config),dt=config.dt,endSeconds=startSeconds+duration;
  const first=Math.floor(startSeconds/dt+1e-9),last=Math.ceil(endSeconds/dt-1e-9);
  if(last>MAX_HYBRID_TICKS)throw new RangeError('Y replay exceeds 1,000,000 ticks; restart the transport');
  process.advanceTo(first);
  const start=process.inspect(),transitions:{tick:number;regime:number}[]=[];
  const states:Readonly<HybridState>[]=[start];
  while(process.inspect().tick<last){const state=process.step();states.push(state);if(state.edge)transitions.push({tick:state.tick,regime:state.q});}
  const weightsAt=(seconds:number,q:number)=>{
    const position=Math.max(0,seconds/dt-first),i=Math.min(states.length-1,Math.floor(position+1e-9));
    const a=states[i].weights[q],b=states[Math.min(i+1,states.length-1)].weights[q];
    return 9*(a+(b-a)*Math.max(0,Math.min(1,position-i)));
  };
  const times=[0];
  for(let tick=first+1;tick<=last;tick++){const time=tick*dt-startSeconds;if(time>1e-9&&time<duration-1e-9)times.push(time);}
  times.push(duration);
  const ramps=Array.from({length:config.regimes},(_,q)=>{
    const points=times.map(time=>({time,value:weightsAt(startSeconds+time,q)}));
    return {start:points[0].value,end:points.at(-1)!.value,duration,points};
  });
  return {version:HYBRID_VERSION,origin:startSeconds,config:process.config,start,end:process.inspect(),transitions,samples:states,ramps};
}
