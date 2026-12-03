// SPDX-License-Identifier: 0BSD
import type {Speaker} from '../../core/spatial';
import type {World} from './model';
import {worldGains,type WorldListener} from './listening';
/** One mono object -> existing DBAP kernel -> N discrete lanes. No Three audio or ambisonics. */
export function createWorldEmitter(context:BaseAudioContext,world:World,propIndex:number,listener:WorldListener,destination:AudioNode,speakers?:Speaker[],options:{part?:number;seed?:number;time?:number}={}){
 const input=context.createGain();input.channelCount=1;input.channelCountMode='explicit';input.channelInterpretation='speakers';
 const output=context.createChannelMerger(speakers?.length??2),gains=Array.from({length:speakers?.length??2},(_,i)=>{
  const node=context.createGain();input.connect(node);node.connect(output,0,i);return node;
 });output.connect(destination);
 let disposed=false,last:number[]=[];
 const update=(next:World,observer:WorldListener,immediate=false,time=0,seed=options.seed??3181)=>{
  if(disposed)return;const values=worldGains(next,propIndex,observer,speakers,time,seed,options.part),now=context.currentTime;
  gains.forEach((node,i)=>{if(values[i]===last[i])return;if(immediate)node.gain.setValueAtTime(values[i],now);else node.gain.setTargetAtTime(values[i],now,.025);});last=values;
 };
 update(world,listener,true,options.time??0);
 return {input,update,
  automate(from:number,to:number){
   const prop=world.props[propIndex];if(prop?.kind!=='sims'&&!prop?.path)return;
   const at=(time:number)=>{const values=worldGains(world,propIndex,listener,speakers,time,options.seed??3181,options.part);gains.forEach((node,i)=>node.gain.linearRampToValueAtTime(values[i],time));};
   for(let time=from;time<to;time+=.05)at(time);at(to);
  },dispose(){if(disposed)return;disposed=true;input.disconnect();gains.forEach(n=>n.disconnect());output.disconnect();}};
}
