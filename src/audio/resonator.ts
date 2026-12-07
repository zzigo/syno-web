// SPDX-License-Identifier: 0BSD
import type {ResonatorSpec} from '../core/types';
import {durationForCycle,frequencyForCycle} from '../core/timbre';
/** Resonators (The SuperCollider Book, figs. 1.18, 1.25, 7.25, 13.16): j[…] is a bank of exact two-pole
 *  resonators (Ringz/Klank) on IIRFilterNodes; jc[…] runs damped combs in a worklet. */
/** j[220 ?]: draw the random modes for one event and loop, seeded like every other ? in syNo. */
export function resonatorForCycle(spec:ResonatorSpec,seed:number,id:number,cycle:number):ResonatorSpec{
  if(!spec.modes.some(m=>m.freqRange||m.freqChoices))return spec;
  return {...spec,modes:spec.modes.map((m,i)=>{const key=id*64+i;
    if(m.freqChoices)return {freq:m.freqChoices[Math.min(m.freqChoices.length-1,Math.floor(durationForCycle([0,m.freqChoices.length],seed,key,cycle)))],amp:m.amp,ring:m.ring};
    if(m.freqRange)return {freq:frequencyForCycle(m.freqRange,seed,key,cycle),amp:m.amp,ring:m.ring};
    return m;})};
}
export const resonatorTail=(spec:ResonatorSpec)=>Math.max(0,...spec.modes.map(m=>m.ring));

/** A two-pole resonator falling 60 dB in `ring` seconds. The feed-forward gain makes a noise-like
 *  excitation of `gate` seconds come out near unit level, whether it is a click or a long sound. */
export function resonatorCoefficients(freq:number,ring:number,amp:number,sampleRate:number,gate:number,count:number){
  const w=2*Math.PI*Math.min(freq,sampleRate*.49)/sampleRate,r=Math.pow(.001,1/(ring*sampleRate));
  const integrated=Math.min(Math.max(1,gate*sampleRate),1/(1-r));
  const b0=1.5*amp*Math.sin(w)/Math.sqrt(integrated)/Math.sqrt(Math.max(1,count));
  return {feedforward:[b0],feedback:[1,-2*r*Math.cos(w),r*r]};
}
const loaded=new WeakMap<BaseAudioContext,Promise<boolean>>();
export async function ensureCombWorklet(context:BaseAudioContext){
  let promise=loaded.get(context);
  if(!promise){promise=(async()=>{if(!context.audioWorklet?.addModule)return false;try{await context.audioWorklet.addModule(new URL('./comb.worklet.js',import.meta.url));return true;}catch{return false;}})();loaded.set(context,promise);}
  return promise;
}
/** input → resonators (+ dry) → output. `gate` is the exciting sound's length; buses assume 80 ms hits. */
export function createResonator(ctx:BaseAudioContext,spec:ResonatorSpec,at:number,stopAt:number,gate=.08){
  const input=ctx.createGain(),output=ctx.createGain(),nodes:AudioNode[]=[input,output];
  if(spec.dry>0){const dry=ctx.createGain();dry.gain.value=spec.dry;input.connect(dry).connect(output);nodes.push(dry);}
  const wet=ctx.createGain();wet.gain.value=1-spec.dry*.5;wet.connect(output);nodes.push(wet);
  if(spec.kind==='comb'&&typeof AudioWorkletNode!=='undefined'){
    try{const node=new AudioWorkletNode(ctx,'syno-comb',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit',processorOptions:{modes:spec.modes,stopFrame:Math.round((stopAt+resonatorTail(spec)+.1)*ctx.sampleRate)}});
      input.connect(node).connect(wet);nodes.push(node);return {input,output,nodes,tail:resonatorTail(spec)};}catch{/* worklet missing: fall back to modes */}
  }
  for(const mode of spec.modes){
    const {feedforward,feedback}=resonatorCoefficients(mode.freq,mode.ring,mode.amp,ctx.sampleRate,gate,spec.modes.length);
    const filter=ctx.createIIRFilter(feedforward,feedback);input.connect(filter).connect(wet);nodes.push(filter);
  }
  return {input,output,nodes,tail:resonatorTail(spec)};
}
