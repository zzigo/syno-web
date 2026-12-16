import {createFreeverb,ensureFreeverb,scoreHasFreeverb} from './freeverb';
import {createTimedComb,ensureTimedComb,scoreHasTimedComb} from './timed-comb';
import {delayTail} from './effects';
import {createPulse,ensurePulseWorklet} from './pulse';
import {createCrackle,crackleStart,ensureCrackleWorklet} from './crackle';
import {nativeFilterQ} from './filter-q';
import {observeSignals,type SignalPlotData} from './signal-plot';
import {ensureSignalWorklet,processSignal,scoreHasSignalFormulas} from './signal-functions';
import {insertOutputGuard} from './output-guard';
import {cloudSource,ensureCloudWorklet} from './cloud';
import {createSpectral,ensureSpectralWorklet} from './spectral';
import {createResonator,ensureCombWorklet,resonatorForCycle,resonatorTail} from './resonator';
import {lineage} from '../core/wavesets';
import {connectParamMod,scoreUsesInput,scoreInputChannels,voiceSources,type ModContext} from './param-mod';
import {hasHydraDirector} from '../core/hydra-scenes';
import {ensureNativeVisualAudio,nativeVisualAudio} from './native-visual';
import {camKey,isEntitySource,type CamMod} from '../core/cam-signals';
import {entitySignalAt} from '../packages/world/camera-signals';
import {performedWorld} from '../packages/world/motion';
/** Cents per unit of the 0–9 lowpass scale (40 Hz … 18 kHz, logarithmic). */
const CENTS_PER_F=1200*Math.log2(18000/40)/9;
import {lyricKey,lyricSpec,prosodyShape} from '../core/voices';
import {emptyMidiState,mapMidiTemplate,type MidiState} from '../core/midi-fields';
import {speechEnvelope} from './speech-envelope';
import {pitchedBuffer,prosodyChain} from './lyric-prosody';
import {preloadScoreSamples,loadSampleBuffer,getCachedSampleBuffer,getPitchedSample} from './sample-loader';
import {probabilisticSilence} from '../core/silence';
import {createSpatialPanner,connectStereoMonitor} from './spatial';
import {sectionScore} from '../core/sections';
import {LyricSpeech} from './lyric-speech';
import {lyricVocoder,lyricCarrier,vocoderBlend} from './lyric-vocoder';
import {generatorWaves} from './generator-morph';
import {chopClock} from './chop-clock';
import {adsrPoints,isWindow,windowCurve,windowValue} from '../core/envelope';
import {compile} from '../core/parser';
import {midiSampleBankCandidates,resolveMidiSampleBank} from '../core/internal-samples';
import {durationForCycle,panForCycle,frequencyRampForCycle,timbreForCycle} from '../core/timbre';
import {createEcho} from './delay';
import {createOutputBus} from './output-bus';
import {createWorldEmitter} from '../packages/world/audio';
import {spawnListener,type WorldListener} from '../packages/world/listening';
import {sliceRamp,rampPeak,rampValueAt} from '../core/curves';
import {automateMapped,updateAutomation,automate,withAutomationSmoothing} from './automation';
import {createFeedbackCircuit} from './feedback';
import {createPhaseOsc,ensurePhaseWorklet,phaseWorkletReady} from './phase-osc';
import {createFreqShift,ensureFreqShiftWorklet,freqShiftReady} from './freq-shift';
import {filterHz,filterFreq,VOWEL_FORMANTS,chopPeriod,chopCurve,chopPartnerLevel,echoTail,reverbSeconds,reverbTail,reverbMix} from './effects';
import {stretchAudioSlice,stretchSampleBuffer} from './time-stretch';
import {resolveScrubSteps} from '../core/scrub-random';
import { rng } from '../vendor/fold-generators.js';
import type { CompiledScore, FeedbackCircuit, FmOperator, NoteEvent, OutputBus, Ramp } from '../core/types';
import {pulsePmFromTweet} from '../core/pulse-pm';


function fmSignature(list:FmOperator[]|undefined):string{return JSON.stringify(list?.map(op=>[op.wave,fmSignature(op.modulators)])??null);}
function fmOperatorAt(list:FmOperator[]|undefined,path:number[]):FmOperator|undefined{
  let node=list?.[path[0]];for(let i=1;i<path.length&&node;i++)node=node.modulators?.[path[i]];
  return node;
}
function sliceFm(list:FmOperator[]|undefined,age:number):FmOperator[]|undefined{
  return list?.map(op=>({wave:op.wave,freq:sliceRamp(op.freq,age),index:sliceRamp(op.index,age),...(op.modulators?{modulators:sliceFm(op.modulators,age)}:{})}));
}
function skewDelta(ramp:Ramp):Ramp{
  const shift=(value:number)=>value-1;
  return {...ramp,start:shift(ramp.start),end:shift(ramp.end),...(ramp.points?{points:ramp.points.map(point=>({...point,value:shift(point.value)}))}:{})};
}
// A negative scrub speed plays the file backwards. Web Audio has no negative
// playbackRate, so we play a reversed copy of the buffer (cached per source).
const reversedCache=new WeakMap<AudioBuffer,AudioBuffer>();
// y · a glottal-flow periodic wave (1/n^1.6 harmonics): the source a vocal tract shapes.
const vocalWaves=new WeakMap<BaseAudioContext,PeriodicWave>();
function vocalWave(ctx:BaseAudioContext){
 let wave=vocalWaves.get(ctx);
 if(!wave){const harmonics=32,real=new Float32Array(harmonics+1),imag=new Float32Array(harmonics+1);
  for(let n=1;n<=harmonics;n++)imag[n]=1/Math.pow(n,1.6);
  wave=ctx.createPeriodicWave(real,imag);vocalWaves.set(ctx,wave);}
 return wave;
}
function tableSource(ctx:BaseAudioContext,spec:import('../core/table-domain').TableSpec,at:number,end:number,nodes:AudioNode[],ramp:(param:AudioParam,value:{start:number;end:number;duration:number;exponential?:boolean},at:number,scale?:number)=>void):AudioNode{
  type Range = {start:number;end:number;direction:'>' | '<' | '^'};
  type Signal = {base:number;lfos:{wave:'s'|'t'|'a'|'q';frequency:number;amplitude:number}[]};
  type Sweep = number | Range | Signal;
  const duration=Math.max(.001,end-at);
  const isSignal=(value:Sweep):value is Signal=>typeof value==='object'&&'lfos' in value;
  const isRange=(value:Sweep):value is Range=>typeof value==='object'&&'start' in value;
  const setting=(value:Range)=>{const reverse=value.direction==='<';return {start:reverse?value.end:value.start,end:reverse?value.start:value.end,duration,exponential:value.direction==='^'};};
  const apply=(param:AudioParam,value:Sweep)=>{
    if(typeof value==='number'){param.value=value;return;}
    if(isSignal(value)){
      param.value=value.base;
      for(const lfo of value.lfos){
        const osc=ctx.createOscillator();osc.type=({s:'sine',t:'triangle',a:'sawtooth',q:'square'} as const)[lfo.wave];osc.frequency.setValueAtTime(lfo.frequency,at);
        const gain=ctx.createGain();gain.gain.value=lfo.amplitude;osc.connect(gain).connect(param);osc.start(at);osc.stop(end);nodes.push(osc,gain);
      }
      return;
    }
    param.value=value.start;ramp(param,setting(value),at,1);
  };
  type HarmonicRange = {start:number;end:number;direction:'>' | '<' | '^'};
  const harmonicRange=(value:number|HarmonicRange): value is HarmonicRange=>typeof value==='object';
  const makeOsc=(harmonics:number[])=>{
    const osc=ctx.createOscillator();
    const real=new Float32Array(harmonics.length+1),imag=new Float32Array(harmonics.length+1);
    harmonics.forEach((amp,index)=>{imag[index+1]=amp;});
    osc.setPeriodicWave(ctx.createPeriodicWave(real,imag));
    apply(osc.frequency,spec.frequency as Sweep);
    osc.start(at);osc.stop(end);nodes.push(osc);
    return osc;
  };
  const morph=spec.harmonics.some(harmonicRange);
  let output:AudioNode;
  if(morph){
    const start=spec.harmonics.map(h=>harmonicRange(h)?(h.direction==='<'?h.end:h.start):h);
    const finish=spec.harmonics.map(h=>harmonicRange(h)?(h.direction==='<'?h.start:h.end):h);
    const a=makeOsc(start),b=makeOsc(finish);
    const ga=ctx.createGain(),gb=ctx.createGain(),sum=ctx.createGain();
    ga.gain.setValueAtTime(1,at);gb.gain.setValueAtTime(0,at);
    ga.gain.linearRampToValueAtTime(0,at+duration);gb.gain.linearRampToValueAtTime(1,at+duration);
    a.connect(ga).connect(sum);b.connect(gb).connect(sum);nodes.push(ga,gb,sum);output=sum;
  }else output=makeOsc(spec.harmonics as number[]);
  if(spec.shifter&&freqShiftReady(ctx)){
    const shifter=spec.shifter as Sweep;
    const initial=typeof shifter==='number'?shifter:isSignal(shifter)?shifter.base:shifter.start;
    const shifted=createFreqShift(ctx,initial,at,end);
    apply(shifted.shift,shifter);
    output.connect(shifted.node);output=shifted.node;nodes.push(shifted.node);
  }
  const gain=ctx.createGain();apply(gain.gain,spec.scale as Sweep);
  output.connect(gain);nodes.push(gain);
  return gain;
}
function reversedBuffer(ctx:BaseAudioContext,buffer:AudioBuffer):AudioBuffer{
  const cached=reversedCache.get(buffer);if(cached)return cached;
  const rev=ctx.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);
  for(let ch=0;ch<buffer.numberOfChannels;ch++){const src=buffer.getChannelData(ch),dst=rev.getChannelData(ch),n=src.length;for(let i=0;i<n;i++)dst[i]=src[n-1-i];}
  reversedCache.set(buffer,rev);return rev;
}

// Distortion curves: index 0 soft (SuperCollider's x/(1+|x|)), 1 tanh, 2 clip,
// 3 wavefold, 4 wrap. Drive is applied before the shaper, so the curve is
// normalised to ±1.
const DISTORTION_CURVES = [0, 1, 2, 3, 4].map(index => {
  const size = 2049, curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    let y: number;
    if (index === 0) y = (2 * x) / (1 + Math.abs(x));
    else if (index === 1) y = Math.tanh(x * 2) / Math.tanh(2);
    else if (index === 2) y = Math.max(-0.9, Math.min(0.9, x * 1.8)) / 0.9;
    else if (index === 3) { const folded = 2 * Math.abs(2 * (x / 2 - Math.floor(x / 2 + 0.5))) - 1; y = folded; }
    else y = x - 2 * Math.round(x / 2);
    curve[i] = Math.max(-1, Math.min(1, y));
  }
  return curve;
});
// Extended x: curves 5 amp (asymmetric two-stage triode-like), 6 fuzz (asymmetric hard
// clip), 7 octave (full-wave rectifier). A bias 0–9 shifts the operating point,
// y = f(x + b) − f(b), adding even harmonics; tables are cached per curve and bias.
const shapedCurves = new Map<string, Float32Array<ArrayBuffer>>();
function shape(index: number, x: number): number {
  if (index === 0) return (2 * x) / (1 + Math.abs(x));
  if (index === 1) return Math.tanh(x * 2) / Math.tanh(2);
  if (index === 2) return Math.max(-0.9, Math.min(0.9, x * 1.8)) / 0.9;
  if (index === 3) return 2 * Math.abs(2 * (x / 2 - Math.floor(x / 2 + 0.5))) - 1;
  if (index === 4) return x - 2 * Math.round(x / 2);
  if (index === 5) return x >= 0 ? Math.tanh(2.6 * x) : 0.82 * Math.tanh(1.7 * x);
  if (index === 6) return Math.max(-0.55, Math.min(1, 3.2 * x));
  return Math.tanh(3 * Math.abs(x)) * 2 - 1;
}
function distortionCurve(index: number, bias = 0): Float32Array<ArrayBuffer> {
  const key = index + ':' + bias;
  const cached = shapedCurves.get(key); if (cached) return cached;
  const b = (bias / 9) * 0.45, size = 4097, curve = new Float32Array(size);
  let peak = 0;
  for (let i = 0; i < size; i++) { const x = (i / (size - 1)) * 2 - 1; curve[i] = shape(index, x + b) - (index === 7 ? 0 : shape(index, b)); peak = Math.max(peak, Math.abs(curve[i])); }
  for (let i = 0; i < size; i++) curve[i] = Math.max(-1, Math.min(1, curve[i] / (peak || 1)));
  shapedCurves.set(key, curve); return curve;
}
const distortionRamp = (ramp: Ramp, map: (value: number) => number): Ramp => ({
  ...ramp,
  start: map(ramp.start),
  end: map(ramp.end),
  ...(ramp.points ? { points: ramp.points.map(point => ({ ...point, value: map(point.value) })) } : {}),
});

// The z oscillator is an AudioWorklet; the module is fetched once per context.
const SC_TWEET_WORKLET = new URL('./sc-tweet.worklet.js', import.meta.url);
type LivingSpec=import('../core/types').LivingSignal;
/** A living signal that is a bare number is a control: a settable constant, like a SynthDef argument. */
export const isControl=(s:LivingSpec):s is LivingSpec&{expression:{kind:'number';value:number}}=>s.expression.kind==='number'&&!s.inputs.length;
const maskControls=(list:LivingSpec[]|undefined)=>(list??[]).map(s=>isControl(s)?{...s,expression:{kind:'number',value:0}}:s);
const workletContexts = new WeakSet<BaseAudioContext>();
async function ensureTwitterWorklet(context: BaseAudioContext): Promise<boolean> {
  if (workletContexts.has(context)) return true;
  const audioWorklet = (context as AudioContext).audioWorklet;
  if (!audioWorklet?.addModule) return false;
  try { await audioWorklet.addModule(SC_TWEET_WORKLET); workletContexts.add(context); return true; } catch { return false; }
}

export class AudioEngine {
  private speech=new LyricSpeech();private lyricBuffers=new Map<string,AudioBuffer>();private stretchedLyricCache=new Map<string,AudioBuffer>();private stretchedSampleCache=new WeakMap<AudioBuffer,Map<string,AudioBuffer>>();
  onVoiceStatus?:(message:string)=>void;
  /** Count of running preparations (voices, samples, stretches, renders); the busy wheel by Play reads it. */
  busy=0;onBusy?:(count:number)=>void;
  async track<T>(work:Promise<T>):Promise<T>{this.busy++;this.onBusy?.(this.busy);try{return await work;}finally{this.busy--;this.onBusy?.(this.busy);}}
  // ---------------------------------------------------------------- camera signals (cam-signals.ts)
  private camNodes=new Map<string,ConstantSourceNode>();private camValues=new Map<string,number>();
  /** Live values 0…1 from WORLD, once per frame; smoothed into shared control sources. */
  setCamSignals(values:Record<string,number>){
    for(const [key,value] of Object.entries(values)){this.camValues.set(key,value);const node=this.camNodes.get(key);if(node&&this.context)node.offset.setTargetAtTime(value,this.context.currentTime,.03);}
  }
  /** A struck body in a performed world (kick[cam]): its foley, written in syNo for this impact, on the body. */
  liveFoley(prop:number,text:string){
    const score=this.score,world=score?.world,ctx=this.context;if(!this.running||!score||!world||!ctx||!text)return;
    let piece:CompiledScore;try{piece=compile(text,score.seed);}catch{return;}if(piece.diagnostics.length||!piece.events.length)return;
    if(this.voices.size>=200)return;
    const at=ctx.currentTime+.01,end=at+Math.max(...piece.events.map(e=>e.t+e.dur))+2.5,destination=this.graph??this.master;if(!destination)return;
    const emitter=createWorldEmitter(ctx,world,prop,this.worldListener??spawnListener(world),destination,score.speakers,{seed:score.seed,time:this.time});this.worldEmitters.add(emitter);
    for(const e of piece.events)this.schedule({...e,id:9e6+this.liveFoleyId++},at+e.t,emitter.input);
    setTimeout(()=>{emitter.dispose();this.worldEmitters.delete(emitter);},(end-ctx.currentTime)*1000);
  }
  private liveFoleyId=0;
  /** Keys the playing score reads, so WORLD computes only those. */
  camKeysNeeded(){
    const score=this.score;if(!score)return [] as string[];const keys=new Set<string>(),performed=!!score.world&&performedWorld(score.world),live=(m:CamMod)=>performed||!isEntitySource(m.source);
    for(const e of score.events)for(const m of e.camMods??[])if(live(m))keys.add(camKey(m,this.worldPropOfBus(e.outputBus)));
    for(const c of score.feedback)for(const m of c.camMods??[])if(live(m))keys.add(camKey(m,this.worldPropOfBus(c.outputBus)));
    return [...keys];
  }
  private worldPropOfBus(id:number|undefined){const score=this.score;let guard=16;while(score&&id!==undefined&&guard--){const bus=score.outputBuses[id];if(!bus)return undefined;if(bus.worldProp!==undefined)return bus.worldProp;id=bus.parent;}return undefined;}
  private camSource(ctx:BaseAudioContext,key:string):AudioNode{
    if(ctx!==this.context){const c=ctx.createConstantSource();c.offset.value=this.camValues.get(key)??0;c.start();return c;} // offline: the value at render time
    let node=this.camNodes.get(key);if(!node){node=ctx.createConstantSource();node.offset.value=this.camValues.get(key)??0;node.start();this.camNodes.set(key,node);}
    return node;
  }
  /** param += offset + signal·scale, for one voice or circuit (nodes are disposed with it). */
  private camDrive(ctx:BaseAudioContext,mod:CamMod,prop:number|undefined,param:AudioParam,scale:number,offset:number,at:number,end:number,nodes:AudioNode[],scoreT=0){
    const g=ctx.createGain();g.gain.value=scale;nodes.push(g);
    if(isEntitySource(mod.source)&&!(this.score?.world&&performedWorld(this.score.world))){
      // @name.signal is written in the score (move[], path[]): computed here, the same live and offline.
      const world=this.score?.world,dur=Math.max(.02,end-at),count=Math.max(2,Math.min(16000,Math.ceil(dur*60))),curve=new Float32Array(count);
      if(world)for(let i=0;i<count;i++)curve[i]=entitySignalAt(world,mod.source,mod.signal,scoreT+dur*i/(count-1),this.score?.seed);
      const c=ctx.createConstantSource();c.offset.value=curve[0];c.offset.setValueCurveAtTime(curve,Math.max(at,ctx.currentTime),dur);c.connect(g).connect(param);c.start(at);c.stop(end+.05);nodes.push(c);
    }else this.camSource(ctx,camKey(mod,prop)).connect(g).connect(param);
    if(offset){const c=ctx.createConstantSource();c.offset.value=offset;c.connect(param);c.start(at);c.stop(end+.05);nodes.push(c);}
  }
  private circuitCam(ctx:BaseAudioContext,circuit:FeedbackCircuit,instance:ReturnType<typeof createFeedbackCircuit>,at:number){
    if(!circuit.camMods?.length)return;const end=at+circuit.dur,prop=this.worldPropOfBus(circuit.outputBus),extra:AudioNode[]=[];
    for(const mod of circuit.camMods){
      if(mod.target==='g')for(const p of instance.params.gain)this.camDrive(ctx,mod,prop,p,mod.hi-mod.lo,mod.lo-circuit.gain.start,at,end,extra,circuit.t);
      if(mod.target==='d')for(const p of instance.params.delay)this.camDrive(ctx,mod,prop,p,mod.hi-mod.lo,mod.lo-circuit.delay.start,at,end,extra,circuit.t);
      if(mod.target==='f')for(const p of instance.params.filter)this.camDrive(ctx,mod,prop,p,(mod.hi-mod.lo)*CENTS_PER_F,(mod.lo-(circuit.band?6.6:circuit.filter.start))*CENTS_PER_F,at,end,extra,circuit.t);
      if(mod.target==='v')this.camDrive(ctx,mod,prop,instance.params.volume,(mod.hi-mod.lo)*.16/9,(mod.lo-circuit.volume.start)*.16/9,at,end,extra,circuit.t);
    }
    instance.adopt(...extra);
  }
  private lyricEnvelopes=new Map<string,Float32Array>();private speakingCache=new WeakMap<CompiledScore,Map<number,{t:number;dur:number;from:number;to:number;key:string}[]>>();
  /** 0–1: how loud a WORLD entity's own speech is at this cycle time (from the rendered phrase's
      envelope), so bodies and faces move with the voice they actually have. */
  speechLevel(prop:number,time:number){
    const score=this.score;if(!score||!this.running)return 0;
    let byProp=this.speakingCache.get(score);
    if(!byProp){byProp=new Map();const owner=(id:number|undefined)=>{let guard=16;while(id!==undefined&&guard--){const bus=score.outputBuses[id];if(!bus)return undefined;if(bus.worldProp!==undefined)return bus.worldProp;id=bus.parent;}return undefined;};
      for(const e of score.events){if(!e.lyrics)continue;const p=owner(e.outputBus);if(p===undefined)continue;const list=byProp.get(p)??[];list.push({t:e.t,dur:e.dur,from:e.lyrics.from??0,to:e.lyrics.to??1,key:lyricKey(e.lyrics)});byProp.set(p,list);}
      this.speakingCache.set(score,byProp);}
    let level=0;for(const e of byProp.get(prop)??[]){if(time<e.t||time>=e.t+e.dur)continue;const env=this.lyricEnvelopes.get(e.key);if(!env)continue;
      const u=e.from+(e.to-e.from)*((time-e.t)/e.dur);level=Math.max(level,env[Math.min(env.length-1,Math.max(0,Math.floor(u*env.length)))]);}
    return level;
  }
  private lyricsReady(score:CompiledScore){return score.events.every(e=>!e.lyrics||this.lyricBuffers.has(lyricKey(e.lyrics)));}
  private lyricJobs=new Map<string,Promise<void>>();
  /** Render the score's phrases, earliest first; with until, only those that begin before it. */
  private async prepareLyrics(score:CompiledScore,until=Infinity){
    const first=new Map<string,{lyrics:NonNullable<NoteEvent['lyrics']>;t:number}>();
    for(const e of score.events)if(e.lyrics){const key=lyricKey(e.lyrics),seen=first.get(key);if(!seen||e.t<seen.t)first.set(key,{lyrics:e.lyrics,t:e.t});}
    const phrases=[...first.entries()].sort((a,b)=>a[1].t-b[1].t),total=phrases.length;
    for(const [index,[key,{lyrics,t}]] of phrases.entries()){
      if(t>=until)break;if(this.lyricBuffers.has(key))continue;
      let job=this.lyricJobs.get(key);
      if(!job){
        this.onVoiceStatus?.(`Voice ${index+1}/${total} · preparing`);
        job=(async()=>{
          const audio=await this.speech.synthesize(lyrics.text,message=>this.onVoiceStatus?.(`Voice ${index+1}/${total} · ${message.replace(/^Voice · /,'')}`),lyricSpec(lyrics));
          const buffer=this.context!.createBuffer(1,audio.samples.length,audio.sampleRate);buffer.getChannelData(0).set(audio.samples);
          if(this.lyricBuffers.size>=64)this.lyricBuffers.delete(this.lyricBuffers.keys().next().value!);this.lyricBuffers.set(key,buffer);
          this.lyricEnvelopes.set(key,speechEnvelope(audio.samples,audio.sampleRate));if(this.lyricEnvelopes.size>128)this.lyricEnvelopes.delete(this.lyricEnvelopes.keys().next().value!);
        })().finally(()=>this.lyricJobs.delete(key));
        this.lyricJobs.set(key,job);
      }
      await job;
    }
  }
  /** Live start: the phrases of the first seconds first, the rest while the score already plays
   *  (a phrase that is not ready when its turn comes is skipped this time round). */
  private prepareLyricsLive(score:CompiledScore){
    if(!score.events.some(e=>e.lyrics))return Promise.resolve();
    const background=()=>void this.track(this.prepareLyrics(score)).then(()=>{if(this.running)this.onVoiceStatus?.('Voices ready');}).catch(error=>{this.lastError=error instanceof Error?error.message:'Voice preparation failed.';});
    return this.prepareLyrics(score,3).then(background);
  }

