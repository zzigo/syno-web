import type {VisualEvent} from '../visuals/native';
import type { LSystemTrace } from './lsystem';
import type { VisualMode } from './visualization';
export interface Range { from: number; to: number }
export interface HybridScoreProcess extends Range {
  id:number;t:number;duration:number;buses:number[];
  agent?:boolean;operators?:string[];
  window:Omit<import('./hybrid-process').HybridWindow,'ramps'>;
}
export interface ShaderProgram {source:string;from:number;to:number}
/** STFT processor amounts, each 0–1: freeze, blur, stack, morph, scatter. */
export interface SpectralSpec {freeze:number;blur:number;stack:number;morph:number;scatter:number;freezeEnd?:number;blurEnd?:number;stackEnd?:number;morphEnd?:number;scatterEnd?:number}
export interface Diagnostic extends Range { message: string }
export type Wave = 's' | 't' | 'a' | 'q' | 'n' | 'i' | 'k' | 'z' | 'y';

/** z, positional form: the SuperCollider tweet (worklet); see PulsePmSpec for the open form. */
export interface FeedbackPmSpec { rate1:number; rate2:number; decay:number; pitch:number; feedback:number; drive:number; delaySamples:number }
/** Open z voice: pulses → leaky memory → carrier jump, with phase modulation from a chosen source. */
export interface PulsePmSpec { base:number; rates:number[]; jump:number; leak:number; follow:boolean; source:'none'|'self'|'memory'|'noise'; feedback:number; drive:number; delaySamples:number; jumpRamp?:Ramp; leakRamp?:Ramp }
/** The four tonal atoms; a modulator or carrier must be one of these. */
export type TonalWave = 's' | 't' | 'a' | 'q';
/** A struck body's modes, relative to the sounding f0 and to the event gate. */
export interface ModalMode {ratio:number;amp:number;decay:number}
export interface Ramp { start: number; end: number; duration: number; exponential?:boolean;step?:boolean; points?:{time:number;value:number;step?:boolean;exponential?:boolean}[] }
export interface GrowthNode { id: number; parent: number | null; x: number; y: number; z: number; kind: string;born?:number;energy?:number;capsule?:import('./apomixis').Capsule;trajectory?:{x:number;y:number;z:number}[] }
/** FreeVerb2 room and damping are normalized. Return gain applies to wet only. */
export interface FreeverbSpec {room:number;damp:number;returnGain:number}
export interface BusEffect {combDecay?:number;mod?:ModLink;spatial?:import('./spatial').SpatialPan;kind:'reverb'|'chop'|'delay'|'volume'|'pan'|'filter'|'resonator'|'spectral'|'conv'|'limit';conv?:import('./sequences').SampleSpec;spectral?:SpectralSpec;resonator?:ResonatorSpec;value:number;ramp?:Ramp;roomSize?:number;freeverb?:FreeverbSpec;filterType?:'lowpass'|'highpass'|'bandpass';filterQ?:number;vowels?:string[]}
export interface OutputBus extends Range {worldProp?:number;worldPart?:number;id:number;t:number;dur:number;tail:number;effects:BusEffect[];volume:Ramp;parent?:number}
/** When feedForward is set, written d is a predelay into the summing node and the
 * recursive return is one render quantum (LocalIn-style), not delay inside the loop. */
export interface FeedbackCircuit extends Range { camMods?:import('./cam-signals').CamMod[];id:number;t:number;dur:number;outputBus?:number;delay:Ramp;delayRight?:Ramp;gain:Ramp;gainRight?:Ramp;filter:Ramp;volume:Ramp;cross:number;crossRamp?:Ramp;feedForward?:boolean;band?:{frequency:[Ramp,Ramp];rq:[number,number];rqRamps?:[Ramp,Ramp];drive:Ramp} }
export interface PanRandom {start?:[number,number];end?:[number,number];sweep:boolean;followDuration:boolean}
/** One oscillator in a recursive FM graph. Its own frequency may be modulated by `modulators`. */
export interface FmOperator {wave:TonalWave;freq:Ramp;index:Ramp;modulators?:FmOperator[]}
/** A control written before `:` that a signal moves at audio rate: v p f d r, and q's width w. */
export type ParamModTarget='volume'|'pan'|'filter'|'delay'|'reverb'|'pulseWidth'|'pitch';
/**
 * One link of a modulation chain. `osc`: a periodic source whose own rate may be
 * modulated by `next` (there `depth` is an FM index). `noise`: n1 white, n2 pink,
 * n3 brown. n4 is crackle, a running map, not one of these looped colours. With `hold`, a noise modulator is renewed on each edge of a pulse at that rate.
 * `input`: a live input channel. `voice`: the waveform of every event of a named expression,
 * one audio block late. `midi`: a live controller (m1.b bend, m1.cc74, m1.a aftertouch, m1.v, m1.n),
 * −1…1 around the written value, 0 until the first message. On the first link `depth` is in the units of the target.
 */
