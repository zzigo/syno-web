// SPDX-License-Identifier: 0BSD
import {createFreeverbBank} from './freeverb-kernel.js';
import {LIMITER_LATENCY} from './effects';
import {automate,updateAutomation} from './automation';
import type {CompiledScore,FreeverbSpec,Ramp} from '../core/types';

const source=`const bank=(${createFreeverbBank.toString()});
class SynoFreeverb extends AudioWorkletProcessor {
  static get parameterDescriptors(){
    return ['mix','room','damp','returnGain'].map(name=>({
      name,defaultValue:0,minValue:0,maxValue:name==='mix'?9:1,automationRate:'a-rate'
    }));
  }
  constructor(options){
    super();
    this.left=bank();
    if(options.outputChannelCount[0]===2)this.right=bank(true);
    this.start=options.processorOptions.start;
    this.stop=options.processorOptions.stop;
    this.port.onmessage=e=>{this.stop=e.data.stop;};
  }
  process(inputs,outputs,p){
    const [l,r]=inputs[0], [a,b]=outputs[0];
    if(currentFrame>=this.stop)return false;
    if(currentFrame+a.length<=this.start)return true;
    for(let i=Math.max(0,this.start-currentFrame);i<a.length&&currentFrame+i<this.stop;i++){
      const x=l?.[i]??0,y=r?.[i]??0;
      const mix=p.mix[p.mix.length===1?0:i]/9;
      const wet=mix*p.returnGain[p.returnGain.length===1?0:i];
      const room=p.room[p.room.length===1?0:i],damp=p.damp[p.damp.length===1?0:i];
      a[i]=(1-mix)*x+wet*this.left(x+y,room,damp);
      if(b)b[i]=(1-mix)*y+wet*this.right(x+y,room,damp);
    }
    return currentFrame+a.length<this.stop;
  }
}
registerProcessor('syno-freeverb',SynoFreeverb);
// SC Limiter: per channel, two dur-long lookahead buffers, linear gain ramp to level/peak (latency 2*dur).
class SynoLimiter extends AudioWorkletProcessor {
  static get parameterDescriptors(){return [{name:'level',defaultValue:.95,minValue:0,maxValue:1,automationRate:'k-rate'}];}
  constructor(options){super();this.n=Math.max(1,Math.round(options.processorOptions.dur*sampleRate));this.lanes=[];this.stop=options.processorOptions.stop;this.port.onmessage=e=>{this.stop=e.data.stop;};}
  process(inputs,outputs,p){
    const input=inputs[0],output=outputs[0],n=this.n,amp=p.level[0];
    for(let c=0;c<output.length;c++){
      const L=this.lanes[c]??=({fill:new Float32Array(n),mid:new Float32Array(n),out:new Float32Array(n),pos:0,level:1,slope:0,prev:0,cur:0});
      const x=input[c],o=output[c];
      for(let i=0;i<o.length;i++){
        const v=x?x[i]:0;L.fill[L.pos]=v;const m=Math.abs(v);if(m>L.cur)L.cur=m;
        o[i]=L.out[L.pos]*L.level;L.level+=L.slope;
        if(++L.pos>=n){
          const peak=Math.max(L.prev,L.cur);L.slope=((peak>amp?amp/peak:1)-L.level)/n;
          L.prev=L.cur;L.cur=0;L.pos=0;const t=L.out;L.out=L.mid;L.mid=L.fill;L.fill=t;
        }
      }
    }
    return currentFrame<this.stop;
  }
}
registerProcessor('syno-limiter',SynoLimiter);`;

const loaded=new WeakMap<BaseAudioContext,Promise<void>>();
export const scoreHasFreeverb=(score:CompiledScore)=>score.events.some(e=>e.freeverb)
  ||score.outputBuses.some(b=>b.effects.some(e=>e.freeverb))
  ||score.midiInstruments?.some(i=>i.events.some(e=>e.freeverb))
  ||score.outputBuses.some(b=>b.effects.some(e=>e.kind==='limit'));  // syno-limiter lives in the same module
export const LIMITER_DUR=LIMITER_LATENCY/2;
export function createLimiter(ctx:BaseAudioContext,level:number,end:number,channels=2){
  const node=new AudioWorkletNode(ctx,'syno-limiter',{outputChannelCount:[channels],channelCount:channels,channelCountMode:'explicit',processorOptions:{dur:LIMITER_DUR,stop:Math.ceil(end*ctx.sampleRate)}});
  const param=node.parameters.get('level')!;param.value=level;
  return {node,update(next:number,stop:number){param.value=next;node.port.postMessage({stop:Math.ceil(stop*ctx.sampleRate)});}};
}

export async function ensureFreeverb(ctx:BaseAudioContext){
  if(!ctx.audioWorklet?.addModule)throw Error('FreeVerb requires AudioWorklet support.');
  let pending=loaded.get(ctx);
  if(!pending){
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    pending=ctx.audioWorklet.addModule(url).finally(()=>URL.revokeObjectURL(url));
    loaded.set(ctx,pending);
  }
  await pending;
}

const scalar=(value:number):Ramp=>({start:value,end:value,duration:0});
export function createFreeverb(ctx:BaseAudioContext,value:Ramp,spec:FreeverbSpec,at:number,end:number,channels=2){
  const frames=(seconds:number)=>Math.ceil(seconds*ctx.sampleRate);
  const node=new AudioWorkletNode(ctx,'syno-freeverb',{
    outputChannelCount:[channels],channelCount:channels,channelCountMode:'explicit',
    processorOptions:{start:frames(at),stop:frames(end)}
  });
  const mix=node.parameters.get('mix')!;
  const fields=['room','damp','returnGain'] as const;
  automate(mix,value,at);
  for(const key of fields)automate(node.parameters.get(key)!,scalar(spec[key]),at);
  return {node,mix,update(next:Ramp,room:FreeverbSpec,now:number,age:number,stop:number){
    updateAutomation(mix,next,now,age);
    for(const key of fields)updateAutomation(node.parameters.get(key)!,scalar(room[key]),now,0);
    node.port.postMessage({stop:frames(stop)});
  }};
}
