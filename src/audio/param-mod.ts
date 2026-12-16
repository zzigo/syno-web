import {processSignal} from './signal-functions';
import {automate} from './automation';
import {rampValueAt,sliceRamp} from '../core/curves';
import {rng} from '../vendor/fold-generators.js';
import type {CompiledScore,ModLink,Ramp} from '../core/types';

/**
 * Audio-rate modulation of a control written before `:` (v3:s4i2, f5:n1:q4i2, p:t0.1, v:i1).
 * Every link is source → GainNode (depth) → AudioParam: Web Audio adds the signal to the
 * parameter's own automation, so the written value stays the centre and the depth is additive.
 */
export interface ModContext {
  ctx:BaseAudioContext;at:number;end:number;age:number;seed:number;eventId:number;cycle:number;
  nodes:AudioNode[];input:(channel:number)=>AudioNode|undefined;
  /** The shared tap of a named voice: its events' waveforms after the envelope, before volume. */
  voice:(name:string)=>AudioNode|undefined;
  /** Transport-owned living signal instance; readers share one stream. */
  living?:(name:string)=>AudioNode|undefined;
  /** A live controller, −1…1 around the written value; undefined where MIDI is not open. */
  midi?:(channel:number,field:string)=>AudioNode|undefined;
}
const TYPES={s:'sine',t:'triangle',a:'sawtooth',q:'square'} as const;
const MAX_HOLD_EDGES=20000;
const slice=(ramp:Ramp,age:number)=>age?sliceRamp(ramp,age):ramp;
const seedOf=(mc:ModContext,salt:number)=>((mc.seed>>>0)^Math.imul(mc.eventId+1,2654435761)^Math.imul(mc.cycle+1,40503)^Math.imul(salt+1,374761393))>>>0;

