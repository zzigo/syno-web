// SPDX-License-Identifier: 0BSD
// Embedded GLB clip programs on the score clock. Pure and deterministic: no Three, no wall clock.
import type {ClipMotion} from './model';
export interface ClipInfo {name:string;duration:number}
export interface ResolvedStep {index:number;seconds:number;duration:number;rate:number}
export interface ResolvedMotion {steps:ResolvedStep[];rate:number;fade:number;period:number}
export interface ClipSample {index:number;time:number;weight:number}
const wrap=(t:number,d:number)=>d>1e-9?((t%d)+d)%d:0;
/** Names match the GLB clip name (unnamed clips are clip0, clip1…); numbers are zero-based indices. */
export function resolveMotion(motion:ClipMotion,clips:ClipInfo[]):ResolvedMotion|string{
 const steps:ResolvedStep[]=[];
 for(const step of motion.steps){
  const index=typeof step.clip==='number'?step.clip:clips.findIndex(c=>c.name===step.clip);
  if(index<0||index>=clips.length)return 'no clip '+step.clip+' (available: '+(clips.map((c,i)=>c.name||'clip'+i).join(', ')||'none')+')';
  const duration=Math.max(clips[index].duration,0),rate=motion.rate*(step.rate??1);
  steps.push({index,duration,rate,seconds:step.seconds??Math.max(rate?duration/rate:1,1e-3)});
 }
 const fade=Math.min(motion.fade,...steps.map(s=>s.seconds));
 return {steps,rate:motion.rate,fade,period:steps.reduce((sum,s)=>sum+s.seconds,0)};
}
/** Active clips at score time t (s). Weights sum to 1; the first cycle starts without a fade-in. */
export function motionSamples(motion:ResolvedMotion,t:number):ClipSample[]{
 const time=Math.max(0,t),{steps}=motion;
 if(steps.length===1)return [{index:steps[0].index,time:wrap(time*steps[0].rate,steps[0].duration),weight:1}];
 const cycle=wrap(time,motion.period);let k=0,start=0;
 while(k<steps.length-1&&cycle>=start+steps[k].seconds){start+=steps[k].seconds;k++;}
 const tau=cycle-start,current=steps[k],sample={index:current.index,time:wrap(tau*current.rate,current.duration),weight:1};
 const firstCycle=time<motion.period&&k===0;
 if(motion.fade<=0||tau>=motion.fade||firstCycle)return [sample];
 const previous=steps[(k-1+steps.length)%steps.length];
 if(previous.index===current.index)return [sample];// one action per clip: a same-clip change of rate cuts
 const u=tau/motion.fade,w=u*u*(3-2*u);
 return [{index:previous.index,time:wrap((previous.seconds+tau)*previous.rate,previous.duration),weight:1-w},{...sample,weight:w}];
}