  context?: AudioContext;private inputStream?:MediaStream;private inputNodes:AudioNode[]=[];private inputChannels:GainNode[]=[];
  private master?: GainNode;private graph?:GainNode;private spatialNodes:AudioNode[]=[];private offline=false;
  lastEditMode:'loop'|'write'='loop';
  get pendingUpdate(){return !!this.queuedScore||this.editCommits.length>0;}
  private liveScore(score:CompiledScore){if(!score.playbackRange&&this.score?.playbackRange&&this.score.playbackRange.index>=0){try{score=sectionScore(score,this.score.playbackRange.index);}catch{score={...score,playbackRange:{index:-1,from:0,to:score.duration}};}}return score.events.length||score.visual?.length||hasHydraDirector(score)?score:{...score,duration:Math.max(score.duration,this.score?.period??this.score?.duration??1,.001)};}
  queueUpdate(score:CompiledScore){if(JSON.stringify([this.score?.speakers,this.score?.room])!==JSON.stringify([score.speakers,score.room])){this.lastError='Press Play to apply a changed speaker layout.';return false;}if(!this.running||score.diagnostics.length)return false;if(!this.lyricsReady(score)){this.lastError='Press Play to prepare changed lyrics.';return false;}this.cancelGuardedMutation('superseded');this.queuedScore=this.liveScore(score);return true;}
  private guardedMutation?:{score:CompiledScore;guard:(time:number,cycle:number,score:CompiledScore)=>string|undefined;settle:(ok:boolean,time:number,reason:string)=>void};
  private cancelGuardedMutation(reason:string){const pending=this.guardedMutation;this.guardedMutation=undefined;pending?.settle(false,this.time,reason);}
  /** Admission is evaluated on the transport boundary, before score adoption. */
  queueGuardedMutation(score:CompiledScore,guard:(time:number,cycle:number,score:CompiledScore)=>string|undefined,settle:(ok:boolean,time:number,reason:string)=>void){
    if(!this.loop||this.pendingUpdate||!this.queueUpdate(score))return false;
    this.guardedMutation={score:this.queuedScore!,guard,settle};return true;
  }
  cancelQueuedUpdate(){this.cancelGuardedMutation('cancelled');this.queuedScore=undefined;}
  private analyser?: AnalyserNode;private compressor?:DynamicsCompressorNode;private guard?:AudioWorkletNode;private voiceTaps=new Map<string,{context:BaseAudioContext;node:GainNode}>();private livingTaps=new Map<string,{context:BaseAudioContext;node:AudioNode;nodes:AudioNode[];at:number;end:number;control?:ConstantSourceNode;value?:number}>();private retiredLivingTaps:{nodes:AudioNode[];end:number}[]=[];private tappedVoices=new Set<string>();private tapsFor?:CompiledScore;private offlineLimiter?:DynamicsCompressorNode;repairedSamples=0;
  private stereoAnalysers?:[AnalyserNode,AnalyserNode];private spatialAnalysers:AnalyserNode[]=[];
  private channelMeterBuf=new Float32Array(256);
  private monitorPaths?:{neutral:GainNode;colour?:GainNode};monitorColour=false;
  /** !mon: crossfade between the neutral output and the coloured monitor path. */
  setMonitor(on:boolean){this.monitorColour=on;const paths=this.monitorPaths,ctx=this.context;if(!paths||!ctx)return;const now=ctx.currentTime,colour=on&&!!paths.colour;
    for(const [gain,value] of [[paths.neutral,colour?0:1],[paths.colour,colour?1:0]] as [GainNode|undefined,number][]){if(!gain)continue;gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(value,now,.03);}}
  private applyMonitor(score:CompiledScore){this.setMonitor(!!score.monitor);}
  /** Visual sync: onsets as scheduled (≈120 ms ahead), with written intensity, release and identity. */
  onsetLog:{at:number;id:number;name?:string;vel:number;tau:number;freq:number;wave:string}[]=[];
  /** Context seconds between scheduling a sample and hearing it. */
  get outputDelay(){const c=this.context;if(!c||this.offline||this.score&&!this.score.events.length&&!this.score.world&&(!!this.score.visual?.length||hasHydraDirector(this.score)))return 0;try{const ts=c.getOutputTimestamp?.();if(ts&&ts.contextTime!==undefined&&ts.performanceTime){const heard=ts.contextTime+(performance.now()-ts.performanceTime)/1000;return Math.max(0,Math.min(.5,c.currentTime-heard));}}catch{}return Math.max(0,Math.min(.5,(c.outputLatency||0)+(c.baseLatency||0)));}
  /** Context time that is reaching the speakers now. */
  get audibleContextTime(){return (this.context?.currentTime??0)-this.outputDelay;}
  get audibleTime(){return this.running?Math.max(0,this.audibleContextTime-this.startedAt):0;}
  get audibleCycleTime(){if(!this.running)return 0;if(!this.score?.events.length&&this.score&&!hasHydraDirector(this.score)&&this.score.world?.props.some(p=>p.kind==='sims'))return this.audibleTime;const now=this.audibleContextTime,window=this.windowAt(now)??this.windows[0];return window?Math.max(0,Math.min(now-window.at,window.score.period??window.score.duration)):0;}
  /** Written onsets ahead of a context time, across the current and next loop window (rest probabilities ignored). */
  upcomingOnsets(now:number,horizon=1){const out:{at:number;name?:string}[]=[];if(!this.running)return out;const current=this.windowAt(now)??this.windows[0];if(!current)return out;
    const windows=this.windows.filter(w=>w.at+(w.score.period??w.score.duration)>now-1e-9);if(this.loop&&!this.windows.some(w=>w.at>current.at))windows.push({at:current.at+(current.score.period??current.score.duration),cycle:current.cycle+1,score:current.score});
    for(const w of windows)for(const e of w.score.events){const at=w.at+e.t;if(at>now&&at<=now+horizon)out.push({at,name:e.voiceName});}return out;}
  private spectrumBytes=new Uint8Array(128);
  /** Measured spectrum, log-spaced bands 0–1. */
  spectrum(bands=8){const result=new Array<number>(bands).fill(0);if(!this.analyser||!this.running)return result;const data=this.spectrumBytes.length===this.analyser.frequencyBinCount?this.spectrumBytes:(this.spectrumBytes=new Uint8Array(this.analyser.frequencyBinCount));this.analyser.getByteFrequencyData(data);
    for(let band=0;band<bands;band++){const lo=Math.floor(2**(band/bands*Math.log2(data.length))),hi=Math.max(lo+1,Math.floor(2**((band+1)/bands*Math.log2(data.length))));let sum=0;for(let i=lo;i<hi&&i<data.length;i++)sum+=data[i];result[band]=sum/(hi-lo)/255;}return result;}
  private sharedReverbs=new Map<AudioNode,Map<string,{input:GainNode;nodes:AudioNode[];end:number}>>();
  lateEvents=0;lastError='';private meterAt=-1;private meterPeak=0;private badSamples=0;private meterData=new Float32Array(256);
  private timer?: ReturnType<typeof setInterval>;
  private voices = new Set<{ source: AudioScheduledSourceNode; gain: GainNode; nodes: AudioNode[];event:NoteEvent;at:number;instance:number;age:number;cycle:number;gateAt:(now:number)=>number;update:(next:NoteEvent,now:number,age:number)=>void }>();
  private tails=new Set<AudioNode[]>();
  private circuitInstances=new Map<string,ReturnType<typeof createFeedbackCircuit>>();
  private outputInstances=new Map<string,ReturnType<typeof createOutputBus>>();
  private worldListener?:WorldListener;
  private worldEmitters=new Set<ReturnType<typeof createWorldEmitter>>();
  /** The live listener is local UI state. The compiled score and musical clock stay unchanged. */
  setWorldListener(listener:WorldListener){
    const world=this.score?.world;if(!world)return;
    this.worldListener={...listener,position:[...listener.position]};
    for(const emitter of this.worldEmitters)emitter.update(world,this.worldListener,false,this.time,this.score?.seed);
  }
  private refreshWorldEmitters(){
    const world=this.score?.world;if(!world)return;
    const listener=this.worldListener??spawnListener(world);for(const emitter of this.worldEmitters)emitter.update(world,listener,false,this.time,this.score?.seed);
  }
  private worldBus(id:number|undefined){
    let limit=32;while(id!==undefined&&limit-->0){const bus=this.score?.outputBuses[id];if(!bus)return false;if(bus.worldProp!==undefined)return true;id=bus.parent;}return false;
  }
  private createBus(bus:OutputBus,at:number,destination:AudioNode):ReturnType<typeof createOutputBus>{
    const score=this.score!,world=score.world,ctx=this.context!;
    const emitter=world&&bus.worldProp!==undefined?createWorldEmitter(ctx,world,bus.worldProp,this.worldListener??spawnListener(world),destination,score.speakers,{part:bus.worldPart,seed:score.seed,time:Math.max(0,at-(this.offline?0:this.startedAt))}):undefined;
    if(emitter){this.worldEmitters.add(emitter);if(this.offline)emitter.automate(at,at+bus.dur+bus.tail);}
    const modulate=(effect:import('../core/types').BusEffect,param:AudioParam,scale:number,nodes:AudioNode[])=>{connectParamMod(effect.mod!,{ctx,at,end:at+bus.dur+bus.tail,age:0,seed:score.seed,eventId:10007+bus.id,cycle:this.cycle,nodes,input:channel=>this.inputChannels[channel-1],voice:name=>this.voiceTap(name),living:name=>this.livingTap(name),midi:(channel,field)=>this.midiSignal(channel,field)},param,scale);};
    bus={...bus,effects:bus.effects.map(e=>e.resonator?{...e,resonator:resonatorForCycle(e.resonator,score.seed,100003+bus.id,this.cycle)}:e)};
    const output=createOutputBus(ctx,bus,at,emitter?.input??destination,(amount,roomSize)=>this.impulse(score.seed,amount,roomSize),this.worldBus(bus.id)?undefined:score.speakers,score.room,modulate);
    if(!emitter)return output;
    return {input:output.input,get end(){return output.end;},gateAt:output.gateAt,update:output.update,dispose:()=>{output.dispose();emitter.dispose();this.worldEmitters.delete(emitter);}};
  }

  private tasks:({t:number;bus:CompiledScore['outputBuses'][number]}|{t:number;event:NoteEvent}|{t:number;circuit:CompiledScore['feedback'][number]})[]=[];
  private serial=0;
  private randomSource?:string;private cycleAt=0;private sourceOffset=0;
  private windows:{at:number;cycle:number;score:CompiledScore}[]=[];
  failure='';
  hotEditSeconds=1;queuedScore?:CompiledScore;editRevision=0;private editCommits:number[]=[];
  private windowAt(now:number){for(let i=this.windows.length-1;i>=0;i--)if(this.windows[i].at<=now)return this.windows[i];return undefined;}
  private compileCycle(cycle:number){const score=compile(this.randomSource!,this.score!.seed,cycle,Math.max(0,(this.windows.find(w=>w.cycle===cycle)?.at??this.cycleAt)-this.startedAt));if(this.sourceOffset)score.events=score.events.map(e=>({...e,from:e.from+this.sourceOffset,to:e.to+this.sourceOffset,traces:e.traces.map(r=>({from:r.from+this.sourceOffset,to:r.to+this.sourceOffset}))}));return this.score?.playbackRange&&this.score.playbackRange.index>=0?sectionScore(score,this.score.playbackRange.index):score;}
  refreshSourceRanges(next:CompiledScore){
    next=this.liveScore(next);
    const plotChanged=JSON.stringify(this.score?.signalPlot)!==JSON.stringify(next.signalPlot);
    if(!this.randomSource||!next.randomTimeSource){const previous=this.score;this.score=next;for(const window of this.windows)if(window.score===previous)window.score=next;this.refreshWorldEmitters();if(plotChanged)this.refreshPlotObservers(next);return;}
    this.randomSource=next.randomTimeSource;
    const raw=compile(this.randomSource,next.seed);this.sourceOffset=next.events[0].from-(raw.events.find(e=>e.id===next.events[0].id)?.from??0);
    const plans=new Map<number,CompiledScore>();const plan=(cycle:number)=>{if(!plans.has(cycle))plans.set(cycle,this.compileCycle(cycle));return plans.get(cycle)!;};
    for(const window of this.windows)window.score=plan(window.cycle);
    this.score=plan(this.cycle);this.setTasks(this.score);this.refreshWorldEmitters();if(plotChanged)this.refreshPlotObservers(this.score);
    for(const voice of this.voices){const e=plan(voice.cycle).events.find(e=>e.id===voice.event.id);if(e)voice.event={...voice.event,from:e.from,to:e.to,traces:e.traces,node:e.node,soundRange:e.soundRange};}
  }
  get currentScore(){if(!this.randomSource&&this.windows.length<=1)return this.score;const now=this.context?.currentTime??0;return this.windowAt(now)?.score??this.windows[0]?.score??this.score;}
  private setTasks(score:CompiledScore){this.tasks=[...score.outputBuses.map(bus=>({t:bus.t,bus})),...score.events.map(event=>({t:event.t,event})),...score.feedback.map(circuit=>({t:circuit.t,circuit}))].sort((a,b)=>a.t-b.t||('bus' in a?0:'circuit' in a?1:2)-('bus' in b?0:'circuit' in b?1:2)||('bus' in a&&'bus' in b?a.bus.id-b.bus.id:0));}

