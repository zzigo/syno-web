// SPDX-License-Identifier: 0BSD
import {createSignalReader} from './signal-kernel.js';
import type {CompiledScore,ModLink,SignalInput} from '../core/types';
import type {ControlExpr} from '../core/control-functions';

const source=`const createSignalReader=(${createSignalReader.toString()});
class SynoSignal extends AudioWorkletProcessor {
 constructor(options){super();const p=options.processorOptions;this.capture=false;this.batch=[];this.low=Infinity;this.high=-Infinity;this.port.onmessage=e=>{this.capture=e.data?.capture===true;};this.start=p.start;this.stop=p.stop;this.age=p.age;this.duration=p.duration;this.values=new Float64Array(p.names.length);this.read=createSignalReader(p.formula,sampleRate,p.names,p.seed>>>0||1);}
 process(inputs,outputs){const out=outputs[0][0];
  for(let i=0;i<out.length;i++){const frame=currentFrame+i;if(frame<this.start||frame>=this.stop){out[i]=0;continue;}
   for(let j=0;j<this.values.length;j++)this.values[j]=inputs[j]?.[0]?.[i]??0;
   const t=(frame-this.start)/sampleRate+this.age;out[i]=this.read(this.values,t,Math.min(1,t/this.duration));
   if(this.capture){this.low=Math.min(this.low,out[i]);this.high=Math.max(this.high,out[i]);}
  }
  if(this.capture&&currentFrame+out.length>this.start&&currentFrame<this.stop){
   const frame=Math.min(this.stop,currentFrame+out.length)-1;
   this.batch.push([frame,this.low,this.high,out[Math.min(out.length-1,frame-currentFrame)]]);this.low=Infinity;this.high=-Infinity;
   if(this.batch.length>=16||currentFrame+out.length>=this.stop){this.port.postMessage(this.batch);this.batch=[];}
  }
  return currentFrame+out.length<this.stop;
 }
}
registerProcessor('syno-signal',SynoSignal);`;
const loaded=new WeakMap<BaseAudioContext,Promise<void>>();
export async function ensureSignalWorklet(ctx:BaseAudioContext){
  let promise=loaded.get(ctx);
  if(!promise){promise=(async()=>{
    if(!ctx.audioWorklet?.addModule)throw Error('Audio formulas need AudioWorklet support.');
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    try{await ctx.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
  })();loaded.set(ctx,promise);}
  await promise;
}
export const linkHasFormula=(link:ModLink):boolean=>link.kind==='formula'||(link.kind==='osc'&&!!link.next&&linkHasFormula(link.next));
export const scoreHasSignalFormulas=(score:CompiledScore)=>!!score.signalPlot||!!score.livingSignals?.length||score.events.some(e=>e.paramMods?.some(m=>linkHasFormula(m.link)))||score.outputBuses.some(b=>b.effects.some(e=>e.mod&&linkHasFormula(e.mod)));
const inputName=(s:SignalInput)=>s.kind==='voice'?s.name:s.kind==='living'?s.name:'i'+s.channel;
export function processSignal(ctx:BaseAudioContext,inputs:(AudioNode|undefined)[],sources:SignalInput[],formula:ControlExpr,at:number,end:number,age:number,seed=1){
  const node=new AudioWorkletNode(ctx,'syno-signal',{numberOfInputs:Math.max(1,inputs.length),numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit',processorOptions:{formula,names:sources.map(inputName),start:Math.round(at*ctx.sampleRate),stop:Math.round(end*ctx.sampleRate),age,duration:Math.max(1/ctx.sampleRate,end-at+age),seed:seed>>>0||1}});
  inputs.forEach((input,i)=>input?.connect(node,0,i));return node;
}
