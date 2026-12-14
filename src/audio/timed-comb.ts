// SPDX-License-Identifier: 0BSD
import {createTimedCombKernel} from './timed-comb-kernel.js';
import {automate,updateAutomation} from './automation';
import {delayTail,MAX_DELAY_SECONDS} from './effects';
import {rampPeak} from '../core/curves';
import type {Ramp,CompiledScore} from '../core/types';
const source=`const createTimedCombKernel=(${createTimedCombKernel.toString()});
class SynoTimedComb extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [{name:'delay',defaultValue:.2,minValue:.001,maxValue:9,automationRate:'a-rate'},{name:'decay',defaultValue:1,minValue:-60,maxValue:60,automationRate:'k-rate'}];}
 constructor(options){super();this.max=options.processorOptions.maxDelay;this.read=createTimedCombKernel(sampleRate,this.max);this.stop=options.processorOptions.stop;this.port.onmessage=e=>{if(e.data.stop!==undefined)this.stop=e.data.stop;};}
 process(inputs,outputs,p){const output=outputs[0];for(let channel=0;channel<output.length;channel++){
  const input=inputs[0]?.[channel],out=output[channel];for(let i=0;i<out.length;i++)out[i]=currentFrame+i>=this.stop?0:this.read(channel,input?.[i]??0,p.delay[p.delay.length===1?0:i],p.decay[0]);
 }return currentFrame+output[0].length<this.stop;}
}registerProcessor('syno-timed-comb',SynoTimedComb);`;
const loaded=new WeakMap<BaseAudioContext,Promise<void>>();
export const scoreHasTimedComb=(score:CompiledScore)=>score.events.some(e=>e.combDecay!==undefined)||score.outputBuses.some(b=>b.effects.some(e=>e.combDecay!==undefined));
export async function ensureTimedComb(ctx:BaseAudioContext){
 let pending=loaded.get(ctx);if(!pending){pending=(async()=>{if(!ctx.audioWorklet?.addModule)throw Error('Timed comb needs AudioWorklet support.');const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await ctx.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}})();loaded.set(ctx,pending);}await pending;
}
export function createTimedComb(ctx:BaseAudioContext,time:Ramp,decay:number,at:number,inputEnd:number,modulated=false,channels=2){
 const maxDelay=modulated?MAX_DELAY_SECONDS:Math.max(.001,rampPeak(time));
 const node=new AudioWorkletNode(ctx,'syno-timed-comb',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[channels],channelCount:channels,channelCountMode:'explicit',channelInterpretation:'discrete',processorOptions:{maxDelay,stop:Math.ceil((inputEnd+delayTail(maxDelay,decay))*ctx.sampleRate)}});
 const delayTime=node.parameters.get('delay')!,decayTime=node.parameters.get('decay')!;automate(delayTime,time,at);decayTime.setValueAtTime(decay,at);
 return {input:node,output:node,nodes:[node],delayTime,
  update(next:Ramp,now:number,age=0,nextDecay=decay){updateAutomation(delayTime,next,now,age);decayTime.setValueAtTime(nextDecay,now);node.port.postMessage({stop:Math.ceil((inputEnd+delayTail(maxDelay,nextDecay))*ctx.sampleRate)});},
 };
}