  get activeSourceIds(){const now=this.context?.currentTime??0;return [...this.voices].filter(v=>now>=v.at&&now<v.at+v.event.dur-v.age).map(v=>v.event.id);}
  private outputGate(event:NoteEvent,cycle:number,now:number){let id=event.feedbackBus===undefined?event.outputBus:this.score?.feedback[event.feedbackBus]?.outputBus,gain=1,limit=32;while(id!==undefined&&limit-->0){gain*=this.outputInstances.get(`${cycle}:${id}`)?.gateAt(now)??1;id=this.score?.outputBuses[id]?.parent;}return gain;}
  get visualEvents(){const now=this.context?.currentTime??0;return [...this.voices].filter(v=>now>=v.at&&now<v.at+v.event.dur-v.age).map(v=>({...v.event,id:v.instance,originId:v.event.id,t:v.at-this.startedAt-v.age,gateLevel:v.gateAt(now)*this.outputGate(v.event,v.cycle,now)}));}
  private impulses = new Map<string, AudioBuffer>();
  private index = 0; private cycle = 0;private nonLoopCycle=0; private startedAt = 0;
  private startVersion = 0;
  private finishAt=0;
  score?: CompiledScore;
  running = false; loop = true; volume = .6;
  droppedVoices = 0;
  get time() { return this.running && this.context ? Math.max(0, this.context.currentTime - this.startedAt) : 0; }
  get cycleTime() { if(!this.running)return 0;if(!this.score?.events.length&&this.score&&!hasHydraDirector(this.score)&&this.score.world?.props.some(p=>p.kind==='sims'))return this.time;if(this.randomSource&&this.context){const now=this.context.currentTime,window=this.windowAt(now)??this.windows[0];return window?Math.max(0,Math.min(now-window.at,window.score.period??window.score.duration)):0;}const window=this.context?this.windowAt(this.context.currentTime):undefined;return window?Math.max(0,Math.min(this.context!.currentTime-window.at,window.score.period??window.score.duration)):0; }
  get level() {
    if (!this.analyser || !this.running) return 0;
    const values = this.meterData;this.analyser.getFloatTimeDomainData(values);
    return Math.min(1, Math.sqrt(values.reduce((a,b) => a+b*b,0)/values.length)*4);
  }
  private analyserLevel(node?:AnalyserNode):number {
    if(!node||!this.running||typeof node.getFloatTimeDomainData!=='function')return 0;
    const n=node.fftSize||256;
    if(this.channelMeterBuf.length!==n)this.channelMeterBuf=new Float32Array(n);
    node.getFloatTimeDomainData(this.channelMeterBuf);
    let sum=0;
    for(let i=0;i<n;i++)if(Number.isFinite(this.channelMeterBuf[i]))sum+=this.channelMeterBuf[i]*this.channelMeterBuf[i];
    return Math.min(1,Math.sqrt(sum/(n||1))*4);
  }
  get masterMeters():{mode:'ST'|'SPAT';levels:number[]} {
    const spkCount=this.score?.speakers?.length??0;
    if(spkCount>2){
      if(!this.running||!this.spatialAnalysers.length)return {mode:'SPAT',levels:Array.from({length:spkCount},()=>0)};
      return {mode:'SPAT',levels:this.spatialAnalysers.map(a=>Math.min(1,this.analyserLevel(a)*this.volume*1.4))};
    }
    if(!this.running)return {mode:'ST',levels:[0,0]};
    if(this.stereoAnalysers)return {mode:'ST',levels:[this.analyserLevel(this.stereoAnalysers[0]),this.analyserLevel(this.stereoAnalysers[1])]};
    const mono=this.level;
    return {mode:'ST',levels:[mono,mono]};
  }
  channelLevels():Map<string,number> {
    const out=new Map<string,number>();
    if(!this.running||!this.context||!this.score)return out;
    const now=this.audibleContextTime,off=this.sourceOffset;
    const addEnergy=(from:number,to:number,amp:number)=>{
      if(!(amp>0))return;
      const k=`${from+off}:${to+off}`;
      out.set(k,(out.get(k)??0)+amp*amp);
    };
    const winAt=this.windowAt(now)?.at??this.cycleAt;
    for(const v of this.voices){
      const ev=v.event;
      const dur=Math.max(.001,ev.dur-v.age);
      if(now<v.at||now>=v.at+dur)continue;
      const localAge=now-v.at+v.age;
      let envGain=1;
      if(ev.envelope!=='off'){
        const pts=adsrPoints(ev.envelope,ev.dur);
        for(let i=1;i<pts.length;i++){
          if(localAge<=pts[i].time){
            const span=Math.max(1e-6,pts[i].time-pts[i-1].time);
            const u=Math.max(0,Math.min(1,(localAge-pts[i-1].time)/span));
            envGain=pts[i-1].value+(pts[i].value-pts[i-1].value)*u;
            break;
          }
        }
      }
      const vol=Math.max(0,Math.min(9,rampValueAt(ev.volume,localAge)))/9;
      const gate=v.gateAt(now)*this.outputGate(ev,v.cycle,now);
      const amp=vol*envGain*gate;
      const expr=ev.exprRange??{from:ev.from,to:ev.to};
      addEnergy(expr.from,expr.to,amp);
      if(ev.soundRange&&(ev.soundRange.from!==expr.from||ev.soundRange.to!==expr.to))addEnergy(ev.soundRange.from,ev.soundRange.to,amp);
      if(ev.voiceName)out.set(`voice:${ev.voiceName}`,(out.get(`voice:${ev.voiceName}`)??0)+amp*amp);
      let busId=ev.outputBus,guard=16;
      while(busId!==undefined&&guard-->0){
        const b=this.score.outputBuses[busId];
        if(!b)break;
        const bVol=Math.max(0,Math.min(9,rampValueAt(b.volume,Math.max(0,now-winAt-b.t))))/9;
        addEnergy(b.from,b.to,amp*bVol);
        busId=b.parent;
      }
    }
    for(const fb of this.score.feedback){
      const local=now-winAt-fb.t;
      if(local>=0&&local<fb.dur){
        const fbVol=Math.max(0,Math.min(9,rampValueAt(fb.volume,local)))/9;
        const fbGain=Math.max(0,rampValueAt(fb.gain,local));
        const sustain=fbGain>=.98?.85:Math.exp(-local*Math.max(.15,(1-fbGain)*12));
        addEnergy(fb.from,fb.to,fbVol*sustain);
      }
    }
    for(const [k,e2] of out)out.set(k,Math.min(1,Math.sqrt(e2)));
    return out;
  }
  get health(){const now=this.context?.currentTime??0;if(this.analyser&&now-this.meterAt>=.1&&typeof this.analyser.getFloatTimeDomainData==='function'){this.meterAt=now;this.analyser.getFloatTimeDomainData(this.meterData);this.meterPeak=0;for(const value of this.meterData){if(!Number.isFinite(value))this.badSamples++;else this.meterPeak=Math.max(this.meterPeak,Math.abs(value));}}
    return {state:this.context?.state??'idle',voices:this.voices.size,tails:this.tails.size,reverbs:[...this.sharedReverbs.values()].reduce((n,m)=>n+m.size,0),late:this.lateEvents,dropped:this.droppedVoices,peak:this.meterPeak,reduction:this.compressor?.reduction??0,invalid:this.badSamples,error:this.lastError};}
  private reverbSend(amount:number,roomSize:number|undefined,destination:AudioNode,end:number){let sends=this.sharedReverbs.get(destination);if(!sends){sends=new Map();this.sharedReverbs.set(destination,sends);}const key=`${this.score!.seed}:${amount}:${roomSize??''}`;let send=sends.get(key);if(!send){const input=this.context!.createGain(),reverb=this.context!.createConvolver();reverb.buffer=this.impulse(this.score!.seed,amount,roomSize);input.connect(reverb).connect(destination);send={input,nodes:[input,reverb],end};sends.set(key,send);}send.end=Math.max(send.end,end);return send.input;}
  private midiVoices=new Map<string,{source:OscillatorNode;gain:GainNode}>();
  private midiTemplateVoices=new Map<string,{handles:{source:AudioScheduledSourceNode;nodes:AudioNode[];release:number}[];gate:boolean}>();
  private midiState:MidiState=emptyMidiState();
  /** Live MIDI note: a direct sine through the master bus. The score template
   *  (timbre, effects, arp) is a later stage; note-off releases the voice. */
  updateMidi(info:{kind:string;data1?:number;data2?:number;channel?:number}){
    {const ch=info.channel??1,centred=(v:number)=>(v-64)/63.5;
     if(info.kind==='pitchbend'&&info.data1!==undefined&&info.data2!==undefined)this.setMidiValue(ch,'b',(((info.data2<<7)|info.data1)-8192)/8192);
     else if(info.kind==='cc'&&info.data1!==undefined&&info.data2!==undefined)this.setMidiValue(ch,'cc'+info.data1,centred(info.data2));
     else if(info.kind==='aftertouch')this.setMidiValue(ch,'a',centred(info.data2??info.data1??64));
     else if(info.kind==='noteon'&&info.data1!==undefined&&info.data2){this.setMidiValue(ch,'v',centred(info.data2));this.setMidiValue(ch,'n',centred(info.data1));}}
    if(info.kind==='cc'&&info.data1!==undefined&&info.data2!==undefined){this.midiState.cc.set(info.data1,info.data2);this.midiState.lastCC=info.data2;}
    else if(info.kind==='pitchbend'&&info.data1!==undefined&&info.data2!==undefined)this.midiState.bend=((info.data2<<7)|info.data1)-8192;
    else if(info.kind==='aftertouch')this.midiState.aftertouch=info.data2??info.data1??0;
    else if(info.kind==='program'&&info.data1!==undefined)this.midiState.program=info.data1;
  }
  triggerMidi(note:number,velocity:number,channel=1){
    const ctx=this.context,destination=this.master;
    if(!ctx||!destination||!this.running)return;
    const key=`${channel}:${note}`;
    this.releaseMidi(note,channel,true);
    const instruments=this.score?.midiInstruments?.filter(item=>item.channel===channel&&item.events.length)??[];
    if(instruments.length){
      const handles:{source:AudioScheduledSourceNode;nodes:AudioNode[];release:number}[]=[];
      for(const instrument of instruments){
        for(const template of instrument.events){
          const event=mapMidiTemplate(template,instrument.fields,note,velocity,channel,this.midiState);
          if(instrument.sample&&event.sample){
            const resolved=resolveMidiSampleBank(
              event.sample.repo,event.sample.name,instrument.sample.fixedLayer,instrument.sample.preferredBank,
              event.volume.start,event.freq.start,this.score?.seed??3181,event.id,0
            );
            if(resolved){
              const {slice:_previous,...sample}=event.sample;
              event.sample={...sample,repo:resolved.repo,name:resolved.name,...(resolved.slice?{slice:resolved.slice}:{})};
              event.sampleExplicitFreq=!resolved.unpitched;
            }
          }
          const handle=this.schedule(event,ctx.currentTime+.006+template.t);
          // Release on note-off: the template's own ADSR release, or 80 ms for e0 and windows.
          const release=/^\d{4}$/.test(event.envelope)?(()=>{const p=adsrPoints(event.envelope,event.dur);return Math.max(.005,p[4].time-p[3].time);})():.08;
          if(handle)handles.push({...handle,release});
        }
      }
      this.midiTemplateVoices.set(key,{handles,gate:instruments.some(instrument=>instrument.gateFromKey)});
      return;
    }
    const at=ctx.currentTime+.006,peak=Math.max(.0005,Math.min(1,velocity/127))*.24;
    const source=ctx.createOscillator(),gain=ctx.createGain();
    source.type='sine';source.frequency.setValueAtTime(440*2**((note-69)/12),at);
    gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(peak,at+.007);gain.gain.linearRampToValueAtTime(peak*.7,at+.09);
    source.connect(gain).connect(destination);source.start(at);
    this.midiVoices.set(key,{source,gain});
  }
  releaseMidi(note:number,channel=1,retrigger=false){
    const key=`${channel}:${note}`,voice=this.midiVoices.get(key),ctx=this.context,templates=this.midiTemplateVoices.get(key);
    if(templates){
      this.midiTemplateVoices.delete(key);
      // Without a gate field (m1g) the written duration plays out; only a retrigger of the
      // same key, or all-notes-off, ends it early, always through a fade, never a cut.
      if(!templates.gate&&!retrigger)return;
      const now=ctx?.currentTime??0;
      for(const handle of templates.handles){
        const fade=templates.gate&&!retrigger?Math.min(4,handle.release):.012,envelope=handle.nodes[0] as GainNode|undefined;
        try{if(envelope?.gain){const g=envelope.gain;if(typeof g.cancelAndHoldAtTime==='function')g.cancelAndHoldAtTime(now);else{g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);}g.linearRampToValueAtTime(0,now+fade);}handle.source.stop(now+fade+.01);}catch{}
        setTimeout(()=>{try{handle.source.disconnect();handle.nodes.forEach(node=>node.disconnect());}catch{}},(fade+.2)*1000);
      }
    }
    if(!voice)return;
    this.midiVoices.delete(key);
    if(!ctx){try{voice.source.stop()}catch{};return;}
    const now=ctx.currentTime;
    try{voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setValueAtTime(voice.gain.gain.value,now);voice.gain.gain.linearRampToValueAtTime(0,now+.08);voice.source.stop(now+.12);}catch{}
    setTimeout(()=>{try{voice.source.disconnect();voice.gain.disconnect();}catch{}},160);
  }
  allMidiOff(){
    for(const key of [...new Set([...this.midiVoices.keys(),...this.midiTemplateVoices.keys()])]){const [channel,note]=key.split(':').map(Number);this.releaseMidi(note,channel,true);}
  }
  get inputReady(){return !!this.inputStream;}
  private ensureContext(){
    if (!this.context||this.context.state==='closed') {
      this.context = new AudioContext(); this.master = this.context.createGain();this.guard=undefined;
      const limiter = this.context.createDynamicsCompressor();this.compressor=limiter;
      limiter.threshold.value = -12; limiter.knee.value = 12; limiter.ratio.value = 12;
      this.analyser = this.context.createAnalyser(); this.analyser.fftSize = 256;
      const ceiling=this.context.createWaveShaper(),curve=new Float32Array(8193);for(let i=0;i<curve.length;i++)curve[i]=Math.max(-.95,Math.min(.95,i/(curve.length-1)*2-1));ceiling.curve=curve;
      // Optional monitor colour, declared in the score with !mon (default: neutral output).
      // Presence high-shelf @3200Hz +2.5dB, low-shelf @90Hz +1.5dB, tanh drive and +3dB makeup.
      // Peaks can exceed 0 dBFS. Offline render, capture and the analyser always take the neutral signal.
      let monitorOut: AudioNode = ceiling;
      if (typeof window !== 'undefined' && typeof this.context.createBiquadFilter === 'function' && !this.offline && (this.context as any).constructor?.name === 'AudioContext') {
        try {
          const highShelf = this.context.createBiquadFilter();
          if (highShelf.gain) {
            highShelf.type = 'highshelf';
            if (highShelf.frequency) highShelf.frequency.value = 3200;
            highShelf.gain.value = 2.5;

            const lowShelf = this.context.createBiquadFilter();
            lowShelf.type = 'lowshelf';
            if (lowShelf.frequency) lowShelf.frequency.value = 90;
            lowShelf.gain.value = 1.5;

            const makeup = this.context.createGain();
            makeup.gain.value = 1.412; // ~+3dB boost for speaker clarity

            const exciterCurve = new Float32Array(8193);
            for (let i = 0; i < exciterCurve.length; i++) {
              const x = i / (exciterCurve.length - 1) * 2 - 1;
              exciterCurve[i] = Math.tanh(x * 1.25);
            }
            const saturator = this.context.createWaveShaper();
            saturator.curve = exciterCurve;

            ceiling.connect(highShelf);
            highShelf.connect(lowShelf);
            lowShelf.connect(saturator);
            // The colour boosts after the ceiling; a second ceiling keeps the speakers at ±0.95 too.
            const finalCeiling=this.context.createWaveShaper();finalCeiling.curve=curve;
            saturator.connect(makeup).connect(finalCeiling);
            monitorOut = finalCeiling;
          }
        } catch {}
      }
      this.master.connect(limiter).connect(ceiling).connect(this.analyser);
      if(typeof this.context.createChannelSplitter==='function'){
        try{
          const stSplit=this.context.createChannelSplitter(2);
          const aL=this.context.createAnalyser(),aR=this.context.createAnalyser();
          aL.fftSize=256;aR.fftSize=256;
          ceiling.connect(stSplit);stSplit.connect(aL,0);stSplit.connect(aR,1);
          this.stereoAnalysers=[aL,aR];
        }catch{}
      }
      const neutral=this.context.createGain();ceiling.connect(neutral).connect(this.context.destination);
      let colour:GainNode|undefined;if(monitorOut!==ceiling){colour=this.context.createGain();colour.gain.value=0;monitorOut.connect(colour).connect(this.context.destination);}
      this.monitorPaths={neutral,colour};this.setMonitor(this.monitorColour);
    }
  }
  private groupedEmitter(id:number|undefined){let limit=32;while(id!==undefined&&limit-->0){const bus=this.score?.outputBuses[id];if(!bus)break;if(bus.effects.some(e=>e.kind==='pan'))return true;id=bus.parent;}return false;}
  private inputPlacement(id:number|undefined){return this.score?.speakers&&this.groupedEmitter(id)?{mode:'outputs' as const,values:this.score.speakers.map((_,i)=>({start:i===0?9:0,end:i===0?9:0,duration:0}))}:undefined;}
  private voicePlacement(event:NoteEvent){return event.spatial??(event.pan.start===0&&event.pan.end===0?this.inputPlacement(event.outputBus):undefined);}
  private connectGraph(score:CompiledScore){
    this.spatialAnalysers=[];
    if(score.speakers){
      this.graph!.channelCount=score.speakers.length;this.graph!.channelCountMode='explicit';this.graph!.channelInterpretation='discrete';
      this.spatialNodes.push(...connectStereoMonitor(this.context!,this.graph!,score.speakers,this.master!));
      if(!this.offline&&score.speakers.length>2&&typeof this.context!.createChannelSplitter==='function'){
        try{
          const spSplit=this.context!.createChannelSplitter(score.speakers.length);
          this.graph!.connect(spSplit);this.spatialNodes.push(spSplit);
          for(let ch=0;ch<score.speakers.length;ch++){
            const an=this.context!.createAnalyser();an.fftSize=256;
            spSplit.connect(an,ch);this.spatialAnalysers.push(an);this.spatialNodes.push(an);
          }
        }catch{}
      }
    }
    else this.graph!.connect(this.master!);
  }
  /** Same scheduling/DSP as live playback; exactly one written execution plus effect tails. */
  async render(score:CompiledScore,spatial:boolean,volume=.6,onProgress?:(message:string)=>void){
    if(score.diagnostics.length||!score.events.length&&!score.visual?.length&&!hasHydraDirector(score)&&!score.world?.dome)throw Error('Render needs a valid, nonempty score.');
    if(scoreUsesInput(score))throw Error('Live input cannot be rendered offline. Record the input first.');
    if(spatial&&!score.speakers)throw Error('Spatial output needs a !spk speaker layout.');
    const busTail=Math.max(0,...score.outputBuses.filter(b=>b.parent===undefined).map(b=>b.tail));
    const tail=Math.max(0,...score.events.map(e=>reverbTail(e,e.reverb)+(e.delay?delayTail(rampPeak(e.delay),e.combDecay):0)+(e.resonator?resonatorTail(e.resonator):0)),...score.feedback.map(c=>rampPeak(c.delay)*12));
    const duration=score.duration+tail+busTail+.05,channels=spatial?score.speakers!.length:2,sampleRate=48000,frames=Math.ceil(duration*sampleRate);
    if(frames*channels*4>384*1024*1024)throw Error('Render exceeds the 384 MiB audio buffer limit. Render a shorter section.');
    const context=new OfflineAudioContext(channels,frames,sampleRate),renderer=new AudioEngine();
    // Only shared BaseAudioContext DSP methods are used on this isolated renderer.
    renderer.context=context as unknown as AudioContext;renderer.offline=true;renderer.score=score;renderer.running=true;renderer.onVoiceStatus=onProgress;
    renderer.master=context.createGain();renderer.master.gain.value=volume;renderer.graph=context.createGain();
    if(spatial){renderer.graph.channelCount=channels;renderer.graph.channelCountMode='explicit';renderer.graph.channelInterpretation='discrete';renderer.graph.connect(renderer.master).connect(context.destination);}
    else {renderer.connectGraph(score);const limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=12;const ceiling=context.createWaveShaper(),curve=new Float32Array(8193);for(let i=0;i<curve.length;i++)curve[i]=Math.max(-.95,Math.min(.95,i/(curve.length-1)*2-1));ceiling.curve=curve;renderer.offlineLimiter=limiter;renderer.master.connect(limiter).connect(ceiling).connect(context.destination);}
    try{
      if(renderer.offlineLimiter)await insertOutputGuard(context,renderer.master,renderer.offlineLimiter);
      if(scoreHasSignalFormulas(score))await ensureSignalWorklet(context);
      if(score.events.some(e=>e.pulseWidth))await ensurePulseWorklet(context);
      if(score.events.some(e=>e.noiseChaos!==undefined))await ensureCrackleWorklet(context);
      if(scoreHasFreeverb(score))await ensureFreeverb(context);
      if(scoreHasTimedComb(score))await ensureTimedComb(context);
      if(score.events.some(e=>e.visualField))await ensureNativeVisualAudio(context);
      if(score.events.some(e=>e.cloud)&&!(await ensureCloudWorklet(context)))throw Error('Microsound clouds need AudioWorklet support in this browser.');if(score.events.some(e=>e.spectral)||score.outputBuses.some(b=>b.effects.some(e=>e.kind==='spectral')))await ensureSpectralWorklet(context);if(score.events.some(e=>e.resonator?.kind==='comb')||score.outputBuses.some(b=>b.effects.some(f=>f.resonator?.kind==='comb')))await ensureCombWorklet(context);
      if(score.events.some(e=>e.wave==='z')&&!(await ensureTwitterWorklet(context)))throw Error('The z oscillator needs AudioWorklet support in this browser.');
      if(score.events.some(e=>e.phaseModulation))await ensurePhaseWorklet(context);
      if(score.events.some(e=>e.tableModulator?.shifter)&&!(await ensureFreqShiftWorklet(context)))throw Error('The TABLE frequency shifter needs AudioWorklet support in this browser.');
      await renderer.prepareLyrics(score);
      if(score.events.some(e=>e.waveset))await renderer.prepareWavesets(score);
      const samples=[...score.events.flatMap(e=>[...(e.sample?[e.sample]:[]),...(e.conv?[e.conv]:[])]),...score.outputBuses.flatMap(bus=>bus.effects.flatMap(effect=>effect.conv?[effect.conv]:[]))];
      if(samples.length)await preloadScoreSamples(context,samples);
      renderer.setTasks(score);
      renderer.ensureLivingSignals(score,0,score.duration+tail+busTail+.05,0);
      for(const task of renderer.tasks){
        const output=(id:number|undefined):AudioNode=>id===undefined?renderer.graph!:renderer.outputInstances.get(`0:${id}`)!.input;
        if('bus' in task)renderer.outputInstances.set(`0:${task.bus.id}`,renderer.createBus(task.bus,task.t,output(task.bus.parent)));
        else if('circuit' in task){let dest=output(task.circuit.outputBus);if(score.speakers&&!renderer.worldBus(task.circuit.outputBus)){const p=createSpatialPanner(context,score.speakers,renderer.inputPlacement(task.circuit.outputBus),{start:0,end:0,duration:0},task.t,task.circuit.dur,1,score.room);p.output.connect(dest);renderer.spatialNodes.push(...p.nodes);dest=p.input;}{const instance=createFeedbackCircuit(context,task.circuit,task.t,dest);renderer.circuitCam(context,task.circuit,instance,task.t);renderer.circuitInstances.set(`0:${task.circuit.id}`,instance);}}
        else renderer.schedule(task.event,task.t,task.event.feedbackBus===undefined?output(task.event.outputBus):renderer.circuitInstances.get(`0:${task.event.feedbackBus}`)!.input);
      }
      onProgress?.('Rendering audio…');const buffer=await context.startRendering();return {buffer,duration,tailSeconds:tail+busTail+.05};
    }finally{renderer.running=false;renderer.speech.dispose();renderer.disposeLivingSignals();renderer.outputInstances.forEach(b=>b.dispose());renderer.circuitInstances.forEach(c=>c.dispose());renderer.spatialNodes.forEach(n=>n.disconnect());}
  }
  async captureAudio(){this.ensureContext();await this.context!.resume();const destination=this.context!.createMediaStreamDestination();this.analyser!.connect(destination);return {stream:destination.stream,dispose:()=>{this.analyser?.disconnect(destination);for(const track of destination.stream.getTracks())track.stop();}};}
  async start(score: CompiledScore) {
    this.controlOverrides.clear();
    if (score.diagnostics.length || !score.events.length&&!score.visual?.length&&!score.midiInstruments?.length&&!hasHydraDirector(score)&&!score.world?.dome&&!score.world?.props.some(p=>p.kind==='sims')) throw new Error('Cannot play an invalid score.');
    if(!score.events.length&&!score.visual?.length&&!score.midiInstruments?.length&&!hasHydraDirector(score)&&!score.world?.dome)score={...score,duration:1};
    this.stop();this.queuedScore=undefined; const requestVersion=this.startVersion;
    this.ensureContext();if(!this.context)throw Error('Audio context unavailable.');
    await this.context.resume();
    if(!this.guard&&this.master&&this.compressor&&typeof (this.context as {audioWorklet?:unknown}).audioWorklet==="object"){const context=this.context;this.guard=await insertOutputGuard(context,this.master,this.compressor,count=>{this.badSamples+=count;this.repairedSamples+=count;});if(this.context!==context)this.guard=undefined;}
    if(requestVersion!==this.startVersion)return false;
    try{
      await this.track(this.prepareLyricsLive(score));
      const midiSamples=(score.midiInstruments??[]).flatMap(instrument=>{
        if(!instrument.sample)return [];
        return instrument.events.flatMap(template=>{
          const sample=template.sample;
          if(!sample)return [];
          return midiSampleBankCandidates(sample.repo,sample.name,instrument.sample?.fixedLayer)
            .map(name=>({repo:sample.repo,name}));
        });
      });
      const samples=[...score.events.flatMap(e=>[...(e.sample?[e.sample]:[]),...(e.conv?[e.conv]:[])]),...score.outputBuses.flatMap(bus=>bus.effects.flatMap(effect=>effect.conv?[effect.conv]:[])),...midiSamples];
      if(samples.length)await this.track(preloadScoreSamples(this.context,samples));
      if(score.events.some(e=>e.sample?.scrub?.some(st=>st.stretch!==undefined)))await this.track(this.prepareStretches(score,this.context));
      if(score.events.some(e=>e.phaseModulation))await ensurePhaseWorklet(this.context);
    if(score.events.some(e=>e.tableModulator?.shifter)&&!(await ensureFreqShiftWorklet(this.context)))throw Error('The TABLE frequency shifter needs AudioWorklet support in this browser.');
    if(score.events.some(e=>e.waveset))await this.track(this.prepareWavesets(score));
    }catch(error){if(requestVersion!==this.startVersion)return false;throw error;}
    if(requestVersion!==this.startVersion)return false;
    if(scoreUsesInput(score,true)){
      if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone input requires HTTPS and browser audio capture support.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:8},echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
      if(requestVersion!==this.startVersion){stream.getTracks().forEach(t=>t.stop());return false;}
      const channels=stream.getAudioTracks()[0]?.getSettings().channelCount??1,max=Math.max(...scoreInputChannels(score,true));
      if(max>channels){stream.getTracks().forEach(t=>t.stop());throw Error(`Input has ${channels} channel(s); i${max} is unavailable.`);}
      this.inputStream=stream;const input=this.context.createMediaStreamSource(stream),split=this.context.createChannelSplitter(channels);input.connect(split);this.inputNodes=[input,split];this.inputChannels=Array.from({length:channels},(_,i)=>{const gain=this.context!.createGain();split.connect(gain,i);this.inputNodes.push(gain);return gain;});
    }

    if(this.context.audioWorklet||scoreHasSignalFormulas(score))await ensureSignalWorklet(this.context);
    if(score.events.some(e=>e.pulseWidth))await ensurePulseWorklet(this.context);
    if(score.events.some(e=>e.noiseChaos!==undefined))await ensureCrackleWorklet(this.context);
    if(this.context.audioWorklet||scoreHasFreeverb(score))await ensureFreeverb(this.context);
    if(scoreHasTimedComb(score))await ensureTimedComb(this.context);
    if(score.events.some(e=>e.visualField))await ensureNativeVisualAudio(this.context);
    if(score.events.some(e=>e.cloud)&&!(await ensureCloudWorklet(this.context)))throw Error('Microsound clouds need AudioWorklet support in this browser.');if(score.events.some(e=>e.spectral)||score.outputBuses.some(b=>b.effects.some(e=>e.kind==='spectral')))await ensureSpectralWorklet(this.context);if(score.events.some(e=>e.resonator?.kind==='comb')||score.outputBuses.some(b=>b.effects.some(f=>f.resonator?.kind==='comb')))await ensureCombWorklet(this.context);
    if(score.events.some(e=>e.wave==='z')&&!(await ensureTwitterWorklet(this.context)))throw Error('The z oscillator needs AudioWorklet support in this browser.');
    if(score.events.some(e=>e.phaseModulation))await ensurePhaseWorklet(this.context);
    if(requestVersion!==this.startVersion)return false;
    this.graph=this.context.createGain();this.graph.gain.value=1;this.connectGraph(score);
    this.setTasks(score);
    this.failure='';this.lastError='';this.lateEvents=0;this.badSamples=0;this.meterAt=-1;this.randomSource=score.randomTimeSource;this.sourceOffset=0;if(this.randomSource){const raw=compile(this.randomSource,score.seed);this.sourceOffset=score.events[0].from-(raw.events.find(e=>e.id===score.events[0].id)?.from??0);}this.serial=0;this.score = score; this.index = 0; this.cycle = 0;this.nonLoopCycle=0; this.droppedVoices = 0;
    this.lastPlot=[];
    this.startedAt = this.context.currentTime + .06;this.cycleAt=this.startedAt;this.windows=[{at:this.startedAt,cycle:0,score}];this.finishAt=this.startedAt+score.duration;
    // Hold silence while the stopped voices finish (they end 25 ms after Stop), then rise in 20 ms,
    // before the first new onset at +60 ms: a restart never steps the level.
    {const now=this.context.currentTime,g=this.master!.gain;g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.setTargetAtTime(0,now,.004);g.setValueAtTime(0,now+.03);g.linearRampToValueAtTime(this.volume,now+.05);}this.applyMonitor(score);this.onsetLog=[];
    this.running = true;
    if(this.loop&&score.period){
      const cycles=Math.ceil(score.duration/score.period);
      for(let cycle=-cycles;cycle<0;cycle++)for(const event of score.events){
        const age=-(cycle*score.period+event.t);
        const duration=event.durationRange?durationForCycle(event.durationRange,score.seed,event.id,cycle):event.dur;
        if(age>0&&age<duration)this.schedule(event,this.startedAt,this.graph!,age,cycle);
      }
    }
    this.tick(); this.timer = setInterval(() => {try{this.tick();}catch(error){this.lastError=error instanceof Error?error.message:String(error);this.failure='Audio scheduler: '+this.lastError;this.stop();}}, 25);return true;
  }
  async hotUpdate(score:CompiledScore){
    this.cancelGuardedMutation('edited');
    if(!this.running||!this.context||!this.score)return false;
    score=this.liveScore(score);
    // New phrases (an agent's scene, an edited l[]) render while the current music plays; the edit then queues.
    if(!this.lyricsReady(score)){try{await this.track(this.prepareLyrics(score));}catch(error){this.lastError=error instanceof Error?error.message:'Voice preparation failed.';return false;}if(!this.running||!this.context||!this.score)return false;}
    if(scoreUsesInput(score,true)&&!this.inputStream){this.queuedScore=score;this.lastError='Press Play to enable microphone input.';return false;}
    if(this.context.audioWorklet||scoreHasSignalFormulas(score))await ensureSignalWorklet(this.context);
    if(score.events.some(e=>e.pulseWidth))await ensurePulseWorklet(this.context);
    if(score.events.some(e=>e.noiseChaos!==undefined))await ensureCrackleWorklet(this.context);
    if(this.context.audioWorklet||scoreHasFreeverb(score))await ensureFreeverb(this.context);
    if(scoreHasTimedComb(score))await ensureTimedComb(this.context);
    if(score.events.some(e=>e.visualField))await ensureNativeVisualAudio(this.context);
    if(score.events.some(e=>e.cloud)&&!(await ensureCloudWorklet(this.context)))throw Error('Microsound clouds need AudioWorklet support in this browser.');if(score.events.some(e=>e.spectral)||score.outputBuses.some(b=>b.effects.some(e=>e.kind==='spectral')))await ensureSpectralWorklet(this.context);if(score.events.some(e=>e.resonator?.kind==='comb')||score.outputBuses.some(b=>b.effects.some(f=>f.resonator?.kind==='comb')))await ensureCombWorklet(this.context);
    if(score.events.some(e=>e.phaseModulation))await ensurePhaseWorklet(this.context);
    if(score.events.some(e=>e.tableModulator?.shifter)&&!(await ensureFreqShiftWorklet(this.context)))throw Error('The TABLE frequency shifter needs AudioWorklet support in this browser.');
    if(score.events.some(e=>e.waveset))await this.track(this.prepareWavesets(score));
    if(!this.running||!this.context||!this.score)return false;
    const old=this.score;if(JSON.stringify([old.speakers,old.room])!==JSON.stringify([score.speakers,score.room])){this.lastError='Speaker layout changed; press Play to rebuild spatial routing.';return false;}if(this.editCommits.length||old.randomTimeSource||score.randomTimeSource){this.queuedScore=score;return false;}
    const livingSame=JSON.stringify(maskControls(score.livingSignals))===JSON.stringify(maskControls(old.livingSignals));
    const compatible=livingSame&&JSON.stringify(score.signalPlot)===JSON.stringify(old.signalPlot)&&score.events.length===old.events.length&&score.feedback.length===old.feedback.length&&score.outputBuses.length===old.outputBuses.length&&score.duration===old.duration&&score.period===old.period&&score.events.every((e,i)=>{const p=old.events[i];return JSON.stringify([e.visualField?.wave,e.visualField?.modulatorWave])===JSON.stringify([p.visualField?.wave,p.visualField?.modulatorWave])&&JSON.stringify(e.lyrics)===JSON.stringify(p.lyrics)&&e.t===p.t&&e.dur===p.dur&&e.wave===p.wave&&!!e.phaseModulation===!!p.phaseModulation&&JSON.stringify(e.tableModulator)===JSON.stringify(p.tableModulator)&&!!e.invert===!!p.invert&&e.generatorMix===p.generatorMix&&!!e.pulseWidth===!!p.pulseWidth&&e.inputChannel===p.inputChannel&&e.envelope===p.envelope&&e.modulatorWave===p.modulatorWave&&JSON.stringify(e.waveOptions)===JSON.stringify(p.waveOptions)&&(e.freeverb?!!p.freeverb:!p.freeverb&&e.reverb===p.reverb&&e.roomSize===p.roomSize)&&!!e.delay===!!p.delay&&(e.combDecay===undefined)===(p.combDecay===undefined)&&!!e.filter===!!p.filter&&e.filterType===p.filterType&&JSON.stringify(e.vowels)===JSON.stringify(p.vowels)&&!!e.modulation===!!p.modulation&&(e.subModulators?.length??0)===(p.subModulators?.length??0)&&fmSignature(e.fmModulators)===fmSignature(p.fmModulators)&&JSON.stringify(e.paramMods)===JSON.stringify(p.paramMods)&&JSON.stringify(e.cloud)===JSON.stringify(p.cloud)&&!!e.skew===!!p.skew&&JSON.stringify(e.conv)===JSON.stringify(p.conv)&&(e.chop===undefined)===(p.chop===undefined)&&e.chopRole===p.chopRole&&JSON.stringify(e.chopTalea)===JSON.stringify(p.chopTalea)&&(!!e.distort)===(!!p.distort)&&e.distortCurve===p.distortCurve&&!(e.wave==='n'&&(e.freq.start!==p.freq.start||e.noiseChaos!==p.noiseChaos));})&&score.feedback.every((e,i)=>e.dur===old.feedback[i].dur&&!!e.band===!!old.feedback[i].band)&&score.outputBuses.every((e,i)=>e.worldProp===old.outputBuses[i].worldProp&&e.worldPart===old.outputBuses[i].worldPart&&e.dur===old.outputBuses[i].dur&&e.effects.length===old.outputBuses[i].effects.length&&e.effects.every((f,j)=>f.kind===old.outputBuses[i].effects[j].kind&&f.combDecay===old.outputBuses[i].effects[j].combDecay&&f.filterQ===old.outputBuses[i].effects[j].filterQ&&f.filterType===old.outputBuses[i].effects[j].filterType&&JSON.stringify(f.mod)===JSON.stringify(old.outputBuses[i].effects[j].mod)&&(f.kind!=='reverb'||(f.freeverb&&old.outputBuses[i].effects[j].freeverb)||JSON.stringify(f)===JSON.stringify(old.outputBuses[i].effects[j]))));
    if(!compatible){this.queuedScore=score;return false;}
    this.queuedScore=undefined;
    const now=this.context.currentTime;
    for(const spec of score.livingSignals??[]){const prev=old.livingSignals?.find(o=>o.name===spec.name);const tap=this.livingTaps.get(spec.name);if(isControl(spec)&&prev&&isControl(prev)&&prev.expression.value!==spec.expression.value){this.controlOverrides.delete(spec.name);this.glideControl(spec.name,spec.expression.value,this.hotEditSeconds);if(tap)tap.value=spec.expression.value;}}
    for(const voice of this.voices){let next=score.events.find(e=>e.id===voice.event.id);if(!next)continue;if(next.freqRange||next.freqEndRange)next={...next,freq:frequencyRampForCycle(next,score.seed,voice.cycle)};if(next.panRandom)next={...next,pan:panForCycle(next.pan,next.panRandom,score.seed,next.id,voice.cycle,next.dur)};const age=now-voice.at+voice.age;if(age<0||age>=next.dur)continue;withAutomationSmoothing(Math.min(this.hotEditSeconds,next.dur-age),()=>voice.update(next!,now,age));voice.event={...next,wave:voice.event.wave};this.finishAt=Math.max(this.finishAt,voice.at+next.dur-voice.age+reverbTail(next,next.reverb)+(next.delay?delayTail(rampPeak(next.delay),next.combDecay):0));}
    for(const [key,circuit] of this.circuitInstances){const next=score.feedback[Number(key.split(':')[1])];if(next)withAutomationSmoothing(Math.min(this.hotEditSeconds,Math.max(0,circuit.end-now)),()=>circuit.update(next,now));}
    for(const [key,bus] of this.outputInstances){const next=score.outputBuses[Number(key.split(':')[1])];if(next)withAutomationSmoothing(Math.min(this.hotEditSeconds,Math.max(0,bus.end-now)),()=>bus.update(next,now));this.finishAt=Math.max(this.finishAt,bus.end);}
    this.score=score;this.refreshWorldEmitters();this.applyMonitor(score);for(const window of this.windows)if(window.score===old)window.score=score;this.tasks=this.tasks.map(task=>'event' in task?{t:task.t,event:score.events.find(e=>e.id===task.event.id)!}:'circuit' in task?{t:task.t,circuit:score.feedback[task.circuit.id]}:{t:task.t,bus:score.outputBuses[task.bus.id]});return true;
  }
  /** Structural live edit: renew the graph at a fresh phrase boundary, retaining the session clock. */
  async writeUpdate(score:CompiledScore){
    this.cancelGuardedMutation('edited');
    if(!this.running||!this.context||!this.score||score.diagnostics.length)return false;
    if(JSON.stringify([this.score.speakers,this.score.room])!==JSON.stringify([score.speakers,score.room])){this.lastError='Press Play to apply a changed speaker layout.';return false;}
    score=this.liveScore(score);
    if(await this.hotUpdate(score))return true;
    if(!this.running||!this.context)return false;
    if(scoreUsesInput(score,true)&&!this.inputReady||!this.lyricsReady(score))return false;
    const ctx=this.context,now=ctx.currentTime,at=now+.015,fade=.05,oldGraph=this.graph;
    const voices=[...this.voices],tails=[...this.tails],circuits=[...this.circuitInstances.values()],buses=[...this.outputInstances.values()],sends=[...this.sharedReverbs.values()].flatMap(m=>[...m.values()]);
    if(oldGraph){oldGraph.gain.cancelScheduledValues(now);oldGraph.gain.setValueAtTime(oldGraph.gain.value,now);oldGraph.gain.linearRampToValueAtTime(0,at+fade);}
    for(const voice of voices){voice.source.onended=null;for(const node of voice.nodes)if('stop' in node)try{(node as AudioScheduledSourceNode).stop(at+fade);}catch{}}
    this.voices.clear();this.tails.clear();this.circuitInstances.clear();this.outputInstances.clear();this.sharedReverbs.clear();
    setTimeout(()=>{for(const voice of voices)voice.nodes.forEach(n=>n.disconnect());for(const nodes of tails)nodes.forEach(n=>n.disconnect());for(const circuit of circuits)circuit.dispose();for(const bus of buses)bus.dispose();for(const send of sends)send.nodes.forEach(n=>n.disconnect());oldGraph?.disconnect();},Math.ceil((.015+fade)*1000)+10);
    this.graph=ctx.createGain();this.graph.gain.setValueAtTime(0,now);this.graph.gain.setValueAtTime(0,at);this.graph.gain.linearRampToValueAtTime(1,at+fade);this.connectGraph(score);
    this.queuedScore=undefined;this.editCommits=[];this.randomSource=score.randomTimeSource;this.sourceOffset=0;
    if(this.randomSource){const raw=compile(this.randomSource,score.seed);this.sourceOffset=score.events[0].from-(raw.events.find(e=>e.id===score.events[0].id)?.from??0);}
    this.score=score;this.cycle++;this.nonLoopCycle=this.cycle;this.cycleAt=at;this.index=0;this.setTasks(score);this.windows=[{at,cycle:this.cycle,score}];this.finishAt=at+score.duration;
    this.lastEditMode='write';this.editRevision++;this.applyMonitor(score);this.tick();return true;
  }
  setVolume(value: number) { this.volume = value; this.master?.gain.setTargetAtTime(value,this.context!.currentTime,.015); }
  stop() {
    this.cancelGuardedMutation('stopped');
    this.allMidiOff();
    this.startVersion++;this.speech.cancel();this.queuedScore=undefined;this.editCommits=[];this.onsetLog=[];
    if (this.timer) clearInterval(this.timer); this.timer = undefined;
    this.running = false;this.worldListener=undefined;
    // A 4 ms exponential fade instead of a jump to 0: stopping mid-wave would click.
    if(this.context&&this.master){const now=this.context.currentTime,g=this.master.gain;g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.setTargetAtTime(0,now,.004);}
    for (const voice of this.voices) {
      try {
        const now = this.context!.currentTime;
        voice.gain.gain.cancelScheduledValues(now); voice.gain.gain.setTargetAtTime(0, now,.006);
        voice.source.stop(now+.025);
        setTimeout(()=>voice.nodes.forEach(node=>node.disconnect()),30);
      } catch { /* The voice may already have ended. */ }
    }
    for(const tap of this.voiceTaps.values())tap.node.disconnect();this.voiceTaps.clear();
    this.disposeLivingSignals();
    this.lastPlot=this.signalPlots;for(const run of this.plotRuns.values())run.dispose();this.plotRuns.clear();
    this.voices.clear();this.inputStream?.getTracks().forEach(t=>t.stop());this.inputStream=undefined;this.inputNodes.forEach(n=>n.disconnect());this.inputNodes=[];this.inputChannels=[];for(const sends of this.sharedReverbs.values())for(const send of sends.values())for(const node of send.nodes)node.disconnect();this.sharedReverbs.clear();
    for(const nodes of this.tails)for(const node of nodes)node.disconnect();this.tails.clear();
    for(const circuit of this.circuitInstances.values())circuit.dispose();this.circuitInstances.clear();
    for(const bus of this.outputInstances.values())bus.dispose();this.outputInstances.clear();this.graph?.disconnect();this.graph=undefined;this.spatialNodes.forEach(n=>n.disconnect());this.spatialNodes=[];
  }
  async dispose() { this.stop(); this.speech.dispose(); await this.context?.close(); }
  private tick() {
    if (!this.score || !this.context || !this.running) return;
    for(const [destination,sends] of this.sharedReverbs){for(const [key,send] of sends)if(this.context.currentTime>send.end+.05){send.nodes.forEach(n=>n.disconnect());sends.delete(key);}if(!sends.size)this.sharedReverbs.delete(destination);}
    for(const [key,circuit] of this.circuitInstances)if(this.context.currentTime>circuit.end+.05){circuit.dispose();this.circuitInstances.delete(key);}
    for(const [key,bus] of this.outputInstances)if(this.context.currentTime>bus.end+.05){bus.dispose();this.outputInstances.delete(key);}
    if(this.windows.length>1){const now=this.context.currentTime-.5;while(this.windows.length>1&&this.windows[1].at<=now)this.windows.shift();}
    while(this.editCommits.length&&this.context.currentTime>=this.editCommits[0]){this.editCommits.shift();this.editRevision++;}
    this.retiredLivingTaps=this.retiredLivingTaps.filter(tap=>{
      if(this.context!.currentTime<tap.end)return true;
      tap.nodes.forEach(node=>node.disconnect());return false;
    });
    this.refreshWorldEmitters();
    // A geometry-only Sims scene runs on the existing transport until explicit Stop.
    if(!this.tasks.length&&!hasHydraDirector(this.score)&&this.score.world?.props.some(p=>p.kind==='sims')){
      if(!this.queuedScore||!this.loop)return;
      this.score=this.queuedScore;this.queuedScore=undefined;this.setTasks(this.score);this.cycleAt=this.context.currentTime+.03;this.index=0;this.cycle=0;this.windows=[{at:this.cycleAt,cycle:0,score:this.score}];this.applyMonitor(this.score);this.editRevision++;
      if(!this.tasks.length)return;
    }
    const horizon = this.context.currentTime + .12;
    let budget = 4096;
    while (budget-- > 0) {
      if(!this.loop&&this.cycle>this.nonLoopCycle){if(this.context.currentTime>=this.finishAt)this.stop();break;}
      if(this.index===0&&this.cycle>0&&this.cycleAt>horizon)break;
      if(this.queuedScore&&this.index===0&&this.cycle>0&&this.loop&&(!scoreUsesInput(this.queuedScore,true)||this.inputReady)){
        const transaction=this.guardedMutation,elapsed=Math.max(0,this.cycleAt-this.startedAt);
        if(transaction&&transaction.score!==this.queuedScore)this.cancelGuardedMutation('superseded');
        let candidate=this.queuedScore;
        if(candidate.randomTimeSource){const full=compile(candidate.randomTimeSource,candidate.seed,this.cycle,elapsed);candidate=candidate.playbackRange&&candidate.playbackRange.index>=0?sectionScore(full,candidate.playbackRange.index):full;}
        const pending=this.guardedMutation;
        const reason=candidate.diagnostics[0]?.message??pending?.guard(elapsed+(candidate.playbackRange?.from??0),this.cycle,candidate);
        if(reason){
          this.queuedScore=undefined;this.guardedMutation=undefined;pending?.settle(false,elapsed,reason);
          // The old score still needs this loop's history-dependent automation.
          if(this.randomSource){const next=this.compileCycle(this.cycle);if(!next.diagnostics.length){this.score=next;this.setTasks(next);}}
          this.windows.push({at:this.cycleAt,cycle:this.cycle,score:this.score});
        }else{
        this.queuedScore=candidate;
        this.score=this.queuedScore;this.queuedScore=undefined;this.applyMonitor(this.score);this.randomSource=this.score.randomTimeSource;this.sourceOffset=0;this.setTasks(this.score);this.windows=this.windows.filter(w=>w.at!==this.cycleAt);this.windows.push({at:this.cycleAt,cycle:this.cycle,score:this.score});this.editCommits.push(this.cycleAt);this.lastEditMode='loop';
        this.guardedMutation=undefined;pending?.settle(true,elapsed+(candidate.playbackRange?.from??0),'adopted-at-boundary');
        }
      }
      if(this.index===0&&this.cycleAt<=horizon){
        this.ensureLivingSignals(this.score,this.cycleAt,this.cycleAt+(this.score.period??this.score.duration),this.cycle);
        this.observeCycle(this.score,this.cycleAt,this.cycle);
      }
      if (this.index >= this.tasks.length) {
        if (!this.loop) {
          if (this.context.currentTime>=this.finishAt) this.stop();
          break;
        }
        this.cycleAt+=this.score.period??this.score.duration;this.cycle++; this.index=0;
        if(!this.randomSource&&!this.queuedScore)this.windows.push({at:this.cycleAt,cycle:this.cycle,score:this.score});
if(this.randomSource&&!this.queuedScore){
          const next=this.compileCycle(this.cycle);
          if(next.diagnostics.length){this.failure=next.diagnostics[0].message;this.stop();break;}
          this.score=next;this.setTasks(next);this.windows.push({at:this.cycleAt,cycle:this.cycle,score:next});
        }
        continue;
      }
      const task=this.tasks[this.index];
      if(!task)continue; // A valid silent live draft retains the loop clock, ready to unmute.
      const when=this.cycleAt + task.t;
      if (when > horizon) break;
      this.index++;
      const lateness=Math.max(0,this.context.currentTime-when);if(lateness>.08){this.lateEvents++;if('event' in task&&lateness>=task.event.dur){this.droppedVoices++;continue;}} 
      const at=Math.max(when,this.context.currentTime+.002);
      const output=(id:number|undefined)=>id===undefined?(this.graph??this.master)!:this.outputInstances.get(`${this.cycle}:${id}`)?.input;
      if('bus' in task){
        const destination=output(task.bus.parent);if(!destination)continue;
        const bus=this.createBus(task.bus,at,destination);
        this.outputInstances.set(`${this.cycle}:${task.bus.id}`,bus);this.finishAt=Math.max(this.finishAt,bus.end);
      }else if('circuit' in task){
        const destination=output(task.circuit.outputBus);if(!destination)continue;
        let circuitDestination=destination;if(this.score.speakers&&!this.worldBus(task.circuit.outputBus)){const p=createSpatialPanner(this.context,this.score.speakers,this.inputPlacement(task.circuit.outputBus),{start:0,end:0,duration:0},at,task.circuit.dur,1,this.score.room);p.output.connect(destination);this.spatialNodes.push(...p.nodes);circuitDestination=p.input;}{const instance=createFeedbackCircuit(this.context,task.circuit,at,circuitDestination);this.circuitCam(this.context,task.circuit,instance,at);this.circuitInstances.set(`${this.cycle}:${task.circuit.id}`,instance);}this.finishAt=Math.max(this.finishAt,at+task.circuit.dur);
      }else this.schedule(task.event,at,task.event.feedbackBus===undefined?output(task.event.outputBus):this.circuitInstances.get(`${this.cycle}:${task.event.feedbackBus}`)?.input,lateness>.08?lateness:0);
    }
  }
  private midiSignals=new Map<string,{context:BaseAudioContext;node:ConstantSourceNode}>();private midiValues=new Map<string,number>();
  /** A live controller as a constant signal, −1…1; it glides to each new value in about 10 ms. */
  private midiSignal(channel:number,field:string){const ctx=this.context!,key=`${channel}:${field}`;let signal=this.midiSignals.get(key);if(!signal||signal.context!==ctx){const node=ctx.createConstantSource();node.offset.value=this.midiValues.get(key)??0;node.start();signal={context:ctx,node};this.midiSignals.set(key,signal);}return signal.node;}
  private setMidiValue(channel:number,field:string,value:number){const key=`${channel}:${field}`,v=Math.max(-1,Math.min(1,value));this.midiValues.set(key,v);const signal=this.midiSignals.get(key);if(signal&&this.context&&signal.context===this.context)signal.node.offset.setTargetAtTime(v,this.context.currentTime,.003);}
  /** One stretched scrub step, cached per buffer. A transposed stretch is rendered long enough
   *  for the fastest rate of its glide, then read at that rate. */
  private stretchedStep(ctx:BaseAudioContext,buffer:AudioBuffer,st:import('../core/sequences').ScrubStep,d:number,algorithm:'wsola'|'paul'){
    const bufDur=buffer.duration||0.05,r0=Math.abs(st.speed??1)||1,r1=Math.abs(st.speedEnd??st.speed??1)||1;
    const sourceDur=Math.max(1/buffer.sampleRate,Math.min(bufDur,d/st.stretch!)),startAt=Math.min(Math.max(0,st.pos*bufDur),Math.max(0,bufDur-sourceDur));
    const target=d*Math.max(r0,r1),paul={window:st.stretchWindow,phase:st.stretchPhase,spread:st.stretchSpread,freeze:st.stretchFreeze};
    const key=`${algorithm}:${st.pos.toFixed(6)}:${st.stretch}:${target.toFixed(6)}:${startAt.toFixed(6)}:${paul.window??''}:${paul.phase??''}:${paul.spread??''}:${paul.freeze?'f':''}`;
    let cache=this.stretchedSampleCache.get(buffer);if(!cache){cache=new Map();this.stretchedSampleCache.set(buffer,cache);}
    let stretched=cache.get(key);if(!stretched){stretched=stretchSampleBuffer(ctx,buffer,startAt,sourceDur,target,algorithm,this.score?.seed??3181,paul);if(cache.size>128)cache.clear();cache.set(key,stretched);}
    return stretched;
  }
  /** Stretches of the first loop are computed before Play, one per frame, so the busy wheel can turn. */
  private async prepareStretches(score:CompiledScore,ctx:BaseAudioContext){
    for(const event of score.events){
      const scrub=event.sample?.scrub;if(!scrub?.some(s=>s.stretch!==undefined))continue;
      const buffer=getCachedSampleBuffer(ctx,event.sample!);if(!buffer)continue;
      const steps=resolveScrubSteps(scrub,score.seed,event.id,0),gate=event.dur;
      const autoN=steps.filter(s=>s.hold===undefined).length,held=steps.reduce((a,s)=>a+(s.hold??0),0),autoDur=autoN>0?Math.max(0.01,(gate-held)/autoN):0;
      for(const st of steps){if(st.rest||st.stretch===undefined)continue;const d=st.hold??(autoDur||gate/steps.length);
        await new Promise(resolve=>setTimeout(resolve,0));this.stretchedStep(ctx,buffer,st,d,st.stretchAlgorithm??score.stretch??'wsola');}
    }
  }
  /** W(…) genomes: each source rendered once (mono, 48 kHz, peak 0.9), shared by every loop. */
  private static genomes=new Map<string,Float32Array>();
  private wavesetOutputs=new Map<string,Float32Array>();
  private async prepareWavesets(score:CompiledScore){
    // One genome per distinct node morph: a growth can ask for many, so the cache is
    // pruned to this score instead of evicting a genome the score still needs.
    const needed=new Set<string>();
    for(const event of score.events){
      const spec=event.waveset;if(!spec)continue;const morph=spec.morph?JSON.stringify(spec.morph):'',key=`${score.seed}|${spec.source}|${morph}`;
      needed.add(key);
      if(AudioEngine.genomes.has(key))continue;
      if(needed.size>128){this.lastError='A waveset growth needs more than 128 distinct genomes; reduce the W nodes or the generations.';continue;}
      const {compile}=await import('../core/parser');
      const body=compile(spec.source,score.seed,0,0,false,undefined,spec.morph);if(body.diagnostics.length||!body.events.length)continue;
      const {buffer}=await new AudioEngine().render(body,false,1);
      const left=buffer.getChannelData(0),right=buffer.numberOfChannels>1?buffer.getChannelData(1):left,mono=new Float32Array(buffer.length);
      let peak=0;for(let i=0;i<mono.length;i++){mono[i]=(left[i]+right[i])/2;peak=Math.max(peak,Math.abs(mono[i]));}
      if(peak>0)for(let i=0;i<mono.length;i++)mono[i]*=.9/peak;
      AudioEngine.genomes.set(key,mono);
    }
    if(AudioEngine.genomes.size>Math.max(32,needed.size))for(const key of [...AudioEngine.genomes.keys()])if(!needed.has(key))AudioEngine.genomes.delete(key);
  }
  /** Generation min(loop+1, N) of a W event: seeded by score, event and generation, so a score repeats its lineage. */
  private wavesetOutput(event:NoteEvent,cycle:number){
    const spec=event.waveset!,seed=this.score?.seed??3181,morph=spec.morph?JSON.stringify(spec.morph):'',genome=AudioEngine.genomes.get(`${seed}|${spec.source}|${morph}`);if(!genome)return undefined;
    const generation=Math.min(cycle+1,spec.generations),key=`${seed}|${event.id}|${generation}|${spec.source}|${JSON.stringify(spec.ops)}|${morph}`;
    let out=this.wavesetOutputs.get(key);
    if(!out){out=lineage(genome,spec.ops,(seed^Math.imul(event.id+1,2654435761))>>>0,generation);if(this.wavesetOutputs.size>32)this.wavesetOutputs.delete(this.wavesetOutputs.keys().next().value!);this.wavesetOutputs.set(key,out);}
    return out;
  }
  /** Named voices read by `:name`; recomputed when the score changes. */
  private plotRuns=new Map<number,ReturnType<typeof observeSignals>>();
  private lastPlot:SignalPlotData[]=[];
  get signalPlots(){
    const now=this.context?.currentTime??0;
    return [...this.plotRuns.values()].filter(run=>run.at<=now).at(-1)?.traces??this.lastPlot;
  }
  private refreshPlotObservers(score:CompiledScore){
    for(const run of this.plotRuns.values())run.dispose();this.plotRuns.clear();this.lastPlot=[];
    if(!this.running||!this.context||!score.signalPlot)return;
    if(scoreUsesInput(score,true)&&!this.inputReady){this.lastError='Press Play to enable microphone input for the signal plot.';return;}
    for(const voice of this.voices)if(voice.event.voiceName&&this.voiceSourceNames().has(voice.event.voiceName))voice.gain.connect(this.voiceTap(voice.event.voiceName));
    const window=this.windowAt(this.context.currentTime)??this.windows[0];if(window)this.observeCycle(score,window.at,window.cycle);
  }
  private observeCycle(score:CompiledScore,at:number,cycle:number){
    if(this.offline||!score.signalPlot||this.plotRuns.has(cycle)||!this.context)return;
    for(const [key,run] of this.plotRuns)if(run.end<this.context.currentTime){this.lastPlot=run.traces;run.dispose();this.plotRuns.delete(key);}
    const end=at+(score.period??score.duration),start=Math.max(at,this.context.currentTime+.002);if(start>=end)return;
    this.ensureLivingSignals(score,at,end,cycle);
    const run=observeSignals(score.signalPlot,{ctx:this.context,at:start,end,age:start-at,seed:score.seed,eventId:0,cycle,nodes:[],input:channel=>this.inputChannels[channel-1],voice:name=>this.voiceTap(name),living:name=>this.livingTap(name)});
    this.plotRuns.set(cycle,run);
    while(this.plotRuns.size>4){const first=this.plotRuns.entries().next().value!;this.lastPlot=first[1].traces;first[1].dispose();this.plotRuns.delete(first[0]);}
  }
  private voiceSourceNames(){if(this.tapsFor!==this.score){this.tapsFor=this.score;this.tappedVoices=voiceSources([...(this.score?.events??[]),{paramMods:this.offline?[]:this.score?.signalPlot?.traces.map(t=>({link:t.link}))},...(this.score?.outputBuses??[]).map(b=>({paramMods:b.effects.flatMap(e=>e.mod?[{link:e.mod}]:[])})),...(this.score?.livingSignals??[]).map(s=>({paramMods:[{link:{kind:'formula' as const,expression:s.expression,inputs:s.inputs,depth:{start:1,end:1,duration:0}}}]}))]);}return this.tappedVoices;}
  /** One shared GainNode per named voice and context: every event of that voice feeds it. */
  private voiceTap(name:string){const ctx=this.context!;let tap=this.voiceTaps.get(name);if(!tap||tap.context!==ctx){tap={context:ctx,node:ctx.createGain()};this.voiceTaps.set(name,tap);}return tap.node;}
  private disposeLivingSignals(){
    for(const tap of [...this.livingTaps.values(),...this.retiredLivingTaps])
      {const control=(tap as {control?:ConstantSourceNode}).control;if(control)try{control.stop();}catch{}tap.nodes.forEach(node=>node.disconnect());}
    this.livingTaps.clear();this.retiredLivingTaps=[];
  }
  private livingTap(name:string){return this.livingTaps.get(name)?.node;}
  private probeState?:{name:string;tap:AudioNode;node:AnalyserNode;buffer:Float32Array<ArrayBuffer>};
  /** Hover probe: one analyser on one living signal at a time; value now and range over ~20 ms. */
  probe(name?:string){
    const tap=name&&this.running?this.livingTap(name):undefined;
    if(this.probeState&&(this.probeState.tap!==tap)){this.probeState.node.disconnect();try{this.probeState.tap.disconnect(this.probeState.node);}catch{}this.probeState=undefined;}
    if(!tap||!this.context||!name)return undefined;
    if(!this.probeState){const node=this.context.createAnalyser();node.fftSize=1024;tap.connect(node);this.probeState={name,tap,node,buffer:new Float32Array(1024)};}
    const {node,buffer}=this.probeState;node.getFloatTimeDomainData(buffer);let min=Infinity,max=-Infinity;for(const v of buffer){if(v<min)min=v;if(v>max)max=v;}
    return {value:buffer[buffer.length-1],min,max};
  }
  /** Console `set` values that outlive structural rebuilds until the score edits that control or Play restarts. */
  private controlOverrides=new Map<string,number>();
  /** Controls ($name=[=number]) of the playing score with their current values. */
  controls(){const out:{name:string;value:number}[]=[];for(const s of this.score?.livingSignals??[])if(isControl(s)){const node=this.livingTaps.get(s.name)?.control;out.push({name:s.name,value:node?node.offset.value:this.controlOverrides.get(s.name)??s.expression.value});}return out;}
  /** SC `.set`: glide a running control, keeping every DSP state. Returns the unknown names. */
  setControls(values:Record<string,number>,lag=.05,moves:Record<string,{from?:number;seconds?:number}>={}){
    const known=new Set(this.controls().map(c=>c.name)),unknown=Object.keys(values).filter(k=>!known.has(k));if(unknown.length)return unknown;
    for(const [name,value] of Object.entries(values)){const move=moves[name];this.controlOverrides.set(name,value);this.glideControl(name,value,move?.seconds??lag,move?.from);}
    return [];
  }
  /** Glide to `value` over `lag` s; with `from`, jump there first (the a of a>b'dur). */
  private glideControl(name:string,value:number,lag:number,from?:number){
    const node=this.livingTaps.get(name)?.control;if(!node||!this.context)return;
    const now=this.context.currentTime,p=node.offset;p.cancelScheduledValues(now);p.setValueAtTime(from??p.value,now);
    if(lag>0)p.linearRampToValueAtTime(value,now+lag);else p.setValueAtTime(value,now);
  }
  /** One process per living signal for the transport window; later readers share that tap. */
  private ensureLivingSignals(score:CompiledScore,at:number,end:number,cycle:number){
    if(!score.livingSignals?.length||!this.context)return;
    const ctx=this.context,age=0;
    const resolveInput=(input:import('../core/types').SignalInput,nodes:AudioNode[]):AudioNode|undefined=>{
      if(input.kind==='input')return this.inputChannels[input.channel-1];
      if(input.kind==='living'){
        const tap=this.livingTap(input.name);if(!tap)return undefined;
        const delay=ctx.createDelay(.05);delay.delayTime.value=128/ctx.sampleRate;tap.connect(delay);nodes.push(delay);return delay;
      }
      const tap=this.voiceTap(input.name);
      const delay=ctx.createDelay(.05);delay.delayTime.value=128/ctx.sampleRate;tap.connect(delay);nodes.push(delay);return delay;
    };
    // Seeds count formulas only, so adding a control never reshuffles the noise of the others.
    let formulaIndex=0;
    for(const spec of score.livingSignals){
      const key=spec.name,i=isControl(spec)?-1:formulaIndex++;
      const prior=this.livingTaps.get(key);
      if(prior&&prior.context===ctx&&prior.at===at)continue;
      if(isControl(spec)){
        // A control is one node for the whole run, like a Synth argument: windows reuse it, `set` moves it.
        if(prior?.context===ctx&&prior.control){prior.at=at;prior.end=end;if(prior.value!==spec.expression.value){prior.value=spec.expression.value;this.controlOverrides.delete(key);this.glideControl(key,spec.expression.value,this.hotEditSeconds);}continue;}
        const node=ctx.createConstantSource();node.offset.value=this.controlOverrides.get(key)??spec.expression.value;node.start();
        this.livingTaps.set(key,{context:ctx,node,nodes:[node],at,end,control:node,value:spec.expression.value});continue;
      }
      // Scheduling the next window happens ahead of the audible clock. Existing
      // readers still need the prior node until that window has finished.
      if(prior)this.retiredLivingTaps.push({nodes:prior.nodes,end:Math.min(prior.end,at)+.1});
      const nodes:AudioNode[]=[];
      const inputs=spec.inputs.map(input=>resolveInput(input,nodes));
      const node=processSignal(ctx,inputs,spec.inputs,spec.expression,at,end,age,((score.seed>>>0)^Math.imul(i+1,2654435761)^Math.imul(cycle+1,40503))>>>0);
      nodes.push(node);
      this.livingTaps.set(key,{context:ctx,node,nodes,at,end});
    }
  }
  private ramp(param: AudioParam, ramp: Ramp, at: number, scale = 1) {
    automate(param,ramp,at,scale);
  }
  private impulse(seed: number,amount:number,roomSize?:number) {
    const key=`${seed}:${amount}:${roomSize??''}`;if (this.impulses.has(key)) return this.impulses.get(key)!;
    const duration=roomSize!==undefined?roomSize:reverbSeconds(amount);
    const ctx=this.context!, buffer=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate), random=rng(seed);
    for (let c=0;c<2;c++) { const data=buffer.getChannelData(c); for(let i=0;i<data.length;i++) data[i]=(random()*2-1)*Math.exp(-6.91*i/data.length)*Math.min(1,(data.length-i)/(ctx.sampleRate*.01)); }
    if(this.impulses.size>=16)this.impulses.delete(this.impulses.keys().next().value!);
    this.impulses.set(key,buffer); return buffer;
  }
  private schedule(event: NoteEvent, at: number,destination:AudioNode|undefined=this.graph??this.master,age=0,cycle=this.cycle):{source:AudioScheduledSourceNode;nodes:AudioNode[]}|undefined {
    if(!destination)return;
    if(probabilisticSilence(event.restGates,this.score!.seed,cycle))return;
    if(event.waveOptions)event={...event,wave:timbreForCycle(event.waveOptions,this.score!.seed,event.id,cycle)};
    if(event.durationRange)event={...event,dur:event.durationChoices?event.durationChoices[Math.min(event.durationChoices.length-1,Math.floor(durationForCycle([0,event.durationChoices.length],this.score!.seed,event.id,cycle)))]:durationForCycle(event.durationRange,this.score!.seed,event.id,cycle)};
    if(event.freqRange||event.freqEndRange)event={...event,freq:frequencyRampForCycle(event,this.score!.seed,cycle)};
    if(event.durationPeriods)event={...event,dur:event.durationPeriods/Math.max(1,event.freq.start)};
    if(event.waveset&&!event.waveset.gateExplicit){const out=this.wavesetOutput(event,cycle);if(out)event={...event,dur:Math.max(.01,out.length/48000-age)};}
    if(event.panRandom)event={...event,pan:panForCycle(event.pan,event.panRandom,this.score!.seed,event.id,cycle,event.dur)};
    const original=event;
    if(age)event={...event,...(event.spatial?{spatial:{...event.spatial,values:event.spatial.values.map(v=>sliceRamp(v,age))}}:{}),dur:event.dur-age,freq:sliceRamp(event.freq,age),pan:sliceRamp(event.pan,age),volume:sliceRamp(event.volume,age),index:sliceRamp(event.index,age),pulseWidth:event.pulseWidth&&sliceRamp(event.pulseWidth,age),filter:event.filter&&sliceRamp(event.filter,age),delay:event.delay&&sliceRamp(event.delay,age),vocoderMix:event.vocoderMix&&sliceRamp(event.vocoderMix,age),modulation:event.modulation&&sliceRamp(event.modulation,age),skew:event.skew&&sliceRamp(event.skew,age),fmModulators:sliceFm(event.fmModulators,age)};
    if (!this.offline && this.voices.size >= 256) { this.droppedVoices++; return; }
    const ctx=this.context!, end=at+event.dur, gain=ctx.createGain(), volume=ctx.createGain(), pan=ctx.createStereoPanner();
    gain.gain.value=0;// silent before the onset, also for worklet sources that run as soon as they exist
    this.finishAt=Math.max(this.finishAt,end+reverbTail(event,event.reverb)+(event.delay?delayTail(rampPeak(event.delay),event.combDecay):0)+(event.resonator?resonatorTail(event.resonator):0));
    const clocks:ReturnType<typeof chopClock>[]=[];
    const nodes: AudioNode[]=[gain,volume,pan];
    const spatial=this.score?.speakers&&event.feedbackBus===undefined&&!this.worldBus(event.outputBus)?createSpatialPanner(ctx,this.score.speakers,this.voicePlacement(event),event.pan,at,event.dur,1,this.score.room):undefined;
    const voiceDestination=spatial?spatial.input:destination;if(spatial){spatial.output.connect(destination);nodes.push(...spatial.nodes);}
    const sampleVocoder=!!(event.sample&&event.modulation);
    const volumeScale=event.inputChannel?1/9:event.wave==='z'?.9/9:event.lyrics?(event.lyrics.vocoder?.5/9:.9/9):event.sample?(sampleVocoder?.35/9:1/9):.16/9;
    const updates:((next:NoteEvent,now:number,age:number)=>void)[]=[(next,now,age)=>{updateAutomation(volume.gain,next.volume,now,age,volumeScale);if(spatial)spatial.update(this.voicePlacement(next),next.pan,now,age);else updateAutomation(pan.pan,next.pan,now,age);}];
    let pitchParam:AudioParam|undefined;
    let source: AudioScheduledSourceNode;let wavesetOffset:number|undefined;
    if(event.waveset){
      // W: the mutated genome of this loop, played as a buffer through the ordinary voice chain.
      const data=this.wavesetOutput(event,cycle)??new Float32Array(480),buffer=ctx.createBuffer(1,Math.max(1,data.length),48000);buffer.getChannelData(0).set(data);
      const player=ctx.createBufferSource();player.buffer=buffer;source=player;wavesetOffset=Math.min(age,buffer.duration);
    }else if(event.cloud){
      const cloud=cloudSource(ctx,event,at,this.score!.seed,cycle,age);source=cloud.source;nodes.push(cloud.node);
    }else if(event.visualField){
      const field=age?{...event.visualField,age:(event.visualField.age??0)+age}:event.visualField;
      const audio=nativeVisualAudio(ctx,{...event,visualField:field},at,this.score!.seed);source=audio.source;nodes.push(audio.node);updates.push(audio.update);
    }else if(event.sample){
      const pitched=getPitchedSample(event.sample,event.sampleExplicitFreq&&event.freq.start>0?event.freq.start:undefined);
      let buffer=pitched?pitched.buffer:getCachedSampleBuffer(ctx,event.sample);
      if(!buffer){
        // trigger async load if not ready
        loadSampleBuffer(ctx,event.sample).catch(()=>{});
        buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*0.05),ctx.sampleRate);
      }
      const baseFreq=220;
      const pitchRate=pitched?pitched.rate:(event.sample&&!event.sampleExplicitFreq?1:(event.freq.start>0?event.freq.start/baseFreq:1));
      if(event.sample.scrub?.length){
        // Tape-loop scrub: play the file from each written position for its slice of the gate, at its own speed.
        const steps=resolveScrubSteps(event.sample.scrub,this.score?.seed??3181,event.id,cycle),bufDur=buffer.duration||0.05,gate=event.dur;
        const autoN=steps.filter(s=>s.hold===undefined).length,held=steps.reduce((a,s)=>a+(s.hold??0),0);
        const autoDur=autoN>0?Math.max(0.01,(gate-held)/autoN):0;
        const out=ctx.createGain();nodes.push(out);const live:AudioBufferSourceNode[]=[];
        const proxy={
          connect:out.connect.bind(out),disconnect:out.disconnect.bind(out),onended:null as (()=>void)|null,
          start:(when:number)=>{let c=0;for(const st of steps){const d=st.hold??(autoDur||gate/steps.length);if(!st.rest){const src=ctx.createBufferSource();const s0=(st.speed??1)*pitchRate,s1=(st.speedEnd??(st.speed??1))*pitchRate,reverse=s0<0,r0=Math.abs(s0)||1,r1=Math.abs(s1)||1;const glide=(t:number)=>{src.playbackRate.setValueAtTime(r0,t);if(r1!==r0){if(st.speedCurve==='exp')src.playbackRate.exponentialRampToValueAtTime(r1,t+d);else src.playbackRate.linearRampToValueAtTime(r1,t+d);}};let buf=buffer;if(st.stretch!==undefined){const algorithm=st.stretchAlgorithm??this.score?.stretch??'wsola';const stretched=this.stretchedStep(ctx,buffer,st,d,algorithm);buf=reverse?reversedBuffer(ctx,stretched):stretched;src.buffer=buf;glide(when+c);src.connect(out);try{src.start(when+c);src.stop(when+c+d);}catch{}live.push(src);c+=d;continue;}if(reverse){try{buf=reversedBuffer(ctx,buffer);}catch{buf=buffer;}}src.buffer=buf;glide(when+c);src.connect(out);const pos=reverse?1-st.pos:st.pos;const off=Math.min(Math.max(0,pos*bufDur),Math.max(0,bufDur-0.005));try{src.start(when+c,off);src.stop(when+c+d);}catch{}live.push(src);}c+=d;}},
          stop:(when:number)=>{for(const s of live)try{s.stop(when);}catch{}}
        };
        source=proxy as unknown as AudioScheduledSourceNode;
      }else{
      const sampleSource=ctx.createBufferSource();sampleSource.buffer=buffer;
      const rate=pitchRate;
      const slice=event.sample.slice;
      sampleSource.playbackRate.value=rate;
      const offset=(slice?.start??0)+age*rate;
      nodes.push(sampleSource);
      // A sample can vocode a tuned carrier: s[...]:s220 feeds the break in as the modulator.
      let sampleOut:AudioNode=sampleSource,sampleCarrier:OscillatorNode|undefined;
      if(sampleVocoder&&event.modulation){
        sampleCarrier=ctx.createOscillator();sampleCarrier.setPeriodicWave(lyricCarrier(ctx,event.modulatorWave||'s'));this.ramp(sampleCarrier.frequency,event.modulation,at,1);
        const vocoder=lyricVocoder(ctx,sampleSource,sampleCarrier),blend=vocoderBlend(ctx,sampleSource,vocoder.output,event.vocoderMix??{start:9,end:9,duration:0},at);
        nodes.push(sampleCarrier,...vocoder.nodes,...blend.nodes);sampleOut=blend.output;
        updates.push((next,now,age)=>{blend.update(next.vocoderMix??{start:9,end:9,duration:0},now,age);if(next.modulation)updateAutomation(sampleCarrier!.frequency,next.modulation,now,age);});
      }
      const proxy={
        connect:sampleOut.connect.bind(sampleOut),
        disconnect:sampleOut.disconnect.bind(sampleOut),
        onended:null as (()=>void)|null,
        start:(when:number)=>{if(slice)sampleSource.start(when,offset,slice.duration);else sampleSource.start(when,offset);sampleCarrier?.start(when);},
        stop:(when:number)=>{sampleSource.stop(when);sampleCarrier?.stop(when);}
      };
      sampleSource.onended=()=>proxy.onended?.();
      source=proxy as unknown as AudioScheduledSourceNode;
      updates.push((next,now,age)=>{
        if(next.freq.start>20&&!sampleVocoder){
          const nextRate=pitched?(next.sampleExplicitFreq?next.freq.start/pitched.rootHz:1):next.freq.start/baseFreq;
          sampleSource.playbackRate.setValueAtTime(nextRate,now);
        }
      });
      }
    }else if(event.lyrics){
      const buffer=this.lyricBuffers.get(lyricKey(event.lyrics));if(!buffer)return;
      const from=event.lyrics.from??0,to=event.lyrics.to??1;
      const speech=ctx.createBufferSource();
      const shape=prosodyShape(event.lyrics.prosody);
      let playBuffer=buffer,offset=buffer.duration*from+age;
      if(typeof buffer.getChannelData==='function'&&typeof ctx.createBuffer==='function'){
        const key=`${lyricKey(event.lyrics)}:${shape.pitch}:${from.toFixed(4)}:${to.toFixed(4)}:${original.dur.toFixed(4)}`;
        let stretched=this.stretchedLyricCache.get(key);
        if(!stretched){
          stretched=stretchAudioSlice(ctx,pitchedBuffer(ctx,buffer,shape.pitch),from,to,original.dur);
          if(this.stretchedLyricCache.size>256)this.stretchedLyricCache.clear();
          this.stretchedLyricCache.set(key,stretched);
        }
        playBuffer=stretched;
        offset=age;
      }
      speech.buffer=playBuffer;
      speech.playbackRate.value=1;nodes.push(speech);
      let output:AudioNode=speech,carrier:OscillatorNode|undefined;const prosodySources:AudioScheduledSourceNode[]=[];
      if(event.lyrics.prosody?.length){const chain=prosodyChain(ctx,speech,shape);nodes.push(...chain.nodes);prosodySources.push(...chain.sources);output=chain.output;}
      if(event.lyrics.vocoder){
        carrier=ctx.createOscillator();carrier.setPeriodicWave(lyricCarrier(ctx,event.wave));this.ramp(carrier.frequency,event.freq,at,1);
        const vocoder=lyricVocoder(ctx,output,carrier),blend=vocoderBlend(ctx,output,vocoder.output,event.vocoderMix??{start:9,end:9,duration:0},at);nodes.push(carrier,...vocoder.nodes,...blend.nodes);output=blend.output;updates.push((next,now,age)=>blend.update(next.vocoderMix??{start:9,end:9,duration:0},now,age));
        updates.push((next,now,age)=>updateAutomation(carrier!.frequency,next.freq,now,age));
      }
      const proxy={connect:output.connect.bind(output),disconnect:output.disconnect.bind(output),onended:null as (()=>void)|null,start:(when:number)=>{speech.start(when,offset);carrier?.start(when);for(const p of prosodySources)p.start(when);},stop:(when:number)=>{speech.stop(when);carrier?.stop(when);for(const p of prosodySources)p.stop(when);}};
      speech.onended=()=>proxy.onended?.();source=proxy as unknown as AudioScheduledSourceNode;
    }else if(event.inputChannel){
      const tap=ctx.createGain();tap.gain.setValueAtTime(0,ctx.currentTime);const channel=this.inputChannels[event.inputChannel-1];channel?.connect(tap);nodes.push(tap);let timer:ReturnType<typeof setTimeout>|undefined;
      const proxy={connect:tap.connect.bind(tap),disconnect:tap.disconnect.bind(tap),onended:null as (()=>void)|null,start:(when:number)=>tap.gain.setValueAtTime(1,when),stop:(when:number)=>{tap.gain.setValueAtTime(0,when);if(timer)clearTimeout(timer);timer=setTimeout(()=>{try{channel?.disconnect(tap);}catch{}proxy.onended?.();},Math.max(0,when-ctx.currentTime)*1000);}};source=proxy as unknown as AudioScheduledSourceNode;
    }else if (event.wave==='k'&&event.modal&&event.modal.family==='bowed'){
      // A bowed string. The bow owns the spectrum while it moves, so the voice
      // is one oscillator carrying the contact-point harmonic law
      // |sin(n·π·β)|/n (β = bow position), shaped by a small body-resonance
      // bank and held by the written gate. There is no per-mode decay.
      const body=ctx.createGain();body.gain.value=.9;
      const clock=ctx.createConstantSource();clock.offset.value=0;
      const osc=ctx.createOscillator();
      const real=new Float32Array(event.modal.modes.length+1),imag=new Float32Array(event.modal.modes.length+1);
      event.modal.modes.forEach((mode,index)=>{imag[index+1]=mode.amp;});
      osc.setPeriodicWave(ctx.createPeriodicWave(real,imag));
      osc.frequency.setValueAtTime(Math.min(20000,event.freq.start),at);
      let tail:AudioNode=osc;
      for(const [frequency,gain,q] of [[280,4,1.2],[460,3,1],[2800,3,.9]] as const){
        const resonance=ctx.createBiquadFilter();resonance.type='peaking';resonance.frequency.value=frequency;resonance.gain.value=gain;resonance.Q.value=q;
        tail.connect(resonance);tail=resonance;nodes.push(resonance);
      }
      tail.connect(body);
      nodes.push(osc,body,clock);
      const proxy={
        connect:body.connect.bind(body),disconnect:body.disconnect.bind(body),
        start:(when:number)=>{clock.start(when);osc.start(when);},
        stop:(when:number)=>{clock.stop(when);try{osc.stop(when);}catch{}},
        onended:null as (()=>void)|null,
      };
      clock.onended=()=>proxy.onended?.();
      source=proxy as unknown as AudioScheduledSourceNode;
      updates.push((next,now)=>{if(next.freq.start!==event.freq.start)osc.frequency.setTargetAtTime(Math.min(20000,next.freq.start),now,.01);});
    }else if (event.wave==='k'&&event.modal){
      // A struck body. The compiler supplies the mode table (ratio / amplitude /
      // decay relative to the gate); the engine multiplies the ratios by the
      // sounding f0 and each decay by the event's gate. Each mode is one sine
      // with its own exponential T60, plus a short contact transient.
      const body=ctx.createGain();body.gain.value=1;
      const clock=ctx.createConstantSource();clock.offset.value=0;
      const oscillators:{osc:OscillatorNode;ratio:number}[]=[];
      for(const mode of event.modal.modes){
        const osc=ctx.createOscillator();osc.type='sine';
        osc.frequency.setValueAtTime(Math.min(20000,mode.ratio*event.freq.start),at);
        const peak=Math.max(1e-4,mode.amp);
        const decay=Math.max(.01,event.dur*mode.decay);
        const g=ctx.createGain();
        g.gain.setValueAtTime(peak,at);
        g.gain.exponentialRampToValueAtTime(peak*.001,at+decay);
        osc.connect(g).connect(body);
        oscillators.push({osc,ratio:mode.ratio});
        nodes.push(osc,g);
      }
      // Contact noise: the strike itself, 3 ms, seeded by score and event.
      const clickLength=Math.max(2,Math.round(ctx.sampleRate*.003));
      const clickBuffer=ctx.createBuffer(1,clickLength,ctx.sampleRate);
      const clickRandom=rng((this.score!.seed+event.id*7919)>>>0),clickData=clickBuffer.getChannelData(0);
      for(let i=0;i<clickLength;i++){const t=i/clickLength;clickData[i]=(clickRandom()*2-1)*(1-t)**3;}
      const click=ctx.createBufferSource();click.buffer=clickBuffer;
      const contact=ctx.createBiquadFilter();contact.type='highpass';contact.frequency.value=Math.min(9000,Math.max(300,event.freq.start*2));
      const contactGain=ctx.createGain();contactGain.gain.value=.22;
      click.connect(contact).connect(contactGain).connect(body);
      nodes.push(body,clock,click,contact,contactGain);
      const proxy={
        connect:body.connect.bind(body),disconnect:body.disconnect.bind(body),
        start:(when:number)=>{clock.start(when);click.start(when);for(const {osc} of oscillators)osc.start(when);},
        stop:(when:number)=>{clock.stop(when);for(const {osc} of oscillators)try{osc.stop(when);}catch{}},
        onended:null as (()=>void)|null,
      };
      clock.onended=()=>proxy.onended?.();
      source=proxy as unknown as AudioScheduledSourceNode;
      updates.push((next,now)=>{if(next.freq.start===event.freq.start)return;for(const {osc,ratio} of oscillators)osc.frequency.setTargetAtTime(Math.min(20000,ratio*next.freq.start),now,.01);});
    }else if (event.wave==='n'&&event.noiseChaos!==undefined) {
      // The pair advances for the whole gate. A looped buffer would restart the map.
      const crackle=createCrackle(ctx,at,event.noiseChaos,crackleStart(this.score!.seed,event.id));
      source=crackle;nodes.push(crackle.node);
    }else if (event.wave==='n') {
      const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*Math.min(2,event.dur)),ctx.sampleRate);
      const data=buffer.getChannelData(0),random=rng((this.score!.seed+event.id*997)>>>0);
      let last=0, pink=0;
      for (let i=0;i<data.length;i++) {
        const white=random()*2-1;
        last=(last+.02*white)/1.02; pink=.98*pink+.12*white;
        data[i]=event.freq.start===3 ? last*3.5 : event.freq.start===2 ? pink : white;
      }
      const noise=ctx.createBufferSource(); noise.buffer=buffer; noise.loop=true;
      if(event.chord||event.freq.start>=20){
        const resonator=ctx.createBiquadFilter();resonator.type='bandpass';
        resonator.frequency.value=event.freq.start;resonator.Q.value=24;
        noise.connect(resonator);
        const proxy={connect:resonator.connect.bind(resonator),disconnect:resonator.disconnect.bind(resonator),start:(when:number)=>noise.start(when),stop:(when:number)=>noise.stop(when),onended:null as (()=>void)|null};
        noise.onended=()=>proxy.onended?.();source=proxy as unknown as AudioScheduledSourceNode;
        nodes.push(resonator,noise);
      } else {
        source=noise;
      }
    } else if(event.wave==='z'&&(event.pm||event.z)){
      // Open pulse-PM voice (z), one AudioWorklet per voice; the legacy tweet form maps onto it.
      const spec=event.pm??pulsePmFromTweet(event.z!);
      const workletNode=new AudioWorkletNode(ctx,'sc-tweet',{
        numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],
        processorOptions:{rates:spec.rates,follow:spec.follow,source:spec.source,seed:(event.id+1)*2654435761,startAt:Math.round(at*ctx.sampleRate)},
        parameterData:{base:spec.base,jump:spec.jumpRamp?.start??spec.jump,leak:spec.leakRamp?.start??spec.leak,beta:event.index.start,feedback:spec.feedback,drive:spec.drive,delaySamples:spec.delaySamples},
      });
      const beta=workletNode.parameters.get('beta');if(beta&&spec.source!=='none')automate(beta,event.index,at);
      const jumpParameter=workletNode.parameters.get('jump');if(jumpParameter&&spec.jumpRamp)automate(jumpParameter,spec.jumpRamp,at);
      const leakParameter=workletNode.parameters.get('leak');if(leakParameter&&spec.leakRamp)automate(leakParameter,spec.leakRamp,at);
      const proxy={
        connect:workletNode.connect.bind(workletNode),
        disconnect:workletNode.disconnect.bind(workletNode),
        start:()=>{/* silent until processorOptions.startAt */},
        stop:(when:number)=>{try{workletNode.port.postMessage({stopAt:Math.ceil(when*ctx.sampleRate)});}catch{/* already gone */}},
        onended:null as (()=>void)|null,
      };
      setTimeout(()=>proxy.onended?.(),Math.max(0,(end-ctx.currentTime)*1000)+80);
      nodes.push(workletNode);
      updates.push((next)=>{
        if(!next.pm&&!next.z)return;
        const parameters=workletNode.parameters,z=next.pm??pulsePmFromTweet(next.z!);
        const pairs:[string,number][]=[['base',z.base],['jump',z.jump],['leak',z.leak],['feedback',z.feedback],['drive',z.drive],['delaySamples',z.delaySamples]];
        for(const [name,value] of pairs){const parameter=parameters.get(name);if(!parameter)continue;if(name==='jump'&&z.jumpRamp){updateAutomation(parameter,z.jumpRamp,ctx.currentTime,0);continue;}if(name==='leak'&&z.leakRamp){updateAutomation(parameter,z.leakRamp,ctx.currentTime,0);continue;}parameter.setValueAtTime(value,ctx.currentTime);}
      });
      source=proxy as unknown as AudioScheduledSourceNode;
    } else if(event.tableCarrier){
      const table=tableSource(ctx,{...event.tableCarrier,scale:1,shifter:undefined},at,end,nodes,(param,value,when,scale)=>this.ramp(param,value,when,scale));
      const proxy={connect:table.connect.bind(table),disconnect:table.disconnect.bind(table),onended:null as (()=>void)|null,start:()=>{},stop:()=>{}};
      setTimeout(()=>proxy.onended?.(),Math.max(0,(end-ctx.currentTime)*1000)+80);
      source=proxy as unknown as AudioScheduledSourceNode;
    } else if(event.phaseModulation&&phaseWorkletReady(ctx)&&!event.pulseWidth&&event.generatorMix===undefined&&!event.skew&&event.wave!=='y'&&'staq'.includes(event.wave)){
      const carrier=createPhaseOsc(ctx,event.wave as 's'|'t'|'a'|'q',at,end);
      const stops:(()=>void)[]=[carrier.stop];
      nodes.push(carrier.node);
      this.ramp(carrier.frequency,event.freq,at,1);
      updates.push((next,now,age)=>updateAutomation(carrier.frequency,next.freq,now,age));
      if(event.tableModulator)tableSource(ctx,event.tableModulator,at,end,nodes,(param,value,when,scale)=>this.ramp(param,value,when,scale)).connect(carrier.node);
      const waveType=(wave:string)=>({s:'sine',t:'triangle',a:'sawtooth',q:'square'} as const)[wave as 's'|'t'|'a'|'q'];
      const modulator=(wave:string,freq:import('../core/types').Ramp,index:import('../core/types').Ramp,parent:AudioNode,subs?:{wave:string;freq:import('../core/types').Ramp;index:import('../core/types').Ramp}[])=>{
        let output:AudioNode;
        if(subs?.length){
          const pmod=createPhaseOsc(ctx,wave as 's'|'t'|'a'|'q',at,end);stops.push(pmod.stop);nodes.push(pmod.node);
          this.ramp(pmod.frequency,freq,at,1);output=pmod.node;
          for(const sub of subs)modulator(sub.wave,sub.freq,sub.index,pmod.node);
        }else{
          const osc=ctx.createOscillator();osc.type=waveType(wave);this.ramp(osc.frequency,freq,at,1);osc.start(at);osc.stop(end);nodes.push(osc);output=osc;
        }
        const depth=ctx.createGain();this.ramp(depth.gain,index,at,1);output.connect(depth).connect(parent);nodes.push(depth);
      };
      if(event.modulation)modulator(event.modulatorWave||'s',event.modulation,event.index,carrier.node,event.subModulators as {wave:string;freq:import('../core/types').Ramp;index:import('../core/types').Ramp}[]|undefined);
      for(const operator of event.fmModulators??[])modulator(operator.wave||'s',operator.freq,operator.index,carrier.node,operator.modulators);
      const proxy={
        connect:carrier.node.connect.bind(carrier.node),disconnect:carrier.node.disconnect.bind(carrier.node),onended:null as (()=>void)|null,
        start:()=>{},
        stop:(when:number)=>{for(const stop of stops)stop();},
      };
      setTimeout(()=>proxy.onended?.(),Math.max(0,(end-ctx.currentTime)*1000)+80);
      source=proxy as unknown as AudioScheduledSourceNode;
    } else if(event.wave==='s'&&event.freq.start===0&&event.freq.end===0&&!event.freq.points?.some(p=>p.value!==0)){
      // Unity carrier: ConstantSource(1) × volume formula yields the formula as audio (shared bp($src,…), etc.).
      const dc=ctx.createConstantSource();dc.offset.value=1;source=dc;
    } else {
      const pwm=event.pulseWidth?createPulse(ctx,at):undefined,osc=pwm??ctx.createOscillator(),morph=event.generatorMix===undefined?undefined:generatorWaves(ctx,event.generatorMix);
      if(pwm){this.ramp(pwm.width,event.pulseWidth!,at,1);nodes.push(pwm.node);updates.push((next,now,age)=>{if(next.pulseWidth)updateAutomation(pwm.width,next.pulseWidth,now,age);});}
      else if(morph)(osc as OscillatorNode).setPeriodicWave(morph.carrier);
      else if(event.wave==='y'){
        // Vocal tract: glottal source, a light 5.2 Hz vibrato, then the vowel formant bank.
        (osc as OscillatorNode).setPeriodicWave(vocalWave(ctx));
        const vibrato=ctx.createOscillator(),depth=ctx.createGain();
        vibrato.type='sine';vibrato.frequency.value=5.2;depth.gain.value=Math.max(.2,event.freq.start*.004);
        vibrato.connect(depth).connect(osc.frequency);vibrato.start(at);vibrato.stop(end);
        nodes.push(vibrato,depth);
      }
      else (osc as OscillatorNode).type=({s:'sine',t:'triangle',a:'sawtooth',q:'square'} as const)[event.wave as 's'|'t'|'a'|'q'];
      source=osc;pitchParam=osc.detune;
      // One shared skew signal multiplies every nominal frequency of the graph.
      let skewSource:ConstantSourceNode|undefined;
      if(event.skew){skewSource=ctx.createConstantSource();this.ramp(skewSource.offset,skewDelta(event.skew),at,1);skewSource.start(at);skewSource.stop(end);nodes.push(skewSource);}
      const routeFrequency=(target:{frequency:AudioParam},ramp:Ramp,nextRamp:(next:NoteEvent)=>Ramp|undefined)=>{
        if(!skewSource){this.ramp(target.frequency,ramp,at,1);updates.push((next,now,age)=>{const nextValue=nextRamp(next);if(nextValue)updateAutomation(target.frequency,nextValue,now,age);});return;}
        const nominal=ctx.createConstantSource();this.ramp(nominal.offset,ramp,at,1);nominal.start(at);nominal.stop(end);
        const multiply=ctx.createGain();multiply.gain.value=1;target.frequency.value=0;skewSource.connect(multiply.gain);nominal.connect(multiply).connect(target.frequency);
        nodes.push(nominal,multiply);
        updates.push((next,now,age)=>{if(next.skew)updateAutomation(skewSource!.offset,skewDelta(next.skew),now,age);const nextValue=nextRamp(next);if(nextValue)updateAutomation(nominal.offset,nextValue,now,age);});
      };
      routeFrequency(osc,event.freq,next=>next.freq);
      if(event.tableModulator&&!pwm&&!morph&&event.wave!=='y')tableSource(ctx,event.tableModulator,at,end,nodes,(param,value,when,scale)=>this.ramp(param,value,when,scale)).connect(osc.frequency);
      if(event.fmModulators?.length){
        const build=(parent:{frequency:AudioParam},operators:FmOperator[],path:number[])=>{
          operators.forEach((operator,index)=>{
            const mod=ctx.createOscillator();mod.type=({s:'sine',t:'triangle',a:'sawtooth',q:'square'} as const)[operator.wave||'s'];
            routeFrequency(mod,operator.freq,next=>fmOperatorAt(next.fmModulators,path.concat(index))?.freq);
            const depth=ctx.createGain();this.ramp(depth.gain,operator.index,at,operator.freq.start);
            mod.connect(depth).connect(parent.frequency);mod.start(at);mod.stop(end);nodes.push(mod,depth);
            updates.push((next,now,age)=>{const nextOperator=fmOperatorAt(next.fmModulators,path.concat(index));if(nextOperator)updateAutomation(depth.gain,nextOperator.index,now,age,nextOperator.freq.start);});
            if(operator.modulators?.length)build(mod,operator.modulators,path.concat(index));
          });
        };
        build(osc,event.fmModulators,[]);
      } else if(event.modulation||morph) {
        const modulation=event.modulation??{...event.freq,start:event.freq.start/4,end:event.freq.end/4,points:event.freq.points?.map(p=>({...p,value:p.value/4}))},fmMix=morph?.fmMix??1;
        const mod=ctx.createOscillator(),depth=ctx.createGain();
        if(morph)mod.setPeriodicWave(morph.modulator);else mod.type=({s:'sine',t:'triangle',a:'sawtooth',q:'square'} as const)[event.modulatorWave||'s'];
        this.ramp(mod.frequency,modulation,at,1); this.ramp(depth.gain,event.index,at,modulation.start*fmMix);
        mod.connect(depth).connect(osc.frequency);mod.start(at);mod.stop(end); nodes.push(mod,depth);
        let carrierOsc=mod;                                                   // deeper modulators modulate the previous oscillator
        for(const sub of event.subModulators??[]){
          const s=ctx.createOscillator(),d=ctx.createGain();
          s.type=({s:'sine',t:'triangle',a:'sawtooth',q:'square'} as const)[sub.wave||'s'];
          this.ramp(s.frequency,sub.freq,at,1); this.ramp(d.gain,sub.index,at,sub.freq.start*fmMix);
          s.connect(d).connect(carrierOsc.frequency);s.start(at);s.stop(end); nodes.push(s,d);
          carrierOsc=s;
        }
        updates.push((next,now,age)=>{const target=next.modulation??{...next.freq,start:next.freq.start/4,end:next.freq.end/4,points:next.freq.points?.map(p=>({...p,value:p.value/4}))};updateAutomation(mod.frequency,target,now,age);updateAutomation(depth.gain,next.index,now,age,target.start*fmMix);});
      }
    }
    const envelope=adsrPoints(event.envelope,event.dur);
    if(isWindow(event.envelope)){const whole=original.dur,from=whole>0?Math.min(.999,age/whole):0;gain.gain.setValueAtTime(windowValue(event.envelope,from),at);gain.gain.setValueCurveAtTime(windowCurve(event.envelope,256,from),at,Math.max(.001,event.dur));}
    else if(event.envelope==='off'){
      // e0 bypasses the ADSR, not the edges: 3 ms in and out keep a cut waveform from clicking.
      const edge=Math.min(.003,event.dur/4),endAt=at+event.dur;
      gain.gain.setValueAtTime(age?1:0,at);if(!age)gain.gain.linearRampToValueAtTime(1,at+edge);gain.gain.setValueAtTime(1,endAt-edge);gain.gain.linearRampToValueAtTime(0,endAt);
    }
    else{gain.gain.setValueAtTime(envelope[0].value,at);for(const point of envelope.slice(1))gain.gain.linearRampToValueAtTime(point.value,at+point.time);}
    this.ramp(volume.gain,event.volume,at,volumeScale);
    let sourceOut: AudioNode = source;
    if(event.conv){const ir=getCachedSampleBuffer(ctx,event.conv);if(ir&&ir.length>1){const conv=ctx.createConvolver();conv.normalize=true;conv.buffer=ir;source.connect(conv);nodes.push(conv);sourceOut=conv;}}
    if(event.distort&&event.distortAmp){
      // Extended x: tight pre high-pass → (amp: mid push) → drive → shaper(s) → DC block → cabinet → makeup, dry/wet.
      const amp=event.distortAmp,curve=Math.max(0,Math.min(7,event.distortCurve??0)),stacked=curve>=5;
      const biquad=(type:BiquadFilterType,frequency:number,q=.707,gainDb=0)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=q;f.gain.value=gainDb;nodes.push(f);return f;};
      const input=ctx.createGain(),output=ctx.createGain(),dry=ctx.createGain(),wet=ctx.createGain(),drive=ctx.createGain(),makeup=ctx.createGain();
      nodes.push(input,output,dry,wet,drive,makeup);
      sourceOut.connect(input);input.connect(dry).connect(output);
      let chain:AudioNode=input.connect(biquad('highpass',20*Math.pow(45,amp.tight/9)));
      if(curve===5)chain=chain.connect(biquad('peaking',720,.8,6));
      const driveGain=(value:number)=>1+Math.max(0,value)*(stacked?14:4);
      automate(drive.gain,distortionRamp(event.distort,driveGain),at);
      const first=ctx.createWaveShaper();first.curve=distortionCurve(curve,Math.round(amp.bias));first.oversample='4x';nodes.push(first);
      chain=chain.connect(drive).connect(first);
      if(curve===5){const second=ctx.createGain(),shaper=ctx.createWaveShaper();second.gain.value=3;shaper.curve=distortionCurve(1);shaper.oversample='4x';nodes.push(second,shaper);chain=chain.connect(second).connect(shaper);}
      chain=chain.connect(biquad('highpass',20));
      if(amp.tone>0){
        // Cabinet: thump, scooped mids, steep top roll-off; tone opens it from 1.8 to 9 kHz.
        const top=1800*Math.pow(5,(amp.tone-1)/8);
        chain=chain.connect(biquad('highpass',85)).connect(biquad('peaking',110,1,3)).connect(biquad('peaking',550,.9,-(2+amp.tone*.5))).connect(biquad('lowpass',top)).connect(biquad('lowpass',top));
      }
      makeup.gain.value=(stacked?.55:1)/(1+Math.max(0,event.distort.start)*0.06);
      dry.gain.value=1-amp.mix/9;wet.gain.value=amp.mix/9;
      chain.connect(makeup).connect(wet).connect(output);sourceOut=output;
      updates.push((next,now,age)=>{if(!next.distort)return;automate(drive.gain,distortionRamp(next.distort,driveGain),now,age);});
    }
    else if(event.distort){
      // Drive → waveshaper → makeup, before the amplitude envelope.
      const drive=ctx.createGain(), shaper=ctx.createWaveShaper(), makeup=ctx.createGain();
      const driveGain=(value:number)=>1+Math.max(0,value)*4;
      const makeupGain=(value:number)=>1/(1+Math.max(0,value)*0.06);
      automate(drive.gain,distortionRamp(event.distort,driveGain),at);
      shaper.curve=DISTORTION_CURVES[Math.max(0,Math.min(4,event.distortCurve??0))];shaper.oversample='2x';
      makeup.gain.value=makeupGain(event.distort.start);
      sourceOut.connect(drive).connect(shaper).connect(makeup);
      nodes.push(drive,shaper,makeup);sourceOut=makeup;
      updates.push((next,now,age)=>{if(!next.distort)return;automate(drive.gain,distortionRamp(next.distort,driveGain),now,age);makeup.gain.setValueAtTime(makeupGain(next.distort.start),now);});
    }
    if(event.spectral&&(event.spectral.freeze>0||event.spectral.blur>0||event.spectral.stack>0||event.spectral.morph>0||event.spectral.scatter>0)){
      const spectral=createSpectral(ctx,event.spectral,this.score!.seed,at,event.dur);
      if(spectral){sourceOut.connect(spectral.input);sourceOut=spectral.output;nodes.push(spectral.node);}
    }
    sourceOut.connect(gain);
    // j[…] / jc[…]: the envelope gates the exciter; the resonator then rings on its own.
    // A cloud strikes with its grains, not with its whole length: the grain is the exciter's gate.
    if(event.resonator){const grain=event.cloud?.grain,gate=grain?(grain.durationPeriods?grain.durationPeriods/Math.max(1,grain.freq.start):grain.dur):event.dur;const res=createResonator(ctx,resonatorForCycle(event.resonator,this.score!.seed,original.id,cycle),at,end,Math.max(.001,gate));gain.connect(res.input);res.output.connect(volume);nodes.push(...res.nodes);}
    else gain.connect(volume);let tail: AudioNode=volume;
    // `!` on a sound, sample, cloud or group: one polarity inverter for the whole voice.
    if(event.invert){const polarity=ctx.createGain();polarity.gain.value=-1;volume.connect(polarity);tail=polarity;nodes.push(polarity);}
    if(original.voiceName&&this.voiceSourceNames().has(original.voiceName))gain.connect(this.voiceTap(original.voiceName));
    const camProp=event.camMods?.length?this.worldPropOfBus(event.outputBus):undefined,camMod=(t:string)=>event.camMods?.find(m=>m.target===t);
    {const m=camMod('v');if(m){const written=Math.max(.01,event.volume.start),cg=ctx.createGain();cg.gain.value=m.lo/written;this.camDrive(ctx,m,camProp,cg.gain,(m.hi-m.lo)/written,0,at,end,nodes,event.t);tail.connect(cg);tail=cg;nodes.push(cg);}}
    let voiceFilter:BiquadFilterNode|undefined;
    if(event.vowels?.length) {
      // Vowel/formant filter: three parallel bandpasses stepping through the vowels across the gate.
      const steps=event.vowels,stepDur=event.dur/steps.length,sum=ctx.createGain();
      const bands=[0,1,2].map(k=>{const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=8;const g=ctx.createGain();g.gain.value=[1,.55,.3][k];tail.connect(bp);bp.connect(g).connect(sum);nodes.push(bp,g);return bp;});
      steps.forEach((v,i)=>{const F=VOWEL_FORMANTS[v]??VOWEL_FORMANTS.a;bands.forEach((bp,k)=>bp.frequency.setValueAtTime(Math.min(ctx.sampleRate*.45,F[k]),at+i*stepDur));});
      tail=sum;nodes.push(sum);
    }
    else if(event.filter) {
      const filter=ctx.createBiquadFilter();filter.type=event.filterType??'lowpass';filter.Q.value=nativeFilterQ(event.filterType,event.filterQ);
      const map=(v:number)=>filterFreq(v,ctx.sampleRate);
      if(event.filter.points)automateMapped(filter.frequency,event.filter,map,at);else automate(filter.frequency,{start:map(event.filter.start),end:map(event.filter.end),duration:event.filter.duration,exponential:true},at);
      tail.connect(filter);tail=filter;nodes.push(filter);voiceFilter=filter;
      updates.push((next,now,age)=>{automateMapped(filter.frequency,next.filter!,map,now,age);filter.Q.setValueAtTime(nativeFilterQ(next.filterType,next.filterQ),now);});
    }
    {const m=camMod('f');if(m&&!event.vowels?.length){
      if(!voiceFilter){voiceFilter=ctx.createBiquadFilter();voiceFilter.type='lowpass';voiceFilter.Q.value=.707;voiceFilter.frequency.value=filterFreq(9,ctx.sampleRate);tail.connect(voiceFilter);tail=voiceFilter;nodes.push(voiceFilter);}
      this.camDrive(ctx,m,camProp,voiceFilter.detune,(m.hi-m.lo)*CENTS_PER_F,(m.lo-(event.filter?.start??9))*CENTS_PER_F,at,end,nodes,event.t);}}
    if(event.chop!==undefined){
      const chopper=ctx.createGain(),gate=ctx.createBufferSource();
      const talea=event.chopTalea,open=chopCurve();
      let curve:Float32Array,period:number;
      if(talea?.length){
        // The written times are the clock. h only sizes the fade between the two sides.
        period=talea.reduce((sum,value)=>sum+value,0);
        const fade=Math.min(.02*chopPeriod(event.chop),Math.min(...talea)/2);
        curve=new Float32Array(512);
        for(let i=0;i<curve.length;i++)curve[i]=chopPartnerLevel(talea,period*i/curve.length,fade,event.chopRole!=='partner');
      }else if(event.chopRole==='partner'){
        period=chopPeriod(event.chop);curve=Float32Array.from(open,sample=>1-sample);
      }else{period=chopPeriod(event.chop);curve=open;}
      const buffer=ctx.createBuffer(1,curve.length,ctx.sampleRate);
      buffer.getChannelData(0).set(curve);gate.buffer=buffer;gate.loop=true;
      const rateOf=(value:number)=>curve.length/(ctx.sampleRate*(talea?.length?period:chopPeriod(value)));
      gate.playbackRate.value=rateOf(event.chop);
      if(!talea?.length)automateMapped(gate.playbackRate,event.chopRamp??{start:event.chop,end:event.chop,duration:0},rateOf,at);
      if(event.chopRole!=='partner'){const clock=chopClock(event.chopRamp??{start:event.chop,end:event.chop,duration:0},at,ctx.sampleRate);clocks.push(clock);}
      chopper.gain.value=0;gate.connect(chopper.gain);tail.connect(chopper);tail=chopper;nodes.push(chopper,gate);
      gate.start(at);gate.stop(end+.005);
      updates.push((next,now,age)=>{
        if(next.chopTalea?.length)return;
        const ramp=next.chopRamp??{start:next.chop!,end:next.chop!,duration:0};
        const native=automateMapped(gate.playbackRate,ramp,rateOf,now,age);
        clocks[0]?.updateNative(native,now);
      });
    }
    let echoTime:AudioParam|undefined;
    if(event.delay){const echo=event.combDecay===undefined?createEcho(ctx,event.delay,at):createTimedComb(ctx,event.delay,event.combDecay,at,end,!!event.paramMods?.some(m=>m.target==='delay'),(source as AudioBufferSourceNode).buffer?.numberOfChannels??(event.visualField?1:event.cloud||event.wave==='z'||event.wave==='n'||event.sample?2:1));echoTime=echo.delayTime;tail.connect(echo.input);tail=echo.output;nodes.push(...echo.nodes);updates.push((next,now,age)=>echo.update(next.delay!,now,age,next.combDecay));}
    tail.connect(pan);if(!spatial)this.ramp(pan.pan,event.pan,at,1);
    {const m=camMod('p');if(m&&!spatial)this.camDrive(ctx,m,camProp,pan.pan,m.hi-m.lo,m.lo-event.pan.start,at,end,nodes,event.t);}
    {const m=camMod('pitch'),detune=(source as unknown as {detune?:AudioParam}).detune;if(m&&detune instanceof AudioParam)this.camDrive(ctx,m,camProp,detune,m.hi-m.lo,m.lo,at,end,nodes,event.t);}
    // `:` after v p f d r: audio-rate modulation added to the control's own automation.
    if(this.score?.livingSignals?.length){
      const window=this.windowAt(at)??this.windows[0];
      this.ensureLivingSignals(this.score,window?.at??at,(window?.at??at)+(this.score.period??this.score.duration),cycle);
    }
    const modContext:ModContext={ctx,at,end,age,seed:this.score!.seed,eventId:original.id,cycle,nodes,input:channel=>this.inputChannels[channel-1],voice:name=>this.voiceTap(name),living:name=>this.livingTap(name),midi:(channel,field)=>this.midiSignal(channel,field)};
    const reverbMod=event.paramMods?.find(m=>m.target==='reverb');
    for(const [salt,mod] of (event.paramMods??[]).entries()){
      if(mod.target==='pitch'&&pitchParam)connectParamMod(mod.link,modContext,pitchParam,100,salt*97);
      else if(mod.target==='volume')connectParamMod(mod.link,modContext,volume.gain,volumeScale,salt*97);
      else if(mod.target==='pan'&&!spatial)connectParamMod(mod.link,modContext,pan.pan,1,salt*97);
      else if(mod.target==='filter'&&voiceFilter){if((event.filter?.start??9)>=20)connectParamMod(mod.link,modContext,voiceFilter.frequency,1,salt*97);else connectParamMod(mod.link,modContext,voiceFilter.detune,CENTS_PER_F,salt*97);}
      else if(mod.target==='pulseWidth'&&'width' in source)connectParamMod(mod.link,modContext,(source as {width:AudioParam}).width,1,salt*97);
      else if(mod.target==='delay'&&echoTime)connectParamMod(mod.link,modContext,echoTime,1,salt*97);
    }
    if(event.freeverb){
      const mixOf=(e:NoteEvent)=>e.reverbRamp??{start:e.reverb,end:e.reverb,duration:0};
      const stopAt=(e:NoteEvent)=>end+reverbTail(e,e.reverb)+(e.delay?delayTail(rampPeak(e.delay),e.combDecay):0)+(e.resonator?resonatorTail(e.resonator):0);
      const room=createFreeverb(ctx,sliceRamp(mixOf(event),age),event.freeverb,at,stopAt(event));
      pan.connect(room.node).connect(voiceDestination);nodes.push(room.node);
      if(reverbMod)connectParamMod(reverbMod.link,modContext,room.mix,1,7);
      updates.push((next,now,age)=>room.update(mixOf(next),next.freeverb!,now,age,stopAt(next)));
    }else{
      const mix=reverbMix(event.reverb),dry=ctx.createGain();if(event.reverbRamp)automateMapped(dry.gain,event.reverbRamp,v=>reverbMix(v).dry,at);else dry.gain.value=mix.dry;pan.connect(dry).connect(voiceDestination);nodes.push(dry);
      if(event.reverb&&!event.reverbRamp&&!reverbMod){const wet=ctx.createGain();wet.gain.value=mix.wet;pan.connect(wet).connect(this.reverbSend(event.reverb,event.roomSize,voiceDestination,end+reverbTail(event,event.reverb)));nodes.push(wet);}
      else if(event.reverb) {
        const reverb=ctx.createConvolver(),wet=ctx.createGain();reverb.buffer=this.impulse(this.score!.seed,event.reverb,event.roomSize);
        if(event.reverbRamp)automateMapped(wet.gain,event.reverbRamp,v=>reverbMix(v).wet,at);else wet.gain.value=mix.wet;pan.connect(reverb).connect(wet).connect(voiceDestination);nodes.push(reverb,wet);
        if(reverbMod){const r=event.reverb,slope=reverbMix(Math.min(9,r+.5)).wet-reverbMix(Math.max(0,r-.5)).wet;connectParamMod(reverbMod.link,modContext,wet.gain,slope,7);}
        updates.push((next,now,age)=>{const r=next.reverbRamp??{start:next.reverb,end:next.reverb,duration:0};automateMapped(dry.gain,r,v=>reverbMix(v).dry,now,age);automateMapped(wet.gain,r,v=>reverbMix(v).wet,now,age);});
      }
    }
    if(!age&&!this.offline){const release=original.envelope==='off'?original.dur*.4:(()=>{const p=adsrPoints(original.envelope,original.dur);return p[4].time-p[3].time+p[1].time;})();
      this.onsetLog.push({at,id:original.id,name:original.voiceName,vel:Math.min(1,Math.max(...[original.volume.start,original.volume.end,...(original.volume.points?.map(q=>q.value)??[])])/9),tau:Math.max(.06,Math.min(.8,release)),freq:original.freq.start,wave:original.wave});if(this.onsetLog.length>256)this.onsetLog.splice(0,this.onsetLog.length-256);}
    const voice={source,gain,nodes,event:original,at,age,cycle,instance:this.serial++,gateAt:(now:number)=>clocks.reduce((gain,clock)=>gain*clock.levelAt(now),1),update:(next:NoteEvent,now:number,age:number)=>{for(const apply of updates)apply(next,now,age);}};this.voices.add(voice);
    source.onended=()=>{this.voices.delete(voice);if(this.offline)return;if(!this.running){nodes.forEach(n=>n.disconnect());return;}this.tails.add(nodes);if(this.offline)return;setTimeout(()=>{source.disconnect();nodes.forEach(n=>n.disconnect());this.tails.delete(nodes);},(reverbTail(voice.event,voice.event.reverb)+(voice.event.delay?delayTail(rampPeak(voice.event.delay),voice.event.combDecay):0)+(voice.event.resonator?resonatorTail(voice.event.resonator):0))*1000);};
    if(wavesetOffset!==undefined)(source as AudioBufferSourceNode).start(at,wavesetOffset);else source.start(at);source.stop(end+.005);
    return {source,nodes};
  }
}