export type ModLink=
  |{kind:'osc';wave:TonalWave;rate:Ramp;depth:Ramp;next?:ModLink}
  |{kind:'noise';color:1|2|3;depth:Ramp;hold?:Ramp}
  |{kind:'input';channel:number;depth:Ramp}
  |{kind:'voice';name:string;depth:Ramp}
  |{kind:'living';name:string;depth:Ramp}
  |{kind:'midi';channel:number;field:string;depth:Ramp}
  |{kind:'formula';expression:import('./control-functions').ControlExpr;inputs:SignalInput[];depth:Ramp};
export type SignalInput={kind:'voice';name:string}|{kind:'input';channel:number}|{kind:'living';name:string};
/** One transport-owned audio-rate signal. Many readers share the same instance. */
export interface LivingSignal {name:string;expression:import('./control-functions').ControlExpr;inputs:SignalInput[]}
export interface SignalPlotTrace {label:string;link:Extract<ModLink,{kind:'formula'}>}
export interface SignalPlotSpec {traces:SignalPlotTrace[]}
export interface ParamMod {target:ParamModTarget;link:ModLink}
/** One resonant mode: frequency in Hz, gain, and the time it takes to fall 60 dB. */
/** `freqRange`/`freqChoices`: j[220 ?] — the mode is redrawn per event and loop; `freq` is a placeholder. */
/** `source` is syNo text rendered offline into the genome; generation k plays on loop k (up to N). */
export interface WavesetSpec {source:string;ops:import('./wavesets').WavesetOps;generations:number;gateExplicit:boolean;morph?:Record<string,number>}
export interface ResonatorMode {freq:number;amp:number;ring:number;freqRange?:[number,number];freqChoices?:number[]}
/** j[…] modal bank (Klank/Ringz) or jc[…] combs (a pitch made of a delay); `dry` keeps part of the exciter. */
export interface ResonatorSpec {kind:'modal'|'comb';modes:ResonatorMode[];dry:number}
/** M<density>(<grain>): a microsound cloud. `grain` is the written body, compiled once;
 *  every grain draws its own values from it. `async` (M?) spaces onsets at random. */