/** Edge times (relative to the voice start) of a pulse clock whose rate may sweep. */
export function holdEdges(rate:Ramp,duration:number,age=0):number[]{
  const edges:number[]=[];let t=0;
  while(t<age+duration&&edges.length<MAX_HOLD_EDGES){if(t>=age)edges.push(t-age);t+=1/Math.max(.1,rampValueAt(rate,t));}
  if(!edges.length||edges[0]>0)edges.unshift(0);
  return edges;
}
/** Held values for n1 (white: independent), n2 (pink: half memory), n3 (brown: bounded walk). */
export function heldValues(color:1|2|3,count:number,seed:number):number[]{
  const random=rng(seed),values:number[]=[];let state=0;
  for(let i=0;i<count;i++){const white=random()*2-1;state=color===1?white:color===2?.5*state+.5*white:Math.max(-1,Math.min(1,state+.35*white));values.push(state);}
  return values;
}
function noiseBuffer(ctx:BaseAudioContext,color:1|2|3,seconds:number,seed:number){
  const buffer=ctx.createBuffer(1,Math.max(128,Math.ceil(ctx.sampleRate*Math.min(2,seconds))),ctx.sampleRate),data=buffer.getChannelData(0),random=rng(seed);
  let last=0,pink=0;
  for(let i=0;i<data.length;i++){const white=random()*2-1;last=(last+.02*white)/1.02;pink=.98*pink+.12*white;data[i]=color===3?last*3.5:color===2?pink:white;}
  return buffer;
}
/** The unscaled signal of one link; undefined when an input channel is not open. */
export function signal(link:ModLink,mc:ModContext,salt:number):AudioNode|undefined{
  const {ctx,at,end,age}=mc;
  if(link.kind==='formula'){
    const inputs=link.inputs.map(input=>signal({...input,depth:{start:1,end:1,duration:0}},mc,salt));
    const node=processSignal(ctx,inputs,link.inputs,link.expression,at,end,age,seedOf(mc,salt));mc.nodes.push(node);return node;
  }
  if(link.kind==='input')return mc.input(link.channel);
  if(link.kind==='midi')return mc.midi?.(link.channel,link.field);
  if(link.kind==='living'){
    const tap=mc.living?.(link.name);if(!tap)return undefined;
    const delay=ctx.createDelay(.05);delay.delayTime.value=128/ctx.sampleRate;tap.connect(delay);mc.nodes.push(delay);return delay;
  }
  if(link.kind==='voice'){
    // One render quantum of delay: voices may modulate each other in a ring, and Web Audio
    // silences any cycle without a DelayNode. The 128 samples become part of the sound.
    const tap=mc.voice(link.name);if(!tap)return undefined;
    const delay=ctx.createDelay(.05);delay.delayTime.value=128/ctx.sampleRate;tap.connect(delay);mc.nodes.push(delay);return delay;
  }
  if(link.kind==='noise'){
    if(link.hold){
      const source=ctx.createConstantSource(),edges=holdEdges(link.hold,end-at,age),values=heldValues(link.color,edges.length,seedOf(mc,salt));
      source.offset.setValueAtTime(values[0],at);edges.forEach((t,i)=>source.offset.setValueAtTime(values[i],at+t));
      source.start(at);source.stop(end+.01);mc.nodes.push(source);return source;
    }
    const source=ctx.createBufferSource();source.buffer=noiseBuffer(ctx,link.color,end-at,seedOf(mc,salt));source.loop=true;
    source.start(at);source.stop(end+.01);mc.nodes.push(source);return source;
  }
  const osc=ctx.createOscillator();osc.type=TYPES[link.wave];const rate=slice(link.rate,age);automate(osc.frequency,rate,at);
  if(link.next){
    // A chained link is FM of this rate: deviation = index × the chained rate.
    const inner=signal(link.next,mc,salt+1);
    if(inner&&link.next.kind==='osc'){const g=ctx.createGain();automate(g.gain,slice(link.next.depth,age),at,link.next.rate.start);inner.connect(g).connect(osc.frequency);mc.nodes.push(g);}
  }
  osc.start(at);osc.stop(end+.01);mc.nodes.push(osc);return osc;
}
/** Connects a chain to `param`; `scale` turns control units into the parameter's units. */
export function connectParamMod(link:ModLink,mc:ModContext,param:AudioParam,scale:number,salt=0):boolean{
  const source=signal(link,mc,salt);if(!source)return false;
  const depth=mc.ctx.createGain();automate(depth.gain,slice(link.depth,mc.age),mc.at,scale);
  source.connect(depth).connect(param);mc.nodes.push(depth);return true;
}
/** Names of the voices that other voices read as modulation sources. */
export const voiceSources=(events:{paramMods?:{link:ModLink}[]}[])=>new Set(events.flatMap(e=>e.paramMods??[]).flatMap(m=>m.link.kind==='voice'?[m.link.name]:m.link.kind==='formula'?m.link.inputs.flatMap(i=>i.kind==='voice'?[i.name]:[]):[]));
/** MIDI channels read live by `:m1.b`-style sources, so the input opens without a note instrument. */
export const midiControlChannels=(links:ModLink[])=>[...new Set(links.filter((l):l is Extract<ModLink,{kind:'midi'}>=>l.kind==='midi').map(l=>l.channel))];
/** Include input references nested in an audio formula. */
export const linkUsesInput=(link:ModLink)=>link.kind==='input'||link.kind==='formula'&&link.inputs.some(i=>i.kind==='input');
export const eventUsesInput=(event:{inputChannel?:number;paramMods?:{link:ModLink}[]})=>!!event.inputChannel||!!event.paramMods?.some(m=>linkUsesInput(m.link));
/** All required input channels, including formulas and output-bus readers. */
export const scoreInputChannels=(score:CompiledScore,includePlot=false)=>{
  const livingInputs=score.livingSignals?.flatMap(s=>s.inputs)??[];
  const links=[...(includePlot?score.signalPlot?.traces.map(t=>t.link)??[]:[]),...score.events.flatMap(e=>e.paramMods?.map(m=>m.link)??[]),...score.outputBuses.flatMap(b=>b.effects.flatMap(e=>e.mod?[e.mod]:[]))];
  return [...new Set([...score.events.flatMap(e=>e.inputChannel?[e.inputChannel]:[]),...livingInputs.flatMap(i=>i.kind==='input'?[i.channel]:[]),...links.flatMap(link=>link.kind==='input'?[link.channel]:link.kind==='formula'?link.inputs.flatMap(i=>i.kind==='input'?[i.channel]:[]):[])])];
};
export const scoreUsesInput=(score:CompiledScore,includePlot=false)=>scoreInputChannels(score,includePlot).length>0;
