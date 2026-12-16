// SPDX-License-Identifier: 0BSD
import {musicalCanonical} from './visualization';
import {rampValueAt} from './curves';
import type {CompiledScore,HybridScoreProcess} from './types';
import type {HybridAgentHost} from './hybrid-agent';
export type SystemsHistory=ReturnType<HybridAgentHost['inspect']>;
/** Pure projection of compiled snapshots. No controller advance, clock or side effects. */
export function systemsFrame(score:CompiledScore,h:HybridScoreProcess,time:number,history?:SystemsHistory){
 const local=Math.max(0,Math.min(h.duration,time-h.t)),w=h.window,c=w.config;
 const tick=Math.floor((w.origin+local)/c.dt+1e-8);
 const sample=w.samples?.[Math.max(0,Math.min(w.samples.length-1,tick-w.start.tick))]??w.start;
 const weights=h.buses.map(id=>Math.max(0,Math.min(1,rampValueAt(score.outputBuses[id].volume,local)/9)));
 const owned=history?.seed===score.seed&&history.source!==undefined&&musicalCanonical(history.source)===musicalCanonical(score.canonical)?history.processes.find(p=>p.id===h.id):undefined;
 const records=owned?history!.records.filter(r=>r.process===h.id&&r.run===history!.run):[];
 const hysteresis=(.19-.18*c.sensitivity)/(c.regimes-1);
 const boundaries=Array.from({length:c.regimes-1},(_,q)=>Math.max(hysteresis,Math.min(1-hysteresis,(q+1)/c.regimes+sample.theta-.5)));
 return {local,tick,sample,weights,owned,records,boundaries,hysteresis,
   active:time>=h.t&&time<h.t+h.duration,
   refractoryRemaining:Math.max(0,c.refractorySeconds-sample.age)};
}
