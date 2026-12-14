import type {CompiledScore} from '../core/types';
import {rampValueAt} from '../core/curves';
import {quiltSignals} from '../core/quilt';
/** $o/$g come from the written attacks; $v is the written level of the sounding
 *  events, clamped to 0–1. It is not a measured microphone level. */
export function shaderSignals(score:CompiledScore,time:number){
  const q=quiltSignals(score,time);let level=0;
  for(const event of score.events){
    if(time>=event.t&&time<event.t+event.dur)level+=Math.max(0,rampValueAt(event.volume,time-event.t))/9;
  }
  return {...q,v:Math.min(1,level)};
}