export interface CloudSpec {density:Ramp;async:boolean;grain:NoteEvent}
export interface NoteEvent extends Range {
  /** Host-owned stable identity within an agentic hybrid branch. */
  hybrid?:{process:number;regime:number;ordinal:number};
  combDecay?: number;
  pulseWidth?: Ramp;
  paramMods?: ParamMod[];
  cloud?: CloudSpec;
  resonator?: ResonatorSpec;
  /** `::` writes an explicit phase-modulation intent; the engine uses the phase-equivalent FM path for now. */
  phaseModulation?: boolean;
  /** Parsed [T …] modulator domain; audio worklets are pending. */
  tableDomain?: import('./table-domain').TableExpr;
  tableModulator?: import('./table-domain').TableSpec;
  tableCarrier?: import('./table-domain').TableSpec;
  tableError?: string;
  /** W(…): a sound rendered once, cut into wavesets, and mutated generation after generation. */
  waveset?: WavesetSpec;
  /** Moving random bounds inside a cloud grain, read at each grain's place in the cloud (0–1). */
  rangePaths?: Partial<Record<'freq'|'freqEnd'|'dur'|'panStart'|'panEnd',import('./random-brackets').RangePath>>;
  /** 'o20: the gate lasts this many periods of the sounding frequency, resolved per draw. */
  durationPeriods?: number;
  visualField?:{wave:VisualEvent['wave'];modulatorWave?:VisualEvent['wave'];phase?:Ramp;modPhase?:Ramp;age?:number};
  camMods?:import('./cam-signals').CamMod[];
  soli?: boolean;
  sample?:import('./sequences').SampleSpec;
  sampleExplicitFreq?: boolean;
  chord?:import('./chords').Chord;
  restGates?:{key:number;chance:number}[];
  spatial?:import('./spatial').SpatialPan;
  lyrics?:{text:string;vocoder:boolean;captions?:boolean;from?:number;to?:number;voice?:string;lang?:import('./voices').VoiceLang;prosody?:import('./voices').Prosody[];tts?:import('./voices').VoiceEngine};
  inputChannel?:number;sequence?:{mode:'continuous'|'articulated'|'spatial';step:number;length:number;slot?:number;name?:string};gateLevel?:number;panRandom?:PanRandom;soundRange?:Range;exprRange?:Range;
  feedbackBus?:number;outputBus?:number;waveOptions?:Wave[];freqRange?:[number,number];freqEndRange?:[number,number];freqRandomSweep?:boolean;freqSweepFollowsGate?:boolean;durationRange?:[number,number];durationChoices?:number[];originId?:number;
  invert?:boolean;axisMap?:string;axisMapB?:string;axisHolds?:string[];axisHoldsB?:string[];axisAt?:[number,number];generatorMix?:number;growthInstance?:number; lSegment?:number; lSegmentArgs?:number[]; symbol?:string; generation?:number; symbolIndex?:number; lSystemIndex?:number;
  voiceName?:string;
  /** Marked with a trailing _ : include this statement in the score pod. */
  scoreMark?:boolean;
  /** Written subdivision source and execution; Score only, excluded from musical data. */
  scoreGroup?:Range & {instance:number;origin:number};
  id: number; t: number; dur: number; freq: Ramp; pan: Ramp;
  wave: Wave; modal?: {family?:'bar'|'string'|'bowed';modes:ModalMode[]}; z?: FeedbackPmSpec; pm?: PulsePmSpec; distort?: Ramp; distortCurve?: number; distortAmp?: {tone:number;tight:number;bias:number;mix:number}; volume: Ramp; envelope: string; reverb: number;roomSize?:number;freeverb?:FreeverbSpec;delay?:Ramp; filter?: Ramp; chop?: number;chopRamp?:Ramp;chopTalea?:number[];chopRole?:'host'|'partner';noiseChaos?:number;reverbRamp?:Ramp;
  spectral?: SpectralSpec;vocoderMix?:Ramp;modulation?: Ramp; modulatorWave?: TonalWave; subModulators?:{wave:TonalWave;freq:Ramp;index:Ramp}[]; fmModulators?:FmOperator[]; skew?:Ramp; conv?:import('./sequences').SampleSpec; filterType?:'lowpass'|'highpass'|'bandpass'; filterQ?:number; vowels?:string[]; index: Ramp; traces: Range[]; node?: GrowthNode;
}
export interface ScoreSection extends Range {name:string;t:number;implicit?:boolean;definition?:Range}
export interface ScoreTempo extends Range {bpm:number;t:number}
export interface MidiInstrument {
  name: string;
  channel: number;
  velocityFromKey: boolean;
  gateFromKey: boolean;
  fields: import('./midi-fields').MidiFieldBinding[];
  /** Present when the template generator is a folder-backed sample head. */
  sample?: {fixedLayer?: string; preferredBank?: string};
  /** Relative event template: t starts at 0 for one incoming note. */
  events: NoteEvent[];
}
export interface CompiledScore {hybrids?:HybridScoreProcess[];livingSignals?:LivingSignal[];signalPlot?:SignalPlotSpec;midiControls?:number[]; visual?:VisualEvent[]; worldRenderer?:'canvas'|'three'; midiList?:boolean; midiDevice?:string|number; midiChannels?:number[]; midiInstruments?:MidiInstrument[]; stretch?:'wsola'|'paul'; world?:import('../packages/world/model').World; hydra?:import('./hydra').HydraCue[]; shader?:ShaderProgram; quilt?:import('./quilt').QuiltProgram; monitor?:boolean; agentConfig?:{provider?:'deepseek'|'ollama';model?:string;apiKey?:string;expressions?:number;interval?:number;prompt?:string;mode?:'directed'|'accumulate'|'development'}; speakerLayout?:{key:string;name:string;family:string;channelMask:number}; room?:import('./spatial').Room; speakers?:import('./spatial').Speaker[]; scoreMarks?:Range[]; title?:string; sections?:ScoreSection[]; tempos?:ScoreTempo[]; playbackRange?:{index:number;from:number;to:number}; events: NoteEvent[]; mutations?:import('./mutation').MutationRegion[];inputGains?:Record<number,number>;randomTimeSource?:string; feedback:FeedbackCircuit[];outputBuses:OutputBus[]; period?:number; duration: number; canonical: string; seed: number; generator: string | null; visualization: VisualMode; viewMessages: Range[]; lSystems: (LSystemTrace & Range)[]; diagnostics: Diagnostic[] }
export type PodId = 'editor' | 'fold' | 'score' | 'events' | 'agents' | 'help' | 'world' | 'sco';
