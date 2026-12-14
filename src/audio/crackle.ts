// SPDX-License-Identifier: 0BSD
import {rng} from '../vendor/fold-generators.js';

/** One sample of SuperCollider's Crackle: y0 = |y1·chaos − y2 − 0.05|, then the pair shifts. */
export function crackleStep(y1:number,y2:number,chaos:number){
 const out=Math.abs(y1*chaos-y2-0.05);
 return {out,y1:out,y2:y1};
}

/** Seeded stand-in for the server's drand() at synth creation. y2 starts at 0. */
export function crackleStart(seed:number,id:number){
 return rng((seed+id*997)>>>0)();
}

const processor=`const step=(y1,y2,chaos)=>{const out=Math.abs(y1*chaos-y2-0.05);return {out,y1:out,y2:y1};};
class SynoCrackle extends AudioWorkletProcessor {
 constructor(options){super();const o=options?.processorOptions??{};this.y1=o.y1??0.5;this.y2=0;this.chaos=o.chaos??1.5;this.start=o.start??0;this.stop=Infinity;this.port.onmessage=e=>{if(e.data.stop!==undefined)this.stop=e.data.stop;};}
 process(_inputs,outputs){const out=outputs[0][0];for(let i=0;i<out.length;i++){
  const frame=currentFrame+i;if(frame<this.start||frame>=this.stop){out[i]=0;continue;}
  const next=step(this.y1,this.y2,this.chaos);out[i]=next.out;this.y1=next.y1;this.y2=next.y2;
 }if(currentFrame+out.length>=this.stop){this.port.postMessage('ended');return false;}return true;}
}
registerProcessor('syno-crackle',SynoCrackle);`;

const loaded=new WeakMap<BaseAudioContext,Promise<void>>();
export async function ensureCrackleWorklet(ctx:BaseAudioContext){
 let pending=loaded.get(ctx);if(!pending){pending=(async()=>{
  if(!ctx.audioWorklet?.addModule)throw Error('Crackle needs AudioWorklet support.');
  const url=URL.createObjectURL(new Blob([processor],{type:'text/javascript'}));try{await ctx.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
 })();loaded.set(ctx,pending);}await pending;
}

/** The map runs for the whole gate. A looped buffer would restart the pair. */
export function createCrackle(ctx:BaseAudioContext,at:number,chaos:number,y1:number){
 const node=new AudioWorkletNode(ctx,'syno-crackle',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{start:Math.round(at*ctx.sampleRate),chaos,y1}});
 const proxy={node,connect:node.connect.bind(node),disconnect:node.disconnect.bind(node),start:()=>{},
  stop:(when:number)=>node.port.postMessage({stop:Math.ceil(when*ctx.sampleRate)}),onended:null as (()=>void)|null};
 node.port.onmessage=e=>{if(e.data==='ended')proxy.onended?.();};
 return proxy as unknown as AudioScheduledSourceNode&{node:AudioWorkletNode};
}