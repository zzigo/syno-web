// SPDX-License-Identifier: 0BSD
import {pulseSample} from './pulse-kernel.js';
const processor=`const pulseSample=(${pulseSample.toString()});
class SynoPulse extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [
  {name:'frequency',defaultValue:440,minValue:-24000,maxValue:24000,automationRate:'a-rate'},
  {name:'detune',defaultValue:0,minValue:-153600,maxValue:153600,automationRate:'a-rate'},
  {name:'width',defaultValue:.5,minValue:0,maxValue:1,automationRate:'a-rate'}];}
 constructor(options){super();this.phase=0;this.start=options.processorOptions.start;this.stop=Infinity;this.port.onmessage=e=>{if(e.data.stop!==undefined)this.stop=e.data.stop;};}
 process(inputs,outputs,params){const out=outputs[0][0];for(let i=0;i<out.length;i++){
  const frame=currentFrame+i;if(frame<this.start||frame>=this.stop){out[i]=0;continue;}
  const hz=params.frequency[params.frequency.length===1?0:i]*2**(params.detune[params.detune.length===1?0:i]/1200);
  const increment=Math.max(-.49,Math.min(.49,hz/sampleRate));
  out[i]=pulseSample(this.phase,params.width[params.width.length===1?0:i],increment);
  this.phase=((this.phase+increment)%1+1)%1;
 }if(currentFrame+out.length>=this.stop){this.port.postMessage('ended');return false;}return true;}
}
registerProcessor('syno-pulse',SynoPulse);`;
const loaded=new WeakMap<BaseAudioContext,Promise<void>>();
export async function ensurePulseWorklet(ctx:BaseAudioContext){
 let pending=loaded.get(ctx);if(!pending){pending=(async()=>{
  if(!ctx.audioWorklet?.addModule)throw Error('Pulse width needs AudioWorklet support.');
  const url=URL.createObjectURL(new Blob([processor],{type:'text/javascript'}));try{await ctx.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
 })();loaded.set(ctx,pending);}await pending;
}
/** Scheduled-source adapter, matching the engine's existing worklet voice lifecycle. */
export function createPulse(ctx:BaseAudioContext,at:number){
 const node=new AudioWorkletNode(ctx,'syno-pulse',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{start:Math.round(at*ctx.sampleRate)}});
 const proxy={node,frequency:node.parameters.get('frequency')!,detune:node.parameters.get('detune')!,width:node.parameters.get('width')!,
  connect:node.connect.bind(node),disconnect:node.disconnect.bind(node),start:()=>{},
  stop:(when:number)=>node.port.postMessage({stop:Math.ceil(when*ctx.sampleRate)}),onended:null as (()=>void)|null};
 node.port.onmessage=e=>{if(e.data==='ended')proxy.onended?.();};
 return proxy as unknown as AudioScheduledSourceNode&{node:AudioWorkletNode;frequency:AudioParam;detune:AudioParam;width:AudioParam};
}
