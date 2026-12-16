import {agentNumber,formatDomainNumber} from './agent-numbers';
import type {NoteEvent,Ramp} from './types';
const ramp=(value:Ramp|undefined,decimals=1)=>{
 if(!value)return undefined;
 const round=(n:number)=>Number(decimals===1?agentNumber(n):formatDomainNumber(n,decimals));
 if(value.start===value.end&&(!value.points||value.points.every(p=>p.value===value.start)))return {value:round(value.start)};
 return {
  ...value,
  start:round(value.start),
  end:round(value.end),
  ...(value.points?{points:value.points.map(p=>({...p,value:round(p.value)}))}:{}),
 };
};
/** Ignore AST spelling, variable names, explicit-default flags and volume-only changes. */
export function audibleIdentity(event:NoteEvent,processing?:unknown){
 const graph=processing as {feedback?:Record<string,unknown>;outputBus?:unknown}|undefined;
 const feedback=graph?.feedback?JSON.parse(JSON.stringify(graph.feedback,(_k,v)=>typeof v==='number'?Number(formatDomainNumber(v,4)):v)):undefined;
 const identity={visualField:event.visualField,t:event.t,dur:event.dur,wave:event.wave,freq:ramp(event.freq),pan:ramp(event.pan,2),envelope:event.envelope,
  filter:ramp(event.filter),filterType:event.filterType,filterQ:event.filterQ,vowels:event.vowels,
  delay:ramp(event.delay,4),chop:event.chopRamp?ramp(event.chopRamp):event.chop,
  reverb:event.reverbRamp?ramp(event.reverbRamp):event.reverb,roomSize:event.roomSize,
  modulation:ramp(event.modulation),modulatorWave:event.modulation?event.modulatorWave??'s':undefined,index:event.modulation?ramp(event.index):undefined,
  subModulators:event.subModulators?.map(s=>({wave:s.wave,freq:ramp(s.freq),index:ramp(s.index)})),
  sample:event.sample,conv:event.conv,
  generatorMix:event.generatorMix,spatial:event.spatial,lyrics:event.lyrics,vocoderMix:ramp(event.vocoderMix),inputChannel:event.inputChannel,
  modal:event.modal?.modes.map(m=>({ratio:m.ratio,amp:m.amp,decay:m.decay})),
  waveOptions:event.waveOptions,freqRange:event.freqRange,freqEndRange:event.freqEndRange,freqRandomSweep:event.freqRandomSweep||undefined,
  durationRange:event.durationRange,durationChoices:event.durationChoices,panRandom:event.panRandom,restGates:event.restGates};
 const baseJson=JSON.parse(JSON.stringify(identity,(_key,value)=>typeof value==='number'?Number(agentNumber(value)):value));
 if(event.freeverb)baseJson.freeverb=event.freeverb;
 baseJson.delay=ramp(event.delay,4);
 if(feedback!==undefined)baseJson.feedback=feedback;
 if(graph?.outputBus!==undefined)baseJson.outputBus=graph.outputBus;
 return JSON.stringify(baseJson);
}
