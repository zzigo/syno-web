// SPDX-License-Identifier: 0BSD
import {adsrPoints,isWindow} from '../core/envelope';
import {rampValueAt} from '../core/curves';
import {durationForCycle,frequencyRampForCycle,panForCycle,timbreForCycle} from '../core/timbre';
import {probabilisticSilence} from '../core/silence';
import {rng} from '../vendor/fold-generators.js';
import {rangeAt} from '../core/random-brackets';
import type {CloudSpec,NoteEvent} from '../core/types';

/** Microsound (The SuperCollider Book, ch. 16): a cloud is one node; its grains are planned
 *  here, seeded per event and loop, and rendered sample by sample in cloud.worklet.js. */
export const GRAIN_STRIDE=17;
export const MAX_GRAINS=200000;
const WAVES:Record<string,number>={s:0,t:1,a:2,q:3};
const WINDOW_CODES:Record<string,number>={G:0,H:1,X:2,R:3};
const mix=(seed:number,id:number,cycle:number)=>((seed>>>0)^Math.imul(id+1,2654435761)^Math.imul(cycle+1,40503))>>>0;

export interface GrainPlan {grains:Float32Array;count:number}
/** Grain rows for one cloud. `age` skips grains that began before a late start. */
export function planCloud(cloud:CloudSpec,duration:number,seed:number,eventId:number,cycle:number,sampleRate:number,age=0):GrainPlan{
  const body=cloud.grain,rows:number[]=[],random=rng(mix(seed,eventId,cycle));
  let t=0,count=0,index=0;
  while(t<duration&&count<MAX_GRAINS){
    const density=Math.max(.01,rampValueAt(cloud.density,t)),grainSeed=mix(seed,eventId*7919+index,cycle);
    // Tendency masks: moving bounds give this grain the band at its place in the cloud.
    const u=duration>0?t/duration:0,paths=body.rangePaths;
    const draw={...body,id:index,...(paths?.freq?{freqRange:rangeAt(paths.freq,u)}:{}),...(paths?.freqEnd?{freqEndRange:rangeAt(paths.freqEnd,u)}:{}),...(paths?.dur?{durationRange:rangeAt(paths.dur,u)}:{}),
      ...(paths?.panStart||paths?.panEnd?{panRandom:{...body.panRandom!,...(paths.panStart?{start:rangeAt(paths.panStart,u)}:{}),...(paths.panEnd?{end:rangeAt(paths.panEnd,u)}:{})}}:{})};
    const masked=probabilisticSilence(body.restGates,grainSeed,index);
    if(!masked&&t>=age){
      const wave=body.waveOptions?timbreForCycle(body.waveOptions,grainSeed,index,cycle):body.wave;
      const freq=body.wave==='n'||!(draw.freqRange||draw.freqEndRange)?body.freq:frequencyRampForCycle(draw,grainSeed,cycle);
      const f0=body.wave==='n'?0:freq.start,f1=body.wave==='n'?0:freq.end;
      let length=body.durationPeriods?body.durationPeriods/Math.max(1,f0):draw.durationRange?(body.durationChoices?body.durationChoices[Math.min(body.durationChoices.length-1,Math.floor(durationForCycle([0,body.durationChoices.length],grainSeed,index,cycle)))]:durationForCycle(draw.durationRange,grainSeed,index,cycle)):body.dur;
      // e0 (flat) may be a single sample: q20'0.00002e0 is an exact impulse, like SuperCollider's Impulse.
      length=Math.max((body.envelope==='off'?1:32)/sampleRate,Math.min(length,30));
      const pan=draw.panRandom?panForCycle(body.pan,draw.panRandom,grainSeed,index,cycle,length):body.pan;
      // e0 is flat with 3 ms edges; at 8 samples or fewer it has none, so a grain can be a bare impulse.
      const env=body.envelope;let windowCode=5,attack=length*sampleRate<=8?0:Math.min(.5,.003/length),sustain=1,release=attack;
      if(isWindow(env))windowCode=WINDOW_CODES[env];
      else if(env!=='off'){const p=adsrPoints(env,length);windowCode=4;attack=Math.max(1e-4,p[1].time/length);sustain=p[2].value;release=Math.max(1e-4,(length-p[3].time)/length);}
      const waveCode=body.wave==='n'?3+Math.min(3,Math.max(1,Math.round(body.freq.start))):WAVES[wave]??0;
      const amplitude=Math.max(0,body.volume.start)/3;
      rows.push(t-age,Math.max(1,Math.round(length*sampleRate)),f0,f1,freq.exponential?1:0,amplitude,pan.start,pan.end,waveCode,windowCode,attack,sustain,release,
        body.modulation?.start??0,body.modulation?body.index.start:0,WAVES[body.modulatorWave??'s']??0,Math.floor(random()*4294967295));
      count++;
    }
    index++;
    t+=cloud.async?-Math.log(1-random()*.999999)/density:1/density;
  }
  const grains=new Float32Array(rows.length);for(let i=0;i<rows.length;i++)grains[i]=i%GRAIN_STRIDE===0?Math.round(rows[i]*sampleRate):rows[i];
  return {grains,count};
}

const loaded=new WeakMap<BaseAudioContext,Promise<boolean>>();
export async function ensureCloudWorklet(context:BaseAudioContext){
  let promise=loaded.get(context);
  if(!promise){promise=(async()=>{if(!context.audioWorklet?.addModule)return false;try{await context.audioWorklet.addModule(new URL('./cloud.worklet.js',import.meta.url));return true;}catch{return false;}})();loaded.set(context,promise);}
  return promise;
}
/** A scheduled-source proxy, so a cloud keeps the ordinary voice chain (v p f d r and :). */
export function cloudSource(context:BaseAudioContext,event:NoteEvent,at:number,seed:number,cycle:number,age=0){
  const plan=planCloud(event.cloud!,event.dur+age,seed,event.id,cycle,context.sampleRate,age);
  const node=new AudioWorkletNode(context,'syno-cloud',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],
    processorOptions:{grains:plan.grains,count:plan.count,startFrame:Math.round(at*context.sampleRate),stopFrame:Math.round((at+event.dur+.5)*context.sampleRate)}});
  const source={connect:node.connect.bind(node),disconnect:node.disconnect.bind(node),start:()=>{},stop:(when:number)=>node.port.postMessage({stopFrame:Math.round((when+.5)*context.sampleRate)}),onended:null as (()=>void)|null};
  node.port.onmessage=({data})=>{if(data.ended)source.onended?.();};
  return {source:source as unknown as AudioScheduledSourceNode,node,grains:plan.count};
}
