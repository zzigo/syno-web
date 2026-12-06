// SPDX-License-Identifier: 0BSD
import {sliceRamp} from '../core/curves';
import type {NoteEvent} from '../core/types';
import {automate,updateAutomation} from './automation';

const modules=new WeakMap<BaseAudioContext,Promise<void>>();
export async function ensureNativeVisualAudio(context:BaseAudioContext){
 let promise=modules.get(context);
 if(!promise){promise=(async()=>{
  if(!context.audioWorklet?.addModule)throw Error('Native visual audio needs AudioWorklet support.');
  const [{default:kernel},{default:processor}]=await Promise.all([import('../visuals/native-kernel.js?raw'),import('./native-visual.worklet.js?raw')]);
  const url=URL.createObjectURL(new Blob([kernel.replace(/^export /gm,''),'\n',processor],{type:'text/javascript'}));
  try{await context.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
 })();modules.set(context,promise);promise.catch(()=>modules.delete(context));}
 await promise;
}
/** A scheduled source proxy keeps the existing audio graph, gain and speaker routing. */
export function nativeVisualAudio(context:BaseAudioContext,event:NoteEvent,at:number,seed:number){
 const field=event.visualField!;
 const node=new AudioWorkletNode(context,'native-visual',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],
  processorOptions:{startFrame:Math.round(at*context.sampleRate),stopFrame:Math.round(at*context.sampleRate)+Math.round(event.dur*context.sampleRate),age:field.age??0,wave:field.wave==='n'?1:0,modWave:field.modulatorWave==='n'?1:0,seed:seed%1048576}});
 const update=(next:NoteEvent,now:number,age:number,initial=false)=>{
  for(const [name,ramp] of [['frequency',next.freq],['modFrequency',next.modulation??{start:0,end:0,duration:0}],['index',next.modulation?next.index:{start:0,end:0,duration:0}]] as const){
   const parameter=node.parameters.get(name)!;if(initial)automate(parameter,ramp,now);else updateAutomation(parameter,ramp,now,age);
  }
  for(const name of ['phase','modPhase'] as const){const parameter=node.parameters.get(name)!,ramp=next.visualField?.[name]??{start:0,end:0,duration:0},offset=next.visualField?.age??0;
   if(initial)automate(parameter,sliceRamp(ramp,offset),now);else updateAutomation(parameter,ramp,now,offset+age);
  }
 };
 update(event,at,0,true);
 const source={connect:node.connect.bind(node),disconnect:node.disconnect.bind(node),start:()=>{},stop:(when:number)=>node.port.postMessage({stopFrame:Math.round(when*context.sampleRate)}),onended:null as (()=>void)|null};
 node.port.onmessage=({data})=>{if(data.ended)source.onended?.();};
 return {source:source as unknown as AudioScheduledSourceNode,node,update};
}
