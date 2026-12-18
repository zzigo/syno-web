import {maskScoBlocks} from '../packages/sco-block';
import {validateDomeWorld,domeWorldDuration} from '../packages/world/surface';
import {growthVisuals} from '../visuals/growth';
import {hybridConfig,type Digits} from './hybrid-systems';
import {hybridWindow} from './hybrid-process';
import {visualControlRamp} from '../visuals/control';
import {delayTail} from '../audio/effects';
import {signalFormula} from './signal-functions';
import {hydraReads} from './hydra';
import {visualRanges} from '../visuals/visual-ranges';
import {parseVisual,resolveVisualControls,VisualError,type VisualEvent} from '../visuals/native';
import {readCamMod,isEntitySource,type CamMod,type CamTarget} from './cam-signals';
import {foleyScore,FOLEY_MATERIALS} from '../packages/world/foley';
import {performedWorld} from '../packages/world/motion';
import {terrainLayers} from '../packages/world/terrain';
import {seqCells,gridDims,scanScore} from '../packages/world/voxel';
import {parseControl,controlValue,controlRamp,controlRate,type ControlExpr,type ControlContext,type ControlLibrary} from './control-functions';
import {ENV_PRESETS,type EnvName} from '../packages/world/env-presets';
import {DEFAULT_SPEC,DEFAULT_VOICE,PROSODY,lyricVoiceTag,parseLang,parseVoice,resolveVoice,type Prosody,type VoiceLang} from './voices';
import {simsModel} from '../packages/world/sims';
import {parseChordExpression,resolveChordExpression,hasRandomChord} from './chord-expressions';
import {parseChord,chordFromFrequencies,voiceChord,albertiNotes,type Chord,type ChordVoicing} from './chords';
import {readArpeggio,arpeggioPlan,arpeggioBase,arpeggioDraw,type ArpeggioSpec} from './arpeggio';
import {parseArpNote,arpNoteOffsets,arpNoteUnitSeconds,type ArpNoteSpec} from './arp-note';
import {normalizeScoreSeparators} from './score-separators';
import {extractMidiInstrumentSources} from './midi-instruments';
import {vowelsFromText,isVocalText} from './vocal-text';
import {alignApomicticMotif} from './apomixis';
import {speakerPreset} from './speaker-presets';
import {validateSpeakers,type Speaker,type SpatialPan} from './spatial';
import {randomBracket,type RandomSpec,type RangePath} from './random-brackets';
import {GENE_SIZES} from './wavesets';
import {lyricDuration,stripScoreComments,splitLyricSyllables,scanLyricLiteral} from './lyrics';
import {parseTuning,degreeHz,quantizeHz,type Tuning} from './tuning';
import {parseTableDomain,resolveTable,type TableExpr,type TableSpec} from './table-domain';
import {pitchClass,pitchClassToken,parseRowReference,applyForm,pitchClassHz,parseRowBody} from './rows';
import {sequenceLeaves,hasChords,hasSamples,stepped,compactGrowth,traverseNodes,euclideanPattern,parseTaleaPattern,flattenTaleaPattern,taleaTopWeight,type Sequence,type Cell,type SequenceMode,type ModifierSweeps} from './sequences';
import {INTERNAL_SAMPLES,INTERNAL_SAMPLE_ALIASES,instrumentHead,instrumentHeadPrefix,sampleSelectorTokens,sampleSelectorFacet,stripSampleSelectors,matchSampleSelector,sampleInitialState,applySampleSelectors,sampleWildcardVowel,resolveSampleInstrumentBank,sampleBankTimecode,type SampleVoice} from './internal-samples';
import {turtleGeometry,computeSegmentMorphology,MORPH_SOURCES,type MorphSource} from './lsystem-turtle';
import {durationForCycle,frequencyForCycle,panForCycle,frequencyRampForCycle,timbreForCycle} from './timbre';
import {echoTail,reverbTail,LIMITER_LATENCY,MIN_DELAY_SECONDS,MAX_DELAY_SECONDS} from '../audio/effects';
import {intensityContour,parameterContour,fitRampDuration,rampPeak,rampValueAt,MAX_TIME_SECONDS} from './curves';
import {deriveLSystem,type RewriteRule} from './lsystem';
import type { VisualMode } from './visualization';
import {hydraRanges,parseHydra,HydraError,type HydraProgram} from './hydra';
import {parseQuilt,quiltRanges,looksLikeQuilt,QuiltError,type QuiltProgram} from './quilt';
import {parseWorld,WorldError,type World} from '../packages/world/model';
import { createGenerator, rng } from '../vendor/fold-generators.js';
import {modalSpec,isModalMaterial,isBowed,naturalModeCount,DEFAULT_STRIKE,type ModalMaterial} from './modal';
import type { MutationAlgorithm, MutationRegion, MutationTarget } from './mutation';
import type { CompiledScore, Diagnostic, FreeverbSpec, BusEffect, FeedbackCircuit, FmOperator, NoteEvent, Ramp, Range, SpectralSpec, TonalWave, Wave } from './types';

/** Growth axis targets: the letters allowed in @xyz and in the second half of @xyz>abc. */
const MAP_TARGETS = 'pofvrhdigmwjt';
/** Slots that `^[f r]` may inherit: the body genome, never the routed axes. */
const HEREDITY_SLOTS = 'frhdixgmwjW';
const hereditySlotList = (text?:string|null):string[]|undefined => text ? [...text.replace(/\s+/g,'')] : undefined;
const MAP_LETTERS = MAP_TARGETS + '_';

/**
 * A per-cell duration list after `:`:
 *   :[n8 n16 n4]              explicit note values
 *   :[n 8 16 4]               figure clef: bare numbers are n values
 *   :[2 3 1 .3]               seconds (default)
 *   :[n 8 16 '1 .3]           `'` switches back to seconds
 *   :[n 8 16)4]               )N repeats the preceding time
 *   :[n 8. 16..]              one, two or three dots lengthen a note figure
 * The clef and the switch are ambient state; explicit n/b values still work
 * everywhere. A body with no time token is not a duration list.
 */
export function isCellDurationListBody(body:string):boolean{
  const shaped=body.replace(/'/g,' ').replace(/(^|[\s,])n(?=[\s,]|$)/g,'$1 ');
  return /\d/.test(shaped)&&/^(?:[\s,]*(?:[nb]?(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\/(?:\d+(?:\.\d+)?|\.\d+))?)(?:\.*)?(?:\*(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\+(?:\d+(?:\.\d+)?|\.\d+))*))?(?:\)\d+)?))*[\s,]*$/.test(shaped);
}
const MAX_NOTE_DOTS=3;
const dottedNoteFactor=(dots:number):number=>dots>0?2-1/2**dots:1;
const MAP3 = `[${MAP_LETTERS}]{3}`;
const MAP_RE = new RegExp(`^[${MAP_LETTERS}]{3}$`);
const MAP_ERROR = 'XYZ map uses three targets: p/o/f/v/r/h/d/i/g/m/w/j/t/_.';
const GROWTH_AGENT_RE = new RegExp(`^([GASHRKL])(\\d{3})?(?:@(${MAP3})(?:>(${MAP3})(?:,(\\d*\\.?\\d+))?(?:,(\\d*\\.?\\d+))?)?(?:\\/(born|dfs|bfs|nnb))?)?(?:(\\^)(\\d*\\.?\\d+)?(?:\\[([a-zA-Z\\s]+)\\])?)?&`);
const GROWTH_PREFIX_RE = new RegExp(`^([GASHRK])(\\d{3})?(?:@(${MAP3})(?:>(${MAP3})(?:,(\\d*\\.?\\d+))?(?:,(\\d*\\.?\\d+))?)?(?:\\/(born|dfs|bfs|nnb))?)?(?:(\\^)(\\d*\\.?\\d+)?(?:\\[([a-zA-Z\\s]+)\\])?)?[ \\t]*\\(`);

/** The hand turns: smoothstep from the first route to the second across a point and a width. */
function mapTransitionWeight(t: number, at: number, half: number): number {
  const edge = Math.max(1e-6, half);
  const x = Math.max(0, Math.min(1, (t - (at - edge)) / (2 * edge)));
  return x * x * (3 - 2 * x);
}

/** A ramp blended from `base` toward `target`. Weight 1 returns the target untouched. */
function blendRamp(base: Ramp, target: Ramp, weight: number): Ramp {
  if (weight >= 1) return target;
  if (weight <= 0) return base;
  const span = Math.max(base.duration ?? 0, target.duration ?? 0);
  const value = (t: number) => rampValueAt(base, t) * (1 - weight) + rampValueAt(target, t) * weight;
  const start = value(0), end = value(span);
  if (span <= 0) return { ...target, start, end, duration: 0 };
  const times = new Set<number>([0, span]);
  for (const d of [base.duration, target.duration]) if (d > 0 && d < span) times.add(d);
  for (const p of base.points ?? []) if (p.time > 0 && p.time < span) times.add(p.time);
  for (const p of target.points ?? []) if (p.time > 0 && p.time < span) times.add(p.time);
  const sorted = [...times].sort((a, b) => a - b);
  if (sorted.length === 2 && !base.points && !target.points) return { ...target, start, end, duration: span };
  return { ...target, start, end, duration: span, points: sorted.map(time => ({ time, value: value(time) })) };
}

interface HeredityScope { weight:number; mu:number; seed:number; map?:string; mapB?:string; slots?:string[] }

/** `G234^`: children inherit the parent's timbre genome, blended toward their own
 *  written sound by `weight` (0 = clone, 1 = no inheritance), plus `U`-scaled mutation.
 *  Routed axes (the @ map) stay authoritative and are never inherited. */
function applyHeredity(cells: NoteEvent[], scope: HeredityScope) {
  const { weight: k, mu, seed } = scope;
  const pick = (slot: string) => !scope.slots?.length || scope.slots.includes(slot);
  const byNode = new Map<number, NoteEvent>();
  for (const event of cells) if (event.node) byNode.set(event.node.id, event);
  if (byNode.size < 2) return;
  const depthOf = (event: NoteEvent) => {
    let depth = 0, current = event.node; const seen = new Set<number>();
    while (current && current.parent != null && byNode.has(current.parent) && !seen.has(current.id)) { seen.add(current.id); current = byNode.get(current.parent)!.node; depth++; }
    return depth;
  };
  const ordered = [...cells].filter(event => event.node).sort((a, b) => depthOf(a) - depthOf(b) || a.node!.id - b.node!.id);
  const routed = new Set<string>();
  for (const route of [scope.map ?? 'pov', scope.mapB]) if (route) for (const ch of route) routed.add(ch);
  const skip = {
    filter: routed.has('f'), reverb: routed.has('r'), chop: routed.has('h'), delay: routed.has('d'),
    index: routed.has('i'), generatorMix: routed.has('g'), cloud: routed.has('m') || routed.has('w'), resonator: routed.has('j'),
  };
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  for (const event of ordered) {
    const parentId = event.node!.parent;
    if (parentId == null) continue;
    const mother = byNode.get(parentId);
    if (!mother) continue;
    const random = rng((seed ^ Math.imul(event.id + 1, 2654435761) ^ 0x9e3779b9) >>> 0);
    const normal = () => { const u = Math.max(1e-9, random()), v = Math.max(1e-9, random()); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const bounded = (own: number | undefined, inherited: number | undefined, span: number, lo: number, hi: number) => {
      if (own === undefined && inherited === undefined) return undefined;
      const base = own === undefined ? inherited! : inherited === undefined ? own : inherited + k * (own - inherited);
      return clamp(base + normal() * span * mu / 4, lo, hi);
    };
    const ratio = (own: number | undefined, inherited: number | undefined, lo: number, hi: number) => {
      if (own === undefined && inherited === undefined) return undefined;
      const base = own === undefined ? inherited! : inherited === undefined ? own : inherited + k * (own - inherited);
      return clamp(base * Math.exp(normal() * mu * 0.5), lo, hi);
    };
    const jitterRamp = (ramp: Ramp, mode: 'bounded' | 'ratio', span: number, lo: number, hi: number): Ramp => {
      const jitter = (value: number) => mode === 'ratio' ? clamp(value * Math.exp(normal() * mu * 0.5), lo, hi) : clamp(value + normal() * span * mu / 4, lo, hi);
      return { ...ramp, start: jitter(ramp.start), end: jitter(ramp.end), ...(ramp.points ? { points: ramp.points.map(point => ({ ...point, value: jitter(point.value) })) } : {}) };
    };
    const rampFor = (own: Ramp | undefined, inherited: Ramp | undefined, mode: 'bounded' | 'ratio', span: number, lo: number, hi: number) => {
      if (!own) return inherited ? jitterRamp(inherited, mode, span, lo, hi) : undefined;
      if (!inherited) return own;
      return jitterRamp(blendRamp(inherited, own, k), mode, span, lo, hi);
    };
    if (!skip.filter && pick('f')) {
      const own = event.filter, inherited = mother.filter;
      const hertz = [own, inherited].some(ramp => ramp && [ramp.start, ramp.end, ...(ramp.points?.map(point => point.value) ?? [])].some(value => value >= 20));
      event.filter = rampFor(own, inherited, hertz ? 'ratio' : 'bounded', 9, 0, 20000);
    }
    // Mutation perturbs what the lineage already has; it does not invent an effect.
    if (!skip.reverb && pick('r') && (event.reverb !== 0 || mother.reverb !== 0)) event.reverb = bounded(event.reverb, mother.reverb, 9, 0, 9) ?? event.reverb;
    if (!skip.chop && pick('h') && (event.chop !== undefined || mother.chop !== undefined)) {
      const value = bounded(event.chop, mother.chop, 9, 0, 9); if (value !== undefined) event.chop = value;
      if (event.chopRamp && mother.chopRamp) event.chopRamp = rampFor(event.chopRamp, mother.chopRamp, 'bounded', 9, 0, 9);
    }
    if (!skip.delay && pick('d')) event.delay = rampFor(event.delay, mother.delay, 'ratio', 0, MIN_DELAY_SECONDS, MAX_DELAY_SECONDS);
    if (!skip.index && pick('i')) event.index = rampFor(event.index, mother.index, 'bounded', 20, 0, 20) ?? event.index;
    if (!skip.generatorMix && pick('g') && (event.generatorMix !== undefined || mother.generatorMix !== undefined)) {
      event.generatorMix = bounded(event.generatorMix, mother.generatorMix, 9, 0, 9);
    }
    if ((event.distort || mother.distort) && pick('x')) event.distort = rampFor(event.distort, mother.distort, 'bounded', 9, 0, 9);
    if (!skip.cloud && event.cloud && (pick('m') || pick('w'))) {
      const density = pick('m') ? rampFor(event.cloud.density, mother.cloud?.density, 'ratio', 0, 0.1, 4000) ?? event.cloud.density : event.cloud.density;
      let grain = event.cloud.grain;
      if (pick('w') && mother.cloud) {
        const parentGrain = mother.cloud.grain;
        const duration = ratio(grain.dur, parentGrain.dur, 0.001, 30);
        let volume = grain.volume;
        if (!grain.volume.points) {
          const level = bounded(grain.volume.start, parentGrain.volume.start, 9, 0, 9);
          if (level !== undefined) volume = { ...grain.volume, start: level, end: level };
        }
        grain = { ...grain, dur: duration ?? grain.dur, volume };
      }
      event.cloud = { ...event.cloud, density, grain };
    }
    if (!skip.resonator && pick('j') && event.resonator && mother.resonator) {
      const modes = event.resonator.modes.map((mode, index) => {
        const parentMode = mother.resonator!.modes[index];
        if (!parentMode) return mode;
        return { ...mode, freq: ratio(mode.freq, parentMode.freq, 20, 20000) ?? mode.freq, amp: bounded(mode.amp, parentMode.amp, 9, 0, 9) ?? mode.amp, ring: ratio(mode.ring, parentMode.ring, 0.01, 60) ?? mode.ring, ...(mode.freqRange ? { freqRange: [clamp(ratio(mode.freqRange[0], parentMode.freqRange?.[0] ?? parentMode.freq, 20, 20000)!, 20, 20000), clamp(ratio(mode.freqRange[1], parentMode.freqRange?.[1] ?? parentMode.freq, 20, 20000)!, 20, 20000)] as [number, number] } : {}) };
      });
      event.resonator = { ...event.resonator, modes };
    }
    if (pick('W') && event.waveset && mother.waveset) {
      const own = event.waveset.ops, inherited = mother.waveset.ops, ops = { ...own };
      for (const key of ['mutation', 'average', 'omit'] as const) {
        if (own[key] !== undefined || inherited[key] !== undefined) ops[key] = bounded(own[key], inherited[key], 0.3, 0, 1);
      }
      for (const key of ['substitute', 'reverse', 'invert', 'shuffle', 'harmonics', 'repeat', 'shrink', 'gene'] as const) {
        if (own[key] === undefined && inherited[key] !== undefined) (ops as Record<string, unknown>)[key] = inherited[key];
      }
      event.waveset = { ...event.waveset, ops };
    }
  }
}


export interface LocalModifiers {
  delay?: number;
  reverb?: number;
  filter?: number;
  volume?: number;
  pan?: number;
  chop?: number;
  /** Bare `v` is +40% of the cell's real volume. `v%60` is +60%. */
  accentRatio?: number;
  /** Modifiers that move during the cell: 40f9>1, 40p-1<1, 40v3^6. */
  sweep?: ModifierSweeps;
}

export interface LocalModifierSpan {
  mod: string;
  val: number;
  dotOffset?: number;
  offset: number;
  valOffset: number;
  endOffset: number;
}

export function extractLocalCellModifiers(raw: string, timeValue?: (raw:string)=>number): { base: string; modifiers: LocalModifiers; modsList: LocalModifierSpan[] } {
  let s = raw;
  const modifiers: LocalModifiers = {};
  const modsList: LocalModifierSpan[] = [];
  while (true) {
    const figure='[nb](?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:/(?:\\d+(?:\\.\\d+)?|\\.\\d+))?\\.*(?:\\*(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:\\+(?:\\d+(?:\\.\\d+)?|\\.\\d+))*)?';
    const musical=s.match(new RegExp('(\\.)?(d)('+figure+')(?:(>|<|\\^)('+figure+'))?$'));
    const m = musical ?? s.match(/(\.)?([vrfphd])(-?(?:\d+(?:\.\d*)?|\.\d+))(?:(>|<|\^)(-?(?:\d+(?:\.\d*)?|\.\d+)))?$/);
    if (!m) break;
    const hasDot = !!m[1];
    const mod = m[2];
    const valStr = m[3];
    const direction = m[4];
    const endStr = m[5];
    const matchIndex = m.index!;
    const prefix = s.slice(0, matchIndex);
    if (!prefix || (!hasDot && prefix.endsWith('/'))) break;
    // Protect inline note clefs like nd5, nf4, +d4, -f4 when no dot separator was written
    if (!hasDot && (mod === 'd' || mod === 'f') && /^\d+$/.test(valStr) && /^(?:n[+-]*|[+-]+)$/.test(prefix)) {
      break;
    }
    if (!hasDot && mod === 'd' && valStr === '7' && /^[a-gA-G][#b]?$/.test(prefix)) {
      break;
    }
    if (!hasDot && !valStr.includes('.') && /^[a-gA-G][#b]?$/.test(prefix)) {
      let isChord = false;
      try { parseChord(s); isChord = true; } catch {}
      if (isChord) break;
    }
    const numberOf=(raw:string)=>musical?(timeValue?timeValue(raw):new Reader(raw).time()):Number(raw);
    let val = numberOf(valStr), end = endStr === undefined ? undefined : numberOf(endStr);
    // < is the reverse spelling, ^ reaches the end exponentially.
    if (end !== undefined && direction === '<') { const swap = val; val = end; end = swap; }
    if (mod === 'd') modifiers.delay = val;
    else if (mod === 'r') modifiers.reverb = val;
    else if (mod === 'f') modifiers.filter = val;
    else if (mod === 'v') modifiers.volume = val;
    else if (mod === 'p') modifiers.pan = val;
    else if (mod === 'h') modifiers.chop = val;
    if (end !== undefined) {
      const names: Record<string, keyof ModifierSweeps> = { d: 'delay', r: 'reverb', f: 'filter', v: 'volume', p: 'pan', h: 'chop' };
      (modifiers.sweep ??= {})[names[mod]] = { end, ...(direction === '^' ? { exponential: true } : {}) };
    }
    const modOffset = matchIndex + (hasDot ? 1 : 0);
    modsList.unshift({
      mod,
      val,
      ...(hasDot ? { dotOffset: matchIndex } : {}),
      offset: modOffset,
      valOffset: modOffset + 1,
      endOffset: s.length,
    });
    s = prefix;
  }
  // Bare v on a pitch (11v, 11v%40) is an accent, not a volume. v4 stays absolute.
  const bare = s.match(/v(?:%(\d+(?:\.\d+)?))?$/);
  if (bare && bare.index !== undefined && bare.index > 0) {
    const prefix = s.slice(0, bare.index);
    if (/^(?:[+]+|[-]+)?(?:\d{1,2}|[teTE]|n\d+|[a-gA-G][#b]?)$/.test(prefix)) {
      const pct = bare[1] === undefined ? 40 : Number(bare[1]);
      if (pct >= 0 && pct <= 400) modifiers.accentRatio = pct / 100;
      s = prefix;
    }
  }
  return { base: s, modifiers, modsList };
}

export interface RhythmTransform {
  kind: 'up' | 'down' | 'palindrome' | 'reverse' | 'euclid' | 'chordArtic' | 'regular' | 'mask' | 'talea';
  euclid?: { k: number; n: number; rotation?: number };
  chordArtic?: { style: 'pad' | 'block' | 'up' | 'down' | 'alberti' | 'strum' | 'arp' | 'bass'; delay?: number; arp?: ArpeggioSpec };
  regular?: { count: number };
  mask?: { bits: number[] };
  talea?: { raw: string; modulor?: number; rawOffset?: number };
}
/** A live MIDI controller as a modulation source: m1.b bend, m1.cc74, m1.a aftertouch, m1.v velocity, m1.n note. */
const MIDI_SOURCE=/^m(\d{1,2})\.?(b|a|v|n|cc\d{1,3})(?![A-Za-z0-9])/;
type Argument=number|{parameter:number};
/** Parsed modulation link: Settings, resolved to Ramps at compile time. */
type ModLinkAst=|{kind:'osc';wave:TonalWave;rate:Setting;depth?:Setting;next?:ModLinkAst}|{kind:'noise';color:1|2|3;depth?:Setting;hold?:Setting}|{kind:'input';channel:number;depth?:Setting}|{kind:'voice';name:string;depth?:Setting}|{kind:'midi';channel:number;field:string;depth?:Setting}|{kind:'formula';expression:ControlExpr;depth?:Setting};
/** j[…] as written: values are Hz, or degrees after n, resolved with the tuning at compile time. */
type ResonatorAst={comb:boolean;degrees:boolean;modes:{value:number;param?:number;random?:RandomSpec;amp?:number;ring?:number}[];ring:number;dry:number;ringParam?:number;dryParam?:number};
/** W<N><U><D><flags>(source)ops: N generations, U mutation (U/10), D gene size index. */
type WavesetAst={body:string;bodyFrom:number;generations:number;ops:import('./wavesets').WavesetOps;/** Ops read from * arguments: W(…)*, /*, ~?*, %*, ^* (mutation 0–1). */params?:Partial<Record<'repeat'|'shrink'|'omit'|'average'|'mutation',number>>};
type ParamModAst={target:import('./types').ParamModTarget;link:ModLinkAst};
type Value=Argument|{choices:number[]};
interface Setting {control?:ControlExpr;controlBounds?:[number,number];func?:string;warp?:{attack?:Value;decay?:Value;pointer?:string};followGate?:boolean;random?:([number,number]|undefined)[]; value: Value; end?: Value; duration?: number; exponential?:boolean; contour?:{values:Value[];times:(number|undefined)[];control?:boolean;reverse?:boolean;ranges?:([number,number]|undefined)[];logarithmic?:boolean;bounds?:[number,number]};sequence?:Sequence;/** A legato group's stepped path, relative to the event onset. */points?:{time:number;value:number;step?:boolean;exponential?:boolean}[];step?:boolean }
interface SpatialSetting {mode:'xyz'|'outputs';values:Setting[];route?:number[]}
export interface ConditionalSpec extends Range {
  chance: number;
  chanceControl?:ControlExpr;
  headTo: number;
  silence?: boolean;
  staccato?: boolean;
  accent?: boolean;
  pitchOctave?: number;
  pitchMul?: number;
  pitchHz?: number;
  durMul?: number;
  durSet?: number;
  wave?: TonalWave;
  modulator?: { wave: TonalWave; freq: Setting };
  index?: Setting;
  indexAdd?: number;
  indexMul?: number;
  wet?: Setting;
  volume?: Setting;
  volumeMul?: number;
  volumeAdd?: number;
  pan?: { setting: Setting; random?: import('./types').PanRandom };
  filter?: Setting;
  filterType?: 'lowpass' | 'highpass' | 'bandpass';
  filterQ?: number;
  vowels?: string[];
  combDecay?: number;
  delay?: Setting;
  reverb?: Setting;
  roomSize?: number;
  freeverb?: FreeverbSpec;
  chop?: Setting;
  envelope?: string;
}
type FmOperatorAst={wave:TonalWave;freq:Setting;index:Setting;modulators?:FmOperatorAst[]};
type ScalarDef={kind:'number';value:number}|{kind:'time';raw:string}|{kind:'value';base:number;direction:'>'|'<'|'^';target?:number;hasParam:boolean};
// A mix-only suffix inherits the room. Explicit controls replace its algorithm.
type RoomSetting={roomSize?:number;freeverb?:FreeverbSpec};
function applyRoom(event:RoomSetting,setting:RoomSetting){
  if(setting.freeverb){delete event.roomSize;event.freeverb=setting.freeverb;}
  else if(setting.roomSize!==undefined){delete event.freeverb;event.roomSize=setting.roomSize;}
}
interface CallSuffix{combDecay?:number;invert?:boolean;transpose?:number;chopPartner?:{name:string;talea?:number[]};distortAmp?:{tone:number;tight:number;bias:number;mix:number};volume?:Setting;pan?:Setting;filter?:Setting;filterType?:'lowpass'|'highpass'|'bandpass';filterQ?:number;vowels?:string[];chop?:Setting;delay?:Setting;reverb?:Setting;roomSize?:number;freeverb?:FreeverbSpec;index?:Setting;wet?:Setting;envelope?:string;duration?:number;skew?:Setting;distort?:Setting;distortCurve?:number}
type Ast = Range & { soli?: boolean } & (
  | {kind:'hybrid';digits:Digits;regimes:Ast[][];agent:boolean;branches:Range[]}
  | {kind:'shift';nodes:Ast[];offset:number}
  | {kind:'rest';nodes:Ast[];chance:number;chanceControl?:ControlExpr}
  | {kind:'cond';nodes:Ast[];conditionals:ConditionalSpec[]}
  | {kind:'speakerPreset';key:string}
  | {kind:'room';room:import('./spatial').Room}
  | {kind:'speakers';speakers:Speaker[];compact?:boolean}
  | {kind:'section';wait:number;name?:string;mutation?:MutationRegion}
  | {kind:'title';text:string}
  | { kind: 'sound'; phaseModulation?:boolean;tableDomain?:TableExpr;tableModulator?:TableSpec;tableCarrier?:TableSpec;tableError?:string; noiseChaos?:number; chopPartner?:{name:string;talea?:number[]}; invert?:boolean; spectral?:import('./types').SpectralSpec; camMods?:CamMod[]; sample?:import('./sequences').SampleSpec; samplePitch?:Setting; chord?:Chord; spatial?:SpatialSetting; lyrics?:NoteEvent['lyrics'];combDecay?:number;pulseWidth?:Setting;wet?:Setting;durationControl?:ControlExpr;durationPeriods?:number;resonator?:ResonatorAst;waveset?:WavesetAst;rangePaths?:Partial<Record<'freq'|'freqEnd'|'dur'|'panStart'|'panEnd',RangePath>>;cloud?:{async:boolean;density:Setting;body:string;bodyFrom:number};durationValue?:Argument;durationChoices?:number[]; modal?:{material:ModalMaterial;modes?:Value;strike?:Value}; distort?:Setting; distortCurve?:number; distortAmp?:{tone:number;tight:number;bias:number;mix:number}; pm?:(Omit<import('./types').PulsePmSpec,'jumpRamp'|'leakRamp'>&{jumpRamp?:Setting;leakRamp?:Setting}); z?:import('./types').FeedbackPmSpec; scoreMark?:boolean; wave: Wave;waveOptions?:Wave[];freqRange?:[number,number];freqEndRange?:[number,number];freqRandomSweep?:boolean;freqSweepFollowsGate?:boolean;durationRange?:[number,number];durationEnd?:number;durationPath?:number[];gateExplicit?:boolean;totalDuration?:number;cellDurations?:number[];cellDurationExplicit?:boolean; freq: Setting; modulation?: Setting; modulatorWave?: TonalWave; subModulators?:{wave:TonalWave;freq:Setting;index:Setting}[]; fmModulators?:FmOperatorAst[]; paramMods?:ParamModAst[]; skew?:Setting; conv?:import('./sequences').SampleSpec; index: Setting; volume: Setting; pan: Setting;panRandom?:import('./types').PanRandom; panExplicit:boolean; duration: number; envelope: string; reverb: Setting;roomSize?:number;freeverb?:FreeverbSpec;delay?:Setting; filter?: Setting; filterType?:'lowpass'|'highpass'|'bandpass'; filterQ?:number; vowels?:string[]; chop?: Setting; offset: number; noteArp?: ArpNoteSpec; rhythmTransforms?: RhythmTransform[]; conditionals?: ConditionalSpec[]; mutations?: MutationRegion[]; sampleVoice?:SampleVoice; sampleVowel?:string; sampleMode?:string }
  | { kind:'lsystem'; iterations:number; axiom?:string; angle?:number;taper?:number; headerTo:number; rules:(RewriteRule&Range)[]; bindings:({symbol:string;name:string;args:({kind:'control';expression:ControlExpr}|{kind:'literal';value:number}|{kind:'morph';source:MorphSource;min:number;max:number;from:number;to:number})[]}&Range)[] }
  | {kind:'config';plot?:string[];worldRenderer?:'canvas'|'three';bpm?:number;mode?:SequenceMode;tuning?:Tuning;root?:Argument;map?:string;mapB?:string;mapAt?:number;mapWidth?:number;heredity?:number;hereditySlots?:string[];walk?:string;input?:{channel:number;gain:number};future?:{name:string;every:number;count:number;shift:number};phase?:{name:string;ramp:Ramp};monitor?:boolean;midiList?:boolean;midiDevice?:string|number;midiIn?:number;stretch?:'wsola'|'paul';agentConfig?:{provider?:'deepseek'|'ollama';model?:string;apiKey?:string;expressions?:number;interval?:number;prompt?:string;mode?:'directed'|'accumulate'|'development'}}
  | { kind: 'agent'; directive?: string; maxExpressions?: number; interval?: number; level?: number; mode?: 'directed'|'accumulate'|'development' }
  | { kind: 'view'; mode: VisualMode }
  | {kind:'visual';events:VisualEvent[];duration:number;quilt?:QuiltProgram;shader?:import('./types').ShaderProgram}
  | { kind: 'hydra'; program: HydraProgram; duration?:number;memory?:'carry'|'reset';transition?:number;mutation?: MutationRegion }
  | { kind: 'quilt'; program: QuiltProgram }
  | { kind: 'world'; world: World }
  | { kind: 'director'; prompt: string }
  | { kind: 'loop'; nodes: Ast[]; count: number; repeatRandom?:RandomSpec; scoped?:boolean;period?:number;measured?:number[];mutation?:MutationRegion; conditionals?: ConditionalSpec[] }
  | {kind:'bus';nodes:Ast[];effects:(BusEffect&{setting?:Setting;spatialSetting?:SpatialSetting;modAst?:ModLinkAst;resonatorAst?:ResonatorAst})[];volume?:Setting;duration?:number}
  | {kind:'feedback';camMods?:CamMod[];nodes:Ast[];delay:Setting;delayRight?:Setting;gain:Setting;gainRight?:Setting;filter:Setting;volume:Setting;cross:number;crossSetting?:Setting;feedForward?:boolean;band?:[Setting,Setting];rq?:[Setting,Setting];drive?:Setting;filterExplicit?:boolean;duration?:number}
  | { kind: 'definition'; name: string; nodes: Ast[]; parameters: number; defaults?:(number|undefined)[]; collection?:Sequence; row?:number[]; control?:ControlExpr; living?:boolean; points?:{t:number;v:number}[]; scalar?:ScalarDef }
  | { kind: 'call'; name: string; args: (number|undefined)[];offset?:number; suffix?:CallSuffix; invert?:boolean; scoreMark?:boolean; forwardArgs?:boolean }
  | { kind: 'control'; operator: string; value?: number; boids?: {sep:number;ali:number;coh:number;perception:number;vmax:number;speed?:number;sepR?:number;aliR?:number;cohR?:number;fov?:number;vmin?:number;force?:number;drag?:number;target?:number;obstacle?:number;wander?:number} }
);
/** `!` on a structure: toggle polarity on every sound inside, recursing through groups and calls. */
function invertAst(nodes: Ast[]): void {
  for (const node of nodes) {
    if (node.kind === 'sound') node.invert = !node.invert;
    else if (node.kind === 'loop') invertAst(node.nodes);
    else if (node.kind === 'call') node.invert = !node.invert;
  }
}
class SyntaxIssue extends Error { constructor(public from: number, public to: number, message: string) { super(message); } }
const pitchRoots: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function noteToHz(text: string): number | null {
  const m = text.match(/^([a-gA-G])([#b]?)(-?\d+(?:\.\d+)?)?$/);
  if (!m) return null;
  const letter = m[1].toLowerCase();
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const numStr = m[3];
  if (numStr !== undefined && numStr !== '') {
    const num = Number(numStr);
    if (num >= 20 && num <= 20000) return num;
    if (num >= -2 && num <= 9) {
      const semitone = pitchRoots[letter] + acc;
      const midi = (num + 1) * 12 + semitone;
      return 440 * 2 ** ((midi - 69) / 12);
    }
    return null;
  }
  const semitone = pitchRoots[letter] + acc;
  const midi = (4 + 1) * 12 + semitone;
  return 440 * 2 ** ((midi - 69) / 12);
}
export const STANDARD_DRUMS = new Set([
  'bd','sd','sn','hh','oh','cp','cb','cl','rm','rim','lt','mt','ht','cr','cy','rd','sh','tam','wb','ag','cg','bg','cu','pe'
]);
class Reader {
  p = 0; parameter = 0;cycle=0;tempo=120;tempoExplicit=false;pendingAgentMode?:{mode:'directed'|'accumulate'|'development';line:number};voiceDefaults:{voice?:string;lang?:VoiceLang;prosody?:Prosody[];tts?:'say'}={};
  /** During a sample-instrument head, dot vowels are articulations, not chord text. */
  sampleSelectorTokens?:Set<string>;
  /** Inside a sample-instrument call, so its note list can use per-cell durations. */
  sampleInstrumentList=false;
  /** Only s/t/a/q frequency material may ignore known sample-layer selectors in pc. */
  tonalFrequencyList=false;
  /** Voice and language of one phrase; omitted for the default English voice. */
  lyricVoice(tag?:{voice?:string;lang?:VoiceLang;prosody?:Prosody[]}){const spec=resolveVoice(this.voiceDefaults,tag),prosody=tag?.prosody??this.voiceDefaults.prosody;return {...(spec.voice===DEFAULT_SPEC.voice&&spec.lang===DEFAULT_SPEC.lang?{}:{voice:spec.voice,lang:spec.lang}),...(prosody?.length?{prosody}:{}),...(this.voiceDefaults.tts?{tts:this.voiceDefaults.tts}:{})};}
  controlNames=new Set<string>();livingNames=new Set<string>();genNames=new Set<string>();rows=new Map<string,number[]>();
  aliases = new Map<string, string>();
  scalars = new Map<string,ScalarDef>();
  paramDefaults:(number|undefined)[]=[];
  definitionParams=new Map<string,{parameters:number;defaults:(number|undefined)[]}>();
  /** {…}A+B: the brace at a key is read again, and its effects start at the value (after +). */
  sendResume=new Map<number,number>();
  /** `pno = pno*r5d.4` and `s = s*p-1r4`: the name keeps playing as that instrument, with these modifiers filled in wherever the call did not write them. */
  variants=new Map<string,{sample?:string;wave?:string;suffix:CallSuffix}>();
  sampleDefs = new Map<string, string[]>();
  constructor(private text: string, public trace?: CompileTrace) {
    // Named internal banks resolve like aliases, but are defined before the score so they need no @ declaration.
    for (const [name, repo] of Object.entries(INTERNAL_SAMPLES)) this.aliases.set(name, repo);
  }
  error(message: string): never { throw new SyntaxIssue(this.p, Math.min(this.text.length, this.p + 1), message); }
  peek() { return this.text[this.p] || ''; }
  /** A user definition keeps its own name even when it starts like an instrument head. */
  userNameDefined(name: string) {
    return this.definitionParams.has(name) || this.scalars.has(name) || this.rows.has(name) ||
      this.genNames.has(name) || this.controlNames.has(name) || this.livingNames.has(name) || this.sampleDefs.has(name) || this.aliases.has(name);
  }
  /** A function argument hole: `$` (current) or legacy `*`. */
  parameterAhead(){return this.peek()==='$'||this.peek()==='*';}
  /** Zero-based line of an offset; used by per-line agent regimes. */
  lineOf(offset:number){let n=0;for(let i=0;i<offset&&i<this.text.length;i++)if(this.text[i]==='\n')n++;return n;}
  spaces() {
    while (this.p < this.text.length) {
      if (/\s/.test(this.peek())) this.p++;
      else if (this.peek() === '#') { while (this.p < this.text.length && this.peek() !== '\n') this.p++; }
      else break;
    }
  }
  /** Growth heredity: a caret after the growth digits or controls, with an optional 0–1 weight. */
  pushHeredity(nodes: Ast[]) {
    if (this.peek() !== '^') return;
    const from = this.p;
    this.p++;
    const match = this.text.slice(this.p).match(/^\d*\.?\d+/);
    const weight = match ? Number(match[0]) : 0.5;
    if (match) this.p += match[0].length;
    if (!(weight >= 0 && weight <= 1)) this.error('Heredity weight is 0–1: G234^0.6.');
    let slots:string[]|undefined;
    if (this.peek() === '[') {
      const end = this.text.indexOf(']', this.p);
      if (end < 0) this.error('Close the heredity slots with ].');
      slots = hereditySlotList(this.text.slice(this.p + 1, end));
      this.p = end + 1;
    }
    nodes.push({kind:'config', heredity: weight, ...(slots ? {hereditySlots: slots} : {}), from, to:this.p});
  }
  scalarDefinition(): ScalarDef | undefined {
    const rest=this.text.slice(this.p);
    if(!rest.length)return undefined;
    const brace=rest.match(/^\{([^{}]*)\}/);
    let body:string, consumed:number;
    if(brace){
      const tail=rest.slice(brace[0].length);
      if(!/^[ \t]*(?:#.*)?(?:\n|$)/.test(tail))return undefined;
      body=brace[1].trim();consumed=brace[0].length;
    }else{
      const newline=rest.indexOf('\n');
      const lineEnd=newline<0?rest.length:newline;
      const line=rest.slice(0,lineEnd);
      const hash=line.indexOf('#');
      body=(hash<0?line:line.slice(0,hash)).trim();consumed=lineEnd;
    }
    const num='[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)';
    const parse=(text:string):ScalarDef|undefined=>{
      let m=text.match(new RegExp('^('+num+')$'));
      if(m)return {kind:'number',value:Number(m[1])};
      m=text.match(/^([nb](?:\d+(?:\.\d+)?|\.\d+)(?:\/\d+(?:\.\d+)?|\.\d+)?(?:\.*)?(?:\*(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\+(?:\d+(?:\.\d+)?|\.\d+))*))?)$/);
      if(m)return {kind:'time',raw:m[1]};
      m=text.match(new RegExp('^('+num+')\\s*([><^])\\s*\\*\\s*('+num+')?$'));
      if(m)return {kind:'value',base:Number(m[1]),direction:m[2] as '>'|'<'|'^',hasParam:true,target:m[3]!==undefined?Number(m[3]):undefined};
      m=text.match(new RegExp('^('+num+')\\s*([><^])\\s*('+num+')$'));
      if(m)return {kind:'value',base:Number(m[1]),direction:m[2] as '>'|'<'|'^',hasParam:false,target:Number(m[3])};
      return undefined;
    };
    const parsed=parse(body);
    if(!parsed)return undefined;
    this.p+=consumed;
    return parsed;
  }
  scalarAt(position=this.p): {name:string;scalar:ScalarDef} | undefined {
    const rest=this.text.slice(position);
    let best:{name:string;scalar:ScalarDef}|undefined;
    for(const [name,scalar] of this.scalars){
      if(!rest.startsWith(name))continue;
      const next=rest[name.length]??'';
      if(/[A-Za-z_]/.test(next))continue;
      if(!best||name.length>best.name.length)best={name,scalar};
    }
    return best;
  }
  scalarAfterTonalAtom(name:string):boolean{
    return name.length>1&&/^[staq]/.test(name)&&this.scalars.has(name.slice(1));
  }
  timeText(raw:string,tempo:number):number{
    const m=raw.match(/^([nb])?(\d+(?:\.\d+)?|\.\d+)(?:\/(\d+(?:\.\d+)?|\.\d+))?(\.*)(?:\*((?:\d+(?:\.\d+)?|\.\d+)(?:\+(?:\d+(?:\.\d+)?|\.\d+))*))?$/);
    if(!m)this.error('Invalid stored time value.');
    const dots=m[4]?.length??0;
    if(dots>MAX_NOTE_DOTS)this.error('A note figure takes at most three dots.');
    let meter=1;
    if(m[5]!==undefined){
      let counts=0;
      for(const part of m[5].split('+')){
        const count=Number(part);
        if(!(count>0))this.error('A meter count after * or + must be positive, e.g. n4*4 or n8*3+3+2.');
        counts+=count;
      }
      meter=counts;
    }
    let value=Number(m[2]);if(m[3]!==undefined){const denominator=Number(m[3]);if(!(denominator>0))this.error('Time denominator must be positive.');value/=denominator;}
    if(m[1]==='b')value*=60/tempo;
    else if(m[1]==='n'){if(!(value>0))this.error('Note value must be positive.');const isTuplet=m[3]===undefined&&Number.isInteger(value)&&value>=3&&(value&(value-1))!==0;value=(isTuplet?1/value:4/value)*60/tempo;}
    if(dots&&(m[1]==='n'||m[1]==='b'))value*=dottedNoteFactor(dots);
    value*=meter;
    if(!(value>=0&&value<=MAX_TIME_SECONDS))this.error('Time must fit within 86400 seconds.');return value;
  }
  meterFactor():number{
    if(this.peek()!=='*')return 1;
    this.p++;
    let total=0;
    for(;;){
      const count=this.number(false);
      if(count===undefined||!(count>0))this.error('A meter count after * or + must be positive, e.g. n4*4 or n8*3+3+2.');
      total+=count;
      if(this.peek()!=='+')break;
      this.p++;
    }
    return total;
  }
  // Arity protects rM and rM,seconds, including short fractional IRs.
  setReverb(target:RoomSetting&{reverb?:Setting},defaultMix=1){
    const setting=this.readReverb(defaultMix);
    target.reverb=setting.reverb;
    applyRoom(target,setting);
  }
  readReverb(defaultMix=1):RoomSetting&{reverb:Setting}{
    const bracket=this.peek()==='['&&!this.controlSettingAhead();
    if(bracket)this.p++;
    const reverb=this.value(defaultMix), fields:number[]=[];
    while(this.peek()===',' || (bracket && /\s/.test(this.peek()))){
      if(bracket)while(/\s/.test(this.peek()))this.p++;
      if(bracket&&this.peek()===']')break;
      if(this.peek()===',')this.p++;
      while(/[ \t]/.test(this.peek()))this.p++;
      if(fields.length===3)this.error('Use rMix,room,damp[,return] with at most four values.');
      fields.push(this.number()!);
    }
    if(bracket){
      if(this.peek()!==']')this.error('Close the reverb parameters with ].');
      this.p++;
    }
    if(!fields.length)return {reverb};
    const [room,damp,returnGain=1]=fields;
    if(fields.length===1){
      if(!(room>=.05&&room<=60))this.error('Reverb roomsize must be 0.05–60 seconds.');
      return {reverb,roomSize:room};
    }
    if(fields.some(v=>!(v>=0&&v<=1)))this.error('FreeVerb room, damping and wet return must each be 0–1.');
    return {reverb,freeverb:{room,damp,returnGain}};
  }
  combDecay():number{const decay=this.peek()===','?(this.p++,this.number()):1;if(decay===undefined||!Number.isFinite(decay)||Math.abs(decay)>60)this.error('Comb decay is a scalar T60 in seconds, between -60 and 60.');return decay!;}
  callSuffix():CallSuffix|undefined{
    const suffix:CallSuffix={};let any=false;
    for(;;){
      const op=this.peek();
      if(!op||!/[vpfhdrie'%wxt!]/.test(op))break;
      this.p++;any=true;
      if(op==='v'){const volume=this.intensity();suffix.volume=volume.setting;if(volume.gate!==undefined)suffix.duration=volume.gate;}
      else if(op==='p'){const pan=this.panValue();suffix.pan=pan.setting;}
      else if(op==='f'){
        let ftype:'lowpass'|'highpass'|'bandpass'='lowpass';
        if(this.peek()==='h'){this.p++;ftype='highpass';}
        else if(this.peek()==='b'){this.p++;ftype='bandpass';}
        if(ftype==='lowpass'&&this.peek()==='['&&this.isVowelList())suffix.vowels=this.vowelList();
        else{
          suffix.filter=this.value(9,undefined,[0,20000]);suffix.filterType=ftype;
          if(this.peek()===','){this.p++;const q=this.number()!;if(!(q>0&&q<=36))this.error('Filter Q must be greater than 0 and at most 36.');suffix.filterQ=q;}
        }
      }
      else if(op==='h'){const read=this.readChop(1);suffix.chop=read.chop;if(read.partner)suffix.chopPartner=read.partner;}
      else if(op==='d'){const comb=this.peek()==='c';if(comb)this.p++;suffix.delay=this.delayValue(.3);if(comb){if(suffix.delay.sequence)this.error('dc takes a scalar time or numeric path, not a list.');suffix.combDecay=this.combDecay();}}
      else if(op==='r')this.setReverb(suffix);
      else if(op==='i')suffix.index=this.value(1,undefined,[0,20]);
      else if(op==='e'){
        if(this.peek()==='0'&&!/\d/.test(this.text[this.p+1]??'')){this.p++;suffix.envelope='off';}
        else{const digits=this.text.slice(this.p).match(/^\d{4}(?!\d)/)?.[0];if(!digits)this.error('Envelope requires four digits, e.g. e0253.');suffix.envelope=digits;this.p+=4;}
      }
      else if(op==="'")suffix.duration=this.time();
      else if(op==='%')suffix.skew=this.value(0,undefined,[-1,1]);
      else if(op==='x'){
        if(this.peek()==='&'){suffix.distort={value:4};}
        else{suffix.distort=this.value(0,undefined,[0,9]);
          if(suffix.distort.sequence)this.error('Distortion x takes one value or a sweep per call, not a list.');
          {const tail=this.distortionTail();if(tail.curve!==undefined)suffix.distortCurve=tail.curve;if(tail.amp)suffix.distortAmp=tail.amp;}}
      }
      else if(op==='w')suffix.wet=this.value(9,undefined,[0,9]);
      else if(op==='t'){const semitones=this.number(false);if(semitones===undefined||semitones< -48||semitones>48)this.error('Call transposition is -48 to 48 semitones: child = base[t7].');suffix.transpose=semitones;}
      else if(op==='!')suffix.invert=!suffix.invert;
    }
    return any?suffix:undefined;
  }
  /** `name = base*r5d.4`. The star is glued modifiers, not the `s*` parameter. Returns true when this definition was that form. */
  takeInstrumentVariant(name:string):boolean{
    const match=this.text.slice(this.p).match(/^([staqn]|[a-z_][A-Za-z_]+)\*[ \t]*(?=[vpfhdrie%wxt!])/);
    if(!match)return false;
    const base=match[1];
    const known=this.variants.get(base);
    const sample=known?.sample??(instrumentHead(base)?base:undefined);
    const wave=known?.wave??(!sample&&base.length===1&&'staqn'.includes(base)?base:undefined);
    if(!sample&&!wave)return false;
    // Named oscillator recipes already open frequency and further arguments with
    // *. Keep that established call grammar, including tone=s*v* and tone220,2.
    if(wave&&name!==base&&!known)return false;
    this.p+=match[0].length;
    const suffix=this.callSuffix();
    if(!suffix)this.error('Write the modifiers after *: pno = pno*r5d.4.');
    this.variants.set(name,{sample,wave,suffix:{...(known?.suffix??{}),...suffix}});
    return true;
  }
  /** Variant modifiers fill only the slots the call left alone, so `pno[pc 0]r1` still wins over `pno = pno*r5`. */
  paintInstrument(node:Ast,suffix:CallSuffix){
    if(node.kind!=='sound')return;
    const plain=(setting?:Setting)=>!!setting&&typeof setting.value==='number'&&setting.end===undefined&&!setting.duration&&!setting.sequence&&!setting.points&&!setting.control&&!setting.contour;
    if(suffix.pan&&!node.panExplicit){node.pan=suffix.pan;node.panExplicit=true;}
    if(suffix.reverb&&plain(node.reverb)&&node.reverb.value===0&&node.roomSize===undefined&&!node.freeverb){
      node.reverb=suffix.reverb;
      if(suffix.roomSize!==undefined)node.roomSize=suffix.roomSize;
      if(suffix.freeverb)node.freeverb=suffix.freeverb;
    }
    if(suffix.delay&&!node.delay){node.delay=suffix.delay;if(suffix.combDecay!==undefined)node.combDecay=suffix.combDecay;}
    if(suffix.filter&&!node.filter){node.filter=suffix.filter;if(suffix.filterType)node.filterType=suffix.filterType;if(suffix.filterQ!==undefined)node.filterQ=suffix.filterQ;if(suffix.vowels)node.vowels=suffix.vowels;}
    if(suffix.chop&&!node.chop)node.chop=suffix.chop;
    if(suffix.distort&&!node.distort){node.distort=suffix.distort;if(suffix.distortCurve!==undefined)node.distortCurve=suffix.distortCurve;if(suffix.distortAmp)node.distortAmp=suffix.distortAmp;}
    if(suffix.wet&&!node.wet)node.wet=suffix.wet;
    if(suffix.volume&&plain(node.volume)&&node.volume.value===(node.sampleVoice?.defaultVolume??3))node.volume=suffix.volume;
  }
  /** After x<drive>: ,curve[,tone[,tight[,bias[,mix]]]] — curve 0–7, the rest 0–9. */
  distortionTail():{curve?:number;amp?:{tone:number;tight:number;bias:number;mix:number}}{
    const out:{curve?:number;amp?:{tone:number;tight:number;bias:number;mix:number}}={};const rest:number[]=[];
    while(this.peek()===','&&rest.length<4){
      this.p++;const value=this.number();
      if(out.curve===undefined){if(value===undefined||!Number.isInteger(value)||value<0||value>7)this.error('Distortion curve is 0–7: 0 soft, 1 tanh, 2 clip, 3 fold, 4 wrap, 5 amp, 6 fuzz, 7 octave.');out.curve=value;continue;}
      if(value===undefined||value<0||value>9)this.error('x<drive>,<curve>,<tone>,<tight>,<bias>,<mix>: tone, tight, bias and mix are 0–9.');rest.push(value!);
    }
    const amp=out.curve!==undefined&&out.curve>=5;
    if(rest.length||amp)out.amp={tone:rest[0]??(amp?5:0),tight:rest[1]??(amp?4:0),bias:rest[2]??(out.curve===6?6:amp?2:0),mix:rest[3]??9};
    return out;
  }
  /** X amounts: five 0–9 values (freeze blur stack morph scatter) with optional > end. */
  spectralSpec():SpectralSpec{
    const keys=['freeze','blur','stack','morph','scatter'] as const;
    const read=(label:string)=>{const value=this.number(false);if(value===undefined||value<0||value>9)this.error(`Spectral ${label} is 0–9: X9,4,2,1,3.`);return value!/9;};
    const parse=(label:string)=>{let start=read(label),end:number|undefined;const direction=this.peek();if(direction==='>'||direction==='<'||direction==='^'){this.p++;end=read(label);if(direction==='<')[start,end]=[end,start];}return {start,end};};
    const values:{start:number;end?:number}[]=[];
    values.push(this.peek()===''||this.peek()===','||!/[-.\d]/.test(this.peek())?{start:1}:parse(keys[0]));
    while(values.length<5&&this.peek()===','){this.p++;values.push(parse(keys[values.length]));}
    if(this.peek()===',')this.error('Spectral X takes freeze, blur, stack, morph, scatter: X9,4,2,1,3.');
    return {freeze:values[0].start,blur:values[1]?.start??0,stack:values[2]?.start??0,morph:values[3]?.start??0,scatter:values[4]?.start??0,freezeEnd:values[0].end,blurEnd:values[1]?.end,stackEnd:values[2]?.end,morphEnd:values[3]?.end,scatterEnd:values[4]?.end};
  }
  number(required = true): number | undefined {
    if (this.peek() === '@' && /^[a-zA-Z0-9_-]/.test(this.text[this.p + 1] ?? '')) {
      const rest = this.text.slice(this.p + 1);
      let name = '', target: string | undefined;
      for (const key of this.aliases.keys()) {
        const alias = key.startsWith('@') ? key.slice(1) : key;
        if (alias.length > name.length && rest.startsWith(alias)) {
          name = alias; target = this.aliases.get(key);
        }
      }
      if (name && target !== undefined && /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(target.trim())) {
        this.p += 1 + name.length; return Number(target.trim());
      }
      if (required) {
        const written = rest.match(/^[a-zA-Z0-9_-]+/)?.[0] ?? '';
        this.error(!name
          ? 'Unknown variable @' + written + '; define it with @' + written + ' = 0.13.'
          : 'Variable @' + name + ' holds "' + target + '", not a number.');
      }
      return undefined;
    }
    const scalar=this.scalarAt();
    if(scalar){
      this.p+=scalar.name.length;
      if(scalar.scalar.kind==='number')return scalar.scalar.value!;
      if(scalar.scalar.kind==='value')this.error(`${scalar.name} is a control value; use it where a frequency or control is expected.`);
      if(required)this.error(`${scalar.name} is a time value; use it in a time position, e.g. '${scalar.name}.`);
      return undefined;
    }
    const m = this.text.slice(this.p).match(/^-?(?:\d+(?:\.\d*)?|\.\d+)/);
    if (!m) { if (required) this.error('Expected a number.'); return undefined; }
    this.p += m[0].length;
    const n = Number(m[0]); if (!Number.isFinite(n)) this.error('Number must be finite.');
    return n;
  }
  /** `*`, `*(440)` or `*2` read from a token: the same allocation as parameterValue, for text the parser keeps as text. */
  parameterToken(token:string):{index:number;length:number}|undefined{
    const m=token.match(/^(?:\$|\*)(?:\(\s*(-?(?:\d+(?:\.\d*)?|\.\d+))\s*\)|(\d+))?/);if(!m)return undefined;
    if(m[1]!==undefined){const index=this.parameter++;this.paramDefaults[index]=Number(m[1]);return {index,length:m[0].length};}
    if(m[2]!==undefined){const r=Number(m[2]);if(!Number.isInteger(r)||r<1||r>this.parameter)this.error('Parameter references $1, $2 ... must refer to an already opened argument. Write a default as $(440).');return {index:r-1,length:m[0].length};}
    return {index:this.parameter++,length:1};
  }
  /** A cloud or waveset body is compiled on its own: its * arguments become placeholders filled at each call. */
  bodyParameters(body:string):string{
    let out='';
    for(let i=0;i<body.length;){
      if(body.startsWith('[=',i)){let d=0,j=i;for(;j<body.length;j++){if(body[j]==='[')d++;else if(body[j]===']'&&!--d){j++;break;}}out+=body.slice(i,j);i=j;continue;}
      if(body[i]==='$'||body[i]==='*'){const t=this.parameterToken(body.slice(i))!;out+='\u0001'+t.index+'\u0001';i+=t.length;continue;}
      out+=body[i++];
    }
    return out;
  }
  parameterValue():{parameter:number;default?:number} {
    this.p++;
    // M*(s440…): a ( that does not hold a number opens what follows the argument, not a default.
    if(this.peek()==='('&&/^\(\s*-?(?:\d|\.\d)/.test(this.text.slice(this.p))){
      this.p++;const value=this.number()!;
      while(/\s/.test(this.peek())&&this.peek())this.p++;
      if(this.peek()!==')')this.error('Close a default argument with ), e.g. *(440).');
      this.p++;const index=this.parameter++;this.paramDefaults[index]=value;return {parameter:index,default:value};
    }
    const reference=this.number(false);
    if(reference!==undefined){
      if(!Number.isInteger(reference)||reference<1||reference>this.parameter)this.error('Parameter references $1, $2 ... must refer to an already opened argument. Write a default as $(440).');
      return {parameter:reference-1};
    }
    return {parameter:this.parameter++};
  }
  randomSpec(defaults:[number,number],legal:[number,number]=defaults):RandomSpec {
    this.p++;if(this.peek()!=='[')return {range:defaults};this.p++;const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the random bracket with ].');const body=this.text.slice(this.p,end);this.p=end+1;
    try{return randomBracket(body,defaults,legal);}catch(error){this.error(error instanceof Error?error.message:String(error));}
  }
  readAgentDirective(weighted=false):{directive?:string;maxExpressions?:number;interval?:number;level?:number;end:number}{
    let maxExpressions:number|undefined,interval:number|undefined,level:number|undefined;
    const expMatch=this.text.slice(this.p).match(/^(\d+)(?![.\d])/);
    if(expMatch){
      const n=Number(expMatch[1]);
      // A weighted & owns one digit: 1–9 is the change weight, 0 is "no weight".
      // 10–24 remain the legacy expression counts; expressions with a weight are &k:n.
      if(weighted&&n<=9){level=n;this.p+=expMatch[0].length;}
      else{
        if(n<1||n>24)this.error(weighted?'Agent weight is 0–9, e.g. &3; for expressions use &0:3[prompt] (1–24).':'Agent expression count is 1–24, e.g. &3[prompt].');
        maxExpressions=n;this.p+=expMatch[0].length;
      }
    }
    if(weighted&&this.peek()==':'){
      if(maxExpressions!==undefined)this.error('Write the expression count once: &k:n[prompt].');
      this.p++;
      const count=this.text.slice(this.p).match(/^(\d+)(?![.\d])/);
      if(!count)this.error('After &k: write the expression count, e.g. &3:5[prompt].');
      const n=Number(count[1]);
      if(n<1||n>24)this.error('Agent expression count is 1–24, e.g. &3:5[prompt].');
      maxExpressions=n;this.p+=count[0].length;
    }
    if(this.peek()==="'"&&/^(?:[bn])?(?:\d|\.\d)/.test(this.text.slice(this.p+1))){
      this.p++;
      const sec=this.time();
      if(!(sec>=.5&&sec<=60))this.error("Agent interval is 0.5–60 seconds, e.g. &3'5[prompt].");
      interval=sec;
    }
    if(/^[dae]$/.test(this.peek())&&(this.text[this.p+1]==='['||this.text[this.p+1]==='('||!this.text[this.p+1]||/\s/.test(this.text[this.p+1])))this.p++;
    if(this.peek()!=='[')return {maxExpressions,interval,...(level!==undefined?{level}:{}),end:this.p};
    this.p++;let depth=1;const start=this.p;
    while(this.p<this.text.length&&depth>0){
      if(this.text[this.p]==='[')depth++;
      else if(this.text[this.p]===']'){depth--;if(depth===0)break;}
      this.p++;
    }
    if(this.peek()!==']')this.error('Close the agent directive &[...] with ].');
    const raw=this.text.slice(start,this.p).trim();this.p++;
    return {directive:raw||undefined,maxExpressions,interval,...(level!==undefined?{level}:{}),end:this.p};
  }
  /** A portamento/legato group connects written pitches only. */
  validateConnectedGroup(cells: Cell[]): void {
    for (const cell of cells) {
      if (cell.chord || cell.chordRef || cell.chordExpression || cell.sample)
        this.error('Portamento and legato connect written pitches; chords and samples keep their own attacks.');
      if (cell.arp)
        this.error('A per-cell arp inside a portamento or legato group is not supported; mark the group or the cell, not both.');
      if (cell.layers) this.error('A connected group cannot have parallel comma layers.');
      if (cell.children) this.validateConnectedGroup(cell.children);
    }
  }
  hasChordSound(nodes: Ast[]): boolean {
    for(const node of nodes){
      if(node.kind==='sound'&&node.freq.sequence&&hasChords(node.freq.sequence))return true;
      if((node.kind==='loop'||node.kind==='shift'||node.kind==='cond'||node.kind==='bus'||node.kind==='feedback')&&this.hasChordSound(node.nodes))return true;
    }
    return false;
  }
  /** Any parameter list defines a sequence clock on this sound. */
  hasSoundSequence(result: Ast & {kind:'sound'}): boolean {
    return [result.freq,result.pan,result.volume,result.filter,result.chop,result.index,result.pulseWidth].some(setting=>!!setting?.sequence);
  }
  /** After `:`, a bracketed list with one time per cell. */
  cellDurationListAhead(): boolean {
    const rest=this.text.slice(this.p);
    if(!rest.startsWith('['))return false;
    const body=rest.match(/^\[([^\]]*)\]/)?.[1];
    if(body===undefined)return false;
    return isCellDurationListBody(body);
  }
  /** After `:`, a written time (list, control, random, parameter or path) means cell durations, not FM. */
  cellDurationAhead(): boolean {
    const rest=this.text.slice(this.p);
    if(rest.startsWith('[')){
      if(this.cellDurationListAhead())return true;
      if(/^\[\s*=/.test(rest))return true;
      const name=rest.match(/^\[\s*([a-z_][A-Za-z_0-9]*)\s*\]/)?.[1];
      return !!name&&this.controlNames.has(name);
    }
    return /^(?:[nb]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/\d+(?:\.\d*)?)?|\?|\*|@)/.test(rest);
  }
  readCellDurationList(): number[] {
    if(this.peek()!=='[')return [this.time(this.tempo)];
    this.p++;const values:number[]=[];
    let figure=false;
    while(this.peek()&&this.peek()!==']'){
      while(this.peek()&&/[\s,]/.test(this.peek()))this.p++;
      if(this.peek()===']')break;
      // standalone n: the remaining bare numbers are LilyPond-style figures
      if(this.peek()==='n'&&!/[0-9.]/.test(this.text[this.p+1]??'')){
        this.p++;figure=true;
        while(this.peek()&&/[\s,]/.test(this.peek()))this.p++;
        if(this.peek()===']'||!this.peek())continue;
      }
      // apostrophe: back to ordinary times (seconds) for following bare numbers
      if(this.peek()==="'"){
        this.p++;figure=false;
        while(this.peek()&&/[\s,]/.test(this.peek()))this.p++;
        if(this.peek()===']'||!this.peek())continue;
      }
      const value=this.time(this.tempo,figure?'n':undefined);
      let repeat=1;
      if(this.peek()===')'){
        this.p++;
        const written=this.number(false);
        if(written===undefined||!Number.isInteger(written)||written<1||written>128)
          this.error('A duration repeat count is an integer 1–128, e.g. :[n 8)4].');
        repeat=written;
      }
      for(let i=0;i<repeat;i++)values.push(value);
      while(this.peek()&&/[\s,]/.test(this.peek()))this.p++;
      if(values.length>128)this.error('At most 128 per-cell durations.');
    }
    if(this.peek()!==']')this.error('Close the per-cell duration list with ].');
    this.p++;
    if(!values.length)this.error('A per-cell duration list needs at least one time.');
    return values;
  }
  /** The written time after a sound: gate, random choice, parameter or path. */
  readDurationSetting(result: Ast & {kind:'sound'}): void {
    result.durationPath=undefined;result.durationValue=undefined;
    const tempo=hasChords(result.freq.sequence)&&!this.tempoExplicit?60:this.tempo;
    if(this.peek()==='['&&(this.text[this.p+1]==='='||this.text.slice(this.p).match(/^\[\s*([a-z_][A-Za-z_0-9]*)\s*\]/)?.[1]&&this.controlNames.has(this.text.slice(this.p).match(/^\[\s*([a-z_][A-Za-z_0-9]*)\s*\]/)![1]))){result.durationControl=this.controlBracket();result.duration=1;result.durationRange=undefined;result.durationChoices=undefined;}
    else if(this.peek()==='o'&&/[\d.]/.test(this.text[this.p+1]??'')){
      // 'o20: twenty periods of the sound's own frequency (Gabor, fig. 16.1).
      this.p++;const periods=this.number()!;if(!(periods>=.001&&periods<=100000))this.error("'o counts 0.001–100000 periods of the sound's own frequency, e.g. s?'o20.");
      if(result.freq.sequence)this.error("'o counts periods of one frequency; repeat a single sound instead, e.g. (s?'o20)32.");
      if(result.wave==='n'||result.wave==='i'||result.wave==='z'||result.wave==='k')this.error("'o needs a pitched sound: s t a q or y, e.g. s?'o20.");
      result.durationPeriods=periods;result.duration=periods/440;result.durationRange=undefined;result.durationChoices=undefined;result.durationEnd=undefined;
    }
    else if(this.parameterAhead()){result.durationValue=this.parameterValue();result.durationRange=undefined;result.durationChoices=undefined;result.durationEnd=undefined;}
    else if(this.peek()==='?'){
      const spec=this.randomSpec([.1,2],[.001,MAX_TIME_SECONDS]);if('path'in spec&&spec.path)(result.rangePaths??={}).dur=spec.path;result.durationChoices='choices'in spec?spec.choices:undefined;const range:[number,number]='choices'in spec?[Math.min(...spec.choices),Math.max(...spec.choices)]:spec.range;result.durationRange=range;result.duration=range[1];
    }else {result.duration=this.time(tempo);result.durationRange=undefined;result.durationChoices=undefined;result.durationEnd=undefined;if(this.peek()==='>'||this.peek()==='<'){const direction=this.peek(),values=[result.duration];while(this.peek()==='>'||this.peek()==='<'){if(this.peek()!==direction)this.error('Use one direction throughout a time path.');this.p++;values.push(this.time(tempo));if(values.length>16)this.error('Time paths support at most 16 values.');}if(direction==='<')values.reverse();result.duration=values[0];result.durationEnd=values.at(-1);if(values.length>2)result.durationPath=values;}}
  }
  /** A per-cell `'arp…` or its conditional `?N['arp…']` form, parsed after a cell. */
  sequenceCellArp(cell: Cell): void {
    let arp: ArpNoteSpec | undefined;
    let chance = 1;
    if (this.peek() === "'" && /^'arp/i.test(this.text.slice(this.p))) {
      try {
        const read = parseArpNote(this.text.slice(this.p + 1).toLowerCase());
        this.p += 1 + read.end;
        arp = read.spec;
      } catch (error) {
        this.error(error instanceof Error ? error.message : String(error));
      }
    } else if (/^\?(?:\d+(?:\.\d*)?|\.\d+)?\[\s*'/i.test(this.text.slice(this.p))) {
      this.p++;
      const probability = this.text.slice(this.p).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?=\[)/);
      if (probability) {
        const raw = probability[0];
        this.p += raw.length;
        if (/^[1-9]$/.test(raw)) chance = Number(raw) / 10;
        else if (raw === '0') chance = 0;
        else if (/^(?:0?\.\d+|1(?:\.0+)?)$/.test(raw)) chance = Number(raw);
        else this.error('Conditional probability uses ?[…] (50%), ?1[…]..?9[…] (10%–90%) or ?0.25[…] (0–1).');
      } else chance = 0.5;
      if (this.peek() !== '[') this.error("A per-cell arp conditional is written ?1['arp5'].");
      this.p++;
      let close = this.p;
      let depth = 1;
      for (; close < this.text.length && depth > 0; close++) {
        if (this.text[close] === '[') depth++;
        else if (this.text[close] === ']') depth--;
      }
      if (depth !== 0) this.error('Close the per-cell arp conditional with ].');
      let body = this.text.slice(this.p, close - 1).trim();
      if (body.startsWith("'")) body = body.slice(1);
      if (body.endsWith("'")) body = body.slice(0, -1);
      if (!body.trim()) this.error("A per-cell conditional takes one 'arp…, e.g. 4?1['arp5'].");
      try {
        const read = parseArpNote(body.trim().toLowerCase());
        if (read.end !== body.trim().length) this.error("A per-cell conditional currently takes 'arp… only, e.g. 4?1['arp5'].");
        arp = read.spec;
      } catch (error) {
        this.error(error instanceof Error ? error.message : String(error));
      }
      this.p = close;
    }
    if (!arp) return;
    if (cell.arp) this.error('One arp per cell.');
    if (cell.chord || cell.chordRef || cell.chordExpression)
      this.error('A per-cell arp needs one written pitch; chord cells keep the chord arpeggio.');
    if (cell.sample) this.error('A per-cell arp is for written pitches; samples keep their playback.');
    if (cell.children || cell.layers)
      this.error('A per-cell arp applies to a single cell, not a group.');
    cell.arp = arp;
    cell.arpChance = chance;
  }
  isConditionalHead(): boolean {
    return /^\?(?:\d+(?:\.\d*)?|\.\d+)?\[/.test(this.text.slice(this.p));
  }
  readConditionalSpec(condFrom: number): ConditionalSpec {
    const probMatch = this.text.slice(this.p).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?=\[)/);
    let chance = 0.5;
    if (probMatch) {
      const rawProb = probMatch[0];
      this.p += rawProb.length;
      if (/^[1-9]$/.test(rawProb)) chance = Number(rawProb) / 10;
      else if (rawProb === '0') chance = 0;
      else if (/^(?:0?\.\d+|1(?:\.0+)?)$/.test(rawProb)) chance = Number(rawProb);
      else this.error('Conditional probability uses ?[…] (50%), ?1[…]..?9[…] (10%–90%) or ?0.25[…] (0–1).');
    }
    if (this.peek() !== '[') {
      this.error("Conditional modifier needs brackets, e.g. ?[o-1] or ?4[d.25]; for random duration write '?.");
    }
    let chanceControl:ControlExpr|undefined;let bracketEnd=this.p+1,bracketDepth=1;while(bracketEnd<this.text.length&&bracketDepth){if(this.text[bracketEnd]==='[')bracketDepth++;if(this.text[bracketEnd]===']')bracketDepth--;bracketEnd++;}if(this.text[bracketEnd]==='[')chanceControl=this.controlBracket();
    if(this.peek()!=='[')this.error('A probability control is followed by transformations: ?[prob][v2].');
    this.p++; // consume '['
    const headTo = this.p;
    const spec: ConditionalSpec = { from: condFrom, to: this.p, headTo, chance,chanceControl };
    let countOps = 0;
    while (this.p < this.text.length && this.peek() !== ']') {
      while (/[\s,]/.test(this.peek()) && this.peek()) this.p++;
      if (this.peek() === ']' || !this.peek()) break;
      const op = this.peek();
      this.p++;
      countOps++;
      if (op === '~') {
        spec.silence = true;
      } else if (op === '.') {
        spec.staccato = true;
      } else if (op === 'X') {
        spec.accent = true;
      } else if (op === 's' || op === 't' || op === 'a' || op === 'q') {
        spec.wave = op;
      } else if (op === 'o') {
        if (this.peek() === '*' || this.peek() === '/') {
          const mulOp = this.peek(); this.p++;
          const n = this.number(true)!;
          if (n <= 0) this.error('Pitch multiplier must be positive.');
          spec.pitchMul = (spec.pitchMul ?? 1) * (mulOp === '/' ? 1 / n : n);
        } else if (this.peek() === '+' || this.peek() === '-') {
          const sign = this.peek() === '-' ? -1 : 1;
          this.p++;
          const n = this.number(true)!;
          spec.pitchOctave = (spec.pitchOctave ?? 0) + sign * n;
        } else {
          const noteMatch = this.text.slice(this.p).match(/^([a-gA-G][#b]?(?:-?\d+(?:\.\d+)?|\b))/);
          let noteHz: number | null = null;
          if (noteMatch) {
            noteHz = noteToHz(noteMatch[1]);
            if (noteHz !== null) { this.p += noteMatch[0].length; spec.pitchHz = noteHz; }
          }
          if (noteHz === null) {
            const hz = this.number(true)!;
            if (hz < 20 || hz > 20000) this.error('Target frequency o must be 20–20000 Hz, or use o+1 / o-1 / o*0.5.');
            spec.pitchHz = hz;
          }
        }
      } else if (op === "'") {
        if (this.peek() === '*' || this.peek() === '/') {
          const mulOp = this.peek(); this.p++;
          const n = this.number(true)!;
          if (n <= 0) this.error('Gate multiplier must be positive.');
          spec.durMul = (spec.durMul ?? 1) * (mulOp === '/' ? 1 / n : n);
        } else {
          spec.durSet = this.time();
        }
      } else if (op === ':') {
        const mod = this.peek();
        if (!mod || !'staq'.includes(mod)) this.error('Conditional FM expects :s, :t, :a or :q.');
        this.p++;
        const modFreq = this.value(110, undefined, [20, 12000]);
        spec.modulator = { wave: mod as TonalWave, freq: modFreq };
      } else if (op === 'i') {
        if (this.peek() === '*' || this.peek() === '/') {
          const mulOp = this.peek(); this.p++;
          const n = this.number(true)!;
          spec.indexMul = (spec.indexMul ?? 1) * (mulOp === '/' ? 1 / n : n);
        } else if (this.peek() === '+' || this.peek() === '-') {
          const sign = this.peek() === '-' ? -1 : 1; this.p++;
          spec.indexAdd = (spec.indexAdd ?? 0) + sign * this.number(true)!;
        } else {
          spec.index = this.value(2, undefined, [0, 20]);
        }
      } else if (op === 'w') {
        spec.wet = this.value(5, undefined, [0, 9]);
      } else if (op === 'v') {
        if (this.peek() === '*' || this.peek() === '/') {
          const mulOp = this.peek(); this.p++;
          spec.volumeMul = (spec.volumeMul ?? 1) * (mulOp === '/' ? 1 / this.number(true)! : this.number(true)!);
        } else if (this.peek() === '+' || (this.peek() === '-' && /[\d.]/.test(this.text[this.p + 1] || ''))) {
          const sign = this.peek() === '-' ? -1 : 1; this.p++;
          spec.volumeAdd = (spec.volumeAdd ?? 0) + sign * this.number(true)!;
        } else {
          spec.volume = this.intensity().setting;
        }
      } else if (op === 'p') {
        spec.pan = this.panValue();
      } else if (op === 'f') {
        let ftype: 'lowpass' | 'highpass' | 'bandpass' = 'lowpass';
        if (this.peek() === 'h') { this.p++; ftype = 'highpass'; }
        else if (this.peek() === 'b') { this.p++; ftype = 'bandpass'; }
        if (ftype === 'lowpass' && this.peek() === '[' && this.isVowelList()) {
          spec.vowels = this.vowelList();
        } else {
          spec.filter = this.value(6, undefined, [0, 20000]);
          spec.filterType = ftype;
          if (this.peek() === ',') {
            this.p++;
            const q = this.number()!;
            if (!(q > 0 && q <= 36)) this.error('Filter Q must be greater than 0 and at most 36.');
            spec.filterQ = q;
          }
        }
      } else if (op === 'd') {
        const comb=this.peek()==='c';if(comb)this.p++;spec.delay = this.delayValue(0.3);if(comb){if(spec.delay.sequence)this.error('dc takes a scalar time or numeric path, not a list.');spec.combDecay=this.combDecay();}
      } else if (op === 'r') {
        this.setReverb(spec,4);
      } else if (op === 'h') {
        spec.chop = this.value(4);
      } else if (op === 'e') {
        if (this.peek() === '0' && !/\d/.test(this.text[this.p + 1] || '')) {
          this.p++; spec.envelope = 'off';
        } else {
          if(/[GHXR]/.test(this.peek())&&!/[A-Z0-9]/.test(this.text[this.p+1]??'')){spec.envelope=this.peek();this.p++;}
          else{const digits = this.text.slice(this.p).match(/^\d{4}(?!\d)/)?.[0];
          if (!digits) this.error('Envelope requires four digits, e.g. e0253, or a window: eG eH eX eR.');
          spec.envelope = digits; this.p += 4;}
        }
      } else {
        this.error(`Unknown conditional transformation '${op}'. Use o, v, p, f, fh, fb, d, r, h, i, :s/t/a/q, w, e, s/t/a/q, ', ., X or ~.`);
      }
    }
    if (this.peek() !== ']') this.error('Close the conditional modifier ?[...] with ].');
    this.p++;
    if (!countOps) this.error('A conditional modifier ?[...] needs at least one transformation, e.g. ?4[o-1d.25].');
    spec.to = this.p;
    return spec;
  }
  isVowelList():boolean{
    const m=this.text.slice(this.p).match(/^\[([^\]]*)\]/);
    if(!m)return false;
    const inner=m[1].trim();
    return inner.length>0&&/^[aeiou][aeiou\s,]*$/.test(inner);
  }
  vowelList():string[]{
    this.p++; // consume [
    const vowels:string[]=[];
    while(this.peek()&&this.peek()!==']'){
      while(/[\s,]/.test(this.peek())&&this.peek())this.p++;
      if(this.peek()===']'||!this.peek())break;
      const v=this.peek();
      if(!'aeiou'.includes(v))this.error('A vowel filter takes only a, e, i, o, u.');
      this.p++;vowels.push(v);
      if(vowels.length>64)this.error('At most 64 vowel steps.');
    }
    if(this.peek()!==']')this.error('Close the vowel filter with ].');this.p++;
    if(!vowels.length)this.error('A vowel filter needs at least one vowel.');
    return vowels;
  }
  convIR():import('./sequences').SampleSpec{
    this.p++; // consume [
    const inner:string[]=[];
    while(this.peek()&&this.peek()!==']'){
      while(/[\s,]/.test(this.peek())&&this.peek())this.p++;
      if(this.peek()===']'||!this.peek())break;
      const m=this.text.slice(this.p).match(/^[^\s,\]]+/);if(!m)break;inner.push(m[0]);this.p+=m[0].length;
    }
    if(this.peek()!==']')this.error('Close the impulse response with ].');this.p++;
    if(!inner.length)this.error('A convolution needs an impulse response: :[repo ir] or :[ir].');
    let repo:string|undefined,nameTok:string|undefined;
    for(const tok of inner){
      if(/^github:/.test(tok))repo=tok.slice(7);
      else if(/^@[A-Za-z0-9_-]+$/.test(tok)){const a=this.aliases.get(tok)??this.aliases.get(tok.slice(1));if(a)repo=a.replace(/^github:/,'');}
      else if(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(tok))repo=tok;
      else nameTok=tok;
    }
    if(!nameTok)this.error('Name the impulse-response sample: :[repo ir].');
    const hasIdx=/^[A-Za-z0-9_-]+:\d+$/.test(nameTok!);
    const name=hasIdx?nameTok!.split(':')[0]:nameTok!;
    return {name,...(repo?{repo}:{}),...(hasIdx?{index:Number(nameTok!.split(':')[1])}:{})};
  }
  scrubList():import('./sequences').ScrubStep[]{
    this.p++; // consume [
    const steps:import('./sequences').ScrubStep[]=[];
    const readStep=():import('./sequences').ScrubStep|undefined=>{
      if(this.peek()==='~'){this.p++;return {pos:0,rest:true};}
      // Every part of a step may be a seeded random bracket ?[a:b] or ?[a b c], drawn per event and loop.
      const random:NonNullable<import('./sequences').ScrubStep['random']>={};
      const isRandom=()=>this.peek()==='?'&&this.text[this.p+1]==='[';
      const draw=(kind:keyof typeof random,defaults:[number,number],legal:[number,number]):number=>{
        const spec=this.randomSpec(defaults,legal);random[kind]=spec;
        return 'choices' in spec?spec.choices[0]:(spec.range[0]+spec.range[1])/2;
      };
      const oneDirection=(spec:RandomSpec|undefined,what:string)=>{
        if(!spec)return;const values='choices' in spec?spec.choices:spec.range;
        if(values.some(v=>v===0)||!(values.every(v=>v>0)||values.every(v=>v<0)))this.error(`A random scrub ${what} keeps one direction and excludes 0: ?[0.8:1.5] or ?[-2:-0.5].`);
      };
      // A factor/option number stops before a dotted tag: 40.w4096 is 40, then .w.
      const numberBeforeTag=():number|undefined=>{const m=this.text.slice(this.p).match(/^-?(?:\d+(?:\.\d+)?|\.\d+)/);if(!m)return undefined;this.p+=m[0].length;return Number(m[0]);};
      if(this.parameterAhead()){const t=this.parameterToken(this.text.slice(this.p))!;this.p+=t.length;const step:import('./sequences').ScrubStep={pos:0,posParam:t.index};
        for(;;){if(this.peek()==="'"){this.p++;step.hold=this.time();if(!(step.hold>0))this.error('A scrub hold time must be positive.');continue;}if(this.peek()===':'){this.p++;const sp=this.number()!;if(sp===0||Math.abs(sp)>16)this.error('A scrub speed is −16…16 and not 0.');step.speed=sp;continue;}break;}
        return step;}
      if(!isRandom()&&!/[-.\d@]/.test(this.peek()))return undefined;
      const pos=isRandom()?draw('pos',[0,1],[0,1]):this.number(false);if(pos===undefined)return undefined;
      if(pos<0||pos>1)this.error('A scrub position is 0..1 (fraction of the file).');
      const step:import('./sequences').ScrubStep={pos};
      for(;;){
        if(this.peek()==="'"){this.p++;step.hold=isRandom()?draw('hold',[0.05,1],[0.001,600]):this.time();if(!(step.hold>0))this.error('A scrub hold time must be positive.');continue;}
        if(this.peek()==='~'){this.p++;const tag=this.peek();if((tag==='p'||tag==='w')&&(/[\d.]/.test(this.text[this.p+1]??'')||this.text[this.p+1]==='?')){this.p++;step.stretchAlgorithm=tag==='p'?'paul':'wsola';}
          const factor=isRandom()?draw('stretch',[0.5,8],[0.001,1000]):numberBeforeTag();if(factor===undefined||factor<=0||factor>1000)this.error('A scrub stretch factor is greater than 0 and at most 1000.');
          if(random.stretch&&('choices' in random.stretch?random.stretch.choices:random.stretch.range).some(v=>v<=0))this.error('A random stretch factor is greater than 0.');
          step.stretch=factor;
          while(this.peek()==='.'){
            this.p++;
            const tag=this.text[this.p];this.p++;
            if(tag==='f'){step.stretchFreeze=true;continue;}
            if(tag!=='w'&&tag!=='r'&&tag!=='s')this.error('Paulstretch options are .w (window), .r (phase), .s (spread) and .f (freeze).');
            const randomish=isRandom();
            const value=randomish?draw(tag==='w'?'window':tag==='r'?'phase':'spread',tag==='w'?[2048,2048]:tag==='r'?[9,9]:[0,0],tag==='w'?[256,8192]:[0,9]):numberBeforeTag();
            if(value===undefined)this.error(`Paulstretch .${tag} needs a value.`);
            if(tag==='w'){if(value!<256||value!>8192)this.error('A Paulstretch window is 256–8192 samples.');step.stretchWindow=value!;}
            else if(tag==='r'){if(value!<0||value!>9)this.error('Paulstretch phase randomization is 0–9.');step.stretchPhase=value!;}
            else{if(value!<0||value!>9)this.error('Paulstretch stereo spread is 0–9.');step.stretchSpread=value!;}
          }
          continue;}
        if(this.peek()===':'){this.p++;const sp=isRandom()?draw('speed',[0.5,2],[-16,16]):this.number();if(sp===undefined||sp===0||sp< -16||sp>16)this.error('A scrub speed is -16..16 (negative reverses playback), not 0.');oneDirection(random.speed,'speed');step.speed=sp;
          if(this.peek()==='>'||this.peek()==='^'){const curve=this.peek()==='^'?'exp':'lin';this.p++;const end=isRandom()?draw('speedEnd',[0.5,2],[-16,16]):this.number();if(end===undefined||end===0||end< -16||end>16)this.error('A scrub glide ends at a speed of -16..16, not 0.');oneDirection(random.speedEnd,'glide end');if(Math.sign(end!)!==Math.sign(sp))this.error('A scrub glide keeps one direction: both speeds forward or both reversed.');step.speedEnd=end;step.speedCurve=curve;}
          continue;}
        break;
      }
      if(Object.keys(random).length)step.random=random;
      return step;
    };
    while(this.peek()&&this.peek()!==']'){
      while(/[\s,]/.test(this.peek())&&this.peek())this.p++;
      if(this.peek()===']'||!this.peek())break;
      if(this.peek()==='('){
        this.p++;const group:import('./sequences').ScrubStep[]=[];
        while(this.peek()&&this.peek()!==')'){while(/[\s,]/.test(this.peek())&&this.peek())this.p++;if(this.peek()===')')break;const s=readStep();if(!s)this.error('A scrub group holds positions, e.g. (0.1)2 or (0.8\'3:1.5)2.');group.push(s);}
        if(this.peek()!==')')this.error('Close the scrub group with ).');this.p++;
        const n=this.number(false)??1;if(!Number.isInteger(n)||n<1||n>64)this.error('A scrub repeat count is an integer 1..64.');
        for(let i=0;i<n;i++)for(const s of group)steps.push({...s});
      }else{const s=readStep();if(!s)this.error('A scrub step is a position 0..1, a ( group, or ~ rest.');steps.push(s);}
      if(steps.length>128)this.error('At most 128 scrub steps.');
    }
    if(this.peek()!==']')this.error('Close the scrub pattern with ].');this.p++;
    if(!steps.length)this.error('A scrub pattern needs at least one position.');
    return steps;
  }
  /** Longest @alias written at the cursor (with or without its @ key); suffixes may follow it directly ('@runitv4). */
  aliasAt():{name:string;target:string}|undefined{
    if(this.peek()!=='@')return undefined;const rest=this.text.slice(this.p+1);let name='',target:string|undefined;
    for(const key of this.aliases.keys()){const alias=key.startsWith('@')?key.slice(1):key;if(alias.length>name.length&&rest.startsWith(alias)){name=alias;target=this.aliases.get(key);}}
    return name&&target!==undefined?{name,target:target.trim()}:undefined;
  }
  time(tempo=this.tempo,implicitUnit?:'n'|'b'){
    // '@runit with @runit= n0.25: a stored time reads like the written one (n/b units, ratios).
    const alias=this.aliasAt();
    if(alias&&!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(alias.target)){
      if(!/^[nb]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/(?:\d+(?:\.\d+)?|\.\d+))?(?:\.*)?(?:\*(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\+(?:\d+(?:\.\d+)?|\.\d+))*))?$/.test(alias.target))this.error('Variable @'+alias.name+' holds "'+alias.target+'", not a number or a time; use seconds, n4, b2 or 1/3.');
      this.p+=1+alias.name.length;return this.timeText(alias.target,tempo);
    }
    const scalar=this.scalarAt();
    if(scalar){
      this.p+=scalar.name.length;
      if(scalar.scalar.kind==='number')return scalar.scalar.value!;
      if(scalar.scalar.kind==='value')this.error(`${scalar.name} is a control value, not a time; use it as a frequency or control.`);
      return this.timeText(scalar.scalar.raw!,tempo);
    }
    let unit:'n'|'b'|undefined;
    if(this.peek()==='b'||this.peek()==='n'){unit=this.peek() as 'n'|'b';this.p++;}
    else unit=implicitUnit;
    let value:number;
    let hasRatio=false;
    let dots=0;
    const figure=unit?this.text.slice(this.p).match(/^(\d+(?:\.\d+)?|\.\d+)(?:\/(\d+(?:\.\d+)?|\.\d+))?(\.*)/):null;
    if(figure){
      value=Number(figure[1]);
      if(figure[2]!==undefined){hasRatio=true;const denominator=Number(figure[2]);if(!(denominator>0))this.error('Time denominator must be positive.');value/=denominator;}
      dots=figure[3]?.length??0;
      this.p+=figure[0].length;
    }else{
      value=this.number()!;
      if(this.peek()==='/'){hasRatio=true;this.p++;const denominator=this.number()!;if(!(denominator>0))this.error('Time denominator must be positive.');value/=denominator;}
    }
    if(dots>MAX_NOTE_DOTS)this.error('A note figure takes at most three dots.');
    const dotted=dots?dottedNoteFactor(dots):1;
    const meter=this.meterFactor();
    if(unit==='b')value*=dotted*60/tempo;
    else if(unit==='n'){
      if(!(value>0))this.error('Note value must be positive.');
      const isTuplet=!hasRatio&&Number.isInteger(value)&&value>=3&&(value&(value-1))!==0;
      value=(isTuplet?1/value:4/value)*dotted*60/tempo;
    }
    value*=meter;
    if(!(value>=0&&value<=MAX_TIME_SECONDS))this.error('Time must fit within 86400 seconds.');return value;
  }
  resolveClefNote(str: string, defaultOctave: number): { hz: number; explicitOctave?: number } | null {
    const m = str.match(/^([+]+|[-]+)?([a-gA-G][#b]?)(-?\d+(?:\.\d+)?)?$/);
    if (!m) return null;
    const signs = m[1] ?? '';
    const shift = signs.length * (signs[0] === '-' ? -1 : 1);
    const explicitOctave = m[3] !== undefined ? Number(m[3]) : undefined;
    const oct = (explicitOctave ?? defaultOctave) + shift;
    const hz = noteToHz(`${m[2]}${oct}`);
    if (hz === null) return null;
    return { hz, ...(explicitOctave !== undefined ? { explicitOctave } : {}) };
  }
  sequence(
    depth=0,
    pitchMode=false,
    legacy=false,
    chordMode=false,
    strictPitch=false,
    closeChar=']',
    frequencyMode=false,
    inheritedClef?:'auto'|'chord'|'note'|'midi'|'degree'|'pc',
    inheritedNoteOctave=4,
    inheritedDegreeOctave=4,
    inheritedPcRoot=0
  ):Sequence{
    if(depth>16)this.error('Sequence nesting is limited to 16 levels.');this.p++;
    let clef:'auto'|'chord'|'note'|'midi'|'degree'|'pc'=inheritedClef??(chordMode?'chord':pitchMode?'degree':'auto');
    let noteOctave=inheritedNoteOctave;
    let degreeOctave=inheritedDegreeOctave;
    /** The named root of a [pc …] clef, as a pitch-class offset. */
    let pcRoot=inheritedPcRoot;
    const degreeShift=()=>degreeOctave-4;
    const pcHz=(value:number,octave:number)=>pitchClassHz(((value+pcRoot)%12+12)%12,octave+Math.floor((value+pcRoot)/12));
    let octaveLocked=false;
    let inlineNoteDurations=false;
    if(!inheritedClef){
      // [pc …] is absolute (C=0); the clef may name a root: pcD, pcD3, pcF#4, pcBb.
      const pcMarker=this.text.slice(this.p).match(/^\s*pc(?:([a-gA-G])([#b])?(\d)?|(\d))?(?=[\s,\]\[])/);
      if(!pcMarker&&!chordMode&&/^\s*pc[A-Z]/.test(this.text.slice(this.p)))this.error('A pitch-class root is A–G with optional # or b and octave, e.g. pcF#4.');
      if(pcMarker&&!chordMode){
        clef='pc';
        const letter=pcMarker[1],accidental=pcMarker[2],octaveDigit=pcMarker[3]??pcMarker[4];
        pcRoot=letter?((pitchRoots[letter.toLowerCase()]+(accidental==='#'?1:accidental==='b'?-1:0))%12+12)%12:0;
        noteOctave=octaveDigit!==undefined?Number(octaveDigit):4;
        this.p+=pcMarker[0].length;
      }
      const chordMarker=clef==='pc'?null:this.text.slice(this.p).match(/^\s*c(?=[\s,\]])/);
      if(chordMarker&&!chordMode){chordMode=true;clef='chord';this.p+=chordMarker[0].length;}
      const afterOpen=this.text.slice(this.p);
      const lilyClef=!chordMode&&clef!=='pc'?afterOpen.match(/^(\s*n(-?\d+))(?=\s+(?:[\[(~]\s*)*[+-]*[a-gA-G](?![a-z_]*\/))/) : null;
      const noteClef=!chordMode&&clef!=='pc'&&!lilyClef?afterOpen.match(/^(\s*n)(?=\s+(?:[\[(~]\s*)*[+-]*[a-gA-G](?![a-z_]*\/))/) : null;
      const inlineNoteStart=clef==='pc'||!chordMode&&!lilyClef&&!noteClef&&/^\s*n[+-]*[a-gA-G][#b]?-?\d*/.test(afterOpen);
      if(lilyClef){
        this.p+=lilyClef[1].length;
        clef='note';noteOctave=Number(lilyClef[2]);octaveLocked=true;
      }else if(noteClef){
        this.p+=noteClef[1].length;
        clef='note';noteOctave=4;
      }else if(!inlineNoteStart){
        const first=afterOpen.match(/^\s*n/);
        if(first&&!chordMode){
          let nesting=1,end=this.p;for(;end<this.text.length;end++){if(this.text[end]==='[')nesting++;if(this.text[end]===']'&&!--nesting)break;}
          const body=this.text.slice(this.p,end),markers=body.match(/n(?=[\d-])/g)??[];
          legacy=!strictPitch&&(markers.length>1||/^\s*n0(?:\s|\]|$)/.test(body));pitchMode=!legacy;
          if(pitchMode){
            const degreeClef=afterOpen.match(/^\s*n([1-9])(?!\d)/);
            this.p+=degreeClef?degreeClef[0].length:first[0].length;
            degreeOctave=degreeClef?Number(degreeClef[1]):4;
            clef='degree';
          }
        }
      }
    }
    const tonalPc=frequencyMode&&clef==='pc'&&this.tonalFrequencyList&&!this.sampleInstrumentList;
    const timedNoteList=this.sampleInstrumentList||tonalPc;
    const ignoredSelectors=tonalPc?sampleSelectorTokens('bandoneon'):undefined;
    const pcAdjacent=()=>clef==='pc'&&/[0-9teTE+\-?~[(]/.test(this.peek()??'');
    let activeRepo:string|undefined;
    /** Mode walk: `white>b3` sets the origin, `0v^3` is one note, three eighths long. */
    let modeWalk:{mode:number[];index:number;oct:number}|undefined;
    let walkDurations:number[]|undefined;
    const layers:Cell[][]=[[]];
    while(this.peek()&&this.peek()!==closeChar){
      const before=this.p;while(/[ \t\r\n]/.test(this.peek())&&this.peek())this.p++;
      if(this.peek()===','){
        this.p++;
        while(/[ \t\r\n]/.test(this.peek())&&this.peek())this.p++;
        layers.push([]);
        continue;
      }
      const cells=layers.at(-1)!;
      const separator=this.text.slice(before,this.p),gap=cells.length&&!separator.includes(',')?Math.max(0,this.p-before-1):0;
      if(this.peek()===closeChar)break;
      let cell:Cell;
      let groupForGate=false;
      const cellFrom=this.p;
      if(this.peek()==='|'){
        // |a b c|: one alternative per transport cycle, deterministic by cycle.
        const subSeq=this.sequence(depth+1,clef==='degree',legacy,clef==='chord',strictPitch,'|',frequencyMode,clef,noteOctave,degreeOctave,pcRoot);
        if(subSeq.layers?.length&&subSeq.layers.length>1)this.error('Alternation |…| takes space-separated alternatives, not comma layers.');
        if(!subSeq.cells.length)this.error('An alternation |…| needs at least one cell.');
        const chosen=subSeq.cells[((this.cycle%subSeq.cells.length)+subSeq.cells.length)%subSeq.cells.length];
        cell={children:[chosen]};
      }
      else if(this.peek()==='['){
        const subSeq=this.sequence(depth+1,clef==='degree',legacy,clef==='chord',strictPitch,']',frequencyMode,clef,noteOctave,degreeOctave,pcRoot);
        if(clef!=='pc'&&this.peek()&&/\d/.test(this.peek()))
          this.error('Brackets no longer take a repetition count; use ( … )N, or [( … )N] to repeat inside one slot.');
        // Brackets group and subdivide one slot. Group repetition uses
        // ( … )N; [(a b)N] keeps that sibling repetition inside one cell.
        cell={children:subSeq.cells,...(subSeq.layers?.length&&subSeq.layers.length>1?{layers:subSeq.layers}:{})};
        groupForGate=true;
      }
      else if(this.peek()==='('){
        // (( … )) is legato: one attack, the cells connected. If the second
        // close is missing the text stays an ordinary nested group.
        const openAt=this.p;
        let subSeq:Sequence|undefined,count=1,legato=false;
        if(this.text[this.p+1]==='('){
          this.p++;
          subSeq=this.sequence(depth+1,clef==='degree',legacy,clef==='chord',strictPitch,')',frequencyMode,clef,noteOctave,degreeOctave,pcRoot);
          if(this.peek()===')'){this.p++;legato=true;count=clef==='pc'?1:(this.number(false)??1);}
          else{this.p=openAt;subSeq=undefined;}
        }
        if(!subSeq){
          subSeq=this.sequence(depth+1,clef==='degree',legacy,clef==='chord',strictPitch,')',frequencyMode,clef,noteOctave,degreeOctave,pcRoot);
          count=clef==='pc'?1:(this.number(false)??1);
        }
        const closeParen=this.text.lastIndexOf(')',this.p);
        const repeated:Cell[]=[];
        for(let r=0;r<count;r++)repeated.push(...subSeq.cells);
        cell={children:repeated,...(legato?{legato:true}:{})};
        groupForGate=true;
        if(this.peek()==='_'){
          this.p++;
          if(legato)this.error('A legato group ((…)) connects its notes; it does not also take the portamento mark _.');
          cell.portamento=true;
          if(this.peek()==='0')this.error('Portamento amount is _1…_9, or a bare _ for the whole group span.');
          const grade=this.text[this.p];
          if(grade>='1'&&grade<='9'){this.p++;cell.portamentoAmount=Number(grade)/9;}
          else cell.portamentoAmount=1;
        }
        // (a b)N repeats its contents as siblings, without subdividing.
        if(!legato&&!cell.portamento&&count>1&&!(subSeq.layers?.length&&subSeq.layers.length>1)){
          if(this.trace)(this.trace.expandGroups??=[]).push({open:cellFrom,close:closeParen});
          if(repeated.length)repeated[0].gap=Math.max(repeated[0].gap??0,gap);
          for(const child of repeated)cells.push(child);
          if(cells.length>128)this.error('At most 128 cells per sequence layer.');
          if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek())&&!pcAdjacent())this.error('Separate sequence values with spaces.');
          continue;
        }
        if(cell.portamento||cell.legato)this.validateConnectedGroup(cell.children??[]);
      }
      else if(this.peek()==='"'){
        const close=this.text.indexOf('"',this.p+1);
        if(close<0)this.error('Close the quoted group with ".');
        const content=this.text.slice(this.p+1,close);
        const looksLikeSample=/[/.:]/.test(content)||/^https?:/i.test(content)||!content.trim().includes(' ');
        if(looksLikeSample){
          this.p=close+1;
          const name=content.split('/').pop()?.replace(/\.[^.]+$/,'')||'sample';
          cell={sample:{url:content,name}};
        }else{
          const subSeq=this.sequence(depth+1,clef==='degree',legacy,clef==='chord',strictPitch,'"',frequencyMode,clef,noteOctave,degreeOctave,pcRoot);
          let portamento=false,amount=0;
          if(this.peek()==='_'){
            this.p++;portamento=true;
            if(this.peek()==='0')this.error('Portamento amount is _1…_9, or a bare _ for the minimum glide.');
            const grade=this.text[this.p];
            if(grade>='1'&&grade<='9'){this.p++;amount=Number(grade)/9;}else amount=1/16;
          }
          cell={children:subSeq.cells,...(portamento?{portamento:true,portamentoAmount:amount,glide:true}:{legato:true})};
          this.validateConnectedGroup(cell.children??[]);
        }
      }
      else if(this.peek()==="'"){
        const q=this.peek();this.p++;const end=this.text.indexOf(q,this.p);if(end<0)this.error('Close the string quote with '+q+'.');
        const str=this.text.slice(this.p,end);this.p=end+1;
        const name=str.split('/').pop()?.replace(/\.[^.]+$/,'')||'sample';
        cell={sample:{url:str,name}};
      }
      else if(this.parameterAhead()){const p=this.parameterValue() as {parameter:number};cell={parameter:p.parameter,degree:clef==='degree',...(clef==='degree'?{octave:degreeShift()}:{})};}
      else if(this.peek()==='~'){this.p++;cell={rest:true};}
      else if(clef==='pc'&&this.peek()==='?'){
        this.p++;let choices=Array.from({length:12},(_,i)=>i);
        if(this.peek()==='['){const close=this.text.indexOf(']',this.p);if(close<0)this.error('Close the choice with ].');const body=this.text.slice(this.p+1,close);if(body.includes(':'))this.error('In [pc …] a ? chooses among pitch classes: ?[0 4 7], not a range.');choices=body.split(/[\s,]+/).filter(Boolean).map(t=>{const pc=pitchClass(t);if(pc===undefined)this.error(`Pitch classes run 0–11 (t = 10, e = 11); found ${t}.`);return pc!;});if(!choices.length)this.error('A ? choice needs at least one pitch class.');this.p=close+1;}
        cell={random:true,randomChoices:choices.map(pc=>pcHz(pc,noteOctave))};
      }
      else if(clef!=='chord'&&this.peek()==='?'){if(this.text[this.p+1]==='['){const spec=this.randomSpec([-20000,20000],[-20000,20000]);cell={random:true,...('choices'in spec?{randomChoices:spec.choices}:{randomBounds:spec.range,randomOpen:spec.open}),degree:clef==='degree',...(clef==='degree'?{octave:degreeShift()}:{})};}else{this.p++;cell={random:true,degree:clef==='degree',...(clef==='degree'?{octave:degreeShift()}:{})};}}
      else if(clef==='degree'){
        const m=this.text.slice(this.p).match(/^([+]+|[-]+)?(\d+)/);
        if(!m)this.error('Pitch positions are positive integers; prefix + / - for octave registers.');
        this.p+=m[0].length;const position=Number(m[2]);
        if(position<1)this.error('Pitch positions start at 1.');
        const signs=m[1]??'';
        cell={value:position-1,degree:true,octave:signs.length*(signs[0]==='-'?-1:1)+degreeShift()};
      }
      else {
        // In a pc list ~ always starts a new silent cell, even without spaces.
        const tokenText=clef==='pc'?this.text.slice(this.p).split('~',1)[0]:this.text.slice(this.p);
        const tokenMatch=tokenText.match(closeChar === ')' ? /^(?:(?!'arp)[^\s,\]\[()|])+/i : /^(?:(?!'arp|\?\d*\[)[^\s,\]\[()|]|\)\d+)+/i);
        if(!tokenMatch)this.error('Expected a note, chord, sample or rest.');
        const rawFullToken=tokenMatch[0];
        let token = rawFullToken;
        let repeatCount = 1;
        let cellWeight: number | undefined;
        let appendTieCell = false;

        // Check for repeat sugar e.g. c)3, b)2 or a'3)3 (only outside paren groups)
        if (closeChar !== ')') {
          const repMatch = token.match(/\)(\d+)$/);
          if (repMatch) {
            repeatCount = Number(repMatch[1]);
            token = token.slice(0, repMatch.index);
          }
        }

        // A sample-instrument note list uses LilyPond-like durations:
        //   ban[n4 c4'n8 d4'n16 e4 f4'n4]
        // The last duration persists until renewed. Numeric values in this
        // mode are seconds; bare n/b values are musical times.
        const musicalWeightMatch = timedNoteList
          ? token.match(/'(?:[nb])(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\/(?:\d+(?:\.\d+)?|\.\d+))?)(?:\.*)?(?:\*(?:(?:\d+(?:\.\d+)?|\.\d+)(?:\+(?:\d+(?:\.\d+)?|\.\d+))*))?$/)
          : null;
        const weightMatch = token.match(/'(\d+(?:\.\d*)?|\.\d+)$/);
        if (musicalWeightMatch) {
          cellWeight = this.timeText(musicalWeightMatch[0].slice(1), this.tempo);
          token = token.slice(0, musicalWeightMatch.index);
          if(depth===0)inlineNoteDurations = true;
        } else if (weightMatch) {
          cellWeight = Number(weightMatch[1]);
          token = token.slice(0, weightMatch.index);
          if (this.sampleInstrumentList && depth === 0) inlineNoteDurations = true;
        }

        // Mid-sequence syNo clef headers: m, n, n<oct>, c
        if (rawFullToken === 'm') {
          this.p += rawFullToken.length;
          clef = 'midi';
          continue;
        }
        if (rawFullToken === 'c' && clef === 'midi' && /^\s+[^\s,\]]/.test(this.text.slice(this.p + 1))) {
          this.p += rawFullToken.length;
          clef = 'chord';
          continue;
        }
        if (/^n(-?\d+)?$/.test(rawFullToken)) {
          const afterTok = this.text.slice(this.p + rawFullToken.length);
          if (/^\s+(?:[\[(~]\s*)*[+-]*[a-gA-G](?![a-z_]*\/)/.test(afterTok)) {
            this.p += rawFullToken.length;
            clef = 'note';
            if (rawFullToken.length > 1) {
              noteOctave = Number(rawFullToken.slice(1));
              octaveLocked = true;
            } else {
              noteOctave = 4;
              octaveLocked = false;
            }
            continue;
          }
          if (rawFullToken === 'n' && /^\s+[\d+-?*]/.test(afterTok)) {
            this.p += rawFullToken.length;
            clef = 'degree';
            continue;
          }
        }

        let sampleSelectors:string[]|undefined;
        if(ignoredSelectors?.size)token=stripSampleSelectors(token,ignoredSelectors).base;
        if(this.sampleSelectorTokens?.size){
          const stripped=stripSampleSelectors(token,this.sampleSelectorTokens);
          if(stripped.selectors.length){sampleSelectors=stripped.selectors;token=stripped.base;}
        }
        if(/^https?:\/\//.test(token)){
          this.p+=rawFullToken.length;const name=token.split('/').pop()?.replace(/\.[^.]+$/,'')||'sample';
          cell={sample:{url:token,name}};
        }
        else if(token.startsWith('@')){
          this.p+=rawFullToken.length;const target=this.aliases.get(token)||this.aliases.get(token.slice(1));
          if(!target)this.error('Unknown alias '+token+'; define it with '+token+' = repo/path.');
          activeRepo=target;
          continue;
        }
        else if(/^github:[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(token)){
          this.p+=rawFullToken.length;activeRepo=token.slice(7);   // Strudel-style github:owner/repo shorthand
          continue;
        }
        else if(/^[A-Za-z0-9_#+-]+\/[A-Za-z0-9_#.+-]+$/.test(token)){
          let chordParsed:import('./chords').Chord|undefined;
          try{chordParsed=parseChord(token);}catch{}
          if(chordParsed){
            this.p+=rawFullToken.length;cell={chord:chordParsed};
          }else{
            const { base: slashBase, modifiers: slashMods } = extractLocalCellModifiers(token,raw=>this.timeText(raw,this.tempo));
            try{chordParsed=parseChord(slashBase);}catch{}
            if(chordParsed){
              this.p+=rawFullToken.length;cell={chord:chordParsed,...slashMods};
            }else if(clef==='chord'&&(slashBase.includes('?')||/\+(?=[a-z_?])/.test(slashBase))){
              try{cell={chordExpression:parseChordExpression(slashBase),...slashMods};}catch(error){this.error(error instanceof Error?error.message:String(error));}
              this.p+=rawFullToken.length;
            }else if(clef==='chord'){
              this.error(`Unknown chord ${slashBase}.`);
            }else{
              this.p+=rawFullToken.length;activeRepo=token;
              continue;
            }
          }
        }
        else if(clef==='pc'){
          const compactLocal=extractLocalCellModifiers(token,raw=>this.timeText(raw,this.tempo));
          const compact=compactLocal.base.match(/^([+]+|[-]+)?([0-9teTE]{2,})$/);
          if(compact&&pitchClass(compact[2])===undefined){
            const signs=compact[1]??'',shift=signs.length*(signs[0]==='-'?-1:1),runFrom=cellFrom+signs.length;
            this.p+=rawFullToken.length;
            const expanded=pitchClassToken(compact[2])!.map((pc,index)=>({value:pcHz(pc,noteOctave+shift),from:index===0?cellFrom:runFrom+index,to:runFrom+index+1}) as Cell);
            // A suffix belongs to the immediately preceding pitch, not the
            // whole run: 34.stacc is 3 followed by 4.stacc.
            const last=expanded.at(-1)!;
            Object.assign(last,compactLocal.modifiers);
            if(sampleSelectors?.length)last.sampleSelectors=sampleSelectors;
            if(cellWeight!==undefined){
              if(musicalWeightMatch&&depth>0)last.gridDuration=cellWeight;
              else last.weight=cellWeight;
            }
            last.to=this.p;
            for(let r=0;r<repeatCount;r++)expanded.forEach((c,i)=>cells.push({...c,gap:r===0&&i===0?gap:0}));
            if(cells.length>128)this.error('At most 128 cells per sequence layer.');
            if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek())&&!pcAdjacent())this.error('Separate sequence values with spaces.');
            continue;
          }
          const ref=parseRowReference(token);
          if(ref&&pitchClass(token)===undefined){
            const row=this.rows.get(ref.name);
            if(!row)this.error(`Define the row ${ref.name} before using it: ${ref.name} = [pc 0 1 …].`);
            const span={from:cellFrom,to:cellFrom+rawFullToken.length};
            this.p+=rawFullToken.length;
            const expanded=applyForm(row!,ref.form).map(pc=>({value:pcHz(pc,noteOctave+ref.register),...span}) as Cell);
            for(let r=0;r<repeatCount;r++)expanded.forEach((c,i)=>cells.push({...c,gap:r===0&&i===0?gap:0}));
            if(cells.length>128)this.error('At most 128 cells per sequence layer.');
            if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek())&&!pcAdjacent())this.error('Separate sequence values with spaces.');
            continue;
          }
          const originTok=token.match(/^([a-z_][A-Za-z_]+)>([a-gA-G])([#b])?(-?\d+)$/);
          if(originTok){
            this.p+=rawFullToken.length;
            const row=this.rows.get(originTok[1]);
            if(!row)this.error(`Define the mode ${originTok[1]} before the walk: ${originTok[1]} = [pc 0 2 4 …].`);
            const hz=noteToHz(`${originTok[2]}${originTok[3]??''}${originTok[4]}`);
            if(hz===null)this.error(`Walk origin '${originTok[2]}${originTok[3]??''}${originTok[4]}' is not a note.`);
            const midi=Math.round(69+12*Math.log2(hz!/440));
            const startPc=((midi%12)+12)%12;
            const index=row!.indexOf(startPc);
            if(index<0)this.error(`${originTok[2]}${originTok[3]??''}${originTok[4]} is not in the mode ${originTok[1]}.`);
            modeWalk={mode:row!,index,oct:Math.floor(midi/12)-1};
            if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek())&&!pcAdjacent())this.error('Separate sequence values with spaces.');
            continue;
          }
          const { base, modifiers } = extractLocalCellModifiers(token,raw=>this.timeText(raw,this.tempo));
          const lit=base.match(/^([+]+|[-]+)?(\d{1,2}|[teTE])$/);
          const pc=lit?pitchClass(lit[2]):undefined;
          const stepTok=base.match(/^(-?\d+)(v(?:%(\d+(?:\.\d+)?))?)?\^(\d+)$/);
          if(pc===undefined&&stepTok){
            this.p+=rawFullToken.length;
            if(!modeWalk)this.error('A step walk needs an origin first: white>b3 0v^3 0^5.');
            const step=Number(stepTok[1]);
            const len=Number(stepTok[4]);
            const pct=stepTok[2]?(stepTok[3]===undefined?40:Number(stepTok[3])):undefined;
            if(!Number.isInteger(step)||step<-48||step>48)this.error('A mode step is an integer from -48 to 48.');
            if(!Number.isInteger(len)||len<1||len>128)this.error('A walk length is an integer 1–128 eighths, e.g. 0v^3.');
            if(pct!==undefined&&!(pct>=0&&pct<=400))this.error('An accent percent is 0–400: v%40 adds 40% of the written volume.');
            const n=modeWalk.mode.length;
            let index=modeWalk.index+step, oct=modeWalk.oct+Math.floor(index/n);
            index=((index%n)+n)%n;
            while(oct<12&&pcHz(modeWalk.mode[index],oct)<20)oct++;
            while(oct>-4&&pcHz(modeWalk.mode[index],oct)>20000)oct--;
            if(pcHz(modeWalk.mode[index],oct)<20||pcHz(modeWalk.mode[index],oct)>20000)this.error('A walk note must land between 20 and 20000 Hz.');
            const eighth=30/this.tempo;
            (walkDurations??=[]).push(len*eighth);
            const fillHz:number[]=[];
            for(let i=1;i<len;i++){
              let ix=index+i, oc=oct+Math.floor(ix/n);
              ix=((ix%n)+n)%n;
              while(oc<12&&pcHz(modeWalk.mode[ix],oc)<20)oc++;
              while(oc>-4&&pcHz(modeWalk.mode[ix],oc)>20000)oc--;
              if(pcHz(modeWalk.mode[ix],oc)<20||pcHz(modeWalk.mode[ix],oc)>20000)this.error('A walk note must land between 20 and 20000 Hz.');
              fillHz.push(pcHz(modeWalk.mode[ix],oc));
            }
            cells.push({
              value:pcHz(modeWalk.mode[index],oct),
              ...modifiers,
              ...(pct!==undefined?{accentRatio:pct/100}:{}),
              ...(fillHz.length?{fillHz}:{}),
              from:cellFrom,
              to:this.p,
              gap,
            });
            if(cells.length>128)this.error('At most 128 cells per sequence layer.');
            if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek())&&!pcAdjacent())this.error('Separate sequence values with spaces.');
            continue;
          }
          if(pc===undefined)this.error(`Expected a pitch class 0–11, a compact run such as 047te, or a row name in [pc …]; found '${base}'.`);
          const signs=lit![1]??'';
          this.p+=rawFullToken.length;
          cell={value:pcHz(pc!,noteOctave+signs.length*(signs[0]==='-'?-1:1)),...modifiers};
        }
        else {
          const { base, modifiers } = extractLocalCellModifiers(token,raw=>this.timeText(raw,this.tempo));
          const midiInline = base.match(/^m(-?\d+(?:\.\d+)?)$/);
          const noteInline = !this.sampleDefs.has(base) && !this.aliases.has(base) && !STANDARD_DRUMS.has(base)
            ? base.match(/^n([+-]*[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)$/)
            : null;
          // Direct rhythm / articulation triggers inside [...] (e.g. s[x X x. x_ _ .])
          if (!activeRepo && clef !== 'chord' && /^(?:[xX][._]?|\.|_)$/.test(base)) {
            this.p += rawFullToken.length;
            if (base === '.') {
              cell = { rest: true };
            } else if (base === '_') {
              cell = { tie: true };
            } else {
              const isAcc = base[0] === 'X';
              const isStac = base.endsWith('.');
              appendTieCell = base.endsWith('_');
              cell = {
                value: 440,
                ...(isAcc ? { accent: true } : {}),
                ...(isStac ? { staccato: true } : {}),
                ...modifiers,
              };
            }
          }
          else if (midiInline) {
            const midiNum = Number(midiInline[1]);
            if (midiNum < 0 || midiNum > 127) this.error('MIDI notes must be between 0 and 127.');
            const hz = 440 * 2 ** ((midiNum - 69) / 12);
            this.p += rawFullToken.length;
            clef = 'midi';
            cell = { value: hz, ...modifiers };
          }
          else if (noteInline && (clef !== 'chord' || /\d|[#b]|[+-]/.test(noteInline[1]))) {
            const resolved = this.resolveClefNote(noteInline[1], noteOctave);
            if (!resolved) this.error(`Invalid note '${base}'.`);
            this.p += rawFullToken.length;
            clef = 'note';
            if (resolved!.explicitOctave !== undefined) { noteOctave = resolved!.explicitOctave; octaveLocked = false; }
            cell = { value: resolved!.hz, ...modifiers };
          }
          else if (clef === 'chord') {
            try {
              cell = base.includes('?') || /\+(?=[a-z_?])/.test(base)
                ? { chordExpression: parseChordExpression(base), ...modifiers }
                : { chord: parseChord(base), ...modifiers };
            } catch (error) {
              if (/^[a-z_][A-Za-z_]+$/.test(base)) cell = { chordRef: base, ...modifiers };
              else this.error(error instanceof Error ? error.message : String(error));
            }
            this.p += rawFullToken.length;
          }
          else if(this.sampleDefs.has(base.split(':')[0])||this.aliases.has(base.split(':')[0])){
            this.p+=rawFullToken.length;const [sName,sIdx]=base.split(':');
            const target=this.aliases.get(sName);const urls=this.sampleDefs.get(sName);
            const idx=sIdx!==undefined?Number(sIdx):undefined;
            const sampleName=urls?.length?sName:(INTERNAL_SAMPLE_ALIASES[sName]??sName);
            if(urls&&urls.length>0){
              const url=urls[idx!==undefined?idx%urls.length:0];
              if(/^https?:\/\//.test(url))cell={sample:{url,name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
              else if(url.includes('/'))cell={sample:{repo:url,name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
              else cell={sample:{name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
            }else if(target&&target.includes('/')){
              cell={sample:{repo:target,name:sampleName,...(idx!==undefined?{index:idx}:{})},...modifiers};
            }else{
              cell={sample:{name:sampleName,...(idx!==undefined?{index:idx}:{})},...modifiers};
            }
          }
          else if(STANDARD_DRUMS.has(base.split(':')[0])){
            this.p+=rawFullToken.length;const [sName,sIdx]=base.split(':');
            cell={sample:{repo:activeRepo,name:sName,...(sIdx!==undefined?{index:Number(sIdx)}:{})},...modifiers};
          }
          else if(base.includes(':')&&/^[A-Za-z0-9_-]+:\d+$/.test(base)){
            this.p+=rawFullToken.length;const [sName,sIdx]=base.split(':');
            cell={sample:{repo:activeRepo,name:sName,index:Number(sIdx)},...modifiers};
          }
          else if (clef === 'note') {
            const noteSweep = base.match(/^([+-]*[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)([><])([+-]*[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)$/);
            if (noteSweep) {
              const r1 = this.resolveClefNote(noteSweep[1], noteOctave);
              const r2 = this.resolveClefNote(noteSweep[3], r1?.explicitOctave ?? noteOctave);
              if (!r1 || !r2) this.error(`Invalid note sweep '${base}'.`);
              const startHz = noteSweep[2] === '<' ? r2!.hz : r1!.hz;
              const endHz = noteSweep[2] === '<' ? r1!.hz : r2!.hz;
              this.p += rawFullToken.length;
              cell = { value: startHz, end: endHz, ...modifiers };
            } else {
              const resolved = this.resolveClefNote(base, noteOctave);
              if (resolved) {
                this.p += rawFullToken.length;
                if (!octaveLocked && resolved.explicitOctave !== undefined) noteOctave = resolved.explicitOctave;
                cell = { value: resolved.hz, ...modifiers };
              } else {
                let chordParsed: import('./chords').Chord | undefined;
                try { chordParsed = parseChord(base); } catch {}
                if (chordParsed && (base.includes('/') || /[m+.]/.test(base.slice(1)))) {
                  this.p += rawFullToken.length;
                  clef = 'chord';
                  cell = { chord: chordParsed, ...modifiers };
                } else {
                  this.error(`Expected a note in [n ...] clef; found '${base}'.`);
                }
              }
            }
          }
          else if (clef === 'midi') {
            const midiSweep = base.match(/^(-?\d+(?:\.\d+)?)([><])(-?\d+(?:\.\d+)?)$/);
            if (midiSweep) {
              const m1 = Number(midiSweep[1]), m2 = Number(midiSweep[3]);
              if (m1 < 0 || m1 > 127 || m2 < 0 || m2 > 127) this.error('MIDI notes must be between 0 and 127.');
              const h1 = 440 * 2 ** ((m1 - 69) / 12), h2 = 440 * 2 ** ((m2 - 69) / 12);
              this.p += rawFullToken.length;
              cell = { value: midiSweep[2] === '<' ? h2 : h1, end: midiSweep[2] === '<' ? h1 : h2, ...modifiers };
            } else if (/^-?\d+(?:\.\d+)?$/.test(base)) {
              const midiNum = Number(base);
              if (midiNum < 0 || midiNum > 127) this.error('MIDI notes must be between 0 and 127.');
              this.p += rawFullToken.length;
              cell = { value: 440 * 2 ** ((midiNum - 69) / 12), ...modifiers };
            } else {
              let chordParsed: import('./chords').Chord | undefined;
              try { chordParsed = parseChord(base); } catch {}
              if (chordParsed) {
                this.p += rawFullToken.length;
                clef = 'chord';
                cell = { chord: chordParsed, ...modifiers };
              } else {
                this.error(`Expected a MIDI note number 0–127 in [m ...] clef; found '${base}'.`);
              }
            }
          }
          else {
            const sweepMatch=base.match(/^([+-]?(?:n)?\d+(?:\.\d+)?|[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)([><])([+-]?(?:n)?\d+(?:\.\d+)?|[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)$/);
            if(sweepMatch){
              const parseVal=(str:string)=>{
                if(/^[a-gA-G]/.test(str)){
                  const hz=noteToHz(/\d$/.test(str)?str:`${str}4`);
                  if(hz!==null)return {val:hz,deg:false,oct:0};
                }
                let deg=false,oct=0;
                let s=str;
                if(s.startsWith('n')){deg=true;s=s.slice(1);}
                const signs=s.match(/^[+-]+/)?.[0];
                if(signs){oct=signs.length*(signs[0]==='-'?-1:1);s=s.slice(signs.length);if(s.startsWith('n')){deg=true;s=s.slice(1);}}
                const val=Number(s);
                if(!deg&&frequencyMode&&Number.isInteger(val)&&val>=1&&val<=12)return {val:val-1,deg:true,oct};
                return {val,deg,oct};
              };
              const p1=parseVal(sweepMatch[1]),p2=parseVal(sweepMatch[2]==='<'?sweepMatch[1]:sweepMatch[3]),pStart=sweepMatch[2]==='<'?parseVal(sweepMatch[3]):p1;
              this.p+=rawFullToken.length;
              const shift=(isDegree:boolean)=>isDegree?degreeShift():0;
              cell={value:pStart.val,degree:pStart.deg,octave:pStart.oct+shift(pStart.deg),end:p2.val,endDegree:p2.deg,endOctave:p2.oct+shift(p2.deg),...modifiers};
            } else {
              let isNum = false;
              let numVal: number | undefined;
              let deg = false;
              let baseRemaining = base;
              if (baseRemaining.startsWith('n') && /^n\d/.test(baseRemaining)) {
                deg = true;
                baseRemaining = baseRemaining.slice(1);
              }
              if (/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(baseRemaining)) {
                isNum = true;
                numVal = Number(baseRemaining);
              }
              if (isNum && numVal !== undefined) {
                this.p += rawFullToken.length;
                if(!deg&&frequencyMode&&Number.isInteger(numVal)&&numVal>=1&&numVal<=12){
                  cell={value:numVal-1,degree:true,octave:degreeShift(),...modifiers};
                }else{
                  cell={value:numVal,degree:deg,...(deg?{octave:degreeShift()}:{}),...modifiers};
                }
              } else {
                let chordParsed:import('./chords').Chord|undefined;
                try{chordParsed=parseChord(base);}catch{}
                if(chordParsed){
                  this.p+=rawFullToken.length;cell={chord:chordParsed,...modifiers};
                }else if (!activeRepo && /^[a-gA-G][#b]?-?\d+$/.test(base)) {
                  this.error(`Discrete note '${base}' requires a note clef: write [n ${base} ...] or [n${base.match(/-?\d+$/)![0]} ${base.replace(/-?\d+$/,'')} ...].`);
                }else{
                  this.p+=rawFullToken.length;cell={sample:{repo:activeRepo,name:base},...modifiers};
                }
              }
            }
          }
        }
        if (cellWeight !== undefined) {
          if(musicalWeightMatch&&depth>0)cell.gridDuration=cellWeight;
          else cell.weight=cellWeight;
        }
        if (sampleSelectors?.length) cell.sampleSelectors = sampleSelectors;
        this.sequenceCellArp(cell);
        if(cell.sample&&this.peek()==='[')cell.sample={...cell.sample,scrub:this.scrubList()};
        cell.gap=gap;cell.from=cellFrom;cell.to=appendTieCell?cellFrom+1:this.p;
        for (let r = 0; r < repeatCount; r++) {
          cells.push(r === 0 ? cell : { ...cell });
          if (appendTieCell) {
            cells.push({ tie: true, from: cellFrom + 1, to: cellFrom + 2 });
          }
        }
        if(cells.length>128)this.error('At most 128 cells per sequence layer.');
        if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek())&&!pcAdjacent())this.error('Separate sequence values with spaces.');
        continue;
      }
      // Rests and other single-cell forms also accept a local musical time.
      if(timedNoteList&&depth>0&&/^'[nb]/.test(this.text.slice(this.p))){
        this.p++;
        cell.gridDuration=this.time();
      }
      if(groupForGate&&depth===0&&timedNoteList){
        let gate:number|undefined;
        let groupDurations:number[]|undefined;
        let groupUnit:number|undefined;
        let any=false;
        for(;;){
          if(this.peek()==="'"&&!/^'arp/i.test(this.text.slice(this.p))){
            if(gate!==undefined)this.error('Write one bar gate per group.');
            this.p++;
            gate=this.time();
            any=true;
            continue;
          }
          if(this.peek()===':'){
            if(groupDurations!==undefined||groupUnit!==undefined)this.error('Write one group duration per group.');
            this.p++;
            if(this.cellDurationListAhead())groupDurations=this.readCellDurationList();
            else{
              groupUnit=this.time();
              if(!(cell.children?.length))this.error('A group unit needs a group with notes.');
            }
            any=true;
            continue;
          }
          break;
        }
        if(any){
          if(groupDurations){
            if(cell.layers?.length||cell.children?.some(child=>child.children||child.layers?.length))
              this.error('Group durations apply to a flat group; nest only proportional groups inside it.');
            if(groupDurations.length!==(cell.children?.length??0))
              this.error(`A group duration list needs one value per group cell (${cell.children?.length??0} cells).`);
            cell.children!.forEach((child,index)=>{child.weight=groupDurations![index];});
            const total=groupDurations.reduce((sum,value)=>sum+value,0);
            if(!(total>0))this.error('Group durations must sum to a positive time.');
            if(gate!==undefined&&Math.abs(gate-total)>1e-6)this.error('A bar gate and its group duration list must agree.');
            gate=total;
          }
          if(groupUnit!==undefined){
            if(cell.layers?.length)this.error('A group unit applies to one layer; split parallel layers into separate groups.');
            if(!(groupUnit>0))this.error('A group unit must be positive.');
            // Unmarked siblings keep the grid. Written times replace only
            // their cell; nested brackets still subdivide their own slot.
            const fitGrid=(children:Cell[],span:number):{cells:Cell[];total:number}=>{
              const weights=children.reduce((sum,child)=>sum+(child.weight??1),0);
              let total=0;
              const cells=children.map(source=>{
                const child={...source};
                let duration=child.gridDuration??span*(child.weight??1)/weights;
                if(!(duration>0))this.error('Grid duration exceptions must be positive.');
                delete child.gridDuration;
                if(child.layers?.length){
                  this.error('A group unit applies to one layer; split parallel layers into separate groups.');
                }else if(child.children){
                  const fitted=fitGrid(child.children,duration);
                  child.children=fitted.cells;
                  duration=fitted.total;
                }
                child.weight=duration;
                total+=duration;
                return child;
              });
              return {cells,total};
            };
            const fitted=fitGrid(cell.children!,cell.children!.length*groupUnit);
            cell.children=fitted.cells;
            const total=fitted.total;
            if(gate!==undefined&&Math.abs(gate-total)>1e-6)this.error('A bar gate and its group unit must agree.');
            gate=total;
          }
          if(gate!==undefined){
            if(!(gate>0))this.error('A bar gate must be positive.');
            cell.gate=gate;
            cell.weight=gate;
          }
        }
      }
      this.sequenceCellArp(cell);
      if(cell.sample&&this.peek()==='[')cell.sample={...cell.sample,scrub:this.scrubList()};
      cell.gap=gap;cell.from=cellFrom;cell.to=this.p;
      cells.push(cell);if(cells.length>128)this.error('At most 128 cells per sequence layer.');if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek())&&!pcAdjacent())this.error('Separate sequence values with spaces.');
    }
    if(this.peek()!==closeChar)this.error(`Close the sequence with ${closeChar}.`);this.p++;
    const validLayers=layers.filter(l=>l.length>0);
    if(!validLayers.length)this.error('A sequence cannot be empty.');
    const sequence:Sequence={cells:validLayers[0],...(validLayers.length>1?{layers:validLayers}:{})};
    const top=validLayers[0];
    if(depth===0){
      const unresolved=(cells:Cell[]):boolean=>cells.some(cell=>cell.gridDuration!==undefined||!!cell.children&&unresolved(cell.children)||!!cell.layers?.some(unresolved));
      if(validLayers.some(unresolved))this.error("Local note durations inside groups need a base unit: [1 2'n4 3]:n8.");
    }
    const gated=top.filter(cell=>cell.gate!==undefined);
    if(gated.length){
      if(validLayers.length>1)this.error('Metered bars take one sequence layer; commas make parallel layers.');
      if(gated.length!==top.length)this.error("Give every top-level bar group a meter gate, or none: [ … ]'n4*4.");
      const total=gated.reduce((sum,cell)=>sum+cell.gate!,0);
      if(!(total>0&&total<=MAX_TIME_SECONDS))this.error('The sum of bar gates must be 0.001–86400 seconds.');
      sequence.intrinsicDuration=total;
    }
    if(inlineNoteDurations){
      if(validLayers.length>1||validLayers[0].some(cell=>cell.children||cell.layers?.length))
        this.error('Inline note durations apply to a flat list; use :[ … ] for grouped material.');
      let current=60/this.tempo;
      const durations:number[]=[];
      for(const cell of validLayers[0]){
        if(cell.weight!==undefined)current=cell.weight;
        if(!(current>0))this.error('Inline note durations must be positive.');
        durations.push(current);
        delete cell.weight;
      }
      sequence.inlineDurations=durations;
    }
    if(walkDurations){
      if(validLayers.length>1||walkDurations.length!==validLayers[0].length)
        this.error('A mode walk is one flat list: origin, then step^eighths.');
      sequence.inlineDurations=walkDurations;
    }
    return sequence;
  }
  controlBracket(requireEquals=false):ControlExpr {
    if(this.peek()!=='[')this.error('Expected a control bracket.');const start=++this.p;if(this.peek()==='=')this.p++;else if(requireEquals)this.error('An inline formula starts [= ...].');const bodyFrom=this.p;let depth=1;
    while(this.p<this.text.length){const c=this.peek();if(c==='[')depth++;if(c===']'&&!--depth)break;this.p++;}
    if(this.peek()!==']')this.error('Close the control expression with ].');const body=this.text.slice(bodyFrom,this.p);this.p++;
    try{return parseControl(body,bodyFrom);}catch(error){this.error(error instanceof Error?error.message:String(error));}
  }
  controlSettingAhead():boolean {return this.peek()==='['&&(this.text[this.p+1]==='='||this.controlNames.has(this.text.slice(this.p).match(/^\[\s*([a-z_][A-Za-z_0-9]*)\s*\]/)?.[1]??''));}
  controlSetting(bounds:[number,number]):Setting|undefined {
    if(this.peek()!=='[')return;const name=this.text.slice(this.p).match(/^\[\s*([a-z_][A-Za-z_0-9]*)\s*\]/)?.[1];
    if(this.text[this.p+1]==='='||name&&this.controlNames.has(name))return {value:1,control:this.controlBracket(),controlBounds:bounds,followGate:true};
    if(name&&this.genNames.has(name)){this.p=this.text.indexOf(']',this.p)+1;return {value:1,func:name,followGate:true};}
  }
  /** Delay values share the full control grammar, with n/b figure endpoints. */
  delayValue(fallback=.3):Setting{
    return this.value(fallback,undefined,[MIN_DELAY_SECONDS,MAX_DELAY_SECONDS],true);
  }
  value(fallback: number,onRandom?:(part:number)=>Value,bounds:[number,number]=[0,9],musicalTime=false): Setting {
    const formula=this.controlSetting(bounds);if(formula)return formula;
    const named=this.scalarAt();
    if(named&&named.scalar.kind==='value'){
      const spec=named.scalar;this.p+=named.name.length;
      let target=spec.target;
      if(spec.hasParam){
        if(this.peek()==='('){
          this.p++;const first=this.number(false);if(first!==undefined)target=first;
          while(/\s/.test(this.peek())&&this.peek())this.p++;
          if(this.peek()!==')')this.error(`Close ${named.name}(…) with ).`);
          this.p++;
        }else{
          const argument=this.number(false);if(argument!==undefined)target=argument;
        }
        if(target===undefined)this.error(`${named.name} needs an argument, e.g. ${named.name}500.`);
      }else if(/^[\d.]/.test(this.peek())||this.peek()==='('){
        this.error(`${named.name} takes no arguments; define its parameter with ${named.name.split('=')[0]}=…>*… .`);
      }
      let start=spec.base,end=target!;
      if(spec.direction==='<'){[start,end]=[end,start];}
      const setting:Setting={value:start,end,duration:2,followGate:true};
      if(spec.direction==='^')setting.exponential=true;
      if(this.peek()==="'"&&this.text[this.p+1]!=='?'&&this.text[this.p+1]!=='&'){this.p++;setting.duration=this.time();setting.followGate=false;}
      return setting;
    }
    if(this.peek()==='['){const sequence=this.sequence(0,false,false,false,false,']',bounds[1]===20000);if((hasChords(sequence)||hasSamples(sequence))&&bounds[1]!==20000&&bounds[1]!==3)this.error('Chord and sample lists belong to a tonal sound frequency or noise resonator.');return {value:fallback,sequence};}
    const random:([number,number]|undefined)[]=[];let part=0;const read = (): Value => {
      const index=part++;if(onRandom&&this.peek()==='?')return onRandom(index);if(this.peek()==='?'){const spec=this.randomSpec(bounds);if('choices'in spec)return {choices:spec.choices};random[index]=spec.range;return fallback;}
      if (this.parameterAhead()) return this.parameterValue();
      if(musicalTime){
        const alias=this.aliasAt(),scalar=this.scalarAt();
        if(/^[nb](?=\d|\.\d)/.test(this.text.slice(this.p))||alias&&/^[nb]/.test(alias.target)||scalar?.scalar.kind==='time')return this.time();
      }
      return this.number(false) ?? fallback;
    };
    const values=[read()],times:(number|undefined)[]=[undefined],directions:string[]=[],absolute:(number|undefined)[]=[undefined];
    const readAbsolute=()=>{let time:number|undefined;if(this.peek()==='@'&&/^[\d.]/.test(this.text[this.p+1]??'')){this.p++;time=this.time();if(!(time>=0&&time<=MAX_TIME_SECONDS))this.error('An @ keypoint time is 0–86400 seconds.');}return time;};
    absolute[0]=readAbsolute();
    while('><^'.includes(this.peek())&&this.peek()){
      if(values.length>=16)this.error('Control contours support at most 16 values.');
      directions.push(this.peek());this.p++;values.push(read());absolute.push(readAbsolute());
      let time:number|undefined;if(this.peek()==="'"&&this.text[this.p+1]!=='?'&&this.text[this.p+1]!=='&'){this.p++;time=this.time();if(!(time>0&&time<=MAX_TIME_SECONDS))this.error('Sweep time must be positive and at most 86400 seconds.');}times.push(time);
    }
    const result:Setting={value:values[0]};
    if(absolute.some(t=>t!==undefined)){
      if(absolute.some(t=>t===undefined))this.error('Absolute @keypoints need a time on every value, e.g. v1@0>6@5>9@10.');
      if(absolute[0]!==0)this.error('The first @keypoint starts at 0 seconds.');
      for(let i=1;i<absolute.length;i++)if(absolute[i]!<=absolute[i-1]!)this.error('@keypoint times must strictly increase.');
      if(new Set(directions).size>1)this.error('Use one direction throughout an absolute contour: >, < or ^.');
      const reverse=directions[0]==='<';
      if(values.some(value=>typeof value!=='number'))this.error('Absolute @keypoints need numeric values.');
      const points=values.map((value,i)=>({time:absolute[i]!,value:value as number}));
      if(reverse)points.reverse().forEach((point,i)=>point.time=absolute.at(-1)!-absolute[absolute.length-1-i]!);
      result.end=points.at(-1)!.value;result.duration=absolute.at(-1)!;result.followGate=false;result.points=points;if(directions[0]==='^')result.exponential=true;
    } else if(values.length===2){const direction=directions[0];result.end=values[1];result.duration=times[1]??2;result.followGate=times[1]===undefined;if(direction==='^')result.exponential=true;if(direction==='<'){[result.value,result.end]=[result.end,result.value];random.reverse();}}
    else if(values.length>2){
      if(new Set(directions).size>1)this.error('Use one direction throughout a control path: >, < or ^.');
      const reverse=directions[0]==='<',exponential=directions[0]==='^';let duration:number;
      try{duration=parameterContour(values.map(()=>1),times,reverse,exponential).duration;}catch(error){this.error(error instanceof Error?error.message:String(error));}
      result.end=values.at(-1);result.duration=duration!;result.followGate=times.every(t=>t===undefined);result.contour={values,times,control:true,reverse,bounds};if(exponential)result.exponential=true;
    }
    this.functionApply(result);
    if(random.some(Boolean))result.random=random;return result;
  }
  /** h[air] or h[air'0.1'0.9], glued to the sound. A bare [function] stays a control or GEN binding. */
  partnerBracketAhead(){
    if(this.peek()!=='[')return false;
    const match=this.text.slice(this.p).match(/^\[\s*([a-z_][A-Za-z_]+)/);
    if(!match)return false;
    if(this.controlNames.has(match[1])||this.genNames.has(match[1]))return false;
    return /^\s*(?:'|])/.test(this.text.slice(this.p+match[0].length));
  }
  readChopPartner():{name:string;talea?:number[]}{
    if(this.peek()!=='[')this.error("A chopper partner is glued to its sound: toneh[air] or toneh[air'0.1'0.9].");
    this.p++;while(/\s/.test(this.peek()))this.p++;
    const name=this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];
    if(!name)this.error('Name the sound that fills the closed chopper: toneh[air].');
    this.p+=name.length;
    if(this.controlNames.has(name)||this.genNames.has(name))this.error(name+' is a control, not a chopper partner.');
    if(!this.definitionParams.has(name))this.error('Define '+name+' before the chopper.');
    const talea:number[]=[];
    while(/\s/.test(this.peek()))this.p++;
    while(this.peek()==="'"){
      this.p++;const seconds=this.time();
      if(!(seconds>0))this.error("Chopper talea times are positive seconds: toneh[air'0.1'0.9].");
      talea.push(seconds);while(/\s/.test(this.peek()))this.p++;
      if(talea.length>16)this.error('A chopper talea has at most 16 times.');
    }
    if(this.peek()===':')this.error("The chopper takes one partner: toneh[air'0.25'0.75]. A colon is modulation, not a second sound.");
    if(talea.length===1)this.error("A chopper talea needs both sides: toneh[air'0.1'0.9].");
    while(/\s/.test(this.peek()))this.p++;
    if(this.peek()!==']')this.error('Close the chopper partner with ].');
    this.p++;
    return talea.length?{name,talea}:{name};
  }
  readChop(fallback:number):{chop:Setting;partner?:{name:string;talea?:number[]}}{
    if(this.partnerBracketAhead())return {chop:{value:fallback},partner:this.readChopPartner()};
    const chop=this.value(fallback);
    if(!this.partnerBracketAhead())return {chop};
    const partner=this.readChopPartner();
    if(partner.talea&&(chop.sequence||chop.contour||(chop.end!==undefined&&chop.end!==chop.value)))this.error("A talea sets the clock. Write one h value for the fade: toneh1[air'0.1'0.9].");
    return {chop,partner};
  }
  functionApply(result:Setting){
    // A defined sound can be a chopper partner. An unknown bracket name must
    // still reach function resolution and report the missing GEN function.
    if(this.partnerBracketAhead()){
      const partner=this.text.slice(this.p).match(/^\[\s*([a-z_][A-Za-z_]+)/)?.[1];
      if(partner&&this.definitionParams.has(partner))return;
    }
    if(this.peek()==='['&&this.text[this.p+1]==='='){result.control=this.controlBracket(true);result.followGate=true;return;}
    if(this.peek()!=='['||!/[a-z_]/.test(this.text[this.p+1]??''))return;
    const close=this.text.indexOf(']',this.p);
    if(close<=this.p)return;
    const inner=this.text.slice(this.p+1,close);
    const semi=inner.indexOf(';');
    if(semi<0){
      const name=inner.trim();
      if(/^[a-z_][A-Za-z_0-9]*$/.test(name)){this.p=close+1;result.func=name;result.followGate=true;}
      return;
    }
    const name=inner.slice(0,semi).trim();
    if(!/^[a-z_][A-Za-z_0-9]*$/.test(name))return;
    this.p=this.p+1+semi+1;
    const skip=()=>{while(/\s/.test(this.peek())&&this.peek())this.p++;};
    const argument=():Value=>{skip();if(this.parameterAhead())return this.parameterValue();const value=this.number(false);if(value===undefined)this.error('Time-warp arguments are seconds or *parameters.');return value;};
    skip();
    if(/[a-z_]/.test(this.peek())){
      const pointer=this.text.slice(this.p).match(/^[a-z_][A-Za-z_0-9]*/)![0];
      this.p+=pointer.length;skip();if(this.peek()!==']')this.error('Close the pointer reference with ].');
      this.p++;result.func=name;result.followGate=true;result.warp={pointer};
      return;
    }
    const attack=argument();skip();
    if(this.peek()!==',')this.error('A time warp is [function;attack,decay] or [function;pointerFunction].');
    this.p++;const decay=argument();skip();
    if(this.peek()!==']')this.error('Close the time warp with ].');
    this.p++;result.func=name;result.followGate=true;result.warp={attack,decay};
  }
  hybrid(depth:number):Ast {
    const from=this.p;
    this.p++;
    const packed=this.text.slice(this.p).match(/^\d+/)?.[0];
    if(packed&&packed.length!==3)this.error('Y takes exactly three digits: sensitivity, memory, plasticity; omitted means Y555.');
    if(packed)this.p+=packed.length;
    const digits=(packed?[...packed].map(Number):[5,5,5]) as unknown as Digits;
    this.spaces();
    const agent=this.peek()==='&';if(agent){this.p++;this.spaces();}
    if(this.peek()!=='(')this.error('Y needs parenthesized regimes separated by |. Context brackets and shared-source processing are not implemented yet.');
    this.p++;
    const regimes:Ast[][]=[],branches:Range[]=[];
    for(;;){
      const tempo=this.tempo,explicit=this.tempoExplicit;
      const branchFrom=this.p,branch=this.nodes(')',depth+1,true);
      branches.push({from:branchFrom,to:this.p});
      this.tempo=tempo;this.tempoExplicit=explicit;
      if(!branch.length)this.error('Y regimes cannot be empty.');
      regimes.push(branch);
      if(regimes.length>16)this.error('Y supports 2–16 regimes.');
      if(this.peek()===')'){this.p++;break;}
      if(this.peek()!=='|')this.error('Close Y with ) and separate its regimes with |.');
      this.p++;
    }
    if(regimes.length<2)this.error('Y needs at least two regimes.');
    return {kind:'hybrid',digits,regimes,agent,branches,from,to:this.p};
  }
  nodes(end = '', depth = 0, hybridBranch = false): Ast[] {
    if (depth > 16) this.error('Maximum nesting depth is 16.');
    const tempoBefore=this.tempo,tempoExplicitBefore=this.tempoExplicit;const nodes: Ast[] = [];
    this.spaces();
    while (this.p < this.text.length && (!end || this.peek() !== end) && !(hybridBranch && this.peek()==='|')) {
      let soli = false;
      while (this.peek() === '§') {
        soli = true;
        this.p++;
        while (/[ \t]/.test(this.peek())) this.p++;
      }
      const beforeLen = nodes.length;
      const from = this.p; let ch = this.peek();
      const groupDelay=this.text.slice(this.p).match(/^(\d+(?:\.\d*)?|\.\d+)(?=[({])/);
      if(groupDelay){this.p+=groupDelay[0].length;ch=this.peek();}
      const tableDelay=this.text.slice(this.p).match(/^(\d+(?:\.\d*)?|\.\d+)(?=T\[)/);
      let tableOffset:number|undefined;
      if(tableDelay){this.p+=tableDelay[0].length;ch=this.peek();tableOffset=Number(tableDelay[1]);}
      const growthAgentHead=this.text.slice(this.p).match(GROWTH_AGENT_RE);
      const prefix=this.text.slice(this.p).match(GROWTH_PREFIX_RE);
      const legacyArgs=prefix&&!prefix[2]&&/^\s*\d+(?:\.\d+)?\s*,/.test(this.text.slice(this.p+prefix[0].length));
      if(ch==='Y')nodes.push(this.hybrid(depth));
      else if(/^spk(?=[0-9A-Z])/.test(this.text.slice(this.p))){if(depth)this.error('Speaker presets belong at score level.');this.p+=3;const key=this.text.slice(this.p).match(/^(?:\d+(?:\.\d+){0,2}|[A-Z]{3})/)?.[0];if(!key)this.error('Choose a speaker layout.');this.p+=key.length;try{speakerPreset(key);}catch(e){this.error(String(e));}nodes.push({kind:'speakerPreset',key,from,to:this.p});}
      else if(growthAgentHead){
        const algorithm=growthAgentHead[1] as MutationAlgorithm;
        this.p+=growthAgentHead[0].length;
        const dir=this.readAgentDirective();
        while(this.peek()===' '||this.peek()==='\t')this.p++;
        const parameters=growthAgentHead[2]?compactGrowth(growthAgentHead[2]):undefined;
        const controls:Ast[]=[];
        if(growthAgentHead[3])controls.push({kind:'config',map:growthAgentHead[3],...(growthAgentHead[4]?{mapB:growthAgentHead[4]}:{}),...(growthAgentHead[5]?{mapAt:Number(growthAgentHead[5])}:{}),...(growthAgentHead[6]?{mapWidth:Number(growthAgentHead[6])}:{}),walk:growthAgentHead[7],from,to:dir.end});
        if(growthAgentHead[8])controls.push({kind:'config',heredity:growthAgentHead[9]?Number(growthAgentHead[9]):0.5,...(growthAgentHead[10]?{hereditySlots:hereditySlotList(growthAgentHead[10])}:{}),from,to:dir.end});
        const extra={...(parameters?{parameters}:{}),...(dir.directive?{directive:dir.directive}:{}),...(dir.maxExpressions?{maxExpressions:dir.maxExpressions}:{}),...(dir.interval?{interval:dir.interval}:{})};
        if(this.peek()==='('){
          this.p++;
          const bodyFrom=this.p,children=this.nodes(')',depth+1);if(this.peek()!==')')this.error('Missing closing growth scope.');const bodyTo=this.p++;
          nodes.push({kind:'loop',nodes:[...controls,...children],count:1,scoped:true,from,to:this.p,mutation:{from:bodyFrom,to:bodyTo,algorithm,agent:true,...extra}});
        }else{
          const bodyFrom=this.p,children=this.nodes(end,depth+1),bodyTo=this.p;
          if(!children.length)this.error('Growth needs a sound expression or a parenthesized body.');
          nodes.push({kind:'loop',nodes:[...controls,...children],count:1,scoped:true,from,to:this.p,mutation:{from:bodyFrom,to:bodyTo,algorithm,agent:true,...extra}});
        }
      }else if(prefix&&!legacyArgs){
        const algorithm=ch as MutationAlgorithm;
        this.p+=prefix[0].length;
        const bodyFrom=this.p,children=this.nodes(')',depth+1);if(this.peek()!==')')this.error('Missing closing growth scope.');const bodyTo=this.p++;
        const parameters=prefix[2]?compactGrowth(prefix[2]):undefined;
        const controls:Ast[]=[{kind:'control',operator:ch,from,to:from+1},...(parameters?['N','U','D'].map((operator,i)=>({kind:'control' as const,operator,value:[parameters.count,parameters.mutation,parameters.spread][i],from,to:from+4})):[])];
        if(prefix[3])controls.push({kind:'config',map:prefix[3],...(prefix[4]?{mapB:prefix[4]}:{}),...(prefix[5]?{mapAt:Number(prefix[5])}:{}),...(prefix[6]?{mapWidth:Number(prefix[6])}:{}),walk:prefix[7],from,to:bodyFrom-1});
        if(prefix[8])controls.push({kind:'config',heredity:prefix[9]?Number(prefix[9]):0.5,...(prefix[10]?{hereditySlots:hereditySlotList(prefix[10])}:{}),from,to:bodyFrom-1});
        nodes.push({kind:'loop',nodes:[...controls,...children],count:1,scoped:true,from,to:this.p});
      }else if(ch==='&'){
        this.p++;
        const dir=this.readAgentDirective(true);
        const locus={from,to:dir.end};
        const weight=dir.level?{weightLevel:dir.level,weight:dir.level/9}:{};
        const mode=this.pendingAgentMode&&this.lineOf(from)===this.pendingAgentMode.line?this.pendingAgentMode.mode:undefined;
        const modeExtra=mode?{mode}:{};
        while(this.peek()===' '||this.peek()==='\t')this.p++;
        if(this.peek()==='('){
          this.p++;
          const bodyFrom=this.p,children=this.nodes(')',depth+1);
          if(this.peek()!==')')this.error('Missing closing agent scope.');
          const bodyTo=this.p++;
          nodes.push({kind:'loop',nodes:children,count:1,scoped:true,from,to:this.p,mutation:{from:bodyFrom,to:bodyTo,algorithm:'&',agent:true,target:'free',...(dir.directive?{directive:dir.directive}:{}),...(dir.maxExpressions?{maxExpressions:dir.maxExpressions}:{}),...(dir.interval?{interval:dir.interval}:{}),...weight,...modeExtra,locus}});
        }else{
          nodes.push({kind:'agent',...(dir.directive?{directive:dir.directive}:{}),...(dir.maxExpressions?{maxExpressions:dir.maxExpressions}:{}),...(dir.interval?{interval:dir.interval}:{}),...(dir.level?{level:dir.level}:{}),...(mode?{mode}:{}),from,to:dir.end});
        }
      }else if(ch===';'){
        this.p++;
        let hasAgent=false,directive:string|undefined,maxExpressions:number|undefined,interval:number|undefined,level:number|undefined;
        const sectionMode=this.pendingAgentMode&&this.lineOf(from)===this.pendingAgentMode.line?this.pendingAgentMode.mode:undefined;
        if(this.peek()==='&'){hasAgent=true;this.p++;const d=this.readAgentDirective(true);directive=d.directive;maxExpressions=d.maxExpressions;interval=d.interval;level=d.level;}
        // Only an adjacent value belongs to the separator; a following line can start with an onset.
        const wait=/^(?:[bn])?-?(?:\d|\.\d)/.test(this.text.slice(this.p))?this.time():0;
        let name:string|undefined;
        if(!wait&&!/^(?:[bn])?-?(?:\d|\.\d)/.test(this.text.slice(this.p))){
          if(this.peek()==='<'){this.p++;const endIdx=this.text.indexOf('>',this.p);if(endIdx<0)this.error('Close the section name with >.');name=this.text.slice(this.p,endIdx).trim();this.p=endIdx+1;if(!name||name.length>80)this.error('Section names need 1–80 characters.');}
          else {name=this.text.slice(this.p).match(/^[A-Za-z_][A-Za-z_0-9-]*/)?.[0];if(name)this.p+=name.length;}
          if(hasAgent&&!directive&&this.peek()==='[')directive=this.readAgentDirective().directive;
        }
        if(!hasAgent&&this.peek()==='&'){hasAgent=true;this.p++;const d=this.readAgentDirective(true);directive=d.directive;maxExpressions=d.maxExpressions;interval=d.interval;level=d.level;}
        const mutation:MutationRegion|undefined=hasAgent?{from:0,to:this.text.length,algorithm:';',agent:true,target:'form',...(directive?{directive}:{}),...(maxExpressions?{maxExpressions}:{}),...(interval?{interval}:{}),...(level?{weightLevel:level,weight:level/9}:{}),...(sectionMode?{mode:sectionMode}:{}),locus:{from,to:this.p},...(name?{seedText:name}:{})}:undefined;
        nodes.push({kind:'section',wait,...(name?{name}:{}),...(mutation?{mutation}:{}),from,to:this.p});
      }else if(ch==='m'&&depth===0&&/^m\d{1,2}(?=\s|;|$)/.test(this.text.slice(this.p))){
        const channel=Number(this.text.slice(this.p).match(/^m(\d{1,2})/)![1]);
        if(channel<1||channel>16)this.error('MIDI channels are 1–16.');
        this.p+=this.text.slice(this.p).match(/^m\d{1,2}/)![0].length;
        nodes.push({kind:'config',midiIn:channel,from,to:this.p});
      }else if(ch==='!'){
        this.p++;
        if(this.peek()==='&'){
          this.p++;
          const modeMatch=this.text.slice(this.p).match(/^(dir|directed|accu|accumulate|dev|development)\b/i);
          if(modeMatch){
            const word=modeMatch[1].toLowerCase();
            const mode=word.startsWith('dir')?'directed':word.startsWith('acc')?'accumulate':'development';
            this.p+=modeMatch[0].length;
            const rest=(this.text.slice(this.p).match(/^[^\n]*/)?.[0]??'').replace(/#.*$/,'').trim();
            const configOnly=!rest||rest.startsWith('!&');
            if(depth===0&&configOnly)nodes.push({kind:'config',agentConfig:{mode},from,to:this.p});
            if(!configOnly||rest.startsWith('!&'))this.pendingAgentMode={mode,line:this.lineOf(from)};
            this.spaces();continue;
          }
          if(depth)this.error('Agent declarations !& belong at score level.');
          const kvMatch=this.text.slice(this.p).match(/^(exp|int|prompt)=/i);
          if(kvMatch){
            const key=kvMatch[1].toLowerCase();this.p+=kvMatch[0].length;
            if(key==='exp'){
              const n=this.number();if(n===undefined||!Number.isInteger(n)||n<1||n>24)this.error('Use !&exp=1..24 for default agent expressions.');
              nodes.push({kind:'config',agentConfig:{expressions:n!},from,to:this.p});
            }else if(key==='int'){
              const sec=this.time();if(!(sec>=.5&&sec<=60))this.error('Use !&int=0.5..60 for default agent interval in seconds.');
              nodes.push({kind:'config',agentConfig:{interval:sec},from,to:this.p});
            }else{
              let promptText='';
              if(this.peek()==='['){const d=this.readAgentDirective();promptText=d.directive??'';}
              else{const raw=this.text.slice(this.p).match(/^[^\n#;]+/)?.[0]??'';this.p+=raw.length;promptText=raw.trim().replace(/^["']|["']$/g,'');}
              if(!promptText)this.error('Provide text after !&prompt=, e.g. !&prompt=[sparse metallic].');
              nodes.push({kind:'config',agentConfig:{prompt:promptText},from,to:this.p});
            }
            this.spaces();continue;
          }
          const target=this.text.slice(this.p).match(/^[a-z0-9_-]+(?::[a-z0-9_.-]+)?/i)?.[0];
          if(!target)this.error('Expected an agent behavior or provider after !&, e.g. !&dev or !&dpsk.');
          this.p+=target!.length;
          const [rawProv,rawModel]=target!.toLowerCase().split(':');
          if(rawProv==='dpsk'||rawProv==='deepseek'){
            const modelName=rawModel==='reasoner'||rawModel==='deepseek-reasoner'?'deepseek-reasoner':'deepseek-chat';
            nodes.push({kind:'config',agentConfig:{provider:'deepseek',model:`deepseek:${modelName}`},from,to:this.p});
          }else if(rawProv==='ollama'||rawProv==='local'){
            nodes.push({kind:'config',agentConfig:{provider:'ollama',...(rawModel?{model:`ollama:${rawModel}`}:{})},from,to:this.p});
          }else{
            this.error(`Unknown agent provider '${rawProv}'. Use !&dpsk or !&ollama.`);
          }
          this.spaces();continue;
        }
        const command=this.text.slice(this.p).match(/^[a-z]+/)?.[0];if(!command)this.error('Expected a message after !.');this.p+=command!.length;
        if(command==='room'||command==='r'){if(depth)this.error('Room dimensions belong at score level.');if(this.peek()!=='[')this.error('Use !room[width height depth] in metres.');this.p++;const room:number[]=[];while(this.peek()&&this.peek()!==']'){while(/[\s,]/.test(this.peek())&&this.peek())this.p++;if(this.peek()===']')break;room.push(this.number()!);if(room.length>3)this.error('Room needs width, height and depth.');}if(this.peek()!==']')this.error('Close the room with ].');this.p++;if(room.length!==3||room.some(v=>v<.1||v>1000))this.error('Room dimensions must be three values from 0.1 to 1000 metres.');nodes.push({kind:'room',room:room as import('./spatial').Room,from,to:this.p});}
        else if((command==='spk'||command==='speakers')&&this.peek()!=='['){if(depth)this.error('Speaker presets belong at score level.');const key=this.text.slice(this.p).match(/^(?:\d+(?:\.\d+){0,2}|[A-Z]{3})/)?.[0];if(!key)this.error('Use !spk8, !spkOCT or !spk[...].');this.p+=key.length;try{speakerPreset(key);}catch(e){this.error(String(e));}nodes.push({kind:'speakerPreset',key,from,to:this.p});}
        else if(command==='spk'||command==='speakers'){if(depth)this.error('Speaker layouts belong at score level.');if(this.peek()!=='[')this.error('Use !spk[[1 x y z] [2 x y z] ...].');this.p++;const speakers:Speaker[]=[];let compact=false;const skip=()=>{while(/[\s,]/.test(this.peek())&&this.peek())this.p++;};skip();if(this.peek()!=='['){compact=true;while(this.peek()&&this.peek()!==']'){const token=this.text.slice(this.p).match(/^\d{3}(?=[\s,\]])/);if(!token)this.error('Compact speakers use XYZ triplets, e.g. !spk[132 323 432].');this.p+=3;const [x,y,z]=[...token[0]].map(d=>Number(d)/4.5-1);speakers.push({id:speakers.length+1,x,y,z});if(speakers.length>32)this.error('At most 32 speakers.');skip();}}while(this.peek()==='['){this.p++;skip();const id=this.number()!;skip();const x=this.number()!;skip();const y=this.number()!;skip();const z=this.number()!;skip();if(this.peek()!==']')this.error('Each speaker is [id x y z].');this.p++;speakers.push({id,x,y,z});if(speakers.length>32)this.error('At most 32 speakers.');skip();}if(this.peek()!==']')this.error('Close !spk with ].');this.p++;try{validateSpeakers(speakers);}catch(e){this.error(String(e));}nodes.push({kind:'speakers',speakers,compact,from,to:this.p});}
        else if(command==='t'||command==='title'){if(depth)this.error('Piece titles belong at score level.');if(this.peek()!=='[')this.error('Use !t[Piece title].');this.p++;const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the piece title with ].');const text=this.text.slice(this.p,end).trim();if(!text||text.length>200)this.error('A piece title needs 1–200 characters.');this.p=end+1;nodes.push({kind:'title',text,from,to:this.p});}
        else if(['sc','sa','sx'].includes(command!))nodes.push({kind:'config',mode:command==='sc'?'continuous':command==='sa'?'articulated':'spatial',from,to:this.p});
        else if(command==='i'){if(depth)this.error('Input gain declarations belong at score level.');const channel=this.number(false)??1;if(!Number.isInteger(channel)||channel<1||channel>8)this.error('Input channels are 1–8.');if(this.peek()!=='=')this.error('Use !i1=(0.9) for input trim.');this.p++;const paren=this.peek()==='(';if(paren)this.p++;const gain=this.number()!;if(paren){if(this.peek()!==')')this.error('Close input trim with ).');this.p++;}if(gain<0||gain>1)this.error('Input trim is 0–1.');nodes.push({kind:'config',input:{channel,gain},from,to:this.p});}
        else if(command==='tts'){
          // !tts say: the macOS system voice through the dev server (fast); !tts kokoro: the browser model.
          while(this.peek()===' '||this.peek()==='=')this.p++;
          const word=this.text.slice(this.p).match(/^[a-z]+/i)?.[0];const engine={say:'say',system:'say',mac:'say',macos:'say',os:'say',kokoro:'kokoro',model:'kokoro',browser:'kokoro'}[word?.toLowerCase()??''];
          if(!engine)this.error(`Unknown speech engine '${word??''}'. Use !tts say (macOS system voices through the dev server) or !tts kokoro (the browser model).`);
          this.p+=word!.length;if(engine==='say')this.voiceDefaults={...this.voiceDefaults,tts:'say'};else{const rest={...this.voiceDefaults};delete rest.tts;this.voiceDefaults=rest;}
        }
        else if(command==='mood'){
          while(this.peek()===' '||this.peek()==='=')this.p++;
          const names=this.text.slice(this.p).match(/^[a-z]+(?:\/[a-z]+)?/i)?.[0];
          if(!names)this.error(`Use !mood calm or !mood whisper/sad (${Object.keys(PROSODY).join(', ')}); !mood off clears it.`);
          this.p+=names!.length;
          if(names==='off'){const rest={...this.voiceDefaults};delete rest.prosody;this.voiceDefaults=rest;}
          else{const tag=lyricVoiceTag('@/'+names);if(tag?.error)this.error(tag.error);this.voiceDefaults={...this.voiceDefaults,prosody:tag!.prosody};}
        }
        else if(command==='lang'||command==='voice'){
          while(this.peek()===' '||this.peek()==='=')this.p++;
          const name=this.text.slice(this.p).match(/^[a-z_-]+/i)?.[0];
          if(!name)this.error(command==='lang'?`Use !lang es (${Object.keys(DEFAULT_VOICE).join(', ')}).`:'Use !voice dora, !voice heart or a full Kokoro id such as em_alex.');
          this.p+=name!.length;
          if(command==='lang'){const lang=parseLang(name!);if(!lang)this.error(`Unknown language '${name}'. Use ${Object.keys(DEFAULT_VOICE).join(', ')}.`);this.voiceDefaults={...this.voiceDefaults,lang};}
          else{const voice=parseVoice(name!,this.voiceDefaults.lang);if(!voice)this.error(`Unknown voice '${name}'. Try heart, bella, michael, emma, george, dora, alex, siwis, sara, nicola.`);this.voiceDefaults={...this.voiceDefaults,voice};}
        }
        else if(command==='b'){const bpm=this.number()!;if(!(bpm>=1&&bpm<=999))this.error('Tempo !b must be 1–999 BPM.');this.tempo=bpm;this.tempoExplicit=true;nodes.push({kind:'config',bpm,from,to:this.p});}
        else if(command==='f'){if(depth)this.error('Schedule future at score level.');const every=this.time();if(!(every>0))this.error('Future interval must be positive.');if(this.peek()!==':')this.error('Use !f6:48 name 1 (interval:count, target, shift).');this.p++;const count=this.number()!;if(!Number.isInteger(count)||count<1||count>128)this.error('Future count must be 1–128.');while(/[ \t]/.test(this.peek()))this.p++;const name=this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];if(!name)this.error('Future needs a named expression.');this.p+=name!.length;while(/[ \t]/.test(this.peek()))this.p++;const shift=this.number()!;if(!Number.isInteger(shift))this.error('Future shift is an integer.');nodes.push({kind:'config',future:{name:name!,every,count,shift},from,to:this.p});}
        else if(command==='vplot'){
          if(depth)this.error('Signal plots belong at score level.');
          const names:string[]=[],argumentStart=this.p;while(/[ \t]/.test(this.peek())&&this.peek())this.p++;
          if(this.peek()==='['){this.p++;while(this.peek()&&this.peek()!==']'){
            while(/[\s,]/.test(this.peek())&&this.peek())this.p++;
            if(this.peek()===']')break;
            const name=this.text.slice(this.p).match(/^\$?[a-z_][A-Za-z_0-9]*/)?.[0];
            if(!name)this.error('Use !vplot[pressure slip $roll]: up to four named formulas or waveform inputs.');
            names.push(name!);this.p+=name!.length;
            if(names.length>4)this.error('A signal plot shows at most four traces.');
            if(this.peek()&&this.peek()!==']'&&!/[\s,]/.test(this.peek()))this.error('Separate signal plot names with spaces or commas.');
          }if(this.peek()!==']')this.error('Close !vplot with ].');this.p++;if(!names.length)this.error('Name a formula in !vplot[pressure], or use !vplot to inspect audio-source formulas.');}
          else this.p=argumentStart;
          nodes.push({kind:'config',plot:names,from,to:this.p});
        }
        else if(command==='mon'){if(depth)this.error('Monitor colour !mon belongs at score level.');nodes.push({kind:'config',monitor:true,from,to:this.p});}
        else if(command==='stretch'){
          if(depth)this.error('MIDI stretch algorithm belongs at score level.');
          while(/[ \t]/.test(this.peek()))this.p++;
          if(this.peek()==='=')this.p++;
          while(/[ \t]/.test(this.peek()))this.p++;
          const value=this.text.slice(this.p).match(/^(wsola|paul)/i)?.[0].toLowerCase() as 'wsola'|'paul'|undefined;
          if(!value)this.error('Use !stretch=wsola or !stretch=paul.');
          this.p+=value.length;
          nodes.push({kind:'config',stretch:value,from,to:this.p});
        }
        else if(command==='mlist'){if(depth)this.error('MIDI device messages belong at score level.');nodes.push({kind:'config',midiList:true,from,to:this.p});}
        else if(command==='mdev'){
          if(depth)this.error('MIDI device messages belong at score level.');
          while(/[ \t]/.test(this.peek()))this.p++;
          if(this.peek()==='='){this.p++;while(/[ \t]/.test(this.peek()))this.p++;}
          let device:string|number;
          if(this.peek()==='"'){
            this.p++;const end=this.text.indexOf('"',this.p);
            if(end<0)this.error('Close the MIDI device name with ".');
            const name=this.text.slice(this.p,end).trim();this.p=end+1;
            if(!name||name.length>64)this.error('A MIDI device name needs 1–64 characters.');
            device=name;
          }else{
            const index=this.number(false);
            if(index===undefined||!Number.isInteger(index)||index<0||index>16)this.error('Use !mdev4, !mdev=4 or !mdev="device name".');
            device=index!;
          }
          nodes.push({kind:'config',midiDevice:device,from,to:this.p});
        }
        else if(command==='api'){
          if(depth)this.error('API declarations !api belong at score level.');
          if(this.peek()==='='||this.peek()==='['){
            const close=this.peek()==='['?']':'';this.p++;
            const raw=close?this.text.slice(this.p,this.text.indexOf(']',this.p)<0?undefined:this.text.indexOf(']',this.p)):this.text.slice(this.p).match(/^[^\s#;)}\]]+/)?.[0];
            if(close){const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close !api[...] with ].');this.p=end+1;}
            else if(raw)this.p+=raw.length;
            const apiKey=(raw??'').trim().replace(/^["']|["']$/g,'');
            if(!apiKey)this.error('Provide an API key after !api=, e.g. !api=sk-...');
            nodes.push({kind:'config',agentConfig:{apiKey},from,to:this.p});
          }else this.error('Use !api=sk-... to set the BYOA API key.');
        }
        else if(command==='xcanvasmode'||command==='xthreemode'){if(depth)this.error('WORLD renderer messages belong at score level.');nodes.push({kind:'config',worldRenderer:command==='xcanvasmode'?'canvas':'three',from,to:this.p});}
        else if(['vsystems','vc','vp','vf','vl','vs','vt','vh','vg','st','stocky'].includes(command!)){if(depth>0)this.error('Visual messages belong at score level.');nodes.push({kind:'view',mode:command==='vsystems'?'systems':command==='vh'?'hydra':command==='vc'?'cube':command==='vp'?'parameters':command==='vf'?'phyllotaxis':command==='vl'?'lsystem':command==='vs'?'spatial':command==='vg'?'vocalTract':'stocky',from,to:this.p});}
        else this.error('Unknown message. Use !sc, !sa, !sx, !b, !f, !mon or !vc/!vp/!vl/!vh.');
      } else if(ch==='u'&&/[\[A-Z0-9]/.test(this.text[this.p+1]??'')){
        this.p++;const start=this.p;if(this.peek()==='['){const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the tuning list with ].');this.p=end+1;if(this.peek()===':'){this.p++;this.number();if(this.peek()!=='/')this.error('A period is a ratio n/d.');this.p++;this.number();}}
        else {const token=this.text.slice(this.p).match(/^(?:[A-Z]{3}\d*|\d+)/)?.[0];if(!token)this.error('Use u12, uJMA or u[...].');this.p+=token!.length;}
        let tuning:Tuning;try{tuning=parseTuning(this.text.slice(start,this.p));}catch(e){this.error(e instanceof Error?e.message:String(e));}nodes.push({kind:'config',tuning:tuning!,from,to:this.p});
      } else if(ch==='@'){
        this.p++;
        const aliasMatch = this.text.slice(this.p).match(/^([a-zA-Z0-9_-]+)[ \t]*=[ \t]*([^\s;)\n]+)/);
        if (aliasMatch && !(aliasMatch[1].length===3 && MAP_RE.test(aliasMatch[1]))) {
          this.p += aliasMatch[0].length;
          const target = aliasMatch[2].replace(/^["']|["']$/g, '');
          this.aliases.set('@' + aliasMatch[1], target);
          this.aliases.set(aliasMatch[1], target);
          this.spaces();
          continue;
        }
        const map=this.text.slice(this.p,this.p+3);if(!MAP_RE.test(map))this.error(MAP_ERROR);this.p+=3;
        let mapB:string|undefined,mapAt:number|undefined,mapWidth:number|undefined;
        if(this.peek()==='>'){
          this.p++;const second=this.text.slice(this.p,this.p+3);if(!MAP_RE.test(second))this.error(MAP_ERROR);this.p+=3;mapB=second;
          if(this.peek()===','){this.p++;const at=this.number();if(at===undefined||!(at>=0&&at<=1))this.error('The map turns at a fraction 0–1: @pov>mfj,0.4.');mapAt=at;
            if(this.peek()===','){this.p++;const width=this.number();if(width===undefined||!(width>=0&&width<=1))this.error('The map turn spans a fraction 0–1: @pov>mfj,0.4,0.15.');mapWidth=width;}}
        }
        let walk:string|undefined;if(this.peek()==='/'){this.p++;walk=this.text.slice(this.p).match(/^[a-z]+/)?.[0];if(!walk||!['dfs','bfs','nnb','born'].includes(walk))this.error('Use dfs, bfs, nnb or born traversal.');this.p+=walk.length;}
        let heredity:number|undefined,hereditySlots:string[]|undefined;
        if(this.peek()==='^'){const fromCaret=this.p;this.p++;const m=this.text.slice(this.p).match(/^\d*\.?\d+/);heredity=m?Number(m[0]):0.5;if(m)this.p+=m[0].length;if(!(heredity>=0&&heredity<=1))this.error('Heredity weight is 0–1: @pov^0.6.');
          if(this.peek()==='['){const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the heredity slots with ].');hereditySlots=hereditySlotList(this.text.slice(this.p+1,end));this.p=end+1;}}
        nodes.push({kind:'config',map,mapB,mapAt,mapWidth,heredity,...(hereditySlots?{hereditySlots}:{}),walk,from,to:this.p});
      } else if(ch==='o'&&/[\d.*a-gA-G]/.test(this.text[this.p+1]??'')&&!this.text.slice(this.p).startsWith('off')){
        this.p++;
        let root: Argument | undefined;
        if(this.parameterAhead()){root=this.parameterValue();}
        else {
          const noteMatch=this.text.slice(this.p).match(/^([a-gA-G][#b]?(?:-?\d+(?:\.\d+)?|\b))/);
          if(noteMatch){
            const hz=noteToHz(noteMatch[1]);
            if(hz!==null){this.p+=noteMatch[0].length;root=hz;}
          }
          if(root===undefined)root=this.number()!;
        }
        if(typeof root==='number'&&(root<20||root>12000))this.error('Root o is 20–12000 Hz.');nodes.push({kind:'config',root,from,to:this.p});
      } else if(ch==='{'){
        this.p++;const children=this.nodes('}',depth+1);if(this.peek()!=='}')this.error('Missing closing feedback brace.');this.p++;
        const resume=this.sendResume.get(from);if(resume!==undefined){this.sendResume.delete(from);this.p=resume;}
        const effects:(BusEffect&{setting?:Setting;spatialSetting?:SpatialSetting;modAst?:ModLinkAst;resonatorAst?:ResonatorAst})[]=[];let hasReturn=false,requiresReturn=false,delayBeforeReturn=false;
        let camLast='';
        const circuit:Ast&{kind:'feedback'}={kind:'feedback',nodes:children,delay:{value:.012},gain:{value:.85},filter:{value:6.6},volume:{value:2},cross:.35,from,to:this.p};
        const add=(kind:BusEffect['kind'],setting:Setting,roomSize?:number)=>{if(setting.sequence)this.error('Bus processors take scalar values or ramps.');effects.push({kind,value:typeof setting.value==='number'?setting.value:NaN,setting,roomSize});};
        while(this.p<this.text.length&&!/\s|#|[)}+]/.test(this.peek())){
          const op=this.peek();this.p++;
          // }fm1.b: a live controller owns a bus control around the middle of its range.
          if('vpfdr'.includes(op)&&MIDI_SOURCE.test(this.text.slice(this.p+(op==='f'&&/[hb]/.test(this.peek())&&/^m\d/.test(this.text.slice(this.p+1))?1:0)))){
            let filterType:'highpass'|'bandpass'|undefined;if(op==='f'&&this.peek()==='h'){this.p++;filterType='highpass';}else if(op==='f'&&this.peek()==='b'){this.p++;filterType='bandpass';}
            const centre=op==='p'?0:op==='d'?.3:4.5,setting:Setting={value:centre};
            if(op==='f'){circuit.filter=setting;circuit.filterExplicit=true;}else if(op==='d')circuit.delay=setting;else if(op==='v')circuit.volume=setting;
            effects.push({kind:({v:'volume',p:'pan',f:'filter',d:'delay',r:'reverb'} as const)[op as 'v'|'p'|'f'|'d'|'r'],value:centre,setting,...(filterType?{filterType}:{}),modAst:this.modLink(true)});
            camLast=op;continue;
          }
          // g d f v, with or without their own value, then @cam.… / @shot.…: the circuit follows the camera.
          if(op==='@'||('gdfv'.includes(op)&&this.peek()==='@')){
            const target=(op==='@'?camLast:op) as CamTarget,at=op==='@'?this.p-1:this.p;
            if(op==='@'&&!'gdfv'.includes(camLast))this.error('Write g, d, f or v before @cam on a circuit, e.g. g.9@cam.facing[.7>1.1].');
            const read=readCamMod(this.text,at,target);if(read){if('error' in read)this.error(read.error);(circuit.camMods??=[]).push(read.mod);this.p=at+read.length;if(target==='g')hasReturn=true;continue;}
          }
          camLast=op;
          if(op==='r'){
            const {reverb,roomSize,freeverb}=this.readReverb();
            add('reverb',reverb,roomSize);
            if(freeverb)effects.at(-1)!.freeverb=freeverb;
          }
          else if(op==='h')add('chop',this.value(1));
          else if(op==='p'){if(/^\[\s*(?:(?:xyz|x|o)(?:[\s,])|o\d|\d{3}(?:[><]|\]))/.test(this.text.slice(this.p)))effects.push({kind:'pan',value:0,spatialSetting:this.spatialValue()});else add('pan',this.value(0,undefined,[-1,1]));}
          else if(op==='d'&&this.peek()==='c'){this.p++;const setting=this.delayValue(.3),combDecay=this.combDecay();add('delay',setting);effects.at(-1)!.combDecay=combDecay;}
          else if(op==='d'){
            if(!hasReturn)delayBeforeReturn=true;
            circuit.delay=this.delayValue(.3);add('delay',circuit.delay);
            if(this.peek()===','){requiresReturn=true;this.p++;circuit.delayRight=this.delayValue(.029);}
          }
          else if(op==='X'){effects.push({kind:'spectral',value:0,spectral:this.spectralSpec()});}
          else if(op==='l')add('limit',this.value(.95,undefined,[.01,1]));
          else if(op==='c'){effects.push({kind:'conv',value:0,conv:this.convIR()});}
          else if(op==='g'){
            hasReturn=true;circuit.gain=this.value(.85,undefined,[0,1.5]);
            if(delayBeforeReturn)circuit.feedForward=true;
            if(this.peek()===','){this.p++;circuit.gainRight=this.value(.68,undefined,[0,1.5]);}
          }
          else if(op==='b'){requiresReturn=true;const left=this.value(220,undefined,[40,8000]);let right=left;if(this.peek()===','){this.p++;right=this.value(880,undefined,[40,8000]);}circuit.band=[left,right];}
          else if(op==='q'){requiresReturn=true;const left=this.value(.25,undefined,[.01,1]);let right=left;if(this.peek()===','){this.p++;right=this.value(.2,undefined,[.01,1]);}circuit.rq=[left,right];}
          else if(op==='k'){requiresReturn=true;circuit.drive=this.value(2.5,undefined,[0,10]);}
          else if(op==='f'){
            let ftype:'lowpass'|'highpass'|'bandpass'='lowpass';
            if(this.peek()==='h'){this.p++;ftype='highpass';}
            else if(this.peek()==='b'){this.p++;ftype='bandpass';}
            if(ftype==='lowpass'&&this.peek()==='['&&this.isVowelList()){
              effects.push({kind:'filter',value:0,vowels:this.vowelList()});circuit.filterExplicit=true;
            }else{
              const setting=this.value(6.6,undefined,[0,20000]);let filterQ:number|undefined;
              if(this.peek()===','){this.p++;const q=this.number()!;if(!(q>0&&q<=36))this.error('Filter Q must be greater than 0 and at most 36.');filterQ=q;}
              if(setting.sequence)setting.followGate=true;  // a sequenced bus cutoff steps across the bus gate
              circuit.filter=setting;circuit.filterExplicit=true;
              effects.push({kind:'filter',value:typeof setting.value==='number'?setting.value:NaN,setting,...(ftype!=='lowpass'?{filterType:ftype}:{}),...(filterQ?{filterQ}:{})});
            }
          }
          else if(op==='v'){const v=this.intensity();circuit.volume=v.setting;if(v.gate!==undefined)circuit.duration=v.gate;add('volume',v.setting);}
          else if(op==='j'){const res=this.resonator();effects.push({kind:'resonator',value:Math.max(res.ring,...res.modes.map(m=>m.ring??0)),resonatorAst:res});}
          else if(op==='x'){requiresReturn=true;circuit.crossSetting=this.value(.35,undefined,[0,1]);}else if(op==="'")circuit.duration=this.time();else this.error(`Unknown bus/circuit control '${op}'. Use v/p/f/h/d/r/j/c/l; g explicitly enables feedback.`);
          // }f5:m1.b,2 · }v6:s0.2i2: the : modulation of the processor just written.
          if('vpfdr'.includes(op)&&this.peek()===':'&&this.paramModAhead()){const last=effects.at(-1);if(!last||last.spatialSetting||last.vowels)this.error('This bus processor takes no : modulation.');this.p++;last.modAst=this.modLink(true);}
        }
        circuit.to=this.p;
        if(hasReturn&&effects.some(e=>e.kind==='limit'))this.error('l (limiter) works on buses; a feedback circuit with g does not take it yet.');
        if(hasReturn&&effects.some(e=>e.modAst))this.error('Live MIDI and : modulation work on buses; a feedback circuit with g does not take them yet.');
        if(circuit.camMods&&!hasReturn)this.error('Camera mappings on {…} need a feedback return g for now; on a plain sound write v@cam.…, f@cam.… or p@cam.….');
        if(requiresReturn&&!hasReturn)this.error('Feedback controls b/q/k/x and paired delays require an explicit return g.');
        if(hasReturn&&effects.some(e=>e.combDecay!==undefined))this.error('dc is a plain bus processor; put it outside the explicit feedback circuit.');
        if(hasReturn&&effects.some(e=>e.kind==='filter'&&(e.vowels||e.setting?.sequence||e.filterType||e.filterQ!==undefined)))this.error('A feedback filter takes a scalar 0–9; sequence, Hz and vowel filters apply to plain {…} buses.');
        if(hasReturn)for(let i=effects.length-1;i>=0;i--)if(['delay','filter','volume'].includes(effects[i].kind))effects.splice(i,1);
        if(effects.length>8)this.error('At most eight effects per output bus.');
        if(hasReturn&&!effects.length)nodes.push(circuit);
        else nodes.push({kind:'bus',nodes:hasReturn?[circuit]:children,effects,duration:!hasReturn?circuit.duration:undefined,from,to:this.p});
        // {…}v5.85+r9,…v3.15: a parallel send. The same body is read again (living signals are shared
        // instances, so the copy is identical) and gets the chain after +; A+B+C chains further.
        if(this.peek()==='+'){
          if(!/[a-zA-Z']/.test(this.text[this.p+1]??''))this.error('A send writes another processor chain after +: {…}v6+r9v3.');
          if(groupDelay)this.error('An onset prefix and a + send do not combine; wrap the sends in ( ).');
          this.sendResume.set(from,this.p+1);this.p=from;continue;
        }
      } else if(ch==='L'){
        nodes.push(this.lsystem());
      } else if(ch==='x'&&this.text[this.p+1]==='&'&&this.text[this.p+2]==='+'&&this.text[this.p+3]==='['){
        // x&+[text]: a performer's intervention for the x& director; read by the director, silent here.
        if(depth)this.error('x&+[] belongs at score level.');
        let level=0,end=this.p+3;for(;end<this.text.length;end++){if(this.text[end]==='[')level++;else if(this.text[end]===']'&&--level===0)break;}
        if(end>=this.text.length)this.error('Close the intervention with ].');this.p=end+1;
      } else if(ch==='x'&&this.text[this.p+1]==='&'&&this.text[this.p+2]==='['){
        // x&[prompt]: the recursive WORLD director (src/agents/director). The prompt is literal text.
        if(depth)this.error('x&[] directs the whole scene: write it at score level.');
        let level=0,end=this.p+2;for(;end<this.text.length;end++){if(this.text[end]==='[')level++;else if(this.text[end]===']'&&--level===0)break;}
        if(end>=this.text.length)this.error('Close the director prompt with ].');
        const prompt=this.text.slice(this.p+3,end).replace(/\s+/g,' ').trim();if(!prompt||prompt.length>2000)this.error('x&[prompt] needs 1–2000 characters.');
        this.p=end+1;nodes.push({kind:'director',prompt,from,to:this.p});
      } else if(ch==='v'&&this.text[this.p+1]==='['&&visualRanges(this.text).some(r=>r.from===this.p)){
        const range=visualRanges(this.text).find(r=>r.from===this.p)!;
        if(!range.closed)this.error('Close the visual material with ].');
        let source=this.text,quilt:QuiltProgram|undefined;
        const bodyFrom=this.p+2;
        let body=this.text.slice(bodyFrom,range.to-1);
        const qrs=quiltRanges(body);
        if(qrs.length>1)this.error('One q[] shader per visual material.');
        if(qrs.length){
          const qr=qrs[0];
          try{quilt=parseQuilt(qr.text,bodyFrom+qr.from+2);}catch(error){if(error instanceof QuiltError)throw new SyntaxIssue(error.from,error.to,error.message);throw error;}
          source=this.text.slice(0,bodyFrom+qr.from)+' '.repeat(qr.to-qr.from)+this.text.slice(bodyFrom+qr.to);
          body=body.slice(0,qr.from)+' '.repeat(qr.to-qr.from)+body.slice(qr.to);
        }
        let shader:import('./types').ShaderProgram|undefined;
        const shaderMatch=body.match(/(?:^|[\s;])shader\s*\[/);
        if(shaderMatch){
          const shaderStart=shaderMatch.index!+shaderMatch[0].indexOf('shader');
          const open=shaderMatch.index!+shaderMatch[0].lastIndexOf('[');
          let depth=0,end=-1;
          for(let i=open;i<body.length;i++){if(body[i]==='[')depth++;else if(body[i]===']'&&--depth===0){end=i;break;}}
          if(end<0)this.error('Close the shader material with ].');
          const code=body.slice(open+1,end);
          if(!code.trim())this.error('shader[] needs GLSL code with void mainImage(out vec4 o, in vec2 p).');
          shader={source:code,from:bodyFrom+open+1,to:bodyFrom+end};
          source=this.text.slice(0,bodyFrom+shaderStart)+' '.repeat(end-shaderStart+1)+this.text.slice(bodyFrom+end+1);
          body=body.slice(0,shaderStart)+' '.repeat(end-shaderStart+1)+body.slice(end+1);
        }
        if(shader&&body.trim())this.error('A shader[] is the whole visual material; write fields in another v[].');
        try{const parsed=body.trim()?parseVisual(source,this.p,range.to):{events:[],duration:0};this.p=range.to;nodes.push({kind:'visual',...parsed,...(quilt?{quilt}:{}),...(shader?{shader}:{}),from,to:this.p});}
        catch(error){if(error instanceof VisualError)throw new SyntaxIssue(error.from,error.to,error.message);throw error;}
      } else if(ch==='x'&&this.text[this.p+1]==='['){
        if(depth)this.error('x[] world material belongs at score level.');
        try{const parsed=parseWorld(this.text,this.p);this.p=parsed.to;nodes.push({kind:'world',world:parsed.world,from,to:this.p});}
        catch(error){if(error instanceof WorldError)throw new SyntaxIssue(error.from,error.to,error.message);throw error;}
      } else if(ch==='h'&&(this.text[this.p+1]==='['||(this.text[this.p+1]==='&'&&this.text[this.p+2]==='['))){
        if(depth)this.error('h[] Hydra material belongs at score level; place it after a ; section to cue it in time.');
        const range=hydraRanges(this.text.slice(this.p))[0];if(!range||range.from!==0||this.text[this.p+range.to-1]!==']')this.error('Close the Hydra material with ].');
        let program:HydraProgram;try{program=parseHydra(range.text,this.p+range.bodyFrom);}catch(error){if(error instanceof HydraError)throw new SyntaxIssue(error.from,error.to,error.message);throw error;}
        const bodyFrom=this.p+range.bodyFrom,bodyTo=this.p+range.to-1;
        this.p+=range.to;
        let agent=!!range.agent,directive=range.directive;
        if(this.peek()==='&'){agent=true;this.p++;directive=this.readAgentDirective().directive??directive;}
        const mutation:MutationRegion|undefined=agent?{from:bodyFrom,to:bodyTo,algorithm:'h',agent:true,target:'hydra',...(directive?{directive}:{}),locus:{from,to:this.p}}:undefined;
        let duration:number|undefined,memory:'carry'|'reset'|undefined,transition:number|undefined;
        if(this.peek()==="'"){this.p++;duration=this.time();if(!Number.isFinite(duration)||duration<.001||duration>MAX_TIME_SECONDS)this.error('A Hydra scene needs 0.001–86400 seconds.');}
        if(duration!==undefined&&this.peek()==='m'){
          this.p++;const mode=this.number(true);if(mode!==0&&mode!==1)this.error('Scene memory is m0 (reset), m1 (carry), or m0>1\'seconds (crossfade).');
          memory=mode===0?'reset':'carry';
          if(this.peek()==='>'){this.p++;if(mode!==0||this.number(true)!==1||this.peek()!=="'")this.error('A scene crossfade is m0>1\'seconds.');this.p++;transition=this.time();if(transition<.001||transition>duration)this.error('A crossfade must be positive and fit inside its scene.');}
        }
        nodes.push({kind:'hydra',program:program!,...(duration!==undefined?{duration}:{}),...(memory?{memory}:{}),...(transition!==undefined?{transition}:{}),...(mutation?{mutation}:{}),from,to:this.p});
      } else if(ch==='q'&&this.text[this.p+1]==='['&&(()=>{const rope=quiltRanges(this.text.slice(this.p))[0];return !!rope&&rope.from===0&&looksLikeQuilt(rope.text);})()){
        this.error('q[] is the oscillator here. Write the score shader inside v[], e.g. v[q[band(u-$t*.0625,.02)]].');
      } else if (ch === '(') {
        const groupBodyFrom=++this.p; const children = this.nodes(')', depth + 1);
        if (this.peek() !== ')') this.error('Missing closing parenthesis.');
        const bodyTo=this.p;this.p++;
        while(this.peek()==='!'){this.p++;invertAst(children);}
        const isRepeatRandom=this.peek()==='?'&&(this.text[this.p+1]!=='['||/^\?\[\s*[-+]?\d/.test(this.text.slice(this.p)))&&!/^\?(?:\d+(?:\.\d*)?|\.\d+)\[/.test(this.text.slice(this.p));
        const repeatRandom=isRepeatRandom?this.randomSpec([1,9],[1,128]):undefined;
        const repeatValues=repeatRandom&&('choices'in repeatRandom?repeatRandom.choices:repeatRandom.range);if(repeatValues?.some(v=>!Number.isInteger(v)))this.error('Random repeat counts must be integers from 1 to 128.');
        const count = repeatRandom?undefined:this.number(false);
        if (count !== undefined && (!Number.isInteger(count) || count < 1 || count > 128)) this.error('Repeat count must be an integer from 1 to 128.');
        let period:number|undefined;
        if(this.peek()==="'"){
          this.p++;
          const chordTempo=!this.tempoExplicit&&this.hasChordSound(children)?60:this.tempo;
          const previousTempo=this.tempo;this.tempo=chordTempo;
          try{period=this.time();}finally{this.tempo=previousTempo;}
          if(depth!==0||count!==undefined||repeatRandom)this.error('A recurring period belongs on one uncounted root loop.');
          if(!(period!>=.025&&period!<=86400))this.error('Loop period must be 0.025–86400 seconds.');
        }
        let measured:number[]|undefined;
        if(count===undefined&&!repeatRandom&&period===undefined&&(this.peek()==='n'||this.peek()==='b')){
          const line=this.lineOf(this.p);const values:number[]=[];
          while(this.peek()==='n'||this.peek()==='b'){
            const unit=this.peek();
            if(unit==='n'){const raw=this.text.slice(this.p).match(/^n(\d+)/);if(!raw||Number(raw[1])<4)break;}
            values.push(this.time());
            const save=this.p;this.spaces();
            const next=this.peek();
            const nextUnit=next==='b'||(next==='n'&&(()=>{const raw=this.text.slice(this.p).match(/^n(\d+)/);return !!raw&&Number(raw[1])>=4;})());
            if(this.lineOf(this.p)!==line||!nextUnit){this.p=save;break;}
          }
          if(values.length)measured=values;
        }
        let mutation:MutationRegion|undefined;const agent=this.peek()==='&';
        if(agent){
          this.p++;
          if(/[GASHRKL]/.test(this.peek())&&this.peek()){
            const algorithm=this.peek() as MutationAlgorithm;this.p++;
            const dir=this.readAgentDirective();
            mutation={from:groupBodyFrom,to:bodyTo,algorithm,agent:true,...(dir.directive?{directive:dir.directive}:{}),...(dir.maxExpressions?{maxExpressions:dir.maxExpressions}:{}),...(dir.interval?{interval:dir.interval}:{})};
          }else{
            const dir=this.readAgentDirective(true);
            const mode=this.pendingAgentMode&&this.lineOf(from)===this.pendingAgentMode.line?this.pendingAgentMode.mode:undefined;
            mutation={from:groupBodyFrom,to:bodyTo,algorithm:'&',agent:true,target:'free',...(dir.directive?{directive:dir.directive}:{}),...(dir.maxExpressions?{maxExpressions:dir.maxExpressions}:{}),...(dir.interval?{interval:dir.interval}:{}),...(dir.level?{weightLevel:dir.level,weight:dir.level/9}:{}),...(mode?{mode}:{})};
          }
        }else if(/[GASHRKL]/.test(this.peek())&&this.peek()){
          const algorithm=this.peek() as MutationAlgorithm;this.p++;
          mutation={from:groupBodyFrom,to:bodyTo,algorithm,agent:false};
        }
        const groupConds:ConditionalSpec[]=[];
        while(this.isConditionalHead()){const cf=this.p;this.p++;groupConds.push(this.readConditionalSpec(cf));}
        const group:Ast={kind:'loop',from,to:this.p,nodes:children,count:count??0,repeatRandom,period,...(measured?{measured}:{}),mutation,...(groupConds.length?{conditionals:groupConds}:{})};
        const effects:(BusEffect&{setting?:Setting;spatialSetting?:SpatialSetting})[]=[];let lifetime:number|undefined;
        while(this.peek()&&'vrhdc'.includes(this.peek())){
          const op=this.peek();this.p++;let setting:Setting;let roomSize:number|undefined,freeverb:FreeverbSpec|undefined;
          if(op==='c'){effects.push({kind:'conv',value:0,conv:this.convIR()});continue;}
          if(op==='v'){const volume=this.intensity();setting=volume.setting;if(volume.gate!==undefined)lifetime=volume.gate;}
          else if(op==='r'){
            ({reverb:setting,roomSize,freeverb}=this.readReverb());
          }
          else setting=op==='d'?this.delayValue():this.value(1);
          if(setting.sequence)this.error('Group processors take scalar values or ramps; put parameter lists inside the group.');
          effects.push({kind:op==='v'?'volume':op==='r'?'reverb':op==='h'?'chop':'delay',value:typeof setting.value==='number'?setting.value:NaN,setting,roomSize,...(freeverb?{freeverb}:{})});
          if(effects.length>8)this.error('At most eight processors after a group.');
        }
        if(this.peek()&&/[a-z:]/.test(this.peek()))this.error('After a group use v/r/h/d. Sound atoms and FM colon are not group processors.');
        nodes.push(effects.length?{kind:'bus',nodes:[group],effects,duration:lifetime,from,to:this.p}:group);
      } else if ((ch==='M'&&/^M\??[\d.?([*]/.test(this.text.slice(this.p)))||(ch==='W'&&/^W[\d<!\-?]*\(/.test(this.text.slice(this.p)))) {
        nodes.push(this.sound(depth));
      } else if (ch==='T'&&/^T\[/.test(this.text.slice(this.p))) {
        const node=this.tableCarrier(depth);
        if(tableOffset!==undefined)node.offset=tableOffset;
        nodes.push(node);
      } else if (/[A-Z]/.test(ch)) {
        if(ch==='F'){
          // F · gradual phase. Inspired by ixi lang's timed score operations: a named phrase's
          // cells slide in time instead of jumping by whole rotations. Positive delays (right shift).
          if(depth)this.error('F belongs at score level: F reichp 0>8\'600.');
          const fromF=this.p;this.p++;
          while(/[ \t]/.test(this.peek()))this.p++;
          const target=this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];
          if(!target)this.error('F needs a named phrase, e.g. F reichp 0>8\'600.');
          this.p+=target.length;
          while(/[ \t]/.test(this.peek()))this.p++;
          if(!this.peek())this.error('F needs a phase path, e.g. F reichp 0>8\'600.');
          const reading=this.value(0,undefined,[-1000000,1000000]);
          if(reading.sequence||reading.random||reading.control||reading.func)this.error('F takes a numeric phase path, e.g. F reichp 0>8\'600.');
          const numeric=(value:unknown):number=>{if(typeof value!=='number'||!Number.isFinite(value))this.error('F phase values must be finite numbers.');return value as number;};
          if(reading.contour&&reading.followGate)this.error("F needs explicit phase times or a final total duration, e.g. F reichp 0>4>8'600.");
          let ramp:Ramp;
          if(reading.points)ramp={start:reading.points[0].value,end:reading.points.at(-1)!.value,duration:reading.points.at(-1)!.time,points:reading.points,...(reading.exponential?{exponential:true}:{})};
          else if(reading.contour){
            try{ramp=parameterContour(reading.contour.values.map(numeric),reading.contour.times,reading.contour.reverse,reading.exponential);}
            catch(error){this.error(error instanceof Error?error.message:String(error));}
            ramp=ramp!;
          }
          else if(reading.end!==undefined){
            if(reading.followGate)this.error("F needs an explicit phase duration, e.g. F reichp 0>8'600.");
            ramp={start:numeric(reading.value),end:numeric(reading.end),duration:reading.duration??0,...(reading.exponential?{exponential:true}:{})};
          }
          else ramp={start:numeric(reading.value),end:numeric(reading.value),duration:0};
          nodes.push({kind:'config',phase:{name:target,ramp},from:fromF,to:this.p});
          this.spaces();continue;
        }
        if (!'GASHRKBNUD'.includes(ch)) this.error(`Operator ${ch} is not implemented in this prototype. Open the language guide for supported syntax.`);
        this.p++;
        if(ch==='B'){
          // Compact 1–5 digits: B<quantity><separation><alignment><cohesion>[<speed>]. Missing digits take defaults
          // (B1 = 10 agents with default steering, speed 0 = static; B95345 = dynamic trajectory with speed 5).
          const packed=this.text.slice(this.p).match(/^\d{1,5}(?![\d.])/)?.[0];
          if(packed){this.p+=packed.length;const d=packed.split('').map(Number);
            const speed=d[4]!==undefined?d[4]/9:0;
            const boids={sep:d[1]!==undefined?d[1]/9:.5,ali:d[2]!==undefined?d[2]/9:.5,coh:d[3]!==undefined?d[3]/9:.5,perception:.5,vmax:speed>0?speed:.5,speed};
            nodes.push({kind:'control',operator:'B',from,to:this.p,boids},{kind:'control',operator:'N',value:Math.max(10,d[0]*10),from,to:this.p});
            this.spaces();continue;}
          if(this.peek()==='('){this.p++;
            // B(count, sep, ali, coh [, perception [, maxSpeed]] [, <tag><0-9> ...]) — full Reynolds set as named tags.
            const pos:number[]=[];const named:Record<string,number>={};const tagRe=/^(sw|aw|cw|sr|ar|cr|pr|fv|vx|vn|fx|dg|tw|ow|ww|sp)(\d(?:\.\d+)?)/;
            for(;;){while(this.peek()===' '||this.peek()==='\t')this.p++;const m=this.text.slice(this.p).match(tagRe);
              if(m){named[m[1]]=Number(m[2]);this.p+=m[0].length;}else{const num=this.number(false);if(num===undefined)break;pos.push(num);}
              while(this.peek()===' '||this.peek()==='\t')this.p++;if(this.peek()===',')this.p++;else break;}
            if(this.peek()!==')')this.error('Close boids arguments with ).');this.p++;
            if(!pos.length)this.error('Boids long form needs a count: B(32, …). Steering/kinematics are 2-letter tags, e.g. B(48, sw5, aw4, cw5, vx6, dg2).');
            const [cnt,s,a,c,per,vm]=pos;
            if(!Number.isInteger(cnt)||cnt<1||cnt>128)this.error('Boids count is 1–128 agents.');
            for(const [label,v] of [['separation',s],['alignment',a],['cohesion',c],['perception',per],['maxSpeed',vm]] as const)if(v!==undefined&&(v<0||v>9))this.error(`Boids ${label} is 0–9.`);
            for(const [k,v] of Object.entries(named))if(v<0||v>9)this.error(`Boids ${k} is 0–9.`);
            const boids:{sep:number;ali:number;coh:number;perception:number;vmax:number;speed?:number;sepR?:number;aliR?:number;cohR?:number;fov?:number;vmin?:number;force?:number;drag?:number;target?:number;obstacle?:number;wander?:number}={sep:(named.sw??s??4.5)/9,ali:(named.aw??a??4.5)/9,coh:(named.cw??c??4.5)/9,perception:(named.pr??per??4.5)/9,vmax:(named.vx??vm??4.5)/9};
            if(named.sr!==undefined)boids.sepR=named.sr/9;if(named.ar!==undefined)boids.aliR=named.ar/9;if(named.cr!==undefined)boids.cohR=named.cr/9;
            if(named.fv!==undefined)boids.fov=named.fv/9;if(named.vn!==undefined)boids.vmin=named.vn/9;if(named.fx!==undefined)boids.force=named.fx/9;
            if(named.dg!==undefined)boids.drag=named.dg/9;if(named.tw!==undefined)boids.target=named.tw/9;if(named.ow!==undefined)boids.obstacle=named.ow/9;if(named.ww!==undefined)boids.wander=named.ww/9;
            if(named.sp!==undefined)boids.speed=named.sp/9;
            nodes.push({kind:'control',operator:'B',from,to:this.p,boids},{kind:'control',operator:'N',value:cnt,from,to:this.p});
            this.spaces();continue;}
          nodes.push({kind:'control',operator:'B',from,to:this.p,boids:{sep:.5,ali:.5,coh:.5,perception:.5,vmax:.5,speed:0}});this.spaces();continue;
        }
        if('GASHRK'.includes(ch)){
              const packed=this.text.slice(this.p).match(/^\d{3}(?![\d.])/)?.[0];
          if(packed){this.p+=3;const c=compactGrowth(packed);nodes.push({kind:'control',operator:ch,from,to:this.p},{kind:'control',operator:'N',value:c.count,from,to:this.p},{kind:'control',operator:'U',value:c.mutation,from,to:this.p},{kind:'control',operator:'D',value:c.spread,from,to:this.p});this.pushHeredity(nodes);this.spaces();continue;}
          if(this.peek()==='('){this.p++;const values=[this.number()!];for(let i=0;i<2;i++){if(this.peek()!==',')this.error('Use A(30,0.8,3).');this.p++;values.push(this.number()!);}if(this.peek()!==')')this.error('Close growth arguments with ).');this.p++;nodes.push({kind:'control',operator:ch,from,to:this.p},...['N','U','D'].map((operator,i)=>({kind:'control' as const,operator,value:values[i],from,to:this.p})));this.pushHeredity(nodes);this.spaces();continue;}
        }
        const value = this.number(false);
        if ('GASHRK'.includes(ch) && value !== undefined) this.error('Use G N32 U0.08 D1, G(32,0.08,1) or G583.');
        nodes.push({ kind: 'control', from, to: this.p, operator: ch, value });
      } else if(ch==='$'&&/^\$[a-z_][A-Za-z_0-9]*[ \t]*=\[=/.test(this.text.slice(this.p))){
        // $drive=[=…]: one living audio-rate instance shared by every reader of $drive.
        this.p++;
        const name=this.text.slice(this.p).match(/^[a-z_][A-Za-z_0-9]*/)?.[0];
        if(!name)this.error('A living signal needs a name: $drive=[=…].');
        this.p+=name.length;
        if(this.controlNames.has(name)||this.livingNames.has(name)||this.definitionParams.has(name)||this.scalars.has(name)||this.genNames.has(name))this.error(`'${name}' is already defined; living signals need a free name.`);
        const assignment=this.text.slice(this.p).match(/^[ \t]*=/);
        if(!assignment)this.error('A living signal is $name=[=expression].');
        this.p+=assignment[0].length;this.spaces();
        if(!/^\[=/.test(this.text.slice(this.p)))this.error('A living signal is $name=[=expression].');
        const control=this.controlBracket(true);
        this.livingNames.add(name);
        nodes.push({kind:'definition',from,to:this.p,name,nodes:[],parameters:0,control,living:true});
        this.spaces();continue;
      } else {
        const delayed=this.text.slice(this.p).match(/^(\d+(?:\.\d*)?|\.\d+)(?=[a-z_][A-Za-z_]+)/);const offset=delayed?Number(delayed[0]):undefined;if(delayed)this.p+=delayed[0].length;
        let name = this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];
        if(!name&&/^[staqn][ \t]*=/.test(this.text.slice(this.p)))name=this.text[this.p];
        // A trailing underscore after a name is the score marker (gt_ = gt plus _),
        // not part of the identifier; no instrument name ends with _.
        if(name&&name.endsWith('_')&&name.replace(/_+$/,'').length>=2)name=name.replace(/_+$/,'');
        if (name&&!/^[staqnik]_$/.test(name)&&!this.scalarAfterTonalAtom(name)&&!/^[staqn][^\s=]*\[\s*c(?=[\s,\]])/.test(this.text.slice(this.p))&&!/^l_(?:\[|&)/.test(this.text.slice(this.p))&&!/^i[vpfhrde][\d.?&]/.test(this.text.slice(this.p))) {
          this.p += name.length;
          const assignment=this.text.slice(this.p).match(/^[ \t]*=/);
          const exactHead=instrumentHead(name);
          const samplePrefix=!exactHead&&!assignment&&!this.userNameDefined(name)?instrumentHeadPrefix(name):undefined;
          const sampleHead=exactHead??samplePrefix?.head;
          const variant=!assignment?this.variants.get(name):undefined;
          if(variant){
            const sound=variant.sample
              ?this.sampleInstrumentSound(instrumentHead(variant.sample)!,depth,from,offset)
              :this.sound(depth,undefined,variant.wave as Wave);
            if(sound.kind==='sound')this.paintInstrument(sound,variant.suffix);
            else if(sound.kind==='shift')for(const child of sound.nodes)if(child.kind==='sound')this.paintInstrument(child,variant.suffix);
            nodes.push(sound);
          } else if (sampleHead && !assignment) {
            if(samplePrefix)this.p-=name.length-samplePrefix.length;
            nodes.push(this.sampleInstrumentSound(sampleHead,depth,from,offset));
          } else {
          if (assignment) {
            if(offset!==undefined)this.error('An onset prefix belongs on a call, not a definition.');
            this.p+=assignment[0].length;this.spaces();
            if(this.takeInstrumentVariant(name)){
              nodes.push({kind:'definition',from,to:this.p,name,nodes:[],parameters:0});
              this.definitionParams.set(name,{parameters:0,defaults:[]});
              this.spaces();continue;
            }
            // A named Form: `child = base[f6 r2]` inherits base and overrides only those slots.
            const form=this.text.slice(this.p).match(/^([a-z_][A-Za-z_]+)[ \t]*\[/);
            if(form&&!instrumentHead(form[1])){
              const baseName=form[1],open=this.p+form[0].length-1,close=this.text.indexOf(']',open+1);
              if(close<0)this.error('Close the form overrides with ].');
              const body=this.text.slice(open+1,close);
              if(/[[\]]/.test(body))this.error('Form overrides are slots, not lists: child = base[f6 r2].');
              const compact=body.replace(/\s+/g,'');
              let suffix:CallSuffix|undefined;
              if(compact){
                const reader=new Reader(compact);
                try{suffix=reader.callSuffix();}catch(error){if(error instanceof SyntaxIssue)throw new SyntaxIssue(open+1+error.from,open+1+error.to,error.message);throw error;}
                if(!suffix||reader.p!==compact.length)this.error('Form overrides use modifiers: child = base[f6 r2 d0.2].');
              }
              this.p=close+1;
              const baseInfo=this.definitionParams.get(baseName);
              nodes.push({kind:'definition',from,to:this.p,name,nodes:[{kind:'call',name:baseName,args:[],forwardArgs:true,...(suffix?{suffix}:{}),from:open,to:this.p}],parameters:baseInfo?.parameters??0,defaults:baseInfo?.defaults});
              this.definitionParams.set(name,{parameters:baseInfo?.parameters??0,defaults:baseInfo?.defaults??[]});
              this.spaces();continue;
            }
            if(/^\[=/.test(this.text.slice(this.p))){
              if(this.livingNames.has(name))this.error(`'${name}' is a living signal ($${name}); choose another name for a recipe.`);
              const control=this.controlBracket(true);this.controlNames.add(name);nodes.push({kind:'definition',from,to:this.p,name,nodes:[],parameters:0,control});this.spaces();continue;
            }
            const scalar=this.scalarDefinition();
            if(scalar){this.scalars.set(name,scalar);nodes.push({kind:'definition',from,to:this.p,name,nodes:[],parameters:0,scalar});this.spaces();continue;}
            const before = this.parameter; this.parameter = 0; this.paramDefaults = [];
            let children: Ast[];let collection:Sequence|undefined;
            if(this.peek()==='['){const gclose=this.text.indexOf(']',this.p);if(gclose>this.p&&/^\[[^\]]*\d\s*:\s*-?[\d.]/.test(this.text.slice(this.p,gclose+1))){if(offset!==undefined)this.error('An onset prefix belongs on a call, not a definition.');this.p++;const pts:{t:number;v:number}[]=[];while(this.peek()&&this.peek()!==']'){while(/[\s,]/.test(this.peek())&&this.peek())this.p++;if(this.peek()===']')break;const t=this.number()!;while(/\s/.test(this.peek()))this.p++;if(this.peek()!==':')this.error('A function point is time:value, e.g. amp=[0:0 5:1 511:0].');this.p++;while(/\s/.test(this.peek()))this.p++;const v=this.number()!;pts.push({t,v});if(pts.length>64)this.error('A function has at most 64 points.');}if(this.peek()!==']')this.error('Close the function with ].');this.p++;if(pts.length<2)this.error('A function needs at least two time:value points.');if(pts.some((q,i)=>i&&q.t<pts[i-1].t))this.error('Function times must be non-decreasing.');if(pts.at(-1)!.t<=pts[0].t)this.error('A function must span a positive time range.');this.genNames.add(name);nodes.push({kind:'definition',from,to:this.p,name,nodes:[],parameters:0,points:pts});this.spaces();continue;}if(/^\[\s*pc(?=[\s\]])/.test(this.text.slice(this.p))){if(offset!==undefined)this.error('An onset prefix belongs on a call, not a definition.');const close=this.text.indexOf(']',this.p);if(close<0)this.error('Close the row with ].');const body=this.text.slice(this.p+1,close).replace(/^\s*pc/,'');let row:number[]=[];try{row=parseRowBody(body,this.rows);}catch(error){this.error(error instanceof Error?error.message:String(error));}this.rows.set(name,row);this.p=close+1;nodes.push({kind:'definition',from,to:this.p,name,nodes:[],parameters:0,row});this.spaces();continue;}if(/^\[\s*n0(?:[\s,\]])/.test(this.text.slice(this.p)))this.error('Pitch positions start at 1; collection n0 is not supported.');collection=this.sequence(0,false,false,false,true);if(collection.cells.some(c=>c.children||c.rest||c.random||c.parameter!==undefined||c.chord||c.chordRef||c.chordExpression))this.error('A chord collection is a flat list of literal pitches, [n 1 3 5] or [220 275 330].');if(collection.cells.some(c=>c.degree)!==collection.cells.every(c=>c.degree))this.error('Use one n at the start of the collection.');children=[];}
            else
            if(this.peek()==='Y')children=[this.hybrid(depth+1)];
            else if (this.peek() === '(') { this.p++; children = this.nodes(')', depth + 1); if (this.peek() !== ')') this.error('Missing definition parenthesis.'); this.p++; }
            else if (this.peek() === '"') {
              const urls: string[] = [];
              while (this.peek() === '"') {
                this.p++; const end = this.text.indexOf('"', this.p); if (end < 0) this.error('Close the string quote with ".');
                urls.push(this.text.slice(this.p, end)); this.p = end + 1;
                while (/[ \t]/.test(this.peek())) this.p++;
                if (this.peek() === ',') { this.p++; while (/[ \t]/.test(this.peek())) this.p++; }
              }
              this.aliases.set(name, urls[0]);
              this.sampleDefs.set(name, urls);
              this.spaces();
              continue;
            } else {
              const repoMatch = this.text.slice(this.p).match(/^([a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+)(?=[\s;\n)]|$)/)?.[0];
              if (repoMatch) {
                this.p += repoMatch.length;
                this.aliases.set(name, repoMatch);
                this.sampleDefs.set(name, [repoMatch]);
                this.spaces();
                continue;
              }
              let headMatch=this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];
              if(headMatch&&headMatch.endsWith('_')&&headMatch.replace(/_+$/,'').length>=2)headMatch=headMatch.replace(/_+$/,'');
              const exactHead=headMatch?instrumentHead(headMatch):undefined;
              const headPrefix=!exactHead&&headMatch?instrumentHeadPrefix(headMatch):undefined;
              const head=exactHead??headPrefix?.head;
              if(head&&headMatch){
                const childFrom=this.p;
                this.p+=exactHead?headMatch.length:headPrefix!.length;
                children=[this.sampleInstrumentSound(head,depth,childFrom,0)];
              }else{
                children = [this.sound(depth)];
              }
            }
            const parameters = this.parameter; const defaults = this.paramDefaults; this.parameter = before;
            nodes.push({ kind: 'definition', from, to: this.p, name, nodes: children, parameters, defaults, collection });
            this.definitionParams.set(name,{parameters,defaults:[...defaults]});
          } else {
            // toneh1[air] is the call tone plus a glued chopper. The name is the longest
            // defined prefix; h stays a suffix, the same way s220h1 stays a modifier.
            if(!this.definitionParams.has(name)){
              let best='';
              for(const known of this.definitionParams.keys()){
                if(!name.startsWith(known)||known.length<=best.length||name[known.length]!=='h')continue;
                const after=this.text[this.p-name.length+known.length+1]??'';
                if(/[\d\[]/.test(after)||!/[A-Za-z_]/.test(after))best=known;
              }
              if(best){this.p-=name.length-best.length;name=best;}
            }
            const callMark=this.peek()==='_';
            if(callMark)this.p++;
            const args: (number|undefined)[] = [];
            if(this.peek()===',')args.push(undefined);
            else { const first = this.number(false); if (first !== undefined) args.push(first); }
            while (this.peek() === ',') { this.p++; args.push(this.number(false)); }
            // A named instrument also takes a pitch list: vn_[n c d e]'n8 is one
            // call per note, spaced by the written gate.
            const list=this.peek()==='['?this.sequence():undefined;
            const suffix=this.callSuffix();
            if(list){
              const gate=suffix?.duration??1;
              const leaves=sequenceLeaves(list,1).filter(leaf=>!leaf.rest&&leaf.value!==undefined&&!leaf.random&&!leaf.chord&&!leaf.sample&&!leaf.degree);
              if(!leaves.length)this.error('A call list takes notes or hertz, e.g. vn[n c d e].');
              for(const leaf of leaves){
                nodes.push({ kind:'call', name, args:[leaf.value, ...args.slice(1)], offset:(offset??0)+leaf.at*gate, from, to:this.p,
                  suffix:{...(suffix??{}), duration:gate}, ...(callMark?{scoreMark:true}:{}) });
              }
            } else nodes.push({ kind: 'call', name, args, offset,from, to: this.p,...(suffix?{suffix}:{}),...(callMark?{scoreMark:true}:{}) });
          }
        }
        } else {if(delayed)this.p=from;nodes.push(this.sound(depth));}
      }
      if(this.peek()==='~'){this.p++;let chance=1,chanceControl:ControlExpr|undefined;if(this.peek()==='?'){this.p++;if(this.peek()==='[')chanceControl=this.controlBracket();else{const digit=this.text.slice(this.p).match(/^\d/)?.[0];chance=digit===undefined?.5:Number(digit)/10;if(digit)this.p++;}}const child=nodes.pop()!;nodes.push({kind:'rest',nodes:[child],chance,chanceControl,from:child.from,to:this.p});}
      if(this.isConditionalHead()&&nodes.length&&nodes.at(-1)!.kind!=='control'&&nodes.at(-1)!.kind!=='definition'&&nodes.at(-1)!.kind!=='config'){
        const conds:ConditionalSpec[]=[];
        while(this.isConditionalHead()){const cf=this.p;this.p++;conds.push(this.readConditionalSpec(cf));}
        const child=nodes.pop()!;
        nodes.push({kind:'cond',nodes:[child],conditionals:conds,from:child.from,to:this.p});
      }
      if(groupDelay){const child=nodes.pop()!;nodes.push({kind:'shift',nodes:[child],offset:Number(groupDelay[0]),from,to:this.p});}
      if (nodes.length > 2048) this.error('Score exceeds the 2048-statement budget.');
      if (this.p === from) this.error('Unexpected input.');
      if (soli) {
        for (let i = beforeLen; i < nodes.length; i++) {
          nodes[i].soli = true;
        }
      }
      if (nodes.at(-1)?.kind==='control'&&/[A-Z0-9a-z?]/.test(this.peek())&&this.peek()){this.spaces();continue;}
      if (this.p < this.text.length && !(hybridBranch&&this.peek()==='|') && !/\s|#|[)}]/.test(this.peek())) this.error(`Unexpected character '${this.peek()}'. Separate actions with a space.`);
      this.spaces();
    }
    if(depth>0){this.tempo=tempoBefore;this.tempoExplicit=tempoExplicitBefore;}return nodes;
  }
  spatialValue():SpatialSetting {
    this.p++;while(/\s/.test(this.peek())&&this.peek())this.p++;
    const direct=this.text.slice(this.p).match(/^o(\d+(?:[><]\d+)*)\]/);
    if(direct){this.p+=direct[0].length;const directions:string[]=direct[1].match(/[><]/g)??[];if(directions.includes('>')&&directions.includes('<'))this.error('Use one direction in a raw path; reverse the order for <.');const route=direct[1].split(/[><]/).map(Number);if(route.length>32)this.error('At most 32 steps in a raw output path.');if(directions[0]==='<')route.reverse();return {mode:'outputs',values:[],route};}
    const path=this.text.slice(this.p).match(/^\d{3}(?:[><]\d{3}){2,}/)?.[0];
    if(path){const directions=path.match(/[><]/g)!,steps=path.split(/[><]/);if(new Set(directions).size>1)this.error('Use one direction throughout an XYZ path.');if(steps.length>16)this.error('XYZ contours support at most 16 waypoints.');this.p+=path.length;if(this.peek()!==']')this.error('Close the XYZ path with ].');this.p++;const duration=(steps.length-1)*2;return {mode:'xyz',values:[0,1,2].map(axis=>{const values=steps.map(step=>Number(step[axis])/4.5-1);return {value:values[0],end:values.at(-1),duration,followGate:true,contour:{values,times:values.map(()=>undefined),control:true,reverse:directions[0]==='<',bounds:[-1,1]}};})};}
    const packed=this.text.slice(this.p).match(/^(\d{3})(?:([><])(\d{3}))?/);
    if(packed){this.p+=packed[0].length;const values:Setting[]=[...packed[1]].map((digit,i)=>({value:Number(digit)/4.5-1,...(packed[3]?{end:Number(packed[3][i])/4.5-1,duration:2,followGate:true}:{})}));if(packed[2]==='<')values.forEach(v=>{[v.value,v.end]=[v.end!,v.value];});if(this.peek()!==']')this.error('Packed XYZ is p[423] or p[423>111].');this.p++;return {mode:'xyz',values};}
    const marker=this.text.slice(this.p).match(/^(xyz|x|o)/)![0];this.p+=marker.length;
    const mode=marker==='o'?'outputs':'xyz',values:Setting[]=[];
    const skip=()=>{while(/[\s,]/.test(this.peek())&&this.peek())this.p++;};skip();
    while(this.peek()&&this.peek()!==']'){
      const before=this.p;const value=this.value(0,undefined,mode==='xyz'?[-1,1]:[0,9]);
      if(value.sequence||before===this.p)this.error('Spatial components take numbers, random values or ramps.');values.push(value);
      if(values.length>32)this.error('At most 32 spatial components.');
      if(this.peek()!==']'&&!/[\s,]/.test(this.peek()))this.error('Separate spatial components with a space or comma.');skip();
    }
    if(this.peek()!==']')this.error('Close the spatial p vector with ].');this.p++;
    if(mode==='xyz'&&values.length!==3||mode==='outputs'&&values.length<1)this.error('p[x ...] needs XYZ; p[o ...] needs one gain per speaker.');
    if(this.peek()==='>'||this.peek()==='<'){
      const direction=this.peek();this.p++;const other=this.spatialValue();
      if(other.mode!==mode||other.values.length!==values.length)this.error('Spatial endpoints need matching vector types and lengths.');
      values.forEach((v,i)=>{if(v.end!==undefined||other.values[i].end!==undefined)this.error('Use component ramps OR vector endpoint ramps.');v.end=other.values[i].value;v.duration=2;v.followGate=true;if(direction==='<')[v.value,v.end]=[v.end,v.value];});
      if(this.peek()==="'"){this.p++;const duration=this.time();if(!duration)this.error('Spatial sweep duration must be positive.');values.forEach(v=>{v.duration=duration;v.followGate=false;});}
    }
    return {mode,values};
  }
  panValue(){
    const formula=this.controlSetting([-1,1]);if(formula)return {setting:formula,random:undefined};
    if(this.peek()==='[')return {setting:{value:0,sequence:this.sequence()} as Setting,random:undefined};
    const saved=this.p,parameter=this.parameter,candidate=this.value(0,undefined,[-1,1]);if(candidate.contour)return {setting:candidate,random:undefined};this.p=saved;this.parameter=parameter;
    const ranges:([number,number]|undefined)[]=[];
    const paths:(RangePath|undefined)[]=[];
    const read=():Value=>{if(this.peek()==='?'){const spec=this.randomSpec([-1,1]);if('choices'in spec){ranges.push(undefined);paths.push(undefined);return {choices:spec.choices};}ranges.push(spec.range);paths.push(spec.path);return 0;}paths.push(undefined);ranges.push(undefined);if(this.parameterAhead())return this.parameterValue();return this.number(false)??0;};
    const setting:Setting={value:read()};let sweep=false,explicitTime=false;
    const direction=this.peek();if(direction==='>'||direction==='<'||direction==='^'){this.p++;sweep=true;setting.end=read();setting.duration=2;if(direction==='^')setting.exponential=true;if(this.peek()==="'"&&this.text[this.p+1]!=='?'&&this.text[this.p+1]!=='&'){this.p++;setting.duration=this.time();explicitTime=true;}if(!(setting.duration!>0&&setting.duration!<=MAX_TIME_SECONDS))this.error('Sweep time must be positive and at most 86400 seconds.');if(direction==='<'){[setting.value,setting.end]=[setting.end!,setting.value];ranges.reverse();}}
    const random=ranges.some(Boolean)?{start:ranges[0],end:ranges[1],sweep,followDuration:sweep&&!explicitTime}:undefined;
    if(random&&setting.exponential)this.error('Random pan uses > or < interpolation.');
    setting.followGate=sweep&&!explicitTime;
    if(random?.followDuration)setting.duration=0;
    return {setting,random,paths};
  }
  intensity():{setting:Setting;gate?:number} {
    const formula=this.controlSetting([0,9]);if(formula)return {setting:formula};
    if(this.peek()==='[')return {setting:{value:3,sequence:this.sequence()}};
    if(this.peek()==='?')return {setting:this.value(3)};
    const read=():Value=>{if(this.parameterAhead())return this.parameterValue();return this.number(false)??3;};
    const values:Value[]=[read()],times:(number|undefined)[]=[],directions:string[]=[],absolute:(number|undefined)[]=[];
    const time=()=>{if(this.peek()!=="'"||this.text[this.p+1]==='?'||this.text[this.p+1]==='&')return undefined;this.p++;return this.time();};
    const abs=()=>{if(this.peek()!=='@'||!/^[\d.]/.test(this.text[this.p+1]??''))return undefined;this.p++;const value=this.time();if(!(value>=0&&value<=MAX_TIME_SECONDS))this.error('An @keypoint time is 0–86400 seconds.');return value;};
    absolute.push(abs());times.push(time());
    while(this.peek()==='>'||this.peek()==='<'||this.peek()==='^'){
      if(values.length>=16)this.error('Intensity contours support at most 16 values.');
      directions.push(this.peek());this.p++;values.push(read());absolute.push(abs());times.push(time());
    }
    if(absolute.some(value=>value!==undefined)){
      if(absolute.some(value=>value===undefined))this.error('Absolute @keypoints need a time on every value, e.g. v1@0>6@5>9@10.');
      if(absolute[0]!==0)this.error('The first @keypoint starts at 0 seconds.');
      for(let i=1;i<absolute.length;i++)if(absolute[i]!<=absolute[i-1]!)this.error('@keypoint times must strictly increase.');
      if(new Set(directions).size>1)this.error('Use one direction throughout an absolute contour: >, < or ^.');
      const points=values.map((value,i)=>{if(typeof value!=='number')this.error('Absolute @keypoints need numeric values.');return {time:absolute[i]!,value};});
      if(directions[0]==='<')points.reverse().forEach((point,i)=>point.time=absolute.at(-1)!-absolute[absolute.length-1-i]!);
      const setting:Setting={value:points[0].value,end:points.at(-1)!.value,duration:absolute.at(-1)!,followGate:false,points,...(directions[0]==='^'?{exponential:true}:{})};
      this.functionApply(setting);return {setting};
    }
    if(values.length===1){const setting:Setting={value:values[0]};this.functionApply(setting);if(setting.func)return {setting};return {setting,gate:times[0]};}
    const exponential=directions.includes('^');
    if(exponential&&(directions.length!==1||values.length!==2))
      this.error('Exponential ^ is a two-value intensity ramp, e.g. v3^0.01 or v0.01^3; use > between multipoint values.');
    if(directions.includes('<')){
      if(values.length!==2)this.error('Use > between multipoint intensity values; < is supported for two-value ramps.');
      [values[0],values[1]]=[values[1],values[0]];
    }
    let duration:number;
    try{duration=intensityContour(values.map(()=>0),times).duration;}catch(error){this.error(error instanceof Error?error.message:String(error));}
    return {setting:{value:values[0],end:values.at(-1),duration:duration!,followGate:times.every(t=>t===undefined),...(exponential?{exponential:true}:{}),contour:{values,times}}};
  }
  lsystem():Ast {
    const from=this.p++;const digits=this.text.slice(this.p).match(/^\d+/)?.[0];let iterations=this.number(false)??4,packedAngle:number|undefined,taper:number|undefined;if(digits?.length===3){iterations=Number(digits[0]);packedAngle=5+Number(digits[1])*10;taper=.45+Number(digits[2])*.05;}let axiom:string|undefined;
    if(this.peek()===':'){this.p++;axiom=this.text.slice(this.p).match(/^[A-Z+\[\]-]+/)?.[0];if(!axiom)this.error('Expected an uppercase L-system axiom after colon.');this.p+=axiom!.length;}
    let angle:number|undefined=packedAngle;if(this.peek()==='/'){this.p++;angle=this.number();if(!(angle!>0&&angle!<=180))this.error('L turtle angle must be greater than 0 and at most 180 degrees.');if(this.peek()===','){this.p++;taper=this.number();if(!(taper!>=.1&&taper!<=1))this.error('L taper must be 0.1–1.');}}
    type BindingArg = {kind:'control';expression:ControlExpr}|{kind:'literal';value:number}|{kind:'morph';source:MorphSource;min:number;max:number;from:number;to:number};
    const headerTo=this.p,rules:(RewriteRule&Range)[]=[],bindings:({symbol:string;name:string;args:BindingArg[]}&Range)[]=[];
    const readBindingArg=(required=false):BindingArg|undefined=>{
      if(this.peek()==='$'){
        const argFrom=this.p;this.p++;
        const srcMatch=this.text.slice(this.p).match(/^[a-z]+/);
        if(!srcMatch)this.error('Expected a morphological source after $, e.g. $len[0:1].');
        const source=srcMatch![0];this.p+=source.length;
        if(!(MORPH_SOURCES as readonly string[]).includes(source))this.error(`Unknown morphological source '$${source}'. Use $x, $y, $z, $depth, $len, $heading, $path, $order or $rand.`);
        if(this.peek()!=='[')this.error(`Morphological binding $${source} requires an interval, e.g. $${source}[0:1].`);
        this.p++;
        const min=this.number();
        if(min===undefined||!Number.isFinite(min))this.error(`Expected a finite minimum value in $${source}[min:max].`);
        if(this.peek()!==':')this.error(`Expected ':' in morphological interval $${source}[min:max].`);
        this.p++;
        const max=this.number();
        if(max===undefined||!Number.isFinite(max))this.error(`Expected a finite maximum value in $${source}[min:max].`);
        if(this.peek()!==']')this.error(`Close morphological interval $${source}[min:max] with ].`);
        this.p++;
        return {kind:'morph',source:source as MorphSource,min:min!,max:max!,from:argFrom,to:this.p};
      }
      if(this.peek()==='[')return {kind:'control',expression:this.controlBracket()};
      const num=this.number(required);
      return num===undefined?undefined:{kind:'literal',value:num};
    };
    while(this.p<this.text.length){
      while(/[ \t\r]/.test(this.peek())&&this.peek())this.p++;
      if(!this.peek()||this.peek()==='\n'||this.peek()==='#'||this.peek()===')'||this.peek()==='}')break;
      const start=this.p;
      if(this.peek()==='@'){
        this.p++;const symbol=this.peek();if(!/^[A-Z]$/.test(symbol))this.error('A musical binding needs an uppercase symbol: @A=aa.');this.p++;
        if(this.peek()!=='=')this.error('Expected = in a musical binding: @A=aa.');this.p++;
        const name=this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];if(!name)this.error('Bind the symbol to an existing expression with a name of two or more letters.');this.p+=name!.length;
        const args:BindingArg[]=[];const first=readBindingArg(false);if(first!==undefined)args.push(first);
        while(this.peek()===','){this.p++;args.push(readBindingArg(true)!);}
        if(bindings.some(binding=>binding.symbol===symbol))this.error(`Duplicate musical binding for ${symbol}.`);
        bindings.push({symbol,name:name!,args,from:start,to:this.p});
      }else{
        const symbol=this.peek();if(!/^[A-Z]$/.test(symbol))this.error('Expected an L rule A>AB or musical binding @A=aa.');this.p++;
        if(this.peek()!=='>')this.error('Expected > in a rewriting rule, e.g. A>AB.');this.p++;
        const replacement=this.text.slice(this.p).match(/^[A-Z+\[\]-]*/)?.[0]||'';this.p+=replacement.length;
        rules.push({symbol,replacement,from:start,to:this.p});
      }
      if(this.p<this.text.length&&!/[\s#)}]/.test(this.peek()))this.error('Separate rewriting rules and bindings with spaces.');
    }
    return {kind:'lsystem',iterations,axiom,angle,taper,rules,bindings,from,to:this.p,headerTo};
  }
  looksLikeFmGroup(){return /^\[\s*[staq]\s*(?:\d|\.|\*)/.test(this.text.slice(this.p));}
  fmGroup(level:number):FmOperatorAst[]{
    if(level>2)this.error('FM graphs nest at most three modulator levels (carrier + three).');
    this.p++;const operators:FmOperatorAst[]=[];
    while(true){
      while(/[\s,]/.test(this.peek())&&this.peek())this.p++;
      if(this.peek()===']'){this.p++;break;}
      if(!this.peek()||this.peek()==='\n')this.error('Close the parallel FM group with ].');
      operators.push(this.fmOperator(level));
      if(operators.length>16)this.error('At most 16 operators in one FM graph.');
    }
    if(!operators.length)this.error('A parallel FM group needs at least one operator, e.g. s1000:[s1618i2 s2618i1].');
    return operators;
  }
  /** After j: [modes],ring,dry — modes are Hz or n-degrees, each optionally freq:amp:ring. jc[…] makes combs. */
  resonator():ResonatorAst{
    const comb=this.peek()==='c';if(comb)this.p++;
    if(this.peek()!=='[')this.error('A resonator lists its modes: j[220 607 1189],4 (Hz, ring 4 s) or jc[110 165],3 for combs.');
    let depth=0,close=-1;for(let k=this.p;k<this.text.length;k++){const c=this.text[k];if(c==='[')depth++;else if(c===']'){depth--;if(!depth){close=k;break;}}else if(c==='\n')break;}
    if(close<0)this.error('Close the resonator modes with ].');
    let body=this.text.slice(this.p+1,close).trim();const at=this.p;this.p=close+1;
    let degrees=false;if(/^n(?=[\s\d?])/.test(body)){degrees=true;body=body.slice(1).trim();}
    const number=(text:string|undefined)=>text===undefined||text===''?undefined:/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)?Number(text):NaN;
    // Tokens split on spaces outside ?[…]: 220, 607:0.5:2, ?, ?[300:900], ?[220 330 440]:0.5.
    const tokens:string[]=[];{let cur='',level=0;for(const c of body){if(c==='[')level++;if(c===']')level--;if(/[\s,]/.test(c)&&!level){if(cur)tokens.push(cur);cur='';}else cur+=c;}if(cur)tokens.push(cur);}
    const fail=(message:string):never=>{this.p=at;this.error(message);throw new Error(message);};
    const modes=tokens.map(token=>{
      if(token.startsWith('*')){const t=this.parameterToken(token)!;const [,a,r]=token.slice(t.length).split(':');const amp=number(a),ring=number(r);
        if((amp!==undefined&&!(amp>=0&&amp<=9))||(ring!==undefined&&!(ring>=.01&&ring<=60))||(token.length>t.length&&token[t.length]!==':'))fail('A mode is freq, freq:amp or freq:amp:ring; the freq may be an argument: j[* *:0.5].');
        return {value:0,param:t.index,...(amp!==undefined?{amp}:{}),...(ring!==undefined?{ring}:{})};}
      let random:RandomSpec|undefined,rest=token;
      if(token.startsWith('?')){
        const bracket=token.startsWith('?[')?token.indexOf(']'):-1;const inner=bracket>0?token.slice(2,bracket):undefined;rest=bracket>0?token.slice(bracket+1):token.slice(1);
        try{random=inner===undefined?{range:degrees?[1,8]:[55,1760]}:randomBracket(inner,degrees?[1,8]:[55,1760],degrees?[-128,256]:[20,20000]);}catch(error){fail(error instanceof Error?error.message:String(error));}
        if(degrees&&random&&'range'in random&&!random.path)random={choices:Array.from({length:Math.floor(random.range[1])-Math.ceil(random.range[0])+1},(_,i)=>Math.ceil(random!&&'range'in random?random.range[0]:0)+i)};
        if(random&&'path'in random&&random.path)fail('A moving range belongs inside a cloud; a resonator mode draws one value per event: j[220 ?[300:900]].');
        rest=rest.startsWith(':')?'x'+rest:'x';
      }
      const [v,a,r]=rest.split(':');const value=random?0:number(v)!,amp=number(a),ring=number(r);
      if((!random&&!Number.isFinite(value))||(amp!==undefined&&!(amp>=0&&amp<=9))||(ring!==undefined&&!(ring>=.01&&ring<=60)))fail('A mode is freq, freq:amp or freq:amp:ring, e.g. j[220 607:0.5 1189:0.3:2]; ? or ?[300:900] draws one; amp 0–9, ring 0.01–60 s.');
      if(degrees&&!random&&!Number.isInteger(value))fail('Degrees after n are whole numbers: j[n1 3 5].');
      return {value,...(random?{random}:{}),...(amp!==undefined?{amp}:{}),...(ring!==undefined?{ring}:{})};});
    if(!modes.length||modes.length>32)fail('A resonator has 1–32 modes.');
    let ring=1,dry=0,ringParam:number|undefined,dryParam:number|undefined;
    const arg=()=>{const t=this.parameterToken(this.text.slice(this.p))!;this.p+=t.length;return t.index;};
    if(this.peek()===','){this.p++;if(this.parameterAhead())ringParam=arg();else{ring=this.number()!;if(!(ring>=.01&&ring<=60))this.error('Resonator ring is 0.01–60 seconds to fall 60 dB.');}
      if(this.peek()===','){this.p++;if(this.parameterAhead())dryParam=arg();else{dry=this.number()!;if(!(dry>=0&&dry<=1))this.error('The dry part of a resonator is 0–1.');}}}
    return {comb,degrees,modes,ring,dry,...(ringParam!==undefined?{ringParam}:{}),...(dryParam!==undefined?{dryParam}:{})};
  }
  /** True when `:` after a control letter opens a modulation: :s4 :n1 :i1 … */
  paramModAhead():boolean{
    if(this.peek()!==':')return false;
    if(this.text.slice(this.p+1,this.p+3)==='[=')return true;
    const next=this.text[this.p+1]??'',after=this.text[this.p+2]??'';
    if('staq'.includes(next)&&next&&/[\d.?*&]/.test(after))return true;
    if(next==='n'&&(after===''||/[123:\si#)~_]/.test(after)||!/[A-Za-z\d]/.test(after)))return true;
    if(next==='i'&&/[1-8]/.test(after))return true;
    if(MIDI_SOURCE.test(this.text.slice(this.p+1)))return true;
    return /^:[a-z_][A-Za-z0-9_]+/.test(this.text.slice(this.p));
  }
  /** Depth after a source: i<value>, or ,<value> after an input. */
  modDepth():Setting|undefined{
    if(this.peek()!=='i'||!/[\d.?*>+-]/.test(this.text[this.p+1]??''))return undefined;
    this.p++;return this.value(1,undefined,[0,20]);
  }
  /** One link after `:`; `first` links carry depth in the units of the modulated control. */
  modLink(first:boolean,depthAllowed=true):ModLinkAst{
    if(this.text.slice(this.p,this.p+2)==='[='){
      if(!first)this.error('An audio formula opens a control chain; it does not replace FM of an oscillator rate.');
      const expression=this.controlBracket(true);let depth:Setting|undefined;
      if(this.peek()===','){this.p++;depth=this.value(1,undefined,[0,20]);}
      return {kind:'formula',expression,...(depth?{depth}:{})};
    }
    const head=this.peek(),after=this.text[this.p+1]??'';
    const named=/^[a-z_][A-Za-z0-9_]+/.test(this.text.slice(this.p))&&!MIDI_SOURCE.test(this.text.slice(this.p))&&!(('staq'.includes(head)&&/[\d.?*&]/.test(after))||(head==='n'&&/[123:]/.test(after))||(head==='i'&&/[1-8]/.test(after)));
    if('staq'.includes(head)&&head&&!named){
      this.p++;const rate=this.value(1,undefined,[.01,20]);
      if(rate.sequence)this.error('A modulator rate takes one value or a sweep, not a list.');
      const link:ModLinkAst={kind:'osc',wave:head as TonalWave,rate};
      const depth=depthAllowed?this.modDepth():undefined;if(depth)link.depth=depth;
      if(this.peek()===':'&&/[staq]/.test(this.text[this.p+1]??'')&&/[\d.?*&]/.test(this.text[this.p+2]??'')){this.p++;link.next=this.modLink(false);}
      else if(this.paramModAhead())this.error('A chained modulator moves the rate of the one before it: write s t a or q, e.g. v3:s4:s0.1.');
      return link;
    }
    if(head==='n'&&!named){
      this.p++;let color:1|2|3=1;if(/[123]/.test(this.peek())){color=Number(this.peek()) as 1|2|3;this.p++;}
      if(!first)this.error('Noise opens a chain; a chained modulator is s t a or q.');
      const link:ModLinkAst={kind:'noise',color};
      if(this.peek()===':'){
        this.p++;if(this.peek()!=='q')this.error('A held noise is clocked by a pulse: n1:q4 renews it four times per second.');
        this.p++;link.hold=this.value(4,undefined,[.1,40]);if(link.hold.sequence)this.error('A hold clock takes one rate or a sweep.');
      }
      const depth=this.modDepth();if(depth)link.depth=depth;
      if(this.peek()===':')this.error('Noise ends a chain; only a pulse clock follows it: n1:q4.');
      return link;
    }
    if(head==='i'&&!named){
      this.p++;const channel=this.number()!;if(!Number.isInteger(channel)||channel<1||channel>8)this.error('An input source is i1 to i8.');
      if(!first)this.error('An input opens a chain; a chained modulator is s t a or q.');
      const link:ModLinkAst={kind:'input',channel};
      if(this.peek()===','){this.p++;link.depth=this.value(1,undefined,[0,9]);}
      if(this.peek()==='i'&&/[\d.]/.test(this.text[this.p+1]??''))this.error('An input takes its depth after a comma: f5:i1,2.');
      if(this.peek()===':')this.error('An input ends a chain.');
      return link;
    }
    const midi=this.text.slice(this.p).match(MIDI_SOURCE);
    if(midi){
      if(!first)this.error('A MIDI controller opens a chain; a chained modulator is s t a or q.');
      const channel=Number(midi[1]);if(channel<1||channel>16)this.error('MIDI channels are m1 to m16.');
      this.p+=midi[0].length;const link:ModLinkAst={kind:'midi',channel,field:midi[2]};
      if(this.peek()===','){this.p++;link.depth=this.value(1,undefined,[0,9]);}
      if(this.peek()===':')this.error('A MIDI controller ends a chain.');
      return link;
    }
    const name=this.text.slice(this.p).match(/^[a-z_][A-Za-z0-9_]+/)?.[0];
    if(name){
      if(!first)this.error('A voice opens a chain; a chained modulator is s t a or q.');
      this.p+=name.length;const link:ModLinkAst={kind:'voice',name};
      if(this.peek()===','){this.p++;link.depth=this.value(1,undefined,[0,9]);}
      if(this.peek()===':')this.error('A voice ends a chain.');
      return link;
    }
    this.error('After : write a source: s t a q (periodic), n1 n2 n3 (noise), i1–i8 (input) or the name of a voice.');
    throw new Error('unreachable');
  }
  fmOperator(level:number):FmOperatorAst{
    const wave=this.peek();
    if(!wave||!'staq'.includes(wave))this.error('FM operators use the sound atoms s, t, a or q.');
    this.p++;
    const freq=this.value(100,undefined,[20,12000]);
    const node:FmOperatorAst={wave:wave as TonalWave,freq,index:{value:1}};
    while(this.peek()&&!/[\s,\]]/.test(this.peek())){
      const op=this.peek();this.p++;
      if(op==='i')node.index=this.value(1,undefined,[0,20]);
      else if(op===':')node.modulators=this.peek()==='['?this.fmGroup(level+1):[this.fmOperator(level)];
      else this.error(`Unexpected '${op}' in an FM operator; use i for its index or : for its modulators.`);
    }
    return node;
  }
  /** Parse the material of a sample-instrument head after its name was read. */
  sampleInstrumentSound(head: SampleVoice, depth: number, from: number, offset?: number): Ast {
    const tokens=sampleSelectorTokens(head.instrument);
    let headVowel=head.initialVowel;
    let headWildcard=!!head.initialWildcard;
    let headMode=head.initialMode;
    for(;;){
      const selector=matchSampleSelector(this.text,this.p,tokens);
      if(!selector)break;
      this.p+=selector.length;
      if(selector.selector==='?'){headWildcard=true;headVowel=undefined;}
      else if(sampleSelectorFacet(head.instrument,selector.selector)==='mode'){headMode=selector.selector;}
      else{headWildcard=false;headVowel=selector.selector;}
    }
    if(this.peek()==='.')this.error(tokens.size
      ? `Unknown articulation selector for ${head.instrument}; use ${[...tokens].filter(token=>token!=='?').join(', ')}${tokens.has('?')?' or .?':''}.`
      : `${head.instrument} has no dot articulation layers.`);
    const scoreMark=this.peek()==='_';
    if(scoreMark)this.p++;
    const materialGap=this.text.slice(this.p).match(/^[ \t]+(?=\[)/);
    if(materialGap)this.p+=materialGap[0].length;
    const resolved:SampleVoice={...head,from,offset:offset??0};
    if(headWildcard){resolved.initialWildcard=true;delete resolved.initialVowel;}
    else{delete resolved.initialWildcard;if(headVowel!==undefined)resolved.initialVowel=headVowel;else delete resolved.initialVowel;}
    if(headMode!==undefined)resolved.initialMode=headMode;else delete resolved.initialMode;
    if(scoreMark)resolved.scoreMark=true;else delete resolved.scoreMark;
    const previousTokens=this.sampleSelectorTokens;
    const previousList=this.sampleInstrumentList;
    this.sampleSelectorTokens=tokens;
    this.sampleInstrumentList=true;
    try{
      return this.sound(depth,resolved);
    }finally{
      this.sampleSelectorTokens=previousTokens;
      this.sampleInstrumentList=previousList;
    }
  }
  /** T[harmonics](frequency): a table-lookup carrier, the IOS-like source. */
  tableCarrier(_depth:number):Ast&{kind:'sound'}{
    const from=this.p;
    let depthBracket=0,harmonicsEnd=-1;
    for(let i=this.p;i<this.text.length;i++){
      if(this.text[i]==='[')depthBracket++;
      else if(this.text[i]===']'&&!--depthBracket){harmonicsEnd=i;break;}
    }
    if(harmonicsEnd<0)this.error('Close the table harmonics with ].');
    let end=harmonicsEnd+1;
    while(/\s/.test(this.text[end]??''))end++;
    if(this.text[end]==='('){
      let parens=0;
      for(let i=end;i<this.text.length;i++){
        if(this.text[i]==='(')parens++;
        else if(this.text[i]===')'&&!--parens){end=i+1;break;}
      }
    }
    const raw=this.text.slice(from,end);
    let spec:TableSpec|string;
    try{spec=resolveTable(parseTableDomain(raw));}catch(error){this.error(error instanceof Error?error.message:String(error));}
    if(typeof spec==='string')this.error(spec);
    this.p=end;
    const baseFrequency=typeof spec.frequency==='number'?spec.frequency:('start' in spec.frequency?spec.frequency.start:spec.frequency.base);
    const result:Ast&{kind:'sound'}={kind:'sound',wave:'s',freq:{value:baseFrequency},index:{value:1},volume:{value:3},pan:{value:0},panExplicit:false,duration:1,envelope:'0253',reverb:{value:0},from,to:this.p,offset:0,tableCarrier:spec};
    if(this.peek()==="'"){this.p++;result.duration=this.time();}
    while(this.p<this.text.length&&!/[\s#)}_\]|]/.test(this.peek())){
      const op=this.peek();this.p++;
      if(op==='v'){const value=this.intensity();result.volume=value.setting;if(value.gate!==undefined)result.duration=value.gate;}
      else if(op==='p'){result.pan=this.value(0,undefined,[-1,1]);result.panExplicit=true;}
      else if(op==='r')this.setReverb(result,0);
      else if(op==='f')result.filter=this.value(0,undefined,[0,9]);
      else if(op==='d')result.delay=this.delayValue(.3);
      else if(op==='e'){const m=this.text.slice(this.p).match(/^\d{1,4}/);if(m){result.envelope=m[0];this.p+=m[0].length;}}
      else if(op==='x')result.distort=this.value(4,undefined,[0,9]);
      else this.error(`Unknown TABLE carrier suffix '${op}'.`);
    }
    result.to=this.p;
    return result;
  }
  sound(_depth: number, sampleHead?: SampleVoice, forcedWave?: Wave): Ast {
    const from = sampleHead?.from ?? this.p,soundTempo=this.tempo;
    let panPair:number|undefined;
    // Musical time shifts and silent gaps in written figures: n4s100, n8s100,
    // and n1)10~ = ten whole-note gaps of silence. n is the note, b the beat;
    // both resolve with the current tempo, exactly like written gates.
    const figureWait=(unit:string,value:number):number=>unit==='n'?(4/value)*(60/this.tempo):value*(60/this.tempo);
    const gap=sampleHead?null:this.text.slice(this.p).match(/^([nb])(\d+(?:\.\d*)?)\)(\d+)~?/i);
    if(gap){const amount=figureWait(gap[1].toLowerCase(),Number(gap[2]))*Number(gap[3]);this.p+=gap[0].length;return {kind:'shift',nodes:[],offset:amount,from,to:this.p};}
    const figure=sampleHead?null:this.text.slice(this.p).match(/^([nb])(\d+(?:\.\d*)?)(?=[staqnikyz(])/i);
    let figureOffset:number|undefined;
    if(figure){const save=this.p;this.p+=figure[0].length;try{figureOffset=figureWait(figure[1].toLowerCase(),Number(figure[2]));}catch{this.p=save;figureOffset=undefined;}}
if(!this.tempoExplicit&&/^[^\s\[\]{}()]*\[\s*c(?=[\s,\]])/.test(this.text.slice(this.p)))this.tempo=60;
    const offset = sampleHead ? (sampleHead.offset ?? 0) : forcedWave ? (figureOffset ?? 0) : (figureOffset ?? this.number(false) ?? 0);
    const pendingMutations:{target:MutationTarget;directive?:string;locus:{from:number;to:number};seedText?:string;algorithm?:MutationAlgorithm;maxExpressions?:number;interval?:number;weightLevel?:number;weight?:number;mode?:'directed'|'accumulate'|'development'}[]=[];
    const captureParamAgent=(target:MutationTarget,seedText?:string,algorithm:MutationAlgorithm='p')=>{
      const ampFrom=this.p;this.p++;const dir=this.readAgentDirective(true);
      const mode=this.pendingAgentMode&&this.lineOf(ampFrom)===this.pendingAgentMode.line?this.pendingAgentMode.mode:undefined;
      pendingMutations.push({target,...(dir.directive?{directive:dir.directive}:{}),locus:{from:ampFrom,to:dir.end},...(seedText!==undefined?{seedText}:{}),...(dir.maxExpressions?{maxExpressions:dir.maxExpressions}:{}),...(dir.interval?{interval:dir.interval}:{}),...(dir.level?{weightLevel:dir.level,weight:dir.level/9}:{}),...(mode?{mode}:{}),algorithm});
    };
    let lyrics:NoteEvent['lyrics'];
    if(/^l_?&/.test(this.text.slice(this.p))){
      const captions=this.text[this.p+1]==='_';this.p+=captions?2:1;
      captureParamAgent('lyrics','','l');
      lyrics={text:'hum',vocoder:this.peek()===':',...(captions?{captions:true}:{}),...this.lyricVoice()};
      if(lyrics.vocoder){this.p++;if(!this.peek()||!'staq'.includes(this.peek()))this.error('Use l[text]:s[notes], :t, :a or :q for a vocoder carrier.');}
    }else if(/^l_?\[/.test(this.text.slice(this.p))){
      const captions=this.text[this.p+1]==='_';const openIdx=this.p+(captions?2:1);
      const scanned=scanLyricLiteral(this.text,openIdx);
      if(scanned.end<0)this.error('Close the lyric text with ].');
      if(scanned.hasIllegalNestedBracket)this.error('Lyrics need 1–500 characters, without nested brackets.');
      const text=scanned.spokenText;
      for(const d of scanned.directives){
        pendingMutations.push({target:'lyrics',...(d.directive?{directive:d.directive}:{}),locus:{from:d.from,to:d.to},seedText:text,algorithm:'l'});
      }
      const tag=lyricVoiceTag(text,this.voiceDefaults.lang);if(tag?.error)this.error(tag.error);
      const spoken=(tag?tag.rest.trim():text)||(scanned.directives.length?'hum':'');
      if(!spoken||spoken.length>500)this.error('Lyrics need 1–500 characters, without nested brackets.');
      this.p=scanned.end+1;
      if(this.peek()==='&')captureParamAgent('lyrics',spoken,'l');
      lyrics={text:spoken,vocoder:this.peek()===':',...(captions?{captions:true}:{}),...this.lyricVoice(tag)};
      if(lyrics.vocoder){this.p++;if(!this.peek()||!'staq'.includes(this.peek()))this.error('Use l[text]:s[notes], :t, :a or :q for a vocoder carrier.');}
    }
    // M<density>(<one sound>): a microsound cloud; M? spaces the grains at random.
    let cloud:{async:boolean;density:Setting;body:string;bodyFrom:number}|undefined;
    if(!lyrics&&this.peek()==='M'){
      this.p++;const async=this.peek()==='?';if(async)this.p++;
      const density=this.value(20,undefined,[.1,4000]);
      if(density.sequence)this.error('Cloud density takes one value or a sweep in grains per second, e.g. M40>200\'8.');
      if(this.peek()!=='(')this.error("A cloud is M<grains per second>(<one sound>), e.g. M40(s?[300:3000]'o20eG).");
      let level=0,close=-1;for(let k=this.p;k<this.text.length;k++){const c=this.text[k];if(c==='(')level++;else if(c===')'){level--;if(level===0){close=k;break;}}else if(c==='\n')break;}
      if(close<0)this.error('Close the cloud body with ).');
      const body=this.bodyParameters(this.text.slice(this.p+1,close).trim());if(!body)this.error("Write one sound inside the cloud, e.g. M40(s?'o20eG).");
      cloud={async,density,body,bodyFrom:this.p+1};this.p=close+1;
    }
    // W<N><U><D><flags>(<source>)<ops>: a sound cut into wavesets and mutated (Wishart, table 16.1).
    let waveset:WavesetAst|undefined;
    if(!lyrics&&!cloud&&/^W[\d<!\-?]*\(/.test(this.text.slice(this.p))){
      this.p++;let digits='';const flags:string[]=[];while(/[\d<!\-?]/.test(this.peek())&&this.peek()){if(/\d/.test(this.peek()))digits+=this.peek();else flags.push(this.peek());this.p++;}
      if(digits.length>3)this.error('W takes up to three digits: N generations, U mutation, D gene size, e.g. W345.');
      const [n,u,d]=[digits[0],digits[1],digits[2]].map(c=>c===undefined?undefined:Number(c));
      const ops:import('./wavesets').WavesetOps={};
      for(const f of flags){if(f==='<')ops.reverse=true;else if(f==='!'||f==='-')ops.invert=true;else ops.shuffle=true;}
      let level=0,close=-1;for(let k=this.p;k<this.text.length;k++){const c=this.text[k];if(c==='(')level++;else if(c===')'){level--;if(!level){close=k;break;}}else if(c==='\n')break;}
      if(close<0)this.error('Close the waveset source with ).');
      const body=this.bodyParameters(this.text.slice(this.p+1,close).trim());if(!body)this.error("Write the source inside W(…): a sound, a sample or a named voice, e.g. W(s[@v glass:0]'1)3.");
      const params:NonNullable<WavesetAst['params']>={};
      const opParam=(key:keyof NonNullable<WavesetAst['params']>)=>{const t=this.parameterToken(this.text.slice(this.p))!;this.p+=t.length;params[key]=t.index;};
      const bodyFrom=this.p+1;this.p=close+1;
      if(u)ops.mutation=u/10;if(d!==undefined)ops.gene=GENE_SIZES[d];
      for(;;){
        if(this.parameterAhead()){opParam('repeat');continue;}
        if((this.peek()==='/'&&this.text[this.p+1]==='*')||(this.peek()==='/'&&this.text[this.p+1]==='$')){this.p++;opParam('shrink');continue;}
        if(this.peek()==='~'&&this.text[this.p+1]==='?'&&(this.text[this.p+2]==='*'||this.text[this.p+2]==='$')){this.p+=2;opParam('omit');continue;}
        if(this.peek()==='%'&&(this.text[this.p+1]==='*'||this.text[this.p+1]==='$')){this.p++;opParam('average');continue;}
        if(this.peek()==='^'&&(this.text[this.p+1]==='*'||this.text[this.p+1]==='$')){this.p++;opParam('mutation');continue;}
        if(/\d/.test(this.peek())){const k=this.number()!;if(!Number.isInteger(k)||k<1||k>64)this.error('Repeat each gene 1–64 times: W(…)3.');ops.repeat=k;continue;}
        if(this.peek()==='/'){this.p++;const k=this.number()!;if(!Number.isInteger(k)||k<2||k>64)this.error('Keep one gene in 2–64: W(…)/3.');ops.shrink=k;continue;}
        if(this.peek()==='~'&&this.text[this.p+1]==='?'){this.p+=2;const k=this.number(false)??5;if(!(k>=0&&k<=10))this.error('Delete genes with ~?0 to ~?10 (tenths): W(…)~?3.');ops.omit=k/10;continue;}
        if(this.peek()===':'&&/[staq]/.test(this.text[this.p+1]??'')&&!/[\d.?&]/.test(this.text[this.p+2]??'')){ops.substitute=this.text[this.p+1] as 's'|'t'|'a'|'q';this.p+=2;continue;}
        if(this.peek()==='['){const end=this.text.indexOf(']',this.p);const list=this.text.slice(this.p+1,end).trim().split(/[\s,]+/).map(Number);if(end<0||!list.length||list.some(k=>!Number.isInteger(k)||k<1||k>16))this.error('Layer copies 1–16 times faster: W(…)[1 2 3].');ops.harmonics=list;this.p=end+1;continue;}
        if(this.peek()==='%'){this.p++;const k=this.number()!;if(!(k>=0&&k<=100))this.error('Average 0–100%: W345(…)%50.');ops.average=k/100;continue;}
        break;
      }
      waveset={body,bodyFrom,generations:Math.max(1,n??1),ops,...(Object.keys(params).length?{params}:{})};
    }
    let wave:Wave=forcedWave??(lyrics&&!lyrics.vocoder?'s':(cloud||waveset)?'s':this.peek() as Wave);let waveOptions:Wave[]|undefined;let modalMaterial:ModalMaterial|undefined;
    if(forcedWave){ /* The variant name already stood in for the atom: warm220 is s220. */ }
    else if(sampleHead){
      // A sample instrument head already consumed its name and its bank/vowel
      // selectors. Its material starts where the wave atom would normally sit.
      wave='s';
    }else if(lyrics&&!lyrics.vocoder){ /* Literal voice uses the ordinary effect suffixes. */ }else if(cloud||waveset){ /* The grain body is the source; what follows ) shapes the whole cloud. */ }else if(this.peek()==='?'){
      this.p++;waveOptions=['s','t','a','q'];
      if(/^\[\s*[staq](?:[\s,]|\])/.test(this.text.slice(this.p))){
        this.p++;waveOptions=[];
        while(this.peek()&&this.peek()!==']'){
          if(/[\s,]/.test(this.peek())){this.p++;continue;}
          if(!'staq'.includes(this.peek()))this.error('Timbre choices support s, t, a and q; noise uses a different frequency argument.');
          waveOptions.push(this.peek() as Wave);this.p++;if(waveOptions.length>16)this.error('At most 16 timbre choices.');
        }
        if(this.peek()!==']')this.error('Missing closing timbre-choice bracket.');this.p++;
        if(!waveOptions.length)this.error('A timbre choice needs at least one sound atom.');
      }
      wave=waveOptions[0];
    }else{
      if(wave&&'vpfdr'.includes(wave)){const m=this.text.slice(this.p).match(/^[vpfdr][hb]?[-\d.>^'?]*:[^\s#;)]*/);if(m)this.error(`A modulation belongs to a sound: write the sound first, e.g. s220${m[0]}.`);}
      if (!'staqnikyz'.includes(wave)||!wave)this.error(`Expected s, t, a, q, n, i, k, z, y or ?; found '${wave||'end of score'}'.`);
      this.p++;
    }
    // s_[…] sends this line to the score, exactly like l_ marks a lyric for
    // captions: the marker sits between the atom and its arguments.
    const scoreMark=sampleHead?!!sampleHead.scoreMark:this.peek()==='_';
    if(scoreMark&&!sampleHead)this.p++;
    // y · a vowel list or a text phrase right after the atom is the vocal-tract path.
    let vocalVowels:string[]|undefined;
    if(wave==='y'&&this.peek()==='['){
      const body=this.text.slice(this.p).match(/^\[([^\]]*)\]/)?.[1]??'';
      if(this.isVowelList())vocalVowels=this.vowelList();
      else if(isVocalText(body)&&body.trim().length<=200){this.p+=body.length+2;vocalVowels=vowelsFromText(body);}
      else this.error('A vocal tract takes vowels or a phrase: y[a e i]220 or y[hello world]220.');
    }
    const ranges:([number,number]|undefined)[]=[];const frequencyFrom=this.p;let freqPaths:Partial<Record<'freq'|'freqEnd',RangePath>>|undefined;
    let freq:Setting;
    // Open z: z<base>[rates…] then j/y/~/i/x suffixes. Legacy z<rate1>,<rate2>,… stays the tweet.
    const pmHead=wave==='z'?this.text.slice(this.p).match(/^((?:\d+(?:\.\d*)?|\.\d+)?)\[([^\]]*)\]/):null;
    let pmSpec:{base:number;rates:number[];jump:number;leak:number;follow:boolean;source:'none'|'self'|'memory'|'noise';feedback:number;drive:number;delaySamples:number;jumpRamp?:Setting;leakRamp?:Setting}|undefined;
    if(pmHead){
      const base=pmHead[1]?Number(pmHead[1]):0,body=pmHead[2].trim(),rates=body?body.split(/\s+/).map(Number):[];
      if(!(base>=0&&base<=20000))this.error('z base frequency is 0–20000 Hz.');
      if(rates.length>8||rates.some(r=>!Number.isFinite(r)||r<0.01||r>2000))this.error('z pulse rates: up to eight numbers, 0.01–2000 Hz, e.g. z220[4 4.005].');
      this.p+=pmHead[0].length;
      pmSpec={base,rates,jump:rates.length?50:0,leak:1000,follow:true,source:'none',feedback:1,drive:1,delaySamples:64};
      freq={value:Math.max(base,0.01)};
    }else if((!lyrics||lyrics.vocoder)&&this.peek()==='&'&&/^\d/.test(this.text.slice(this.p+1))){
      // s = s440: a weighted suffix after the implicit frequency is a free
      // sound scope, exactly like s440&5. A bracket or a bare & stays the
      // frequency slot (s&[prompt], s&).
      freq={value:wave==='n'||wave==='i'?1:440};
    }else if((!lyrics||lyrics.vocoder)&&this.peek()==='&'){
      captureParamAgent('freq');
      freq={value:wave==='n'||wave==='i'?1:440};
    }else{
      const previousTonalList=this.tonalFrequencyList;
      this.tonalFrequencyList=!sampleHead&&'staq'.includes(wave);
      try{
      freq=this.value(wave==='n'||wave==='i'?1:wave==='z'?4:440,part=>{
        if(wave==='n'||wave==='i')this.error('Random Hz frequency requires a tonal oscillator.');
        if(wave==='k')this.error('A struck body needs one fixed frequency; write one k per key.');
        if(wave==='z')this.error('A z oscillator takes fixed impulse rates: write each z separately.');
        const spec=this.randomSpec([55,1760],[20,20000]);if('path'in spec&&spec.path)(freqPaths??={})[part===0?'freq':'freqEnd']=spec.path;if('choices'in spec){ranges[part]=undefined;return {choices:spec.choices};}ranges[part]=spec.range;return 440;
      },wave==='n'?[1,4]:wave==='i'?[1,8]:wave==='z'?[0.01,2000]:[20,20000]);
      }finally{this.tonalFrequencyList=previousTonalList;}
    }
    if(hasChords(freq.sequence)&&!this.tempoExplicit)this.tempo=60;
    if(freq.contour&&ranges.some(Boolean)){freq.contour.ranges=ranges;freq.contour.logarithmic=true;}
    const frequencyText=this.text.slice(frequencyFrom,this.p);if(!freq.contour&&frequencyText.includes('<')){const first=ranges[0];ranges[0]=ranges[1];ranges[1]=first;}
    let noiseChaos:number|undefined;
    if(wave==='n'&&this.peek()===','){
      this.p++;
      const variant=typeof freq.value==='number'?freq.value:NaN;
      if(freq.end!==undefined||freq.sequence||!Number.isInteger(variant)||variant!==4)this.error('Only crackle n4 takes a chaos parameter: n4,1.32.');
      const chaos=this.number()!;
      if(!(chaos>=1&&chaos<=2))this.error('Crackle chaos is 1–2: n4 or n4,1.32.');
      noiseChaos=chaos;
    }
    const freqRange=freq.contour?undefined:ranges[0],freqEndRange=freq.contour?undefined:ranges[1],freqRandomSweep=(!!freqRange||!!freqEndRange)&&freq.end!==undefined,freqSweepFollowsGate=freqRandomSweep&&!frequencyText.includes("'");
    if(wave==='k'&&freq.end!==undefined)this.error('A struck body keeps its pitch; no frequency sweep. Write each key separately.');
    let modalModes:Value|undefined,modalStrike:Value|undefined;
    // k<f0>[,<modes>][,<strike>][,<material>] — numbers fill modes then strike,
    // a letter picks the material: b bronze (default), s steel, g glass, w wood.
    while(wave==='k'&&this.peek()===','){
      this.p++;
      if(modalMaterial===undefined&&isModalMaterial(this.peek())){modalMaterial=this.peek() as ModalMaterial;this.p++;continue;}
      if(this.parameterAhead()){
        const parameter=this.parameterValue();
        if(modalModes===undefined)modalModes=parameter;else if(modalStrike===undefined)modalStrike=parameter;
        else this.error('A modal body takes modes, strike and material only; leave a $ default in the definition for each.');
        continue;
      }
      const value=this.number();
      if(value===undefined)this.error('Struck body parameters are k<f0>,<modes>,<strike>,<material> (b/s/g/w/n/t), e.g. k588,5,0.3,g.');
      if(modalModes===undefined&&Number.isInteger(value)){
        if(value<1||value>16)this.error('Struck body mode count is an integer 1–16.');
        modalModes=value;
      }else if(modalStrike===undefined&&value>=0&&value<=1){
        modalStrike=value;
      }else this.error('Struck body parameters are k<f0>,<modes>,<strike>,<material> (b/s/g/w/n/t).');
    }
    // z<rate1>[,<rate2>][,<decay>][,<pitch>][,<feedback>][,<drive>][,<delaySamples>]
    // defaults are the original SuperCollider tweet: 4, 4.005, 1000, 50, 1, 1, 64.
    let zSpec:{rate1:number;rate2:number;decay:number;pitch:number;feedback:number;drive:number;delaySamples:number}|undefined;
    if(wave==='z'&&!pmSpec){
      if(freq.end!==undefined||freq.sequence||Array.isArray((freq.value as {choices?:number[]}).choices))this.error('A z oscillator takes fixed impulse rates: write each z separately.');
      zSpec={rate1:typeof freq.value==='number'?freq.value:4,rate2:4.005,decay:1000,pitch:50,feedback:1,drive:1,delaySamples:64};
      const fields:(keyof typeof zSpec)[]=['rate2','decay','pitch','feedback','drive','delaySamples'];
      const limits:[number,number][]=[[0.01,2000],[0,100000],[0,8000],[0,1.5],[0,8],[1,2048]];
      let index=0;
      while(index<fields.length&&this.peek()===','){
        this.p++;const value=this.number(false);
        if(value===undefined||!Number.isFinite(value))this.error('z parameters are numbers: z<rate1>,<rate2>,<decay>,<pitch>,<feedback>,<drive>,<delaySamples>.');
        const [low,high]=limits[index];if(value<low||value>high)this.error(`z ${String(fields[index])} must be ${low}–${high}.`);
        if(fields[index]==='delaySamples'&&!Number.isInteger(value))this.error('z delaySamples is an integer number of samples.');
        (zSpec as unknown as Record<string,number>)[fields[index]]=value;index++;
      }
    }
    let explicitDuration=false;
    const result: Ast & {kind:'sound'} = { kind: 'sound', ...(scoreMark?{scoreMark:true}:{}), ...(noiseChaos!==undefined?{noiseChaos}:{}), ...(wave==='k'?{modal:{material:modalMaterial??'b',modes:modalModes,strike:modalStrike}}:{}), ...(zSpec?{z:zSpec}:{}),...(pmSpec?{pm:pmSpec}:{}), lyrics,wave,waveOptions,freqRange,freqEndRange,freqRandomSweep,freqSweepFollowsGate, freq, from, to: this.p, offset, ...(sampleHead?{sampleVoice:sampleHead}:{}),
      index: { value: 1 }, volume: { value: wave==='i'?9:(sampleHead?.defaultVolume??3) }, ...(wave==='y'?{vowels:vocalVowels??['a']}:{}), pan: { value: 0 }, panExplicit:false, duration: freq.duration ?? (lyrics?lyricDuration(lyrics.text):wave==='i'?8:1), envelope: lyrics||wave==='i'||wave==='z'?( 'off'):wave==='k'?(isBowed(modalMaterial??'b')?'1454':'off'):'0253', reverb: {value:0} };
    if(freqPaths)result.rangePaths={...freqPaths};
    if(waveset){result.waveset=waveset;result.envelope='off';}
    if(cloud){result.cloud=cloud;result.envelope='off';if(cloud.density.duration&&!cloud.density.followGate)result.duration=cloud.density.duration;}
    if(freq.sequence?.inlineDurations){
      result.cellDurations=freq.sequence.inlineDurations;
      result.cellDurationExplicit=true;
      result.duration=result.cellDurations.reduce((a,b)=>a+b,0);
    }
    let fmDepth=0,camLast='pitch';
    let modTarget:string|undefined;
    while (this.p < this.text.length && !(pmSpec?/\s|#|[)}_|]/:/\s|#|~|[)}_|]/).test(this.peek())) {
      const op = this.peek(); this.p++;
      {const target=modTarget;modTarget=undefined;
        // `:` after v p f d r moves that control: v3:s4i2 tremolo, f5:n1:q4i2 held noise, p:t0.1 pan sweep.
        if(op===':'&&target&&!(this.hasSoundSequence(result)&&this.cellDurationAhead())){this.p--;
          if(this.paramModAhead()){
            const key=({v:'volume',p:'pan',f:'filter',d:'delay',r:'reverb',w:'pulseWidth'} as const)[target as 'v'|'p'|'f'|'d'|'r'|'w'];
            if(key==='filter'&&result.vowels)this.error('A vowel filter is stepped, not modulated; use f<value>:… with a cutoff.');
            if(key==='pan'&&result.spatial)this.error('Pan modulation is stereo; a speaker position p[xyz …] is not modulated.');
            if(key==='filter'&&/f[hb]?$/.test(this.text.slice(0,this.p)))result.filter={value:4.5};
            if((result.paramMods??[]).some(m=>m.target===key))this.error('One modulation chain per control; chain further sources with :, e.g. v3:s4:s0.1.');
            this.p++;(result.paramMods??=[]).push({target:key,link:this.modLink(true)});continue;
          }
          if(this.text[this.p+1]!=='[')this.error(`After ${target}, : opens a modulation of that control: s t a q (periodic), n1 n2 n3 (noise) or i1–i8 (input), e.g. ${target}3:s4i2. FM of the pitch goes right after the frequency: s100:s300.`);
          this.p++;
        }
      }
      if(op&&'vpfdr'.includes(op)&&MIDI_SOURCE.test(this.text.slice(this.p+(op==='f'&&/[hb]/.test(this.peek())&&/^m\d/.test(this.text.slice(this.p+1))?1:0)))){
        // fm1.b: the controller owns the control around its default centre, as f:m1.b.
        const key=({v:'volume',p:'pan',f:'filter',d:'delay',r:'reverb'} as const)[op as 'v'|'p'|'f'|'d'|'r'];
        if(op==='f'){let ftype:'lowpass'|'highpass'|'bandpass'='lowpass';if(this.peek()==='h'){this.p++;ftype='highpass';}else if(this.peek()==='b'){this.p++;ftype='bandpass';}result.filter={value:4.5};result.filterType=ftype;}
        else if(op==='v')result.volume={value:4.5};else if(op==='p'){result.pan={value:0};result.panExplicit=true;}else if(op==='d')result.delay={value:.3};else result.reverb={value:4.5};
        if((result.paramMods??[]).some(m=>m.target===key))this.error('One modulation chain per control.');
        (result.paramMods??=[]).push({target:key,link:this.modLink(true)});continue;
      }
      if('vpfdr'.includes(op))modTarget=op;
      // @cam.… / @shot.… follows the parameter just written: v, f, p (with or without their own value),
      // or the frequency itself (pitch in cents) when it comes first.
      if(op==='@'||('vfp'.includes(op)&&this.peek()==='@')){
        const target=(op==='@'?('vfp'.includes(camLast)?camLast:'pitch'):op) as CamTarget,at=op==='@'?this.p-1:this.p;
        const read=/^@[A-Za-z_][A-Za-z0-9_]*\.[a-z]+\[/.test(this.text.slice(at))?readCamMod(this.text,at,target):undefined;
        if(read){if('error' in read)this.error(read.error);(result.camMods??=[]).push(read.mod);this.p=at+read.length;camLast=target;continue;}
        if(op!=='@'){/* plain v/f/p handled below */}
      }
      if(op!=='@')camLast=op;
      if(op==='&'){this.p--;captureParamAgent('free',undefined,'&');continue;}
      if(op==='['){this.p--;if(!/^\[\s*c(?=[\s,\]])/.test(this.text.slice(this.p)))this.error('A delayed pitch list uses [c ...].');if(result.freq.sequence)this.error('Use only one frequency list per sound.');if(result.wave==='n'&&/^[123]/.test(frequencyText))this.error('Noise resonators use n[c ...]; omit the noise variant number.');result.freq={value:440,sequence:this.sequence()};}
      else if (op === ':') {
        const phaseOperator=this.peek()===':';
        if(phaseOperator)this.p++;
        if(this.hasSoundSequence(result)&&this.cellDurationAhead()){
          if(result.totalDuration!==undefined)this.error("Use either a total duration ('n1) or per-cell durations (:n4), not both.");
          if(result.cellDurationExplicit)this.error('Write the per-cell durations once.');
          result.cellDurationExplicit=true;
          if(this.cellDurationListAhead()){result.cellDurations=this.readCellDurationList();result.duration=result.cellDurations.reduce((a,b)=>a+b,0);}
          else this.readDurationSetting(result);
          explicitDuration=true;
          continue;
        }
        if(result.wave==='k')this.error('A struck body is not an FM carrier; write the modes directly with k<f0>,<modes>.');
        if(this.peek()==='['){
          let depth=0,close=-1;
          for(let i=this.p;i<this.text.length;i++){
            if(this.text[i]==='[')depth++;
            else if(this.text[i]===']'&&!--depth){close=i;break;}
          }
          if(close<0)this.error('Close the TABLE domain with ].');
          const tableBody=this.text.slice(this.p+1,close);
          if(/^\s*T(?![A-Za-z])/.test(tableBody)){
            try{result.tableDomain=parseTableDomain(tableBody);}catch(error){this.error(error instanceof Error?error.message:String(error));}
            const table=resolveTable(result.tableDomain!);
            if(typeof table==='string')result.tableError=table;else result.tableModulator=table;
            if(phaseOperator)result.phaseModulation=true;
            this.p=close+1;
            continue;
          }
        }
        if(this.peek()==='['){
          if(result.conv)this.error('One impulse response per sound.');
          if(this.looksLikeFmGroup()){
            if(result.fmModulators)this.error('One parallel FM group per sound; nest further groups inside it.');
            if(result.sample||hasSamples(result.freq.sequence)||lyrics?.vocoder)this.error('Parallel FM is for tonal carriers; a sampled or lyric carrier takes one : voice.');
            result.fmModulators=this.fmGroup(0);if(phaseOperator)result.phaseModulation=true;continue;
          }
          result.conv=this.convIR();continue;
        }
        if(result.fmModulators)this.error('The carrier takes one parallel group; put further : modulators inside it.');
        const mod = this.peek();
        if (!mod||!'staq'.includes(mod)) this.error('FM requires a sound atom after colon, or :[repo ir] for convolution.');
        this.p++;
        const modFreq=this.peek()==='&'?(captureParamAgent('freq'),{value:110}):this.value(100,undefined,[20,12000]);
        if(!result.modulation){ result.modulatorWave=mod as TonalWave; result.modulation=modFreq; fmDepth=1; if(phaseOperator)result.phaseModulation=true; }
        else if(hasSamples(result.freq.sequence)||lyrics?.vocoder){ this.error('A sampled or lyric carrier takes one : voice; cascade FM is for tonal sounds.'); }
        else { (result.subModulators??=[]).push({wave:mod as TonalWave,freq:modFreq,index:{value:1}}); fmDepth++; if(result.subModulators.length>2)this.error('FM cascade is at most four operators: carrier and three : modulators.'); }
      } else if(op==='o'&&this.paramModAhead()){
        if(!'staq'.includes(wave)||lyrics||result.sample||result.cloud||result.waveset||hasSamples(result.freq.sequence))this.error('Exponential pitch modulation o: needs a plain tonal carrier.');
        if((result.paramMods??[]).filter(m=>m.target==='pitch').length>=8)this.error('At most eight parallel exponential pitch sources.');
        this.p++;(result.paramMods??=[]).push({target:'pitch',link:this.modLink(true)});
      } else if (op === 'o') {
        const noteMatch=this.text.slice(this.p).match(/^([a-gA-G][#b]?(?:-?\d+(?:\.\d+)?|\b))/);
        let noteHz: number | null = null;
        let target:Setting|undefined;
        if(noteMatch){
          noteHz=noteToHz(noteMatch[1]);
          if(noteHz!==null){this.p+=noteMatch[0].length;target={value:noteHz,duration:0};}
        }
        if(!target)target=this.value(440,undefined,[20,20000]);
        if(result.sample||hasSamples(result.freq.sequence)){
          // A sample bank keeps its sequence; o sets the pitch every sample of this sound is transposed to.
          if(target.sequence)this.error('A sample sound takes one written pitch target; write separate sounds for a melody.');
          result.samplePitch=target;
        } else result.freq=target;
      }
      else if(op==='w'&&wave==='q'&&!lyrics&&!result.sample){result.pulseWidth=this.value(.5,undefined,[0,1]);modTarget='w';}
      else if(op==='w'){if(!lyrics?.vocoder&&!result.modulation)this.error('w is a vocoder blend: l[text]:s220w4 or s[...]:s220w4.');if(this.peek()==='&'){captureParamAgent('wet');result.wet={value:5};}else{result.wet=this.value(9,undefined,[0,9]);if(result.wet.sequence)this.error('Vocoder blend w takes one value or an interpolation.');}}
      else if (op === 'i'){const idx=this.peek()==='&'?(captureParamAgent('index'),{value:2}):this.value(1,undefined,[0,20]);if(fmDepth>=2&&result.subModulators)result.subModulators[fmDepth-2].index=idx;else result.index=idx;}
      else if (op === 'v') {if(this.peek()==='&'){captureParamAgent('volume');result.volume={value:3};}else{const volume=this.intensity();result.volume=volume.setting;if(volume.gate!==undefined){result.duration=volume.gate;result.durationValue=undefined;explicitDuration=true;}}}
      else if (op === 'x') {
        if(this.peek()==='&'){result.distort={value:4};}
        else{
          result.distort=this.value(0,undefined,[0,9]);
          if(result.distort.sequence)this.error('Distortion x takes one value or a sweep per voice, not a list; articulate the cells if the drive must move.');
          {const tail=this.distortionTail();if(tail.curve!==undefined)result.distortCurve=tail.curve;if(tail.amp)result.distortAmp=tail.amp;}
        }
      }
      else if(op==='X'){result.spectral=this.spectralSpec();}
      else if(op==='p'&&/^\[\s*(?:(?:xyz|x|o)(?:[\s,*])|o\d|\d{3}(?:[><]|\]))/.test(this.text.slice(this.p))){result.spatial=this.spatialValue();result.panExplicit=true;}
      else if(op==='p'&&/^(?:±|\+-)/.test(this.text.slice(this.p))){
        // p±1: one written voice, two sounding copies at −w and +w; lr(left,right) picks per side.
        this.p+=this.peek()==='±'?1:2;const width=this.number();
        if(width===undefined||!(width>0&&width<=1))this.error('A stereo pair is p±width, 0–1: p±1.');
        panPair=width;result.panExplicit=true;
      }
      else if (op === 'p') {if(this.peek()==='&'){captureParamAgent('pan');result.pan={value:0};result.panExplicit=true;}else{const pan=this.panValue();result.pan=pan.setting;result.panRandom=pan.random;result.panExplicit=true;if('paths' in pan&&pan.paths?.some(Boolean)){const rp=(result.rangePaths??={});if(pan.paths[0])rp.panStart=pan.paths[0];if(pan.paths[1])rp.panEnd=pan.paths[1];}}}
      else if (op === "'") {
        if(this.peek()==='o'&&/[\d.]/.test(this.text[this.p+1]??'')&&this.hasSoundSequence(result))this.error("'o counts periods of one frequency; repeat a single sound instead, e.g. (s?'o20)32.");
        if (this.peek() === '&') {
          captureParamAgent('time');
          result.durationPath = undefined; result.durationValue = undefined;
          result.durationRange = undefined; result.durationChoices = undefined; result.durationEnd = undefined;
          if (!result.freq.sequence) result.duration = lyrics ? lyricDuration(lyrics.text) : 1;
          explicitDuration = true;
          continue;
        }
        if(this.peek()==='['&&(this.text[this.p+1]==='='||this.controlNames.has(this.text.slice(this.p).match(/^\[\s*([a-z_][A-Za-z_0-9]*)\s*\]/)?.[1]??''))){
          result.durationControl=this.controlBracket();result.duration=1;result.durationPath=undefined;result.durationValue=undefined;result.durationRange=undefined;result.durationChoices=undefined;result.durationEnd=undefined;explicitDuration=true;continue;
        }
        if (this.peek() === '[') {
          // Rhythm sequence or Euclidean operator: '[up], '[down], '[3, 8], '[3, 8, 1], '[rev], '[pal], '[pad], '[block], '[alberti], '[strum 0.02], '[16], '[1 0 1 1 0 1], '[x . x _]'n4
          this.p++; // consume [
          let depth = 1;
          const start = this.p;
          while (this.p < this.text.length && depth > 0) {
            if (this.text[this.p] === '[') depth++;
            else if (this.text[this.p] === ']') {
              depth--;
              if (depth === 0) break;
            }
            this.p++;
          }
          const remainderToBracket = this.text.slice(start, this.p);
          if (this.peek() !== ']') this.error("Close the rhythm operator with '].");
          this.p++; // consume ]

          // The optional modulor after a rhythm operator is a written time,
          // e.g. '[...]'n4, '[...]'n5*4, '[...]'4 (seconds), '[...]'n4*5.
          let modulor: number | undefined;
          if (this.peek() === "'") {
            const saveP = this.p;
            this.p++;
            if (/^(?:\d+(?:\.\d*)?|\.\d+)[nb]/.test(this.text.slice(this.p)))
              this.error("Write modulor figures with the n/b prefix: 'n4, 'n5*4, 'b2. The old '5n / '2b forms are gone.");
            try {
              if (this.peek() === 'n' || this.peek() === 'b') {
                modulor = this.time();
              } else {
                modulor = this.number(false);
              }
            } catch {
              this.p = saveP;
            }
          } else if (/^(?:\d+(?:\.\d*)?|\.\d+)[nb]/.test(this.text.slice(this.p))) {
            this.error("Write modulor figures with the n/b prefix: 'n4, 'n5*4, 'b2. The old 4n / 2b forms are gone.");
          } else if (/^(?:[nb](?:\d|\.\d))/.test(this.text.slice(this.p))) {
            // Compact form without the second apostrophe: '[...]n8.
            const saveP = this.p;
            try {
              modulor = this.time();
            } catch {
              this.p = saveP;
            }
          }

          const transforms: RhythmTransform[] = [];
          const isTalea = /[xX_?]/.test(remainderToBracket) || /(?:^|[\s,(\[])([._~-])(?=$|[\s,)\]'\d])/.test(remainderToBracket);

          if (isTalea) {
            transforms.push({ kind: 'talea', talea: { raw: remainderToBracket, modulor, rawOffset: start } });
          } else {
            const binaryTokens = remainderToBracket.trim().split(/[\s,]+/);
            if (binaryTokens.length > 1 && binaryTokens.every(t => t === '0' || t === '1')) {
              transforms.push({ kind: 'mask', mask: { bits: binaryTokens.map(Number) } });
            } else {
              const arpBody = remainderToBracket.trim();
              if (arpBody.toLowerCase().startsWith('arp')) {
                let spec: ArpeggioSpec;
                try {
                  const read = readArpeggio(arpBody.toLowerCase());
                  if (read.end !== arpBody.length) throw new Error("Arpeggio takes span, s/d/l, a written order and ?, e.g. '[arp5s]', '[arpl012345]'.");
                  spec = read.spec;
                } catch (error) { this.error(error instanceof Error ? error.message : String(error)); }
                transforms.push({ kind: 'chordArtic', chordArtic: { style: 'arp', arp: spec } });
                result.rhythmTransforms = [...(result.rhythmTransforms ?? []), ...transforms];
                continue;
              }
              let innerP = 0;
              while (innerP < remainderToBracket.length) {
                while (/[\s,]/.test(remainderToBracket[innerP] || '')) innerP++;
                if (innerP >= remainderToBracket.length) break;
                const tokenMatch = remainderToBracket.slice(innerP).match(/^([a-zA-Z]+|\d+)/);
                if (!tokenMatch) this.error("Expected rhythm operator (up, down, rev, pal, pad, block, alberti, strum) or Euclidean/pulse numbers in '[...].");
                const token = tokenMatch[0].toLowerCase();
                innerP += tokenMatch[0].length;
                if (token === 'pad' || token === 'block') {
                  transforms.push({ kind: 'chordArtic', chordArtic: { style: token as 'pad' | 'block' } });
                } else if (token === 'bass') {
                  transforms.push({ kind: 'chordArtic', chordArtic: { style: 'bass' } });
                } else if (token === 'alberti') {
                  transforms.push({ kind: 'chordArtic', chordArtic: { style: 'alberti' } });
                } else if (token === 'strum') {
                  while (/[\s,]/.test(remainderToBracket[innerP] || '')) innerP++;
                  let delay = 0.02;
                  const dMatch = remainderToBracket.slice(innerP).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
                  if (dMatch) {
                    delay = Number(dMatch[0]);
                    innerP += dMatch[0].length;
                  }
                  transforms.push({ kind: 'chordArtic', chordArtic: { style: 'strum', delay } });
                } else if (token === 'up') {
                  transforms.push({ kind: 'up' });
                  transforms.push({ kind: 'chordArtic', chordArtic: { style: 'up' } });
                } else if (token === 'down') {
                  transforms.push({ kind: 'down' });
                  transforms.push({ kind: 'chordArtic', chordArtic: { style: 'down' } });
                } else if (token === 'rev' || token === 'reverse') {
                  transforms.push({ kind: 'reverse' });
                } else if (token === 'pal' || token === 'palindrome') {
                  transforms.push({ kind: 'palindrome' });
                } else if (/^\d+$/.test(token)) {
                  const k = Number(token);
                  while (/[\s,]/.test(remainderToBracket[innerP] || '')) innerP++;
                  const nMatch = remainderToBracket.slice(innerP).match(/^\d+/);
                  if (!nMatch) {
                    // Single number like '[16]: regular pulse divider of N pulses across duration
                    transforms.push({ kind: 'regular', regular: { count: k } });
                  } else {
                    // Euclidean k, n or k, n, rotation
                    const n = Number(nMatch[0]);
                    innerP += nMatch[0].length;
                    let rot = 0;
                    while (/[\s,]/.test(remainderToBracket[innerP] || '')) innerP++;
                    if (/^\d+$/.test(remainderToBracket.slice(innerP).match(/^\d+/)?.[0] || '')) {
                      const rotMatch = remainderToBracket.slice(innerP).match(/^\d+/)!;
                      rot = Number(rotMatch[0]);
                      innerP += rotMatch[0].length;
                    }
                    transforms.push({ kind: 'euclid', euclid: { k, n, rotation: rot } });
                  }
                } else {
                  this.error(`Unknown rhythm operator '${token}'. Use up, down, rev, pal, pad, block, alberti, strum or Euclidean numbers in '[...].`);
                }
                while (/[\s,]/.test(remainderToBracket[innerP] || '')) innerP++;
              }
            }
          }
          result.rhythmTransforms = [...(result.rhythmTransforms ?? []), ...transforms];
          continue;
        }
        // On a note (no chord list) 'arp grows interval echoes: 'arp7'/2)3, 'arp[0 7 14], 'arp0)4.
        if(/^arp/i.test(this.text.slice(this.p))&&!result.chord&&!(result.freq.sequence&&hasChords(result.freq.sequence))){
          try{const read=parseArpNote(this.text.slice(this.p).toLowerCase());this.p+=read.end;result.noteArp=read.spec;}
          catch(error){this.error(error instanceof Error?error.message:String(error));}
          continue;
        }
        // The arpeggio token ends where its own grammar ends; a suffix (v/p/f…) may follow it directly.
        const arpMatch = this.text.slice(this.p).match(/^arp\d*(?:[sdl])?\d*\??/i);
        const wordMatch = arpMatch ?? this.text.slice(this.p).match(/^(bass|pad|block|alberti|strum(?:\s*(?:\d+(?:\.\d*)?|\.\d+))?|up|down|rev(?:erse)?|pal(?:indrome)?)(?![a-zA-Z])/i);
        if (wordMatch) {
          const fullWord = wordMatch[0];
          this.p += fullWord.length;
          const lower = fullWord.toLowerCase();
          if (lower === 'bass') {
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'chordArtic', chordArtic: { style: 'bass' } }];
          } else if (lower.startsWith('arp')) {
            let spec: ArpeggioSpec;
            try {
              const read = readArpeggio(lower);
              if (read.end !== lower.length) throw new Error("Arpeggio takes span, s/d/l, a written order and ?, e.g. 'arp5s, 'arp5l, 'arpl012345, 'arp5s014235, 'arp5s15?, 'arp5s?.");
              spec = read.spec;
            } catch (error) { this.error(error instanceof Error ? error.message : String(error)); }
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'chordArtic', chordArtic: { style: 'arp', arp: spec } }];
          } else if (lower.startsWith('pad') || lower.startsWith('block')) {
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'chordArtic', chordArtic: { style: lower.startsWith('pad') ? 'pad' : 'block' } }];
          } else if (lower.startsWith('alberti')) {
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'chordArtic', chordArtic: { style: 'alberti' } }];
          } else if (lower.startsWith('strum')) {
            const numPart = fullWord.slice(5).trim();
            const delay = numPart ? Number(numPart) : 0.02;
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'chordArtic', chordArtic: { style: 'strum', delay } }];
          } else if (lower === 'up') {
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'up' }, { kind: 'chordArtic', chordArtic: { style: 'up' } }];
          } else if (lower === 'down') {
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'down' }, { kind: 'chordArtic', chordArtic: { style: 'down' } }];
          } else if (lower.startsWith('rev')) {
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'reverse' }];
          } else if (lower.startsWith('pal')) {
            result.rhythmTransforms = [...(result.rhythmTransforms ?? []), { kind: 'palindrome' }];
          }
          continue;
        }
        if(this.hasSoundSequence(result)&&!hasChords(result.freq.sequence)){
          // On a list, an apostrophe is the total duration of the phrase; :n…
          // gives each cell its own duration.
          if(this.trace){
            (this.trace.sequenceDurations??=[]).push(this.p-1);
            this.readDurationSetting(result);
          } else {
            if(this.peek()==='['||this.parameterAhead()||this.peek()==='?')this.error("A total sequence duration takes one written time; use :n… for per-cell timing.");
            const total=this.time(hasChords(result.freq.sequence)&&!this.tempoExplicit?60:this.tempo);
            if(this.peek()==='>'||this.peek()==='<')this.error("A total sequence duration takes one written time; use :n… for per-cell timing.");
            if(result.cellDurationExplicit)this.error("Use either a total duration ('n1) or per-cell durations (:n4), not both.");
            result.totalDuration=total;result.duration=total;
          }
        } else this.readDurationSetting(result);
        explicitDuration=true;
      }
      else if (op === 'e') {
        if(this.peek()==='0'&&!/\d/.test(this.text[this.p+1]||'')){this.p++;result.envelope='off';continue;}
        if(/[GHXR]/.test(this.peek())&&!/[A-Z0-9]/.test(this.text[this.p+1]??'')){result.envelope=this.peek();this.p++;continue;}
        const digits = this.text.slice(this.p).match(/^\d{4}(?!\d)/)?.[0];
        if (!digits) this.error('Envelope requires four digits, e.g. e0253, or a window: eG gauss, eH hann, eX expodec, eR rexpodec.');
        result.envelope = digits; this.p += 4;
      } else if (op === 'r') {
        if (this.peek() === '&') {
          captureParamAgent('reverb');
          result.reverb = { value: 3 };
          continue;
        }
        this.setReverb(result);
      }
      else if (op === '%') {
        if(result.wave==='k')this.error('Frequency skew does not apply to a struck body.');
        if(this.peek()==='&')this.error('Frequency skew takes one value, sweep or GEN function, not an agent.');
        result.skew=this.value(0,undefined,[-1,1]);
        if(result.skew.sequence)this.error('Frequency skew takes one value, sweep or GEN function.');
      }
      else if (op === 'f') {
        let ftype:'lowpass'|'highpass'|'bandpass'='lowpass';
        if(this.peek()==='h'){this.p++;ftype='highpass';}
        else if(this.peek()==='b'){this.p++;ftype='bandpass';}
        if(this.peek()==='&'){
          captureParamAgent('filter');
          result.filter={value:6};
          result.filterType=ftype;
        }else if(ftype==='lowpass'&&this.peek()==='['&&this.isVowelList()){
          result.vowels=this.vowelList();
        }else{
          result.filter=this.value(9,undefined,[0,20000]);  // <20 = 0..9 perceptual, >=20 = Hz
          result.filterType=ftype;
          if(this.peek()===','){this.p++;const q=this.number()!;if(!(q>0&&q<=36))this.error('Filter Q must be greater than 0 and at most 36.');result.filterQ=q;}
        }
      }
      else if(op==='d'&&this.peek()==='c'){this.p++;result.delay=this.delayValue(.3);if(result.delay.sequence)this.error('dc takes a scalar time or numeric path, not a list.');result.combDecay=this.combDecay();}
      else if(op==='d'){if(this.peek()==='&'){captureParamAgent('delay');result.delay={value:.3};}else result.delay=this.delayValue(.3);}
      else if (op === 'h') {if(this.peek()==='&'){captureParamAgent('chop');result.chop={value:2};}else{const read=this.readChop(1);result.chop=read.chop;if(read.partner)result.chopPartner=read.partner;}}
      else if (op === '?') {(result.conditionals ??= []).push(this.readConditionalSpec(this.p - 1));}
      else if(op==='j'&&/^c?\[/.test(this.text.slice(this.p))){if(result.resonator)this.error('One resonator per sound; put all modes in one j[…].');result.resonator=this.resonator();}
      else if (op==='j'||op==='y'||op==='~') {
        if(!pmSpec)this.error(`${op} belongs to the open z voice, e.g. z220[4]j-30y.4~i1.`);
        // A z control is a value or a ramp over the gate: j50>10, y3.5>1, y~1000>50.
        const zValue=(label:string,low:number,high:number,strict:boolean,example:string):Setting|undefined=>{
          const read=():number|undefined=>{const token=this.text.slice(this.p).match(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)/)?.[0];if(!token)return undefined;this.p+=token.length;const v=Number(token);if(v<low||v>high||(strict&&v<low&&low>0))this.error(`${label} must be ${low}–${high}, e.g. ${example}.`);return v;};
          const first=read();if(first===undefined)return undefined;
          const direction=this.peek();if(direction!=='<'&&direction!=='>'&&direction!=='^')return {value:first};
          this.p++;const second=read();if(second===undefined)this.error(`A ${label} ramp needs two values, e.g. ${example}.`);
          const start=direction==='<'?second:first,end=direction==='<'?first:second;
          return {value:start,end,duration:2,followGate:true,...(direction==='^'?{exponential:true}:{})};
        };
        if(op==='j'){
          const value=zValue('z jump j',-8000,8000,false,'j50 or j50>10');
          if(value===undefined)this.error('z jump j is Hz per pulse, −8000–8000: j50, j-30, j50>10.');
          if('end' in value)pmSpec.jumpRamp=value;else pmSpec.jump=value.value as number;
        }
        else if(op==='y'){
          const follow=this.peek()==='~';if(follow)this.p++;
          const value=zValue(follow?'z y~κ':'z memory y',follow?0:0.001,100000,!follow,follow?'y~1000 or y~1000>50':'y.4 or y3.5>1');
          if(follow){pmSpec.follow=true;if(value===undefined)pmSpec.leak=1000;else if('end' in value)pmSpec.leakRamp=value;else pmSpec.leak=value.value as number;}
          else{if(value===undefined)this.error('z memory y is a T60 in seconds (y.4), or y~κ to follow the loop (y~1000).');pmSpec.follow=false;if('end' in value)pmSpec.leakRamp=value;else pmSpec.leak=value.value as number;}
        }else{const c=this.peek();if(c==='m'){this.p++;pmSpec.source='memory';}else if(c==='n'){this.p++;pmSpec.source='noise';}else pmSpec.source='self';}
      }
      else if(op==='m'){this.p--;this.error('A MIDI field is m<channel> then n, v or g (or .n .v .g .cc74 …): instA=sm1.nvm1.v takes note and velocity from channel 1; write the channel right after m.');}
      else if(op===','){this.p--;this.error('A comma belongs inside a value (r2,3 · f5:i1,2), not between sounds; separate sounds with a space or a new line.');}
      else if(op==='!'){result.invert=!result.invert;}
      else this.error(`Unknown modifier '${op}'.`);
    }
    // A timed input effect defines its gate when no separate gate was written;
    // the eight-second input fallback must not swallow a short timed gesture.
    if(wave==='i'&&!explicitDuration){const timed=[result.freq,result.pan,result.volume,result.modulation,result.index,result.filter,result.delay,result.chop,result.reverb,...(result.spatial?.values??[])].filter(v=>v?.duration&&!v.followGate);if(timed.length){result.duration=Math.max(...timed.map(v=>v!.duration!));explicitDuration=true;}}
    if(!explicitDuration&&result.freq.sequence?.intrinsicDuration!==undefined){
      result.duration=result.freq.sequence.intrinsicDuration;
      result.totalDuration=result.duration;
      explicitDuration=true;
    }
    if(!explicitDuration)result.duration=Math.max(result.duration,result.pan.duration||0,result.volume.duration||0,result.modulation?.duration||0,result.index.duration||0,result.filter?.duration||0,result.delay?.duration||0,result.wet?.duration||0,result.pulseWidth?.duration||0,result.chop?.duration||0,result.reverb.duration||0,...(result.spatial?.values.map(v=>v.duration??0)??[]));
    if([result.freq,result.pan,result.volume,result.filter,result.chop,result.index].some(v=>v?.sequence)&&!explicitDuration)result.duration=(hasChords(result.freq.sequence)?4:1)*60/(hasChords(result.freq.sequence)&&!this.tempoExplicit?60:this.tempo);
    if(result.durationEnd!==undefined&&(![result.freq,result.pan,result.volume,result.filter,result.chop,result.index].some(v=>v?.sequence)||result.durationEnd<.001||result.durationPath?.some(t=>!Number.isFinite(t)||t<.001||t>MAX_TIME_SECONDS)))this.error('A time transition requires a parameter sequence and positive step durations.');
    result.gateExplicit=explicitDuration;result.to = this.p;
    if(pendingMutations.length){
      result.mutations=pendingMutations.map(m=>({
        from,
        to:result.to,
        algorithm:m.algorithm??'p',
        agent:true,
        target:m.target,
        ...(m.directive?{directive:m.directive}:{}),
        locus:m.locus,
        ...(m.seedText!==undefined?{seedText:m.seedText}:{}),
        ...(m.maxExpressions?{maxExpressions:m.maxExpressions}:{}),
        ...(m.interval?{interval:m.interval}:{}),
        ...(m.weightLevel?{weightLevel:m.weightLevel,weight:m.weight}:{}),
        ...(m.mode?{mode:m.mode}:{}),
      }));
    }
    // Inside a cloud a grain may be one sample long (an impulse); elsewhere a note lasts at least 1 ms.
    if (!(result.duration >= (compilingCloudBody?1e-5:.001) && result.duration <= MAX_TIME_SECONDS)) this.error(compilingCloudBody?'A grain lasts 0.00001–86400 seconds.':'Note duration must be between 0.001 and 86400 seconds.');
    if (!(offset >= 0 && offset <= 120)) this.error('Time offset must be between 0 and 120 seconds.');
    this.tempo=soundTempo;
    if(!forcedWave&&!sampleHead){const variant=this.variants.get(wave);if(variant?.wave===wave)this.paintInstrument(result,variant.suffix);}
    if(result.noteArp){
      const arp=result.noteArp;
      if(typeof result.freq.value!=='number'||result.freq.sequence||result.lyrics||result.sample||result.conv||!['s','t','a','q'].includes(result.wave)||!(result.duration>0))
        this.error("A note arpeggio needs a written tonal frequency and a gate, e.g. s220'1'arp7'/2)3.");
      const base=result.freq.value as number,unit=arpNoteUnitSeconds(arp,result.duration,this.tempo);
      const offsets=arpNoteOffsets(arp);
      const nodes:Ast[]=offsets.map((offset,index)=>({...result,freq:{value:base*2**(offset/12)},offset:result.offset+index*unit,duration:unit,noteArp:undefined}));
      return {kind:'shift',nodes,offset:0,from,to:this.p};
    }
    if(panPair!==undefined){
      const side=(value:unknown,i:number):unknown=>{
        if(Array.isArray(value))return value.map(v=>side(v,i));
        if(!value||typeof value!=='object')return value;
        const node=value as {kind?:string;name?:string;args?:unknown[]};
        if(node.kind==='call'&&node.name==='lr'&&Array.isArray(node.args)){
          if(node.args.length!==2)this.error('lr takes two formulas: lr(left,right).');
          return side(node.args[i],i);
        }
        return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,side(v,i)]));
      };
      const nodes=[-panPair,panPair].map((pan,i)=>({...(side(result,i) as typeof result),pan:{value:pan}}));
      return {kind:'shift',nodes,offset:0,from,to:this.p};
    }
    return result;
  }
}

const modes: Record<string, string> = { G: 'phyllotaxis', A: 'apomixis', S: 'stolon', H: 'apical', R: 'tropism', K: 'colonisation', B: 'boids' };
export const MAX_EVENTS = 4096;

type FunctionPoints={t:number;v:number}[];
/** Linear interpolation over a normalized GEN table; u is 0..1 across its own span. */
function genValueAt(points:FunctionPoints,u:number):number{
 const base=points[0].t,span=points.at(-1)!.t-base;
 if(span<=0)return points[0].v;
 if(u<=0)return points[0].v;
 if(u>=1)return points.at(-1)!.v;
 const read=base+u*span;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];
  if(read<=b.t){if(b.t===a.t)return b.v;return a.v+(b.v-a.v)*(read-a.t)/(b.t-a.t);}
 }
 return points.at(-1)!.v;
}
/**
 * y(t) = GEN(W(t)): compose a GEN table with a normalized pointer.
 * Numeric warps use the four-region LINEN pointer of Dahan's reconstruction
 * (0→.25→.5→.75→1 with attack, middle/2, middle/2, decay). A named pointer
 * function supplies arbitrary breakpoints; its times are normalized to 0..1 and
 * its values are the read position inside the GEN table.
 */
function warpFunctionPoints(fn:FunctionPoints,warp:{attack?:number;decay?:number;pointer?:string},map:(u:number)=>number,gate:number,pointer?:FunctionPoints){
 if(!(gate>0))throw Error('A time-warped function needs a positive gate.');
 const base=fn[0].t,span=fn.at(-1)!.t-base;
 if(!(span>0))throw Error('A time-warped function needs a positive time range.');
 let spec:{t:number;p:number}[];
 if(warp.pointer){
  if(!pointer)throw Error(`Unknown time-warp pointer '${warp.pointer}'. Define it as a function.`);
  const pbase=pointer[0].t,pspan=pointer.at(-1)!.t-pbase;
  if(!(pspan>0))throw Error('A time-warp pointer needs a positive time range.');
  spec=pointer.map(q=>({t:(q.t-pbase)/pspan,p:q.v}));
  if(spec.some((q,i)=>i&&q.t<spec[i-1].t))throw Error('Time-warp pointer times must be non-decreasing.');
  if(spec.some(q=>q.p<-1e-9||q.p>1+1e-9))throw Error('Time-warp pointer values must stay between 0 and 1 (the read position).');
 }else{
  const a=(warp.attack??0)/gate,d=(warp.decay??0)/gate;
  if(!Number.isFinite(a)||!Number.isFinite(d)||a<0||d<0)throw Error('Attack and decay must be zero or positive seconds.');
  if(a+d>1+1e-9)throw Error(`Attack plus decay (${((warp.attack??0)+(warp.decay??0)).toFixed(3)} s) exceeds the ${gate.toFixed(3)} s gate.`);
  const m=1-a-d;
  spec=[{t:0,p:0},{t:a,p:.25},{t:a+m/2,p:.5},{t:a+m,p:.75},{t:1,p:1}];
 }
 const knots=[...new Set(fn.map(q=>Math.max(0,Math.min(1,(q.t-base)/span))))].sort((x,y)=>x-y);
 const out:{time:number;value:number}[]=[];
 const push=(time:number,value:number)=>{const last=out.at(-1);if(last&&Math.abs(last.time-time)<1e-9){last.value=value;return;}out.push({time:Math.max(0,Math.min(gate,time)),value});};
 for(let i=0;i<spec.length-1;i++){
  const s0=spec[i],s1=spec[i+1];
  push(s0.t*gate,map(genValueAt(fn,s0.p)));
  if(s0.p===s1.p)continue;
  const dir=s1.p>s0.p?1:-1;
  const crossing=knots.filter(k=>dir>0?(k>s0.p+1e-12&&k<s1.p-1e-12):(k<s0.p-1e-12&&k>s1.p+1e-12));
  if(dir<0)crossing.reverse();
  for(const k of crossing)push((s0.t+(k-s0.p)/(s1.p-s0.p)*(s1.t-s0.t))*gate,map(genValueAt(fn,k)));
 }
 push(gate,map(genValueAt(fn,spec.at(-1)!.p)));
 return out;
}

/** A built-in env[] soundscape as a definition; its ranges point at the x[] that asked for it. */
function builtinEnvDefinition(name:EnvName,range:Range){
  const nodes=new Reader(`${name}=${ENV_PRESETS[name].sound}`).nodes();
  const relocate=(value:unknown):void=>{if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(relocate);return;}
    const node=value as Record<string,unknown>;if(typeof node.from==='number'&&typeof node.to==='number'){node.from=range.from;node.to=range.to;}for(const child of Object.values(node))relocate(child);};
  relocate(nodes);
  return nodes.find((node):node is Ast&{kind:'definition'}=>node.kind==='definition')!;
}
export interface CompileTrace { sequenceDurations?: number[]; expandGroups?: { open: number; close: number }[] }
/** True while a cloud body compiles: only there may random bounds move (they move across the cloud). */
let compilingCloudBody=false;
export function compile(source: string, seed = 3181, cycle = 0, elapsed = 0, allowSilence = false, trace?: CompileTrace, initialMorph?: Record<string, number>): CompiledScore {
  // sco[ … ] is a written score (sco package, SCO pod), not sound: blanked here, lines kept.
  if (source.includes('sco[')) source = maskScoBlocks(source);
  const stripped=stripScoreComments(normalizeScoreSeparators(source));
  const canonical = /!sx(?:\s|$)/.test(stripped)?stripped.trim():stripped.trim().replace(/\s+/g,' ');
  const midiExtract=extractMidiInstrumentSources(normalizeScoreSeparators(source));
  const result: CompiledScore = { events: [], feedback:[], outputBuses:[], duration: 0, canonical, seed: seed >>> 0, generator: null, visualization:'cube', viewMessages:[], lSystems:[], diagnostics: [] };
  if (source.length > 262144) return { ...result, diagnostics: [{ from: 0, to: source.length, message: 'Score exceeds 262,144 characters.' }] };
  const defs = new Map<string, Ast & {kind:'definition'}>();
  /** Every named expression in the score, so voices may read each other in a ring. */
  let definitionNames=new Set<string>();
  /** Their written text, so W(roll) can render a named voice on its own. */
  let definitionSources=new Map<string,string>();
  /** The latest moment a resonator still rings; a section starts after it. */
  let ringEnd=0;
  let plotRequest:{names:string[];range:Range}|undefined;
  let count = 24, mu = .08, spread = 1, control: Range | undefined;
  let boids: {sep:number;ali:number;coh:number;perception:number;vmax:number;speed?:number}|undefined;
  let growthMode:string|null=null;const usedGrowthModes=new Set<string>();
  let workBudget = 20000,growthInstance=0,chopPartnerDepth=0;
  const inputGains:Record<number,number>={};
  const functions=new Map<string,{t:number;v:number}[]>();
  const controls=new Map<string,ControlExpr>(),constants=new Map<string,number>();
  const livingExprs=new Map<string,ControlExpr>(),livingOrder:string[]=[];
  const livingNames=new Set<string>();
  const controlLibrary:ControlLibrary={definitions:controls,tables:functions,constants};
  let controlPointBudget=262144;
  let candidateControlId=0,activeMorph:Record<string,number>|undefined=initialMorph,perCandidateRest=false;
  let activeControl:ControlContext={seed:result.seed,cycle,event:0,time:elapsed,duration:1,random:new Map()};
  const eventControls=new Map<number,ControlContext>();
  const makeControl=(time:number,duration:number,node?:NoteEvent['node']):ControlContext=>({seed:result.seed,cycle,event:candidateControlId,time:elapsed+time,duration,random:activeControl.event===candidateControlId&&Math.abs(activeControl.time-(elapsed+time))<1e-9?activeControl.random:new Map(),morph:{...(activeMorph??{}),...(node?{x:node.x,y:node.y,z:node.z,...(nodeMorph??{})}: {})}});
  const dynamic=(s?:Setting):boolean=>!!(s?.control||s?.func&&controls.has(s.func)||s?.warp?.pointer&&controls.has(s.warp.pointer));

  let sequenceMode:SequenceMode='articulated',tuning:Tuning|undefined,root=110,map:string|undefined,mapB:string|undefined,mapAt=0.5,mapWidth=0.25,heredity:number|undefined,hereditySlots:string[]|undefined,walk='born';
  /** Weight of the second route for the node being emitted (0 = first route, 1 = second). */
  let axisWeight:number|undefined;
  /** Genealogy of the node being emitted: gen, born, energy, kin. */
  let nodeMorph:Record<string,number>|undefined;
  let apomicticScopeDepth=0,restDraw=0,repeatDraw=0;
  let parameterDraw=0,sequenceDraw=0,inheritedGate:number|undefined;
  const futures:{name:string;every:number;count:number;shift:number}[]=[];
  const phases:{name:string;ramp:Ramp}[]=[];
  /** Nominal ends of phased cells: their tails may cross the loop boundary without moving the loop clock. */
  const phaseNominalEnds=new WeakMap<NoteEvent,number>();
  const fail = (n: Range, message: string): never => { throw new SyntaxIssue(n.from, n.to, message); };
  const settingValue = (v: Value, args: number[]) => {if(typeof v==='number')return v;if('parameter'in v)return args[v.parameter];result.randomTimeSource=source;return v.choices[Math.min(v.choices.length-1,Math.floor(durationForCycle([0,v.choices.length],result.seed,2000000+parameterDraw++,cycle)))];};
  const controlSettingRamp=(s:Setting,args:number[],n:Range,gate=activeControl.duration):Ramp=>{
    try{const expr:ControlExpr=s.control??(s.warp?.pointer&&controls.has(s.warp.pointer)?{kind:'call',name:s.func!,args:[{kind:'name',name:s.warp.pointer}]}:{kind:'name',name:s.func!});const context={...activeControl,duration:gate};
      if(controlRate(expr,controlLibrary)!=='constant')result.randomTimeSource=source;
      const ramp=controlRamp(expr,context,controlLibrary,'inline:'+n.from+':'+JSON.stringify(expr));controlPointBudget-=ramp.points?.length??1;if(controlPointBudget<0)fail(n,'Control automation exceeds the 262144-point compilation budget. Shorten the patch or reduce overlapping controls.');const low=settingValue(s.value,args),high=s.end===undefined?undefined:settingValue(s.end,args);
      const map=(v:number)=>high===undefined?low*v:low+(high-low)*v;const values=[ramp.start,ramp.end,...(ramp.points?.map(p=>p.value)??[])].map(map);
      if(s.controlBounds&&values.some(v=>v<s.controlBounds![0]||v>s.controlBounds![1]))fail(n,'A control function is outside the parameter range; use clip(value,min,max).');
      return {...ramp,start:map(ramp.start),end:map(ramp.end),points:ramp.points?.map(p=>({...p,value:map(p.value)}))};
    }catch(error){if(error instanceof SyntaxIssue)throw error;return fail(n,error instanceof Error?error.message:String(error));}
  };
  const onsetControl=(expr:ControlExpr,n:Range,context=activeControl):number=>{try{if(controlRate(expr,controlLibrary)!=='constant')result.randomTimeSource=source;return controlValue(expr,{...context,u:0},controlLibrary,'onset:'+n.from);}catch(error){return fail(n,error instanceof Error?error.message:String(error));}};
  const chanceAt=(expr:ControlExpr|undefined,fallback:number,n:Range,context=activeControl)=>{if(!expr)return fallback;result.randomTimeSource=source;const chance=onsetControl(expr,n,context);if(chance<0||chance>1)fail(n,'Probability controls are fractions 0–1; use clip(value,0,1).');return chance;};
  const functionRamp = (s: Setting, args: number[], n: Range, gate?: number): Ramp => {
    if(s.func&&controls.has(s.func))return controlSettingRamp(s,args,n,gate);
    if(s.warp?.pointer&&controls.has(s.warp.pointer)){const expr:ControlExpr={kind:'call',name:s.func!,args:[{kind:'name',name:s.warp.pointer}]};return controlSettingRamp({...s,control:expr},args,n,gate);}
    const fn=functions.get(s.func!);if(!fn)fail(n,`Unknown function '${s.func}'. Define it first, e.g. ${s.func}=[0:0 1:1 2:0].`);
    const low=settingValue(s.value,args);if(!Number.isFinite(low))fail(n,'A function needs a numeric magnitude, e.g. v4['+s.func+'].');
    const high=s.end===undefined?undefined:settingValue(s.end,args);
    if(high!==undefined&&!Number.isFinite(high))fail(n,'A function needs finite endpoints.');
    const base=fn![0].t,span=fn!.at(-1)!.t-base;
    const map=(value:number)=>high===undefined?(low as number)*value:(low as number)+((high as number)-(low as number))*value;
    if(s.warp){
      if(gate===undefined)fail(n,'A time-warped function needs a gate, e.g. v2[amp;1,2]\'4.');
      const pointer=s.warp.pointer?functions.get(s.warp.pointer):undefined;
      if(s.warp.pointer&&!pointer)fail(n,`Unknown time-warp pointer '${s.warp.pointer}'. Define it as a function, e.g. ptr=[0:0 1:1].`);
      const seconds=(value:Value|undefined)=>value===undefined?0:settingValue(value,args);
      try{const points=warpFunctionPoints(fn!,{attack:seconds(s.warp.attack),decay:seconds(s.warp.decay),pointer:s.warp.pointer},map,gate!,pointer);return {start:points[0].value,end:points.at(-1)!.value,duration:gate!,points};}
      catch(error){if(error instanceof SyntaxIssue)throw error;fail(n,error instanceof Error?error.message:String(error));}
    }
    const points=fn!.map(q=>({time:q.t-base,value:map(q.v as number)}));
    return {start:points[0].value,end:points.at(-1)!.value,duration:span,points};
  };
  const resolve = (s: Setting, args: number[], n: Range): Ramp => {
    const get = (v: Value) => settingValue(v,args);
    if(s.control)return controlSettingRamp(s,args,n,(n as {duration?:number}).duration);
    if(s.func)return functionRamp(s,args,n,(n as unknown as {duration?:number}).duration);
    if(s.contour){try{const c=s.contour,values=c.values.map((v,i)=>{const range=c.ranges?.[i]??s.random?.[i];if(range){result.randomTimeSource=source;const id=1000000+parameterDraw++;return c.logarithmic?frequencyForCycle(range,result.seed,id,cycle):durationForCycle(range,result.seed,id,cycle);}return get(v);});if(c.bounds&&values.some(v=>v<c.bounds![0]||v>c.bounds![1]))fail(n,'A contour waypoint is outside the parameter range.');if(c.control)return parameterContour(values,c.times,c.reverse,s.exponential);const ramp=intensityContour(values,c.times);if(!s.exponential)return ramp;if(!(ramp.start>0&&ramp.end>0))fail(n,'Exponential intensity ^ needs positive endpoints.');return {...ramp,exponential:true};}catch(error){if(error instanceof SyntaxIssue)throw error;fail(n,error instanceof Error?error.message:String(error));}}
    let start = get(s.value), end = s.end === undefined ? start : get(s.end);if(s.random){result.randomTimeSource=source;const id=1000000+parameterDraw++;if(s.random[0])start=durationForCycle(s.random[0],result.seed,id,cycle);end=s.end===undefined?start:s.random[1]?durationForCycle(s.random[1],result.seed^0xabc,id,cycle):end;}
    if (!Number.isFinite(start) || !Number.isFinite(end)) fail(n, 'Missing function argument.');
    if(s.exponential&&!(start>0&&end>0))fail(n,'Exponential sweep ^ needs positive endpoints.');
    return { start, end, duration: s.duration ?? 0,...(s.exponential?{exponential:true}:{}),...(s.step?{step:true}:{}),...(s.points?{points:s.points}:{}) };
  };
  const resolveSpatial=(setting:SpatialSetting,args:number[],range:Range,duration:number):SpatialPan=>{
    if(!result.speakers)fail(range,'Spatial p needs !spk[[1 x y z] [2 x y z] ...].');
    if(setting.route){const route=setting.route,speakers=result.speakers!;if(route.some(id=>!speakers.some(s=>s.id===id)))fail(range,'Raw p paths need declared speaker IDs.');return {mode:'outputs',values:speakers.map(s=>{const values=route.map(id=>s.id===id?9:0),points=values.map((value,i)=>({time:route.length>1?duration*i/(route.length-1):0,value}));return {start:values[0],end:values.at(-1)!,duration:route.length>1?duration:0,...(route.length>1?{points}:{})};})};}
    if(setting.mode==='outputs'&&setting.values.length!==result.speakers!.length)fail(range,'p[o ...] needs exactly one gain per declared speaker, in row order.');
    const values=setting.values.map(v=>{const ramp=dynamic(v)?controlSettingRamp(v,args,range,duration):resolve(v,args,range);if([ramp.start,ramp.end,...(ramp.points?.map(p=>p.value)??[])].some(x=>setting.mode==='xyz'?x< -1||x>1:x<0||x>9))fail(range,setting.mode==='xyz'?'Spatial XYZ is -1 to 1.':'Output gains are 0–9.');return v.followGate?fitRampDuration(ramp,duration):ramp;});
    return {mode:setting.mode,values};
  };
  const pushMutation=(m:MutationRegion)=>{
    result.mutations??=[];
    const key=(r:MutationRegion)=>r.locus?`${r.locus.from}:${r.locus.to}`:`${r.from}:${r.to}`;
    if(!result.mutations.some(r=>key(r)===key(m)))result.mutations.push(m);
  };
  const ACCENT_BOOST = 1.7;
  const scaleAccentVolume = (vol: Ramp, isAccent: boolean, hasAnyAccent: boolean, boost = ACCENT_BOOST, ceiling = boost): Ramp => {
    if (!hasAnyAccent) return vol;
    const peak = Math.max(vol.start, vol.end, ...(vol.points?.map(p => p.value) ?? []));
    if (peak <= 0) return vol;
    const factor = peak * ceiling <= 9
      ? (isAccent ? boost : 1)
      : (isAccent ? 9 / peak : 9 / (peak * ceiling));
    if (factor === 1) return vol;
    return {
      ...vol,
      start: Math.min(9, vol.start * factor),
      end: Math.min(9, vol.end * factor),
      ...(vol.points ? { points: vol.points.map(p => ({ ...p, value: Math.min(9, p.value * factor) })) } : {}),
    };
  };
  const realizeTalea = (
    sourceEvents: NoteEvent[],
    taleaSpec: { raw: string; modulor?: number; rawOffset?: number },
    defaultOnePassSpan: number,
    onsetBase: number,
    spliceAt: number,
    exprNode: Range,
    rerollSingleFreq = false
  ): { events: NoteEvent[]; totalSpan: number } => {
    const { raw, modulor, rawOffset } = taleaSpec;
    const nodes = parseTaleaPattern(raw, rawOffset ?? 0);
    const onePassSpan = modulor !== undefined ? modulor : defaultOnePassSpan;
    const onePassSteps = flattenTaleaPattern(nodes, onePassSpan);
    const orderedSource = [...sourceEvents].sort((a, b) => a.t - b.t || a.id - b.id);
    const colorGroups: NoteEvent[][] = [];
    for (const ev of orderedSource) {
      const prev = colorGroups.at(-1);
      if (prev && Math.abs(ev.t - prev[0].t) < 1e-7) prev.push(ev);
      else colorGroups.push([ev]);
    }
    const gcdNum = (a: number, b: number): number => (b ? gcdNum(b, a % b) : a);
    const C = colorGroups.length;
    const H = onePassSteps.filter(s => s.kind === 'hit' || s.kind === 'accent' || s.kind === 'random').length;
    const hasRandomStep = onePassSteps.some(s => s.kind === 'random');
    const hasAccentStep = onePassSteps.some(s => s.kind === 'accent');
    const accentCeiling = hasAccentStep
      ? Math.max(...onePassSteps.filter(s => s.kind === 'accent').map(s => s.boost ?? ACCENT_BOOST))
      : ACCENT_BOOST;
    if (hasRandomStep) result.randomTimeSource = source;
    const maxGroupSize = Math.max(1, ...colorGroups.map(g => g.length));
    const maxPasses = Math.max(1, Math.min(32, Math.floor(MAX_EVENTS / Math.max(1, H * maxGroupSize))));
    const passes = C > 1 && H > 0 ? Math.min(maxPasses, C / gcdNum(C, H)) : 1;
    const totalSpan = onePassSpan * passes;
    const newEvents: NoteEvent[] = [];
    let srcIdx = 0;
    let lastSoundingGroup: NoteEvent[] | undefined;
    const syllablesCache = new Map<string, ReturnType<typeof splitLyricSyllables>>();
    const taleaDraw = sequenceDraw++;
    let stepSerial = 0;
    for (let pass = 0; pass < passes; pass++) {
      const passOffset = pass * onePassSpan;
      for (const step of onePassSteps) {
        const stepIdx = stepSerial++;
        const effectiveKind: 'hit' | 'accent' | 'rest' | 'tie' =
          step.kind === 'random'
            ? (durationForCycle([0, 1], result.seed, 500000 + taleaDraw * 512 + stepIdx, cycle) < (step.chance ?? 0.5) ? 'hit' : 'rest')
            : step.kind;
        const absOffset = passOffset + step.offset;
        if (effectiveKind === 'hit' || effectiveKind === 'accent') {
          if (!colorGroups.length) continue;
          const group = colorGroups[srcIdx % colorGroups.length];
          const hitIdx = srcIdx++;
          const evDur = step.staccato ? Math.max(0.02, step.dur * 0.3) : step.dur;
          const u0 = totalSpan > 0 ? absOffset / totalSpan : 0;
          const u1 = totalSpan > 0 ? (absOffset + evDur) / totalSpan : 1;
          const emittedGroup: NoteEvent[] = [];
          for (const proto of group) {
            const id = spliceAt + newEvents.length;
            const pan = proto.pan.duration > 0 && proto.pan.start !== proto.pan.end
              ? { start: proto.pan.start + (proto.pan.end - proto.pan.start) * u0, end: proto.pan.start + (proto.pan.end - proto.pan.start) * u1, duration: evDur }
              : proto.pan;
            const evFreq = rerollSingleFreq && proto.freqRange
              ? (() => { const f = frequencyForCycle([proto.freqRange[0], proto.freqRange[1]], result.seed, id, cycle); return { start: f, end: f, duration: 0 }; })()
              : proto.freq;
            let sylLyrics = proto.lyrics;
            if (proto.lyrics) {
              let syls = syllablesCache.get(proto.lyrics.text);
              if (!syls) { syls = splitLyricSyllables(proto.lyrics.text); syllablesCache.set(proto.lyrics.text, syls); }
              const syl = syls[hitIdx % syls.length];
              sylLyrics = { ...proto.lyrics, from: syl.from, to: syl.to };
            }
            const baseTraces = (proto.traces ?? []).map(tr =>
              rawOffset !== undefined && tr.from === exprNode.from && tr.to === exprNode.to && rawOffset - 2 > exprNode.from
                ? { from: tr.from, to: rawOffset - 2 }
                : tr
            );
            const traces = step.from !== undefined && step.to !== undefined && step.to > step.from
              ? [...baseTraces, { from: step.from, to: step.to }]
              : baseTraces;
            const newEv: NoteEvent = {
              ...proto,
              id,
              t: onsetBase + absOffset,
              dur: evDur,
              freq: evFreq,
              pan,
              traces,
              ...(sylLyrics ? { lyrics: sylLyrics } : {}),
              volume: scaleAccentVolume(proto.volume, effectiveKind === 'accent', hasAccentStep, effectiveKind === 'accent' ? (step.boost ?? ACCENT_BOOST) : 1, accentCeiling),
            };
            newEvents.push(newEv);
            emittedGroup.push(newEv);
          }
          lastSoundingGroup = step.staccato ? undefined : emittedGroup;
        } else if (effectiveKind === 'tie') {
          if (lastSoundingGroup) {
            const tieEnd = onsetBase + absOffset + step.dur;
            for (const ev of lastSoundingGroup) {
              ev.dur = Math.max(ev.dur, tieEnd - ev.t);
              if (step.from !== undefined && step.to !== undefined && step.to > step.from) {
                ev.traces = [...ev.traces, { from: step.from, to: step.to }];
              }
            }
          }
        } else {
          lastSoundingGroup = undefined;
        }
      }
    }
    return { events: newEvents, totalSpan };
  };
  let condDraw = 0;
  const clampNum = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const mapRamp = (r: Ramp, fn: (v: number) => number): Ramp => ({
    ...r,
    start: fn(r.start),
    end: fn(r.end),
    ...(r.points ? { points: r.points.map(p => ({ ...p, value: fn(p.value) })) } : {}),
  });
  const fitCondRamp = (r: Ramp, s: Setting | undefined, dur: number): Ramp =>
    dynamic(s)?r:s?.followGate || s?.contour?.control || s?.func ? fitRampDuration(r, dur) : r;
  /** A body kept as text receives its * arguments here, as literal numbers. */
  const fillArgs=(text:string,args:number[],n:Range)=>text.replace(/\u0001(\d+)\u0001/g,(_,k)=>{const v=args[Number(k)];if(v===undefined||!Number.isFinite(v))fail(n,'This body reads an argument *: define it as a voice and call it with a value, e.g. cl=M*(s440\'o20eG)\'1 then cl40.');return String(Math.round(v*1e6)/1e6);});
  const argAt=(args:number[],index:number,n:Range)=>{const v=args[index];if(v===undefined||!Number.isFinite(v))fail(n,'An argument * needs a value: define a voice and call it, e.g. rs220.');return v;};
  /** Resonator modes in Hz: degrees follow the tuning and root in force where j[…] is written. */
  const resolveResonator=(res:ResonatorAst,n:Range,args:number[]=[]):import('./types').ResonatorSpec=>{
    const ringArg=res.ringParam!==undefined?argAt(args,res.ringParam,n):undefined,dryArg=res.dryParam!==undefined?argAt(args,res.dryParam,n):undefined;
    if(ringArg!==undefined&&!(ringArg>=.01&&ringArg<=60))fail(n,'Resonator ring is 0.01–60 seconds to fall 60 dB.');
    if(dryArg!==undefined&&!(dryArg>=0&&dryArg<=1))fail(n,'The dry part of a resonator is 0–1.');
    res={...res,ring:ringArg??res.ring,dry:dryArg??res.dry,modes:res.modes.map(m=>m.param!==undefined?{...m,value:argAt(args,m.param,n)}:m)};
    const hz=(degree:number)=>{try{return degreeHz(degree-1,tuning??parseTuning('12'),root);}catch(error){return fail(n,error instanceof Error?error.message:String(error));}};
    const modes=res.modes.map(m=>{
      const base={amp:m.amp??1,ring:m.ring??res.ring};
      if(m.random){
        // j[220 ?]: drawn per event and loop in the engine; degrees become their Hz in the tuning in force.
        if('choices'in m.random){const freqChoices=m.random.choices.map(c=>res.degrees?hz(c):c);if(freqChoices.some(f=>!(f>=20&&f<=20000)))fail(n,'Resonator modes are 20–20000 Hz.');return {freq:freqChoices[0],freqChoices,...base};}
        const freqRange=m.random.range;return {freq:Math.sqrt(freqRange[0]*freqRange[1]),freqRange,...base};
      }
      const freq=res.degrees?hz(m.value):m.value;
      if(!(freq>=20&&freq<=20000))fail(n,'Resonator modes are 20–20000 Hz.');return {freq,...base};});
    return {kind:res.comb?'comb':'modal',modes,dry:res.dry};
  };
  /** W(…): the source compiles on its own (a named voice brings its definitions) and must not need live input. */
  const wavesetBodies=new Map<string,CompiledScore>();
  const resolveWaveset=(w:WavesetAst,n:Range,args:number[]=[]):{spec:import('./types').WavesetSpec;estimate:number}=>{
    w={...w,body:fillArgs(w.body,args,n),ops:{...w.ops}};
    if(w.params){const p=w.params,o=w.ops;
      if(p.repeat!==undefined){const k=Math.round(argAt(args,p.repeat,n));if(k<1||k>64)fail(n,'Repeat each gene 1–64 times: W(…)3.');o.repeat=k;}
      if(p.shrink!==undefined){const k=Math.round(argAt(args,p.shrink,n));if(k<2||k>64)fail(n,'Keep one gene in 2–64: W(…)/3.');o.shrink=k;}
      if(p.omit!==undefined){const k=argAt(args,p.omit,n);if(!(k>=0&&k<=10))fail(n,'Delete genes with ~?0 to ~?10 (tenths).');o.omit=k/10;}
      if(p.average!==undefined){const k=argAt(args,p.average,n);if(!(k>=0&&k<=100))fail(n,'Average 0–100%.');o.average=k/100;}
      if(p.mutation!==undefined){const k=argAt(args,p.mutation,n);if(!(k>=0&&k<=1))fail(n,'Waveset mutation ^* is 0–1.');o.mutation=k;}}
    const named=/^[a-z_][A-Za-z0-9_]*$/.test(w.body)&&definitionSources.has(w.body);
    // The source keeps the score's aliases, tempo and stretch setting: W(s[@v glass:0]'1) needs @v.
    const context=[...midiExtract.source.matchAll(/^[ \t]*(?:@[A-Za-z0-9_-]+[ \t]*=.*|!(?:b\d[\d.]*|stretch=\w+))[ \t]*$/gm)].map(m=>m[0].trim()).join('\n');
    const text=(context?context+'\n':'')+(named?[...definitionSources.values()].join('\n')+'\n'+w.body:w.body);
    // A W inside a growth inherits the node's morphology: each node renders its own genome.
    const morph=activeControl.morph&&Object.keys(activeControl.morph).length?{...activeControl.morph}:undefined;
    const cacheKey=morph?text+'|'+JSON.stringify(morph):text;
    let body=wavesetBodies.get(cacheKey);
    if(!body){body=compile(text,seed,0,0,false,undefined,morph);wavesetBodies.set(cacheKey,body);}
    if(body.diagnostics.length){const d=body.diagnostics[0];if(named)fail(n,'In the voice '+w.body+': '+d.message);throw new SyntaxIssue(w.bodyFrom+d.from,w.bodyFrom+d.to,'In the waveset source: '+d.message);}
    if(!body.events.length)fail(n,"A waveset source must sound: W(s[@v glass:0]'1), W(s220'1) or W(roll).");
    if(body.events.some(e=>e.inputChannel||e.paramMods?.some(m=>m.link.kind==='input')))fail(n,'Recording the live input into a genome (W(i1\'4)) is the next step; for now W takes a sound, a sample or a named voice.');
    const g=Math.max(1,w.generations),grow=(w.ops.repeat??1)/(w.ops.shrink??1);
    return {spec:{source:text,ops:w.ops,generations:g,gateExplicit:false,...(morph?{morph}:{})},estimate:Math.min(120,Math.max(.01,body.duration*grow))};
  };
  /** A cloud's body is compiled on its own: one sound whose randomness every grain redraws. */
  const scrubArgs=(sample:import('./sequences').SampleSpec,args:number[],n:Range):import('./sequences').SampleSpec=>!sample.scrub?.some(st=>st.posParam!==undefined)?sample:{...sample,scrub:sample.scrub.map(st=>{if(st.posParam===undefined)return st;const pos=argAt(args,st.posParam,n);if(!(pos>=0&&pos<=1))fail(n,'A scrub position is 0..1 (fraction of the file).');const {posParam,...rest}=st;return {...rest,pos};})};
  const resolveCloud=(cloud:{async:boolean;density:Setting;body:string;bodyFrom:number},args:number[],n:Range,duration:number):import('./types').CloudSpec=>{
    let density=resolve(cloud.density,args,n);if(cloud.density.followGate)density=fitRampDuration(density,duration);
    if([density.start,density.end,...(density.points?.map(p=>p.value)??[])].some(v=>!(v>=.1&&v<=4000)))fail(n,'Cloud density is 0.1–4000 grains per second.');
    const previous=compilingCloudBody;compilingCloudBody=true;let body:CompiledScore;try{body=compile(fillArgs(cloud.body,args,n),seed,0,0,false,undefined,activeControl.morph);}finally{compilingCloudBody=previous;}
    if(body.diagnostics.length){const d=body.diagnostics[0];throw new SyntaxIssue(cloud.bodyFrom+d.from,cloud.bodyFrom+d.to,'In the cloud: '+d.message);}
    if(body.events.length!==1)fail(n,'A cloud grain is one sound; a list or a group gives several. Draw the variety with ?, e.g. M40(s?[300:3000]\'o20eG).');
    const grain=body.events[0];if(grain.paramMods?.some(m=>m.target==='pitch'))fail(n,'Exponential pitch sources are not supported inside cloud grains.');if(grain.pulseWidth)fail(n,'Pulse width in cloud grains is not supported yet; use a plain q voice.');
    if(!'staqn'.includes(grain.wave)||grain.sample||grain.lyrics||grain.cloud||grain.fmModulators||grain.subModulators)fail(n,'A grain is s t a q or n, optionally with one FM modulator.');
    if(grain.dur>30)fail(n,'A grain lasts at most 30 seconds.');
    return {density,async:cloud.async,grain};
  };
  /** Resolve a modulation chain. Without i the depth equals the centre (full modulation); pan defaults to 1. */
  const resolveModLink=(link:ModLinkAst,args:number[],n:Range,duration:number,center:Ramp|undefined,first:boolean,depth=0):import('./types').ModLink=>{
    if(depth>63)fail(n,'A modulation chain holds at most 64 links.');
    const own=(s:Setting|undefined)=>s?fitCondRamp(dynamic(s)?controlSettingRamp(s,args,n,duration):resolve(s,args,n),s,duration):undefined;
    const fallback:Ramp=first?(center??{start:1,end:1,duration:0}):{start:1,end:1,duration:0};
    const d=own(link.depth)??fallback;
    if(link.kind==='formula'){
      try{
        const inputs:import('./types').SignalInput[]=[];
        const expression=signalFormula(link.expression,controlLibrary,name=>{
          if(name==='t'||name==='u')return;
          if(livingNames.has(name)){
            if(!inputs.some(input=>input.kind==='living'&&input.name===name))inputs.push({kind:'living',name});
            return;
          }
          const channel=/^i[1-8]$/.test(name)?Number(name.slice(1)):undefined;
          if(!channel&&(!definitionNames.has(name)||controls.has(name)||functions.has(name)))throw Error(`No audio source $${name}; use a named voice, living $${name}=[=…], or $i1–$i8. Read a recipe by its bare name.`);
          if(!inputs.some(input=>input.kind==='voice'?input.name===name:input.kind==='input'?`i${input.channel}`===name:false))inputs.push(channel?{kind:'input',channel}:{kind:'voice',name});
        },livingNames);
        if(inputs.length>8)fail(n,'An audio formula reads at most 8 sources.');
        return {kind:'formula',expression,inputs,depth:d};
      }catch(error){return fail(n,error instanceof Error?error.message:String(error));}
    }
    if([d.start,d.end,...(d.points?.map(p=>p.value)??[])].some(v=>!Number.isFinite(v)))fail(n,'Modulation depth must be a finite number.');
    if(link.kind==='osc'){
      const rate=own(link.rate)!;
      if([rate.start,rate.end,...(rate.points?.map(p=>p.value)??[])].some(v=>!(v>0&&v<=20000)))fail(n,'A modulator rate is above 0 and at most 20000 Hz.');
      return {kind:'osc',wave:link.wave,rate,depth:d,...(link.next?{next:resolveModLink(link.next,args,n,duration,undefined,false,depth+1)}:{})};
    }
    if(link.kind==='noise'){
      const hold=own(link.hold);
      if(hold&&[hold.start,hold.end].some(v=>!(v>=.1&&v<=1000)))fail(n,'A hold clock runs at 0.1–1000 Hz.');
      return {kind:'noise',color:link.color,depth:d,...(hold?{hold}:{})};
    }
    if(link.kind==='voice'){
      if(!definitionNames.has(link.name))fail(n,`No voice named ${link.name}; define it, e.g. ${link.name}=(n2v3'4).`);
      return {kind:'voice',name:link.name,depth:d};
    }
    if(link.kind==='midi')return {kind:'midi',channel:link.channel,field:link.field,depth:d};
    return {kind:'input',channel:link.channel,depth:d};
  };
  /** Resolve a recursive FM operator tree; GEN functions on an index fit the gate. */
  const resolveFmOperator = (op: FmOperatorAst, args: number[], n: Range, duration: number): FmOperator => {
    const freq=resolve(op.freq,args,n);
    if([freq.start,freq.end].some(v=>!Number.isFinite(v)||v<.1||v>12000))fail(n,'FM modulator frequency must be 0.1–12000 Hz.');
    const index=resolve(op.index,args,n);
    if([index.start,index.end,...(index.points?.map(point=>point.value)??[])].some(v=>v<0||v>20))fail(n,'FM index i must be between 0 and 20.');
    const modulators=op.modulators?.map(child=>resolveFmOperator(child,args,n,duration));
    return {wave:op.wave,freq,index:fitCondRamp(index,op.index,duration),...(modulators?{modulators}:{})};
  };
  const countFmOperators = (list: FmOperatorAst[] | undefined): number => list ? list.reduce((sum,op)=>sum+1+countFmOperators(op.modulators),0) : 0;
  const applySpecToEvent = (ev: NoteEvent, spec: ConditionalSpec, args: number[], exprNode?: Range) => {
    activeControl=eventControls.get(ev.id)??makeControl(ev.t,ev.dur,ev.node);
    if (exprNode && ev.traces?.length) {
      ev.traces = ev.traces.map(tr =>
        tr.from === exprNode.from && tr.to === exprNode.to && spec.from > exprNode.from
          ? { from: tr.from, to: spec.from }
          : tr
      );
    }
    ev.traces = [...(ev.traces ?? []), { from: spec.from, to: spec.to }];
    if (spec.silence) {
      ev.restGates = [...(ev.restGates ?? []), { key: 0, chance: 1 }];
      ev.volume = { start: 0, end: 0, duration: 0 };
      return;
    }
    if (spec.durSet !== undefined) ev.dur = Math.max(0.01, spec.durSet);
    if (spec.durMul !== undefined) ev.dur = Math.max(0.01, ev.dur * spec.durMul);
    if (spec.staccato) ev.dur = Math.max(0.015, ev.dur * 0.3);
    const pitchMul = (spec.pitchOctave !== undefined ? 2 ** spec.pitchOctave : 1) * (spec.pitchMul ?? 1);
    if (spec.pitchHz !== undefined) {
      const target = clampNum(spec.pitchHz * pitchMul, ev.sample ? 1 : 20, 20000);
      ev.freq = { start: target, end: target, duration: 0 };
      if (ev.sample) ev.sampleExplicitFreq = true;
    } else if (pitchMul !== 1) {
      const minHz = ev.sample ? 1 : 20;
      if (ev.sample && !ev.sampleExplicitFreq) {
        ev.sampleExplicitFreq = true;
        ev.freq = { start: clampNum(220 * pitchMul, minHz, 20000), end: clampNum(220 * pitchMul, minHz, 20000), duration: 0 };
      } else if (ev.wave !== 'n' && ev.wave !== 'i') {
        ev.freq = mapRamp(ev.freq, v => clampNum(v * pitchMul, minHz, 20000));
      }
      if (!ev.sample && !spec.modulator && ev.modulation) {
        ev.modulation = mapRamp(ev.modulation, v => clampNum(v * pitchMul, 0.1, 12000));
        if (ev.subModulators) {
          ev.subModulators = ev.subModulators.map(sm => ({
            ...sm,
            freq: mapRamp(sm.freq, v => clampNum(v * pitchMul, 0.1, 12000)),
          }));
        }
      }
    }
    if (spec.wave && !ev.sample && ev.wave !== 'i') {
      ev.wave = spec.wave;
      ev.waveOptions = undefined;
    }
    if (spec.modulator && ev.wave !== 'n' && ev.wave !== 'i') {
      ev.modulatorWave = spec.modulator.wave;
      ev.modulation = fitCondRamp(resolve(spec.modulator.freq, args, spec), spec.modulator.freq, ev.dur);
      if (ev.sample && !ev.vocoderMix) ev.vocoderMix = { start: 9, end: 9, duration: 0 };
    }
    if (spec.index) ev.index = fitCondRamp(resolve(spec.index, args, spec), spec.index, ev.dur);
    if (spec.indexMul !== undefined) ev.index = mapRamp(ev.index, v => clampNum(v * spec.indexMul!, 0, 20));
    if (spec.indexAdd !== undefined) ev.index = mapRamp(ev.index, v => clampNum(v + spec.indexAdd!, 0, 20));
    if (spec.wet) ev.vocoderMix = fitCondRamp(resolve(spec.wet, args, spec), spec.wet, ev.dur);
    if (spec.volume) ev.volume = fitCondRamp(resolve(spec.volume, args, spec), spec.volume, ev.dur);
    const volMul = (spec.volumeMul ?? 1) * (spec.accent ? ACCENT_BOOST : 1);
    if (volMul !== 1 || spec.volumeAdd !== undefined) {
      const add = spec.volumeAdd ?? 0;
      ev.volume = mapRamp(ev.volume, v => clampNum(v * volMul + add, 0, 9));
    }
    if (spec.pan) {
      const p = fitCondRamp(resolve(spec.pan.setting, args, spec), spec.pan.setting, ev.dur);
      ev.pan = spec.pan.random ? panForCycle(p, spec.pan.random, result.seed, ev.id, cycle, ev.dur) : p;
    }
    if (spec.vowels) ev.vowels = spec.vowels;
    if (spec.filter) {
      ev.filter = fitCondRamp(resolve(spec.filter, args, spec), spec.filter, ev.dur);
      ev.filterType = spec.filterType && spec.filterType !== 'lowpass' ? spec.filterType : undefined;
      ev.filterQ = spec.filterQ;
    }
    if(spec.delay)ev.combDecay=spec.combDecay;
    if (spec.delay) ev.delay = fitCondRamp(resolve(spec.delay, args, spec), spec.delay, ev.dur);
    if (spec.reverb) {
      const rev = fitCondRamp(resolve(spec.reverb, args, spec), spec.reverb, ev.dur);
      ev.reverb = Math.max(rev.start, rev.end, ...(rev.points?.map(p => p.value) ?? []));
      ev.reverbRamp = rev.duration ? rev : undefined;
      applyRoom(ev,spec);
    }
    if (spec.chop) {
      const chp = fitCondRamp(resolve(spec.chop, args, spec), spec.chop, ev.dur);
      ev.chop = chp.start;
      ev.chopRamp = chp.duration ? chp : undefined;
    }
    if (spec.envelope) ev.envelope = spec.envelope;
  };
  const applySpecToCircuit = (circuit: import('./types').FeedbackCircuit, spec: ConditionalSpec, args: number[]) => {
    if (spec.silence) {
      circuit.volume = { start: 0, end: 0, duration: 0 };
      return;
    }
    const pitchMul = (spec.pitchOctave !== undefined ? 2 ** spec.pitchOctave : 1) * (spec.pitchMul ?? 1);
    if (pitchMul !== 1) {
      circuit.delay = mapRamp(circuit.delay, v => clampNum(v / pitchMul, MIN_DELAY_SECONDS, MAX_DELAY_SECONDS));
      if (circuit.delayRight) {
        circuit.delayRight = mapRamp(circuit.delayRight, v => clampNum(v / pitchMul, MIN_DELAY_SECONDS, MAX_DELAY_SECONDS));
      }
    }
    if (spec.filter) {
      const f = resolve(spec.filter, args, spec);
      if (f.start <= 9 && f.end <= 9) circuit.filter = fitCondRamp(f, spec.filter, circuit.dur);
    }
    if (spec.volume) circuit.volume = fitCondRamp(resolve(spec.volume, args, spec), spec.volume, circuit.dur);
    const volMul = (spec.volumeMul ?? 1) * (spec.accent ? ACCENT_BOOST : 1);
    if (volMul !== 1 || spec.volumeAdd !== undefined) {
      const add = spec.volumeAdd ?? 0;
      circuit.volume = mapRamp(circuit.volume, v => clampNum(v * volMul + add, 0, 9));
    }
  };
  const applyConditionalSpecs = (
    eventStart: number,
    circuitStart: number,
    specs: ConditionalSpec[] | undefined,
    args: number[],
    sharedRoll: boolean,
    exprNode?: Range
  ) => {
    if (!specs?.length) return;
    result.randomTimeSource = source;
    const slice = result.events.slice(eventStart);
    const circuits = result.feedback.slice(circuitStart);
    if (!slice.length && !circuits.length) return;
    // Trim full-expression trace on single sounds even when a conditional roll misses
    const firstFrom = specs[0].from;
    if (exprNode) {
      for (const ev of slice) {
        if (ev.traces?.length) {
          ev.traces = ev.traces.map(tr =>
            tr.from === exprNode.from && tr.to === exprNode.to && firstFrom > exprNode.from
              ? { from: tr.from, to: firstFrom }
              : tr
          );
        }
      }
    }
    if (sharedRoll) {
      for (const spec of specs) {
        const key = 700000 + condDraw++;
        if (durationForCycle([0, 1], result.seed, key, cycle) < chanceAt(spec.chanceControl,spec.chance,spec,eventControls.get(slice[0]?.id))) {
          for (const ev of slice) applySpecToEvent(ev, spec, args, exprNode);
          for (const c of circuits) applySpecToCircuit(c, spec, args);
        }
      }
      return;
    }
    const ordered = [...slice].sort((a, b) => a.t - b.t || a.id - b.id);
    const onsetGroups: NoteEvent[][] = [];
    for (const ev of ordered) {
      const prev = onsetGroups.at(-1);
      if (prev && Math.abs(ev.t - prev[0].t) < 1e-7) prev.push(ev);
      else onsetGroups.push([ev]);
    }
    for (const spec of specs) {
      const specKeyBase = 700000 + condDraw * 256;
      condDraw++;
      for (let gi = 0; gi < onsetGroups.length; gi++) {
        if (durationForCycle([0, 1], result.seed, specKeyBase + gi, cycle) < chanceAt(spec.chanceControl,spec.chance,spec,eventControls.get(onsetGroups[gi][0]?.id))) {
          for (const ev of onsetGroups[gi]) applySpecToEvent(ev, spec, args, exprNode);
        }
      }
    }
  };
  const musicalLeaves = (nodes: Ast[]): number => nodes.reduce((total, node) => {
    if (node.kind === 'sound' || node.kind === 'call') return total + 1;
    if (node.kind === 'loop' || node.kind === 'shift' || node.kind === 'cond' || node.kind === 'bus' || node.kind === 'feedback') return total + musicalLeaves(node.nodes);
    return total;
  }, 0);
  const growthViews:{events:import('../visuals/native').VisualEvent[];duration:number;hosts:NoteEvent[];library:ControlLibrary;range:Range}[]=[];
  let growthViewId=-1;
  let hybridPoints=0;
  // Hybrid v1 lowers audio only. Inspect named bodies too: a call cannot smuggle
  // an agent, global scene or definition across the process boundary.
  const validateHybridBody=(nodes:Ast[],seen=new Set<string>())=>{
    for(const node of nodes){
      if(node.kind==='hybrid'){if(node.agent)fail(node,'An agentic Y cannot be nested inside another Y.');node.regimes.forEach(branch=>validateHybridBody(branch,seen));continue;}
      if(node.kind==='call'){
        if(seen.has(node.name))continue;
        const def=defs.get(node.name);
        if(def)validateHybridBody(def.nodes,new Set([...seen,node.name]));
        continue;
      }
      if(node.kind==='sound'){
        if(node.mutations?.length)fail(node,'Agent scopes inside Y require regime-aware adoption, which is not connected yet.');
        continue;
      }
      if(node.kind==='loop'||node.kind==='bus'||node.kind==='feedback'||node.kind==='shift'||node.kind==='cond'||node.kind==='rest'){
        if(node.kind==='loop'&&(node.mutation||node.period!==undefined||node.measured))fail(node,'Y v1 needs finite audio bodies without agents, independent periods or measured rescaling.');
        validateHybridBody(node.nodes,seen);continue;
      }
      if(node.kind==='control')continue;
      if(node.kind==='config'&&!Object.keys(node).some(k=>!['kind','from','to','soli','bpm','mode','tuning','root','map','mapB','mapAt','mapWidth','heredity','hereditySlots','walk'].includes(k)))continue;
      fail(node,'Y v1 supports finite audio regimes; keep global configuration, definitions, visuals and agents outside Y.');
    }
  };
  const emit = (nodes: Ast[], base: number, args: number[] = [], call?: Range & {soli?: boolean}, depth = 0, parentSoli = false, defaultDuration?: number): number => {
    if (--workBudget < 0) fail(call || nodes[0] || {from:0,to:1}, 'Score exceeds the expansion budget.');
    if (depth > 16) fail(call || nodes[0] || {from:0,to:1}, 'Recursive definition exceeds 16 calls.');
    let finish = base, sectionStartT = base;
    const scaleGate=(ramp:Ramp|undefined,factor:number):Ramp|undefined=>!ramp||factor===1?ramp:{...ramp,duration:ramp.duration*factor,...(ramp.points?{points:ramp.points.map(point=>({...point,time:point.time*factor}))}:{})};
    /** The closed half is the named sound, fitted into this host gate and masked by the same clock. */
    function spawnChopPartner(host:NoteEvent,partner:{name:string;talea?:number[]},atDepth:number){
      const def=defs.get(partner.name);
      if(!def?.nodes.length||def.scalar||def.control||def.collection||def.points)fail(host,partner.name+' is not a sound.');
      const first=result.events.length;
      chopPartnerDepth++;
      try{emit([{kind:'call',name:partner.name,args:[],from:host.from,to:host.to}],host.t,[],undefined,atDepth+1,!!host.soli,host.dur);}
      finally{chopPartnerDepth--;}
      const born=result.events.slice(first);
      if(!born.length)fail(host,'The closed half of the chopper is empty.');
      const origin=Math.min(...born.map(event=>event.t)),span=Math.max(...born.map(event=>event.t+event.dur))-origin,factor=span>1e-9?host.dur/span:1;
      for(const event of born){
        event.t=host.t+(event.t-origin)*factor;event.dur*=factor;
        event.volume=scaleGate(event.volume,factor)!;event.pan=scaleGate(event.pan,factor)!;event.freq=scaleGate(event.freq,factor)!;
        event.filter=scaleGate(event.filter,factor);event.delay=scaleGate(event.delay,factor);event.index=scaleGate(event.index,factor)!;
        event.modulation=scaleGate(event.modulation,factor);event.chopRamp=scaleGate(event.chopRamp,factor);event.reverbRamp=scaleGate(event.reverbRamp,factor);
        event.vocoderMix=scaleGate(event.vocoderMix,factor);event.distort=scaleGate(event.distort,factor);event.pulseWidth=scaleGate(event.pulseWidth,factor);event.skew=scaleGate(event.skew,factor);
        event.chop=host.chop;event.chopRamp=host.chopRamp;if(partner.talea)event.chopTalea=partner.talea;event.chopRole='partner';
      }
    }
    let activeSectionAgents: MutationRegion[] = [];
    const closeSectionAgents = (endT: number) => {
      for (const m of activeSectionAgents) m.sectionTime = [sectionStartT, Math.max(sectionStartT, endT)];
      activeSectionAgents = [];
    };
    const autoSections=new Set<Ast>();if(depth===0&&nodes.some(n=>n.kind==='section')){let segment:Ast[]=[];const flush=()=>{if(segment.length===1&&segment[0].kind==='call'&&!segment[0].args.length&&segment[0].offset===undefined)autoSections.add(segment[0]);segment=[];};for(const node of nodes){if(node.kind==='section')flush();else if(!['definition','config','title','view','hydra','quilt','visual','world','control','speakers','speakerPreset','room','agent'].includes(node.kind))segment.push(node);}flush();}
    let lastAudioStart=result.events.length,currentAudioStart=lastAudioStart;
    for (let nodeIdx = 0; nodeIdx < nodes.length; nodeIdx++,lastAudioStart=currentAudioStart) {
      currentAudioStart=result.events.length;
      let n = nodes[nodeIdx];
      if(n.kind==='sound'&&defaultDuration!==undefined&&!n.gateExplicit&&n.totalDuration===undefined&&!n.cellDurationExplicit&&!n.cellDurations?.length&&n.durationControl===undefined&&n.durationValue===undefined&&n.durationRange===undefined&&n.durationChoices===undefined&&n.durationEnd===undefined&&n.durationPath===undefined){
        const sequenced=!!(n.freq.sequence||n.volume.sequence||n.pan.sequence||n.filter?.sequence||n.chop?.sequence||n.index.sequence||n.modulation?.sequence||n.delay?.sequence||n.reverb?.sequence||n.wet?.sequence||n.pulseWidth?.sequence);
        const chords=!!(n.freq.sequence&&hasChords(n.freq.sequence));
        n={...n,duration:defaultDuration,...(sequenced&&!chords?{totalDuration:defaultDuration}:{}),gateExplicit:true};
      }
      if(n.kind==='sound'){activeControl=makeControl(base+n.offset,n.duration);if(growthMode)activeControl.morph={x:0,y:0,z:0,gen:0,born:0,energy:1,kin:0,...activeControl.morph};if(n.durationControl){const duration=onsetControl(n.durationControl,n);if(!(duration>=.001&&duration<=MAX_TIME_SECONDS))fail(n,'Duration controls must return 0.001–86400 seconds at onset.');n={...n,duration};activeControl.duration=duration;}}
      else if(n.kind==='bus'||n.kind==='feedback')activeControl={...makeControl(base,n.duration??1),scope:n.kind+':'+(n.kind==='bus'?result.outputBuses.length:result.feedback.length)};

      const isSoli = !!(n.soli || parentSoli || call?.soli);
      if(n.kind==='hybrid'){
        n.regimes.forEach(branch=>validateHybridBody(branch));
        const first=result.hybrids?.length??0;
        if(first>=16)fail(n,'At most 16 Y process executions per score.');
        const config=hybridConfig(n.digits,n.regimes.length),buses:number[]=[];
        result.hybrids??=[];
        // Reserve the identity before lowering children, including nested Y.
        if(n.agent&&result.hybrids.some(h=>h.agent&&h.from===n.from))fail(n,'Call an agentic Y once per score; repeated recipes share an editable source.');
        const operatorOf=(branch:Ast[]):string=>{
          const head=branch.find(k=>!['config','title'].includes(k.kind));
          if(head?.kind==='loop')return operatorOf(head.nodes);
          if(head?.kind==='control'&&'GASHRKL'.includes(head.operator))return head.operator;
          return 'audio';
        };
        const operators=n.regimes.map(operatorOf);
        const descriptor:import('./types').HybridScoreProcess={id:first,t:base,duration:0,buses,...(n.agent?{agent:true,operators}:{}),window:{version:'Y/1',origin:elapsed+base,config,start:undefined!,end:undefined!,transitions:[],samples:[]},from:n.from,to:n.to};
        result.hybrids.push(descriptor);
        let end=base;
        for(const [regime,branch] of n.regimes.entries()){
          const id=result.outputBuses.length;
          const firstEvent=result.events.length;
          const scoped:Ast={kind:'loop',nodes:branch,count:1,scoped:true,from:n.from,to:n.to};
          end=Math.max(end,emit([{kind:'bus',nodes:[scoped],effects:[],from:n.from,to:n.to}],base,args,call,depth+1,isSoli,defaultDuration));
          buses.push(id);
          if(n.agent){
            const added=result.events.slice(firstEvent);
            if(added.length>512)fail(n,'At most 512 events per agentic Y branch.');
            added.forEach((e,ordinal)=>e.hybrid={process:first,regime,ordinal});
            pushMutation({...n.branches[regime],algorithm:'&',agent:true,target:'free',mode:'accumulate',hybrid:{process:first,regime,operator:operators[regime]}});
          }
        }
        const duration=end-base;
        // Automation consumes the existing bus budget, plus an explicit finite
        // point budget. Reject before replay/allocation on oversized requests.
        const points=(Math.ceil(duration/config.dt)+2)*config.regimes;
        if(!Number.isFinite(points)||hybridPoints+points>128_000)fail(n,'Y exceeds the 128,000 automation-point budget.');
        hybridPoints+=points;
        let window:ReturnType<typeof hybridWindow>;
        try{window=hybridWindow(config,elapsed+base,duration);}catch(error){fail(n,error instanceof Error?error.message:String(error));}
        buses.forEach((id,q)=>{
          const bus=result.outputBuses[id];
          bus.dur=duration;bus.volume=window!.ramps[q];
        });
        const {ramps,...inspection}=window!;
        descriptor.duration=duration;descriptor.window=inspection;
        // The existing transport recompiles time-sensitive automation on loops.
        // Replaying the fixed grid preserves history instead of resetting Y.
        result.randomTimeSource=source;
        finish=Math.max(finish,end);continue;
      }
      if(n.kind==='sound'&&n.durationValue!==undefined){const duration=typeof n.durationValue==='number'?n.durationValue:args[n.durationValue.parameter];if(!Number.isFinite(duration)||duration<.001||duration>MAX_TIME_SECONDS)fail(n,'Duration argument must be 0.001–86400 seconds.');n={...n,duration,durationValue:undefined};}
      if(n.kind==='sound'&&!n.gateExplicit&&inheritedGate!==undefined&&![n.freq,n.pan,n.volume,n.filter,n.chop,n.index].some(v=>v?.sequence)&&![n.freq,n.pan,n.volume,n.filter,n.chop,n.index,n.modulation,n.reverb,n.delay,n.wet,...(n.spatial?.values??[])].some(v=>v?.duration&&!v.followGate)){const duration=inheritedGate-base-n.offset;if(duration<.001)fail(n,'An inherited bus gate must end after the sound onset; give sequenced/repeated sounds their own times.');n={...n,duration,gateExplicit:true};}
      if(n.kind==='director')continue;
      if(n.kind==='world'){
        for(const [worldProp,prop] of n.world.props.entries()){
          if(prop.parts?.length){const count=simsModel(prop.sims!,result.seed).genome.segments.length;for(const part of prop.parts)if(part.index>=count)fail(part.sound,'This Sims seed has '+count+' parts (0–'+(count-1)+').');}
          const bindings=[...(prop.sound?[{sound:prop.sound,index:undefined}]:[]),...(prop.parts??[])];
          for(const binding of bindings){
            const sound=binding.sound,range={from:sound.from,to:sound.to},firstBus=result.outputBuses.length,firstVoice=result.events.length,firstCircuit=result.feedback.length;
            const stop=emit([{kind:'bus',nodes:[{kind:'call',name:sound.name,args:[],...range}],effects:[],...range}],base,args,undefined,depth+1,isSoli);
            // listen[]: the entity's own camera mappings reach every voice and circuit it sounds, unless they map that parameter themselves.
            if(prop.listen)for(const mod of prop.listen){
              if(['v','f','p','pitch'].includes(mod.target))for(const e of result.events.slice(firstVoice))if(!e.camMods?.some(m=>m.target===mod.target))e.camMods=[...(e.camMods??[]),mod];
              if(['g','d','f','v'].includes(mod.target))for(const c of result.feedback.slice(firstCircuit))if(!c.camMods?.some(m=>m.target===mod.target))c.camMods=[...(c.camMods??[]),mod];
            }
            if(result.events.slice(firstVoice).some(e=>e.spatial))fail(sound,'WORLD owns object placement; remove spatial p from the attached sound.');
            result.outputBuses[firstBus].worldProp=worldProp;if(binding.index!==undefined)result.outputBuses[firstBus].worldPart=binding.index;finish=Math.max(finish,stop);
          }
        }
        // env[]: each environment's soundscape, a named expression (the score's own, else the built-in), repeated through its segment.
        for(const segment of n.world.env??[]){
          const name=segment.preset,range={from:n.from,to:n.to};
          if(!defs.has(name))defs.set(name,builtinEnvDefinition(name,range));
          const call=(at:number)=>emit([{kind:'call',name,args:[],...range}],at,[],undefined,depth+1,isSoli);
          const start=base+segment.at,firstEvent=result.events.length,first=call(start),chunk=first-start;
          if(chunk>.05)for(let k=1;k<Math.ceil(segment.seconds/chunk-.01);k++)call(start+k*chunk);
          // The soundscape ends with its segment: later onsets go, longer beds are cut at the end.
          const end=start+segment.seconds,kept=result.events.slice(firstEvent).filter(e=>e.t<end-.01);for(const e of kept)if(e.t+e.dur>end)e.dur=Math.max(.01,end-e.t);
          result.events.splice(firstEvent,result.events.length-firstEvent,...kept);kept.forEach((e,i)=>{e.id=firstEvent+i;});
          finish=Math.max(finish,start+segment.seconds);
        }
        continue;
      }
      if(n.kind==='speakers'||n.kind==='speakerPreset'||n.kind==='room')continue;
      if(n.kind==='title'){result.title=n.text;continue;}
      if(n.kind==='agent'){
        const prevSec=nodes.slice(0,nodeIdx).reverse().find((k):k is Ast&{kind:'section'}=>k.kind==='section');
        const nextSec=nodes.slice(nodeIdx+1).find(k=>k.kind==='section');
        const secFrom=prevSec?prevSec.to:(depth===0?0:nodes[0].from);
        const secTo=nextSec?nextSec.from:(depth===0?source.length:nodes.at(-1)!.to);
        const region:MutationRegion={
          from:secFrom,
          to:secTo,
          generatedFrom:n.to,
          algorithm:'&',
          agent:true,
          target:'section',
          ...(n.directive?{directive:n.directive}:{}),
          ...(n.maxExpressions?{maxExpressions:n.maxExpressions}:{}),
          ...(n.interval?{interval:n.interval}:{}),
          ...(n.level?{weightLevel:n.level,weight:n.level/9}:{}),
          ...(n.mode?{mode:n.mode}:{}),
          ...(prevSec?.name?{sectionName:prevSec.name}:{}),
          locus:{from:n.from,to:n.to},
        };
        pushMutation(region);
        activeSectionAgents.push(region);
        continue;
      }
      if(n.kind==='section'){finish=Math.max(finish,ringEnd);closeSectionAgents(finish);if(n.mutation)pushMutation(n.mutation);base=finish+n.wait;sectionStartT=base;if(n.name)(result.sections??=[]).push({name:n.name,t:base,from:n.from,to:n.to});if(base>MAX_TIME_SECONDS)fail(n,'Section time exceeds 86400 seconds.');finish=base;continue;}
      if(n.kind==='shift'){finish=Math.max(finish,emit(n.nodes,base+n.offset,args,call,depth+1,isSoli,defaultDuration));continue;}
      if(n.kind==='rest'){
        const first=result.events.length,key=restDraw++,previousRest=perCandidateRest;
        const perEvent=!!n.chanceControl&&n.nodes.length===1&&n.nodes[0].kind==='sound';
        if(perEvent)perCandidateRest=true;
        let stop:number;try{stop=emit(n.nodes,base,args,call,depth+1,isSoli,defaultDuration);}finally{perCandidateRest=previousRest;}
        const frame=eventControls.get(result.events[first]?.id)??makeControl(base,stop-base);
        const shared=perEvent?undefined:chanceAt(n.chanceControl,n.chance,n,frame);
        for(const e of result.events.slice(first)){const chance=shared??chanceAt(n.chanceControl,n.chance,n,eventControls.get(e.id)??frame);e.restGates=[...(e.restGates??[]),{key:perEvent?restDraw++:key,chance}];}
        finish=Math.max(finish,stop);continue;
      }
      if(n.kind==='cond'){const evStart=result.events.length,fbStart=result.feedback.length,stop=emit(n.nodes,base,args,call,depth+1,isSoli,defaultDuration);applyConditionalSpecs(evStart,fbStart,n.conditionals,args,true,n);finish=Math.max(finish,stop);continue;}
      if(n.kind==='config'){if(n.plot){plotRequest={names:n.plot,range:n};result.visualization='plot';}if(n.worldRenderer)result.worldRenderer=n.worldRenderer;if(n.monitor)result.monitor=true;if(n.midiList)result.midiList=true;if(n.midiDevice!==undefined)result.midiDevice=n.midiDevice;if(n.midiIn){result.midiChannels=[...(result.midiChannels??[]),n.midiIn];}if(n.stretch)result.stretch=n.stretch;if(n.agentConfig)result.agentConfig={...result.agentConfig,...n.agentConfig};if(n.bpm)(result.tempos??=[]).push({bpm:n.bpm,t:base,from:n.from,to:n.to});if(n.input)inputGains[n.input.channel]=n.input.gain;if(n.mode)sequenceMode=n.mode;if(n.tuning)tuning=n.tuning;if(n.root!==undefined){const value=typeof n.root==='number'?n.root:args[n.root.parameter];if(!Number.isFinite(value)||value<20||value>12000)fail(n,'Root argument o must be 20–12000 Hz.');root=value;}if(n.map){map=n.map;mapB=n.mapB;mapAt=n.mapAt??0.5;mapWidth=n.mapWidth??0.25;
  if(!(mapAt>=0&&mapAt<=1))fail(n,'The map turns at a fraction 0–1: @pov>mfj,0.4.');
  if(!(mapWidth>=0&&mapWidth<=1))fail(n,'The map turn spans a fraction 0–1: @pov>mfj,0.4,0.15.');}if(n.heredity!==undefined){if(!(n.heredity>=0&&n.heredity<=1))fail(n,'Heredity weight is 0–1: G234^0.6.');heredity=n.heredity;hereditySlots=n.hereditySlots;if(hereditySlots){const bad=hereditySlots.find(slot=>!HEREDITY_SLOTS.includes(slot));if(bad)fail(n,`Unknown heredity slot '${bad}'. Use f filter, r reverb, h chop, d delay, i index, x distortion, g generator, m cloud density, w grain size, j resonator, W waveset.`);}}if(n.walk)walk=n.walk;continue;}
      if(n.kind==='bus'){
        if(result.outputBuses.length>=32)fail(n,'At most 32 output buses.');
        const busControl=activeControl;
        const effects:BusEffect[]=n.effects.map(e=>{if(e.kind==='conv'&&e.conv)return {kind:'conv',value:0,conv:e.conv};if(e.spatialSetting)return {kind:e.kind,value:0,spatial:resolveSpatial(e.spatialSetting,args,n,0),roomSize:e.roomSize};if(e.kind==='spectral'&&e.spectral)return {kind:'spectral',value:0,spectral:e.spectral};if(e.vowels)return {kind:e.kind,value:0,vowels:e.vowels};
          if(e.kind==='filter'&&e.setting?.sequence){const cells=e.setting.sequence.cells;if(cells.some(c=>c.children||c.random||c.rest||c.chord||c.chordRef||c.chordExpression||c.parameter!==undefined||typeof c.value!=='number'))fail(n,'A bus filter sequence is a flat list of cutoff values, e.g. f[400 800 1600].');const vals=cells.map(c=>c.value as number);const points=vals.map((v,i)=>({time:vals.length>1?i/vals.length:0,value:v}));points.push({time:1,value:vals.at(-1)!});return {kind:'filter',value:vals[0],ramp:stepped(points,1),...(e.filterType?{filterType:e.filterType}:{}),...(e.filterQ?{filterQ:e.filterQ}:{})};}
          const r=e.setting?resolve(e.setting,args,n):{start:e.value,end:e.value,duration:0},follow=e.setting?.followGate&&(['pan','filter'].includes(e.kind)||e.setting?.contour?.control);return {kind:e.kind,value:r.start,...(e.combDecay!==undefined?{combDecay:e.combDecay}:{}),...(r.duration||follow?{ramp:r}:{}),roomSize:e.roomSize,...(e.freeverb?{freeverb:e.freeverb}:{}),...(e.filterType?{filterType:e.filterType}:{}),...(e.filterQ?{filterQ:e.filterQ}:{})};});
        if(effects.some(e=>e.vowels?false:[e.value,e.ramp?.end??e.value,...(e.ramp?.points?.map(p=>p.value)??[])].some(v=>!Number.isFinite(v)||(e.kind==='delay'?v<MIN_DELAY_SECONDS||v>MAX_DELAY_SECONDS:e.kind==='pan'?v< -1||v>1:e.kind==='filter'?v<0||v>20000:e.kind==='limit'?v<=0||v>1:v<0||v>9))||(e.roomSize!==undefined&&(e.roomSize<0.05||e.roomSize>60))))fail(n,'Bus v/r/h must be 0–9; f is 0–9 or 20–20000 Hz; l is above 0 and at most 1; p is -1–1; d is 0.001–9 seconds; roomsize is 0.05–60 seconds.');
        if(result.outputBuses.reduce((sum,b)=>sum+b.effects.length,0)+n.effects.length>32)fail(n,'At most 32 shared output effects.');
        const volume=resolve(n.volume??{value:9},args,n);
        if([volume.start,volume.end,...(volume.points?.map(p=>p.value)||[])].some(v=>v<0||v>9))fail(n,'Bus output v must be 0–9.');
        const firstEvent=result.events.length,firstCircuit=result.feedback.length,id=result.outputBuses.length;
        const bus={id,t:base,dur:0,tail:effects.reduce((sum,e)=>sum+(e.kind==='resonator'?e.value:e.kind==='limit'?LIMITER_LATENCY:e.kind==='reverb'?reverbTail(e,e.ramp?rampPeak(e.ramp):e.value):e.kind==='delay'?delayTail((e.ramp?rampPeak(e.ramp):e.value),e.combDecay):e.kind==='conv'?2:0),0),effects,volume,from:n.from,to:n.to};result.outputBuses.push(bus);
        const previousGate=inheritedGate,gate=n.duration??Math.max(0,...n.effects.map((e,i)=>e.setting?.followGate===false?effects[i].ramp?.duration??0:0));if(gate>0)inheritedGate=base+gate;let end:number;try{end=emit(n.nodes,base,args,call,depth+1,isSoli,defaultDuration);}finally{inheritedGate=previousGate;}bus.dur=n.duration??Math.max(.001,end-base,volume.duration,...effects.map((e,i)=>(n.effects[i].setting?.followGate&&(['pan','filter'].includes(n.effects[i].kind)||n.effects[i].setting?.contour?.control))?0:e.ramp?.duration??0));
        activeControl={...busControl,duration:bus.dur};
        effects.forEach((effect,i)=>{const resonatorAst=n.effects[i].resonatorAst;delete (effect as {resonatorAst?:unknown}).resonatorAst;if(resonatorAst)effect.resonator=resolveResonator(resonatorAst,n,args);const modAst=n.effects[i].modAst;delete (effect as {modAst?:unknown}).modAst;if(modAst){const centre=effect.ramp??{start:effect.value,end:effect.value,duration:0};effect.mod=resolveModLink(modAst,args,n,Math.max(bus.dur,.001),effect.kind==='pan'&&!modAst.depth?{start:1,end:1,duration:0}:centre,true);}const setting=n.effects[i].setting;if(dynamic(setting)){const ramp=controlSettingRamp(setting!,args,n,bus.dur);effect.value=ramp.start;effect.ramp=ramp.duration?ramp:undefined;}if(effect.spatial)effect.spatial=resolveSpatial(n.effects[i].spatialSetting!,args,n,bus.dur);if(effect.ramp&&(n.effects[i].setting?.followGate&&(['pan','filter'].includes(n.effects[i].kind)||n.effects[i].setting?.contour?.control)))effect.ramp=fitRampDuration(effect.ramp,bus.dur);});
        if(dynamic(n.volume))bus.volume=controlSettingRamp(n.volume!,args,n,bus.dur);
        if(effects.some(e=>e.vowels?false:[e.value,e.ramp?.end??e.value,...(e.ramp?.points?.map(p=>p.value)??[])].some(v=>!Number.isFinite(v)||(e.kind==='delay'?v<MIN_DELAY_SECONDS||v>MAX_DELAY_SECONDS:e.kind==='pan'?v< -1||v>1:e.kind==='filter'?v<0||v>20000:v<0||v>9))||(e.roomSize!==undefined&&(e.roomSize<0.05||e.roomSize>60))))fail(n,'Bus v/r/h must be 0–9; f is 0–9 or 20–20000 Hz; p is -1–1; d is 0.001–9 seconds; roomsize is 0.05–60 seconds.');
        bus.tail=effects.reduce((sum,e)=>sum+(e.kind==='resonator'?e.value:e.kind==='limit'?LIMITER_LATENCY:e.kind==='reverb'?reverbTail(e,e.ramp?rampPeak(e.ramp):e.value):e.kind==='delay'?delayTail(e.ramp?rampPeak(e.ramp):e.value,e.combDecay):e.kind==='conv'?2:0),0);
        if(firstEvent===result.events.length)fail(n,'An output bus needs a sound or a circuit.');
        if(n.duration!==undefined&&result.events.slice(firstEvent).some(e=>e.t+(e.durationRange?.[1]??e.dur)>base+bus.dur)||bus.dur<end-base||bus.dur<=0||base+bus.dur>MAX_TIME_SECONDS)fail(n,'Output bus lifetime must cover its contents and fit within 86400 seconds.');
        let childTail=0;
        for(const event of result.events.slice(firstEvent))if(event.feedbackBus===undefined&&event.outputBus===undefined){event.outputBus=id;childTail=Math.max(childTail,reverbTail(event,event.reverb));}
        for(const c of result.feedback.slice(firstCircuit))if(c.outputBus===undefined)c.outputBus=id;
        for(const child of result.outputBuses.slice(id+1))if(child.parent===undefined){child.parent=id;childTail=Math.max(childTail,child.tail);}
        bus.tail+=childTail;
        finish=Math.max(finish,base+bus.dur);continue;
      }
      if(n.kind==='feedback'){
        if(result.feedback.length>=16)fail(n,'At most 16 feedback circuits.');
        const id=result.feedback.length,first=result.events.length,firstOutput=result.outputBuses.length,circuitControl=activeControl;
        const circuit:FeedbackCircuit={...(n.camMods?{camMods:n.camMods}:{}),id,t:base,dur:n.duration??8,from:n.from,to:n.to,delay:resolve(n.delay,args,n),gain:resolve(n.gain,args,n),filter:resolve(n.filter,args,n),volume:resolve(n.volume,args,n),cross:n.cross,...(n.crossSetting?{crossRamp:resolve(n.crossSetting,args,n)}:{}),...(n.feedForward?{feedForward:true}:{})};if(circuit.crossRamp)circuit.cross=circuit.crossRamp.start;
        if(n.delayRight)circuit.delayRight=resolve(n.delayRight,args,n);
        if(n.gainRight)circuit.gainRight=resolve(n.gainRight,args,n);
        if(n.band&&n.filterExplicit)fail(n,'Select b for the two-band topology or f for the lowpass topology; do not combine them on the same circuit.');
        if(!n.band&&(n.rq||n.drive))fail(n,'Circuit q and k require a bandpass selector, e.g. b220,880.');
        const band=n.band?{frequency:n.band.map(s=>resolve(s,args,n)) as [Ramp,Ramp],rq:(n.rq?n.rq.map(s=>resolve(s,args,n).start):[.25,.2]) as [number,number],...(n.rq?{rqRamps:n.rq.map(s=>resolve(s,args,n)) as [Ramp,Ramp]}:{}),drive:resolve(n.drive??{value:2.5},args,n)}:undefined;
        if(band)circuit.band=band;
        const bounds=(r:Ramp,lo:number,hi:number)=>[r.start,r.end,...(r.points?.map(p=>p.value)||[])].every(v=>v>=lo&&v<=hi);
        if(!bounds(circuit.delay,MIN_DELAY_SECONDS,MAX_DELAY_SECONDS)||(n.delayRight&&!bounds(resolve(n.delayRight,args,n),MIN_DELAY_SECONDS,MAX_DELAY_SECONDS)))fail(n,'Circuit delay d must be 0.001–9 seconds.');
        if(!bounds(circuit.gain,0,1.5)||(n.gainRight&&!bounds(resolve(n.gainRight,args,n),0,1.5)))fail(n,'Circuit return gain g must be 0–1.5.');
        if(!bounds(circuit.filter,0,9)||!bounds(circuit.volume,0,9))fail(n,'Circuit f and v must be 0–9.');
        if(![circuit.cross,circuit.crossRamp?.end??circuit.cross].every(x=>x>=0&&x<=1))fail(n,'Circuit cross-routing x must be 0–1.');
        if(band){if(band.frequency.some(f=>!bounds(f,40,8000)))fail(n,'Band centres b must be 40–8000 Hz.');if([...band.rq,...(band.rqRamps?.map(r=>r.end)||[])].some(q=>q<.01||q>1))fail(n,'Band widths q must be 0.01–1 (reciprocal Q).');if(!bounds(band.drive,0,10))fail(n,'Band drive k must be 0–10.');}
        result.feedback.push(circuit);
        const previousGate=inheritedGate;inheritedGate=undefined;let end:number;try{end=emit(n.nodes,base,args,call,depth+1,isSoli);}finally{inheritedGate=previousGate;}
        if(result.outputBuses.length!==firstOutput)fail(n,'Output-effect buses must wrap a feedback circuit, rather than sit inside its return path.');
        if(first===result.events.length)fail(n,'A digital feedback circuit needs an excitation, e.g. {n1v0.03\'0.02}.');
        if(result.events.slice(first).some(e=>e.feedbackBus!==undefined))fail(n,'Nested feedback circuits are not supported yet.');
        if(n.duration===undefined)circuit.dur=Math.max(8,end-base,...result.events.slice(first).map(e=>e.t+(e.durationRange?.[1]??e.dur)-base),circuit.delay.duration,circuit.gain.duration,circuit.filter.duration,circuit.volume.duration,...(band?[...band.frequency.map(f=>f.duration),band.drive.duration]:[]),n.delayRight?.duration??0,n.gainRight?.duration??0,circuit.crossRamp?.duration??0,...(band?.rqRamps?.map(r=>r.duration)||[]));
        activeControl={...circuitControl,duration:circuit.dur};
        for(const key of ['delay','gain','filter','volume','delayRight','gainRight'] as const){const setting=n[key];if(dynamic(setting))circuit[key]=controlSettingRamp(setting!,args,n,circuit.dur);if(setting?.followGate&&setting.contour?.control&&circuit[key])circuit[key]=fitRampDuration(circuit[key]!,circuit.dur);}
        if(dynamic(n.crossSetting)){circuit.crossRamp=controlSettingRamp(n.crossSetting!,args,n,circuit.dur);circuit.cross=circuit.crossRamp.start;}
        if(n.crossSetting?.followGate&&n.crossSetting.contour?.control&&circuit.crossRamp)circuit.crossRamp=fitRampDuration(circuit.crossRamp,circuit.dur);
        if(band){band.frequency=band.frequency.map((r,i)=>n.band?.[i].followGate&&n.band?.[i].contour?.control?fitRampDuration(r,circuit.dur):r) as [Ramp,Ramp];if(band.rqRamps)band.rqRamps=band.rqRamps.map((r,i)=>n.rq?.[i].followGate&&n.rq?.[i].contour?.control?fitRampDuration(r,circuit.dur):r) as [Ramp,Ramp];if(n.drive?.followGate&&n.drive.contour?.control)band.drive=fitRampDuration(band.drive,circuit.dur);}
        if(band){
          n.band?.forEach((setting,i)=>{if(dynamic(setting))band.frequency[i]=controlSettingRamp(setting,args,n,circuit.dur);});
          n.rq?.forEach((setting,i)=>{if(dynamic(setting)){const r=controlSettingRamp(setting,args,n,circuit.dur);band.rqRamps![i]=r;band.rq[i]=r.start;}});
          if(dynamic(n.drive))band.drive=controlSettingRamp(n.drive!,args,n,circuit.dur);
        }
        if(!bounds(circuit.delay,MIN_DELAY_SECONDS,MAX_DELAY_SECONDS)||circuit.delayRight&&!bounds(circuit.delayRight,MIN_DELAY_SECONDS,MAX_DELAY_SECONDS))fail(n,'Circuit delay control is outside 0.001–9 seconds.');
        if(!bounds(circuit.gain,0,1.5)||circuit.gainRight&&!bounds(circuit.gainRight,0,1.5))fail(n,'Circuit return control is outside 0–1.5.');
        if(!bounds(circuit.filter,0,9)||!bounds(circuit.volume,0,9)||circuit.crossRamp&&!bounds(circuit.crossRamp,0,1))fail(n,'Circuit controls exceed their range; use clip.');
        if(band&&(band.frequency.some(r=>!bounds(r,40,8000))||band.rqRamps?.some(r=>!bounds(r,.01,1))||!bounds(band.drive,0,10)))fail(n,'Band controls exceed their range; use clip.');
        if(result.events.slice(first).some(e=>e.t+(e.durationRange?.[1]??e.dur)>base+circuit.dur)||!(circuit.dur>=.025&&base+circuit.dur<=MAX_TIME_SECONDS)||end>base+circuit.dur)fail(n,'Circuit lifetime must cover its sounds and fit within 86400 seconds.');
        for(const event of result.events.slice(first)){event.feedbackBus=id;event.traces=[{from:n.from,to:n.to},...event.traces];}
        finish=Math.max(finish,base+circuit.dur);continue;
      }
      if(n.kind==='lsystem'){
        let trace:ReturnType<typeof deriveLSystem>;
        try{trace=deriveLSystem(n.rules,n.iterations,n.axiom);}catch(error){fail(n,error instanceof Error?error.message:String(error));}
        const hasMorphArgs=n.bindings.some(b=>b.args.some(a=>a.kind==='morph'));
        const branched=n.angle!==undefined||/[+\[\]-]/.test(trace!.word);
        const lSystemIndex=result.lSystems.length;
        if(branched||hasMorphArgs){
          trace!.turtle=turtleGeometry(trace!.word,n.angle??25,new Set(n.bindings.map(b=>b.symbol)),n.taper??1);
          computeSegmentMorphology(trace!.turtle.segments,result.seed,lSystemIndex);
        }
        result.lSystems.push({...trace!,from:n.from,to:n.to});
        const bindings=new Map(n.bindings.map(binding=>[binding.symbol,binding]));
        for(const symbol of new Set(trace!.word)){
          if(!/[A-Z]/.test(symbol)||branched&&symbol==='X'&&!bindings.has(symbol))continue;
          const binding=bindings.get(symbol);if(!binding)fail(n,`L symbol ${symbol} needs a musical binding, e.g. @${symbol}=aa.`);
          const def=defs.get(binding!.name);if(!def)fail(binding!,`Define ${binding!.name} before L.`);
          if(def!.collection)fail(binding!,'L binds a musical expression; wrap the collection in s[c name].');
          if(binding!.args.length!==def!.parameters)fail(binding!,`${binding!.name} expects ${def!.parameters} arguments.`);
        }
        if(!growthMode)result.generator='l-system';
        let cursor=base,branchEnd=base;const clocks:number[]=[];
        const segments=new Map(trace!.turtle?.segments.map(segment=>[segment.symbolIndex,segment])??[]);
        for(let index=0;index<trace!.word.length;index++){
          const symbol=trace!.word[index];
          if(branched&&symbol==='['){clocks.push(cursor);continue;}
          if(branched&&symbol===']'){branchEnd=Math.max(branchEnd,cursor);cursor=clocks.pop()!;continue;}
          const binding=bindings.get(symbol);if(!binding)continue;
          const segment=segments.get(index),at=cursor;
          const resolvedArgs=binding.args.map(arg=>{
            if(arg.kind==='literal')return arg.value;
            if(arg.kind==='control')return onsetControl(arg.expression,binding,{...makeControl(cursor,1),morph:segment?.morph});
            const phi=segment?.morph?.[arg.source]??0;
            return arg.min+(arg.max-arg.min)*phi;
          });
          const firstEvent=result.events.length;
          const previousMorph=activeMorph;activeMorph=segment?.morph;try{cursor=emit([{kind:'call',name:binding.name,args:resolvedArgs,from:binding.from,to:binding.to}],cursor,args,undefined,depth+1,false,defaultDuration);}finally{activeMorph=previousMorph;}
          if(segment){segment.t=at;segment.dur=cursor-at;}
          const parent=trace!.generations.at(-1)!.parents[index];
          const parentSymbol=n.iterations>0?trace!.generations[n.iterations-1].word[parent]:undefined;
          const rule=n.rules.find(rule=>rule.symbol===parentSymbol);
          for(let i=firstEvent;i<result.events.length;i++){
            const event=result.events[i];if(segment){event.lSegment=segment.id;event.node={id:segment.id,parent:segment.parent,...segment.end,kind:'l-system'};}if(hasMorphArgs)event.lSegmentArgs=resolvedArgs;event.symbol=symbol;event.generation=n.iterations;event.symbolIndex=index;event.lSystemIndex=lSystemIndex;
            event.traces=[{from:n.from,to:n.headerTo},...(rule?[{from:rule.from,to:rule.to}]:[]),...event.traces];
          }
        }
        finish=Math.max(finish,cursor,branchEnd);continue;
      }
      if(n.kind==='view'){result.visualization=n.mode;result.viewMessages.push({from:n.from,to:n.to});continue;}
      if(n.kind==='visual'){
        if(n.shader){if(result.shader)fail(n,'One shader[] per score.');result.shader=n.shader;}
        if(n.quilt){if(result.quilt)fail(n,'One q[] shader per score.');result.quilt=n.quilt;}
        if(depth){
          if(!growthMode)fail(n,'Nested v[] needs a growth body and a preceding sound. Independent v[] belongs at score level.');
          const hosts=result.events.slice(lastAudioStart,currentAudioStart);
          if(!hosts.length||hosts.some(e=>!e.node))fail(n,'Place the visual template immediately after its growth sound or named sound call.');
          if(n.events.some(e=>e.audio))fail(n,'A growth visual template follows an existing sound; keep ! audio sends in independent v[].');
          growthViews.push({events:n.events,duration:n.duration,hosts,range:n,library:{definitions:new Map(controlLibrary.definitions),tables:new Map(controlLibrary.tables),constants:new Map(controlLibrary.constants)}});
          continue;
        }
        const fields=resolveVisualControls(n.events.map(e=>({...e,t:e.t+base})),(control,duration,origin)=>{const ramp=(()=>{try{return visualControlRamp(control,duration,origin,controlLibrary);}catch(error){return fail(control,error instanceof Error?error.message:String(error));}})();controlPointBudget-=ramp.points?.length??1;if(controlPointBudget<0)fail(control,'Control automation exceeds the 262144-point compilation budget.');return ramp;});(result.visual??=[]).push(...fields);
        for(const field of fields)if(field.audio){
          const range={from:field.from,to:field.to};
          result.events.push({...range,id:result.events.length,t:field.t,dur:field.dur,wave:field.wave,freq:field.frequency,volume:field.volume,index:field.index,pan:{start:0,end:0,duration:0},envelope:'off',reverb:0,modulation:field.modulator?.frequency,traces:[range],visualField:{wave:field.wave,modulatorWave:field.modulator?.wave,...(field.phase?{phase:field.phase}:{}),...(field.modulator?.phase?{modPhase:field.modulator.phase}:{}),age:0}});
        }
        finish=Math.max(finish,base+n.duration);continue;
      }
      if(n.kind==='hydra'){if(n.mutation)pushMutation(n.mutation);(result.hydra??=[]).push({t:base,program:n.program,from:n.from,to:n.to,...(n.duration!==undefined?{dur:n.duration}:{}),...(n.memory?{memory:n.memory}:{}),...(n.transition!==undefined?{transition:n.transition}:{})});if(n.duration!==undefined)finish=Math.max(finish,base+n.duration);continue;}
      if(n.kind==='quilt'){if(result.quilt)fail(n,'One q[] shader per score.');result.quilt=n.program;continue;}
      if (n.kind === 'definition') {
        defs.set(n.name,{...n,soli:isSoli});
        if(n.living&&n.control){
          if(livingExprs.has(n.name))fail(n,`Living signal $${n.name} is already defined.`);
          livingExprs.set(n.name,n.control);livingOrder.push(n.name);livingNames.add(n.name);
        }else if(n.control){
          if(livingNames.has(n.name))fail(n,`'${n.name}' is a living signal; read it as $${n.name}.`);
          controls.set(n.name,n.control);
        }
        if(n.scalar?.kind==='number')constants.set(n.name,n.scalar.value);
        continue;
      }
      if (n.kind === 'control') {
        if (modes[n.operator]) { growthMode=modes[n.operator];usedGrowthModes.add(growthMode);result.generator = growthMode; control = n; if(n.operator==='B')boids=n.boids??{sep:.5,ali:.5,coh:.5,perception:.5,vmax:.5}; }
        else if (n.operator === 'N') {
          if (n.value === undefined || !Number.isInteger(n.value) || n.value < 1 || n.value > 128) fail(n, 'N requires 1–128 generations.');
          count = n.value!;
        } else if (n.operator === 'U') {
          if (n.value === undefined || n.value < 0 || n.value > 1) fail(n, 'U requires a mutation rate from 0 to 1.'); mu = n.value!;
        } else if (n.operator === 'D') {
          if (n.value === undefined || n.value < .1 || n.value > 3) fail(n, 'D requires a spread from 0.1 to 3.'); spread = n.value!;
        }
        continue;
      }
      if (n.kind === 'call') {
        const def = defs.get(n.name); if (!def) fail(n, `Unknown variable '${n.name}'.`);
        if(def!.scalar)fail(n,`${n.name} is a value, not a musical call; use it as a number or time, e.g. f100>${n.name} or '${n.name}.`);
        if(def!.collection)fail(n,'A pitch collection is played inside a chord list: s[c '+n.name+'].');
        if(def!.control)fail(n,n.name+' is a control function; bind it to a parameter with ['+n.name+'].');
        if(def!.points)fail(n,n.name+' is a function; apply it to a parameter, e.g. v4['+n.name+'].');
        if (n.args.length > def!.parameters) fail(n, `${n.name} takes ${def!.parameters} arguments; ${n.args.length} were written.`);
        const callArgs:number[]=[];
        for(let index=0;index<def!.parameters;index++){
          const written=n.forwardArgs?args[index]:n.args[index];
          if(written!==undefined)callArgs.push(written);
          else if(def!.defaults?.[index]!==undefined)callArgs.push(def!.defaults[index]!);
          else fail(n,`${n.name} expects ${def!.parameters} arguments; argument ${index+1} has no default.`);
        }
        if(autoSections.has(n)&&!(result.sections??[]).some(s=>s.t===base)) (result.sections??=[]).push({name:n.name,t:base,from:n.from,to:n.to,implicit:true,definition:{from:def!.from,to:def!.to}});
        const previous={count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,mapB,mapAt,mapWidth,heredity,hereditySlots,walk};
        const callSoli = isSoli || !!def!.soli;
        const finishBefore=finish,firstNamed=result.events.length,firstNamedHybrid=result.hybrids?.length??0;
        try{finish=Math.max(finish,emit(def!.nodes,base+(n.offset??0),callArgs,{...n,soli:callSoli},depth+1,callSoli,defaultDuration));}
        finally{({count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,mapB,mapAt,mapWidth,heredity,hereditySlots,walk}=previous);}
        const added=result.events.slice(firstNamed);
        if(n.suffix?.duration!==undefined&&(result.hybrids?.length??0)>firstNamedHybrid)fail(n,'Y v1 does not rescale process clocks through call-duration suffixes; write the regime gates inside Y.');
        if(n.suffix){
          const suffix=n.suffix;
          for(const event of added){
            if(suffix.invert)event.invert=!event.invert;
            activeControl={...(eventControls.get(event.id)??makeControl(event.t,event.dur)),duration:suffix.duration??event.dur};
            if(suffix.duration!==undefined)event.dur=suffix.duration;
            if(suffix.volume){
              const ramp=fitCondRamp(resolve(suffix.volume,callArgs,n),suffix.volume,event.dur);
              if([ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[])].some(v=>v<0||v>9))fail(n,'Call suffix volume must be 0–9.');
              event.volume=ramp;
            }
            if(suffix.pan){
              const ramp=fitCondRamp(resolve(suffix.pan,callArgs,n),suffix.pan,event.dur);
              if([ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[])].some(v=>v< -1||v>1))fail(n,'Call suffix pan must be -1 to 1.');
              event.pan=ramp;
            }
            if(suffix.vowels)event.vowels=suffix.vowels;
            if(suffix.filter){
              const ramp=fitCondRamp(resolve(suffix.filter,callArgs,n),suffix.filter,event.dur);
              if([ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[])].some(v=>v<0||v>20000))fail(n,'Call suffix filter must be 0–9 or 20–20000 Hz.');
              event.filter=ramp;event.filterType=suffix.filterType&&suffix.filterType!=='lowpass'?suffix.filterType:undefined;event.filterQ=suffix.filterQ;
            }
            if(suffix.delay){
              const ramp=fitCondRamp(resolve(suffix.delay,callArgs,n),suffix.delay,event.dur);
              if([ramp.start,ramp.end].some(v=>v<MIN_DELAY_SECONDS||v>MAX_DELAY_SECONDS))fail(n,'Call suffix delay must be 0.001–9 seconds.');
              event.delay=ramp;event.combDecay=suffix.combDecay;
            }
            if(suffix.chop){
              const ramp=fitCondRamp(resolve(suffix.chop,callArgs,n),suffix.chop,event.dur);
              if([ramp.start,ramp.end].some(v=>v<0||v>9))fail(n,'Call suffix chopper h must be 0–9.');
              event.chop=ramp.start;event.chopRamp=ramp.duration?ramp:undefined;
            }
            if(suffix.reverb){
              const ramp=fitCondRamp(resolve(suffix.reverb,callArgs,n),suffix.reverb,event.dur);
              if([ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[])].some(v=>v<0||v>9))fail(n,'Call suffix reverb r must be 0–9.');
              event.reverb=Math.max(ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[]));event.reverbRamp=ramp.duration?ramp:undefined;
              applyRoom(event,suffix);
            }
            if(suffix.index){
              const ramp=fitCondRamp(resolve(suffix.index,callArgs,n),suffix.index,event.dur);
              if([ramp.start,ramp.end].some(v=>v<0||v>20))fail(n,'Call suffix FM index i must be 0–20.');
              event.index=ramp;
            }
            if(suffix.wet){
              const ramp=fitCondRamp(resolve(suffix.wet,callArgs,n),suffix.wet,event.dur);
              if(event.wave==='q'&&!event.sample&&!event.lyrics){if([ramp.start,ramp.end,...(ramp.points?.map(p=>p.value)??[])].some(v=>v<0||v>1))fail(n,'Call suffix pulse width w must be 0–1.');event.pulseWidth=ramp;}else{
              if([ramp.start,ramp.end].some(v=>v<0||v>9))fail(n,'Call suffix vocoder blend w must be 0–9.');event.vocoderMix=ramp;}
            }
            if(suffix.skew){
              const ramp=fitCondRamp(resolve(suffix.skew,callArgs,n),suffix.skew,event.dur);
              if([ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[])].some(v=>v< -1||v>1))fail(n,'Call suffix skew amount must be -1 to 1.');
              event.skew=mapRamp(ramp,value=>Math.max(.01,1+value));
            }
            if(suffix.envelope)event.envelope=suffix.envelope;
            if(suffix.distort){event.distort=fitCondRamp(resolve(suffix.distort,callArgs,n),suffix.distort,event.dur);if([event.distort.start,event.distort.end].some(v=>v<0||v>9))fail(n,'Call suffix distortion x must be 0–9.');if(suffix.distortCurve!==undefined)event.distortCurve=suffix.distortCurve;if(suffix.distortAmp)event.distortAmp=suffix.distortAmp;}
          }
          if(suffix.chopPartner){
            if(chopPartnerDepth)fail(n,'A chopper partner is one sound, not another chopper.');
            for(const event of added){event.chopRole='host';if(suffix.chopPartner.talea)event.chopTalea=suffix.chopPartner.talea;spawnChopPartner(event,suffix.chopPartner,depth);}
          }
          if(added.length)finish=Math.max(finishBefore,...added.map(event=>event.t+event.dur));
        }
        if(n.suffix?.transpose!==undefined){const ratio=Math.pow(2,n.suffix.transpose/12);const scale=(ramp:Ramp):Ramp=>({...ramp,start:ramp.start*ratio,end:ramp.end*ratio,...(ramp.points?{points:ramp.points.map(point=>({...point,value:point.value*ratio}))}:{})});const walk=(operators:FmOperator[])=>{for(const operator of operators){operator.freq=scale(operator.freq);if(operator.modulators)walk(operator.modulators);}};for(const event of added){event.freq=scale(event.freq);if(event.modulation)event.modulation=scale(event.modulation);if(event.subModulators)for(const modulator of event.subModulators)modulator.freq=scale(modulator.freq);if(event.fmModulators)walk(event.fmModulators);}}
        // A call's own `invert` reaches its events through the call range; a suffix toggles them above.
        if(n.scoreMark)for(const event of added)event.scoreMark=true;
        for(const event of added)event.voiceName??=n.name;continue;
      }
      if (n.kind === 'loop') {
        if(n.mutation)pushMutation(n.mutation);
        const sharedGate=n.period!==undefined&&musicalLeaves(n.nodes)>1;
        if(n.period!==undefined&&!sharedGate){if(result.period!==undefined)fail(n,'Only one recurring root loop is supported.');result.period=n.period;}
        const childDefault=sharedGate?n.period:(n.period!==undefined?undefined:defaultDuration);
        // A timed root loop can restart while its preceding notes still sound.
        let repeats=n.count||1;
        if(n.repeatRandom){result.randomTimeSource=source;const spec=n.repeatRandom,draw=durationForCycle([0,1],result.seed,450000+repeatDraw++,cycle);repeats='choices'in spec?spec.choices[Math.min(spec.choices.length-1,Math.floor(draw*spec.choices.length))]:Math.min(spec.range[1],spec.range[0]+Math.floor(draw*(spec.range[1]-spec.range[0]+1)));}
        const firstScopedEvent=result.events.length;
        const apomicticScope=apomicticScopeDepth===0&&n.scoped&&!n.mutation&&n.nodes[0]?.kind==='control'&&n.nodes[0].operator==='A';
        let loopEnd = base;
        const previous={count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,mapB,mapAt,mapWidth,heredity,hereditySlots,walk};
        const previousGate=inheritedGate;if(repeats>1)inheritedGate=undefined;
        if(apomicticScope)apomicticScopeDepth++;
        try{
          if(n.measured?.length){
            for(const duration of n.measured){
              const iterStart=result.events.length,iterHybrid=result.hybrids?.length??0;
              const naturalEnd=emit(n.nodes,loopEnd,args,call,depth+1,isSoli,childDefault);
              if((result.hybrids?.length??0)>iterHybrid)fail(n,'Y v1 does not rescale process clocks through measured repeats; use finite count repeats.');
              const slice=result.events.slice(iterStart);
              const naturalSpan=slice.length?Math.max(...slice.map(event=>event.t+event.dur))-loopEnd:0;
              if(!(naturalSpan>0))fail(n,'A measured repetition needs a group with a positive duration.');
              const scale=duration/naturalSpan;
              for(const event of slice){event.t=loopEnd+(event.t-loopEnd)*scale;event.dur*=scale;}
              loopEnd+=duration;
            }
          }else{
            for (let i = 0; i < repeats; i++) {
              const iterEv=result.events.length,iterFb=result.feedback.length;
              loopEnd = emit(n.nodes, loopEnd, args, call, depth + 1, isSoli, childDefault);
              if(n.conditionals?.length)applyConditionalSpecs(iterEv,iterFb,n.conditionals,args,true,n);
            }
          }
        }
        finally{if(apomicticScope)apomicticScopeDepth--;inheritedGate=previousGate;if(n.scoped)({count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,mapB,mapAt,mapWidth,heredity,hereditySlots,walk}=previous);}
        if(apomicticScope){const motif=result.events.slice(firstScopedEvent);alignApomicticMotif(motif,motif[0]?.growthInstance);loopEnd=Math.max(loopEnd,...motif.map(e=>e.t+e.dur));}
        finish = Math.max(finish, loopEnd); continue;
      }
      if(n.kind==='sound'&&n.mutations?.length)for(const m of n.mutations)pushMutation(m);
      if (n.kind === 'sound' && n.freq.sequence?.layers && n.freq.sequence.layers.length > 1) {
        const layers = n.freq.sequence.layers;
        let layerFinish = base;
        const totalDuration = n.duration;
        const layerEvents: NoteEvent[] = [];
        for (const layer of layers) {
          const subSound: Ast & { kind: 'sound' } = {
            ...n,
            rhythmTransforms: undefined, // transforms will be applied to the combined layer events below
            conditionals: undefined,
            duration: totalDuration / (layer.length || 1),
            freq: {
              ...n.freq,
              sequence: { cells: layer }
            }
          };
          const beforeCount = result.events.length;
          layerFinish = Math.max(layerFinish, emit([subSound], base, args, call, depth, isSoli));
          layerEvents.push(...result.events.slice(beforeCount));
        }
        if (n.rhythmTransforms?.length && layerEvents.length) {
          for (const transform of n.rhythmTransforms) {
            if (transform.kind === 'euclid' && transform.euclid) {
              const { k, n: euclidN, rotation } = transform.euclid;
              const pattern = euclideanPattern(k, euclidN, rotation ?? 0);
              const stepTime = totalDuration / euclidN;
              const sourceEvents = [...layerEvents];
              const newEvents: NoteEvent[] = [];
              let srcIdx = 0;
              for (let step = 0; step < euclidN; step++) {
                if (pattern[step]) {
                  const proto = sourceEvents[srcIdx % sourceEvents.length];
                  srcIdx++;
                  newEvents.push({
                    ...proto,
                    id: result.events.length + newEvents.length,
                    t: base + n.offset + step * stepTime,
                    dur: stepTime
                  });
                }
              }
              if (newEvents.length) {
                const firstIdx = result.events.indexOf(layerEvents[0]);
                if (firstIdx >= 0) {
                  result.events.splice(firstIdx, layerEvents.length, ...newEvents);
                  layerEvents.length = 0;
                  layerEvents.push(...newEvents);
                }
              }
            } else if (transform.kind === 'regular' && transform.regular) {
              const count = transform.regular.count;
              if (count > 0) {
                const stepTime = totalDuration / count;
                const sourceEvents = [...layerEvents];
                const newEvents: NoteEvent[] = [];
                for (let step = 0; step < count; step++) {
                  const proto = sourceEvents[step % sourceEvents.length];
                  newEvents.push({
                    ...proto,
                    id: result.events.length + newEvents.length,
                    t: base + n.offset + step * stepTime,
                    dur: stepTime
                  });
                }
                if (newEvents.length) {
                  const firstIdx = result.events.indexOf(layerEvents[0]);
                  if (firstIdx >= 0) {
                    result.events.splice(firstIdx, layerEvents.length, ...newEvents);
                    layerEvents.length = 0;
                    layerEvents.push(...newEvents);
                  }
                }
              }
            } else if (transform.kind === 'talea' && transform.talea) {
              const firstIdx = layerEvents.length ? result.events.indexOf(layerEvents[0]) : -1;
              const spliceAt = firstIdx >= 0 ? firstIdx : result.events.length;
              const nodes = parseTaleaPattern(transform.talea.raw, transform.talea.rawOffset ?? 0);
              const topW = taleaTopWeight(nodes);
              const defaultSpan = topW > 0 ? topW * n.duration : totalDuration;
              const { events: newEvents, totalSpan } = realizeTalea(layerEvents, transform.talea, defaultSpan, base + n.offset, spliceAt, n);
              if (firstIdx >= 0) {
                result.events.splice(firstIdx, layerEvents.length, ...newEvents);
                layerEvents.length = 0;
                layerEvents.push(...newEvents);
              }
              layerFinish = Math.max(layerFinish, base + n.offset + totalSpan);
            } else if (transform.kind === 'mask' && transform.mask) {
              const bits = transform.mask.bits;
              if (bits.length > 0) {
                const stepTime = totalDuration / bits.length;
                const sourceEvents = [...layerEvents];
                const newEvents: NoteEvent[] = [];
                let srcIdx = 0;
                for (let step = 0; step < bits.length; step++) {
                  if (bits[step]) {
                    const proto = sourceEvents[srcIdx % sourceEvents.length];
                    srcIdx++;
                    newEvents.push({
                      ...proto,
                      id: result.events.length + newEvents.length,
                      t: base + n.offset + step * stepTime,
                      dur: stepTime
                    });
                  }
                }
                if (newEvents.length) {
                  const firstIdx = result.events.indexOf(layerEvents[0]);
                  if (firstIdx >= 0) {
                    result.events.splice(firstIdx, layerEvents.length, ...newEvents);
                    layerEvents.length = 0;
                    layerEvents.push(...newEvents);
                  }
                }
              }
            }
          }
        }
        if (n.conditionals?.length && layerEvents.length) {
          const firstIdx = result.events.indexOf(layerEvents[0]);
          if (firstIdx >= 0) applyConditionalSpecs(firstIdx, result.feedback.length, n.conditionals, args, false, n);
        }
        finish = Math.max(finish, layerFinish);
        continue;
      }
      const sequenceFields=['freq','pan','volume','filter','chop','index','pulseWidth'] as const;
      const fields=sequenceFields.filter(key=>n[key]?.sequence);
      if(fields.length){
        const draw=sequenceDraw++;if(n.durationRange)result.randomTimeSource=source;
        const name=(call as Range&{name?:string})?.name;
        const rotation=futures.filter(f=>f.name===name).reduce((sum,f)=>sum+Math.min(f.count,Math.floor((elapsed+base+1e-9)/f.every))*f.shift,0);
        const phaseRamps=name?phases.filter(p=>p.name===name):[];
        if(n.freq.sequence&&n.wave==='i'&&hasChords(n.freq.sequence))fail(n,'Chord lists require a sound generator: s, t, a, q, n or ?.');
        const lists=fields.map(key=>({key,leaves:sequenceLeaves(n[key]!.sequence!,n.duration,sequenceMode==='spatial',rotation)}));
        if(n.sampleVoice){
          const head=n.sampleVoice;
          const freqLeaves=lists.find(list=>list.key==='freq')?.leaves??[];
          let articulation=sampleInitialState(head);
          for(const leaf of freqLeaves){
            if(leaf.sampleSelectors?.length)articulation=applySampleSelectors(articulation,leaf.sampleSelectors,head.instrument);
            const vowel=articulation.wildcard
              ? sampleWildcardVowel(head.instrument,head.voice,head.fixedLayer,result.seed,(n.from??0)+leaf.index,cycle)
              : articulation.vowel;
            if(vowel!==undefined)leaf.sampleVowel=vowel;
            if(articulation.mode!==undefined)leaf.sampleMode=articulation.mode;
          }
        }
        const connectedRef=lists.find(l=>l.leaves.some(leaf=>leaf.portamento||leaf.legato))?.leaves;
        if(connectedRef&&!lists.every(l=>l.leaves.length===connectedRef.length&&l.leaves.every((leaf,i)=>Math.abs(leaf.at-connectedRef[i].at)<1e-9)))
          fail(n,'A portamento or legato group sets the phrase timing; every other parameter list must follow the same cells.');
        const lengths=lists.map(l=>Math.round((l.leaves.at(-1)!.at+l.leaves.at(-1)!.dur)/n.duration));
        const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;const steps=lengths.reduce((a,b)=>a*b/gcd(a,b),1);if(steps>128)fail(n,'Combined sequence period exceeds 128 steps.');const durationAt=(i:number)=>{const values=n.durationPath;if(!values)return n.durationEnd===undefined?n.duration:n.duration+(n.durationEnd-n.duration)*(steps===1?0:i/(steps-1));const position=steps===1?0:i/(steps-1)*(values.length-1),low=Math.floor(position),high=Math.min(values.length-1,low+1);return values[low]+(values[high]-values[low])*(position-low);};const times=[...new Set(lists.flatMap((l,index)=>Array.from({length:steps/lengths[index]},(_,repeat)=>l.leaves.map(v=>Number((v.at+repeat*lengths[index]*n.duration).toFixed(12)))).flat()))].sort((a,b)=>a-b);
        if(n.cellDurations&&n.cellDurations.length>1&&n.cellDurations.length!==steps)fail(n,`Per-cell durations need one value per cell (${steps} cells).`);
        if(n.cellDurations&&n.cellDurations.length>1&&times.length!==steps)fail(n,'Per-cell durations apply to a flat list; nested groups keep their own division.');
        const stepDurations=Array.from({length:steps},(_,i)=>n.cellDurations?(n.cellDurations.length===1?n.cellDurations[0]:n.cellDurations[i]!):n.durationChoices?n.durationChoices[Math.min(n.durationChoices.length-1,Math.floor(durationForCycle([0,n.durationChoices.length],result.seed,100000+draw*128+i,cycle)))]:n.durationRange?durationForCycle(n.durationRange,result.seed,100000+draw*128+i,cycle):durationAt(i));
        if(n.totalDuration!==undefined){const sum=stepDurations.reduce((a,b)=>a+b,0);if(!(sum>0))fail(n,'A total sequence duration needs positive cell durations.');const scale=n.totalDuration/sum;for(let i=0;i<stepDurations.length;i++)stepDurations[i]*=scale;}
        const boundaries=[0];for(const d of stepDurations)boundaries.push(boundaries.at(-1)!+d);const warp=(time:number)=>{const step=time/n.duration,index=Math.min(steps-1,Math.floor(step+1e-9));return step>=steps?boundaries[steps]:boundaries[index]+(step-index)*stepDurations[index];};let duration=boundaries[steps];
        const chordCache=new Map<string,Chord>();
        const resolveReference=(name:string)=>{const def=defs.get(name);if(!def?.collection)fail(n,'Define the pitch collection '+name+' before using it in [c ...].');const frequencies=def!.collection!.cells.map(cell=>cell.degree?degreeHz(cell.value!,tuning??parseTuning('12'),root)*2**(cell.octave??0):cell.value!);return chordFromFrequencies(name,frequencies);};
        const first=result.events.length;let previousVoicing:ChordVoicing|undefined;
        const chordSequence=lists.some(l=>l.leaves.some(leaf=>leaf.chord||leaf.chordRef||leaf.chordExpression));
        const sampleSequence=lists.some(l=>l.leaves.some(leaf=>leaf.sample));
        const hasArticulationCells=lists.some(l=>l.leaves.some(leaf=>leaf.accent||leaf.staccato||leaf.tie));
        const hasDirectAccents=lists.some(l=>l.leaves.some(leaf=>leaf.accent));
        let lastSlotEvents:NoteEvent[]=[];let controlCursor=0;
        for(let slot=0;slot<times.length;slot++){
          let rawTime=times[slot],time=warp(rawTime),end=slot+1<times.length?warp(times[slot+1]):duration;
          if(n.durationControl){time=controlCursor;activeControl=makeControl(base+n.offset+time,n.duration);const gate=onsetControl(n.durationControl,n);if(!(gate>=.001&&gate<=MAX_TIME_SECONDS))fail(n,'Duration controls must return 0.001–86400 seconds at onset.');end=time+gate;controlCursor=end;}
          let rest=false,tie=false,chord:Chord|undefined,chordLeaf:import('./sequences').SeqLeaf|undefined;
          let sample:import('./sequences').SampleSpec|undefined,sampleLeaf:import('./sequences').SeqLeaf|undefined;
          let noteLeaf:import('./sequences').SeqLeaf|undefined;
          const copy={...n,rhythmTransforms:undefined,conditionals:undefined,totalDuration:undefined,cellDurations:undefined,cellDurationExplicit:undefined,...(n.lyrics?{lyrics:{...n.lyrics,from:time/duration,to:end/duration}}:{}),offset:0,duration:end-time,durationControl:undefined,durationRange:undefined,durationChoices:undefined,durationEnd:undefined,durationPath:undefined};
          for(const {key,leaves} of lists){
            const span=leaves.at(-1)!.at+leaves.at(-1)!.dur,local=rawTime%span,leaf=[...leaves].reverse().find(v=>v.at<=local+1e-9)!;
            if(leaf.rest){rest=true;break;}
            if(leaf.tie){noteLeaf=leaf;tie=true;break;}
            if(key==='freq'||!noteLeaf)noteLeaf=leaf;
            if(key==='freq'&&leaf.sampleVowel!==undefined)copy.sampleVowel=leaf.sampleVowel;
            if(key==='freq'&&leaf.sampleMode!==undefined)copy.sampleMode=leaf.sampleMode;
            // A per-cell modifier that moves becomes a ramp across that cell.
            const localRamp=(value:number|undefined,sweep:{end:number;exponential?:boolean}|undefined)=>{if(value===undefined)return undefined;if(!sweep)return {value};return {value,end:sweep.end,duration:Math.max(.001,end-time),...(sweep.exponential?{exponential:true}:{})};};
            if(leaf.delay!==undefined) copy.delay = localRamp(leaf.delay,leaf.sweep?.delay)!;
            if(leaf.reverb!==undefined) copy.reverb = localRamp(leaf.reverb,leaf.sweep?.reverb)!;
            if(leaf.filter!==undefined) copy.filter = localRamp(leaf.filter,leaf.sweep?.filter)!;
            if(leaf.volume!==undefined) copy.volume = localRamp(leaf.volume,leaf.sweep?.volume)!;
            if(leaf.pan!==undefined) copy.pan = localRamp(leaf.pan,leaf.sweep?.pan)!;
            if(leaf.chop!==undefined) copy.chop = localRamp(leaf.chop,leaf.sweep?.chop)!;
            if(leaf.sample){
              sample=leaf.sample;sampleLeaf=leaf;
              copy.sample=scrubArgs(leaf.sample,args,n);copy.freq={value:220};
              (copy as any).sampleExplicitFreq = leaf.value !== undefined || leaf.degree || !!n.samplePitch;
              continue;
            }
            if(leaf.chord||leaf.chordRef||leaf.chordExpression){chordLeaf=leaf;if(key!=='freq')fail(n,'Chord lists belong to the frequency of a tonal sound.');try{if(leaf.chordExpression){if(hasRandomChord(leaf.chordExpression))result.randomTimeSource=source;const repeat=Math.floor((rawTime+1e-9)/span),cacheKey=leaf.index+':'+repeat;chord=chordCache.get(cacheKey);if(!chord){chord=resolveChordExpression(leaf.chordExpression,result.seed,draw*16384+repeat*128+leaf.index,cycle,resolveReference);chordCache.set(cacheKey,chord);}}else chord=leaf.chord??resolveReference(leaf.chordRef!);}catch(error){if(error instanceof SyntaxIssue)throw error;fail(n,error instanceof Error?error.message:String(error));}continue;}let value=leaf.parameter===undefined?leaf.value!:args[leaf.parameter]-(leaf.degree?1:0);if(leaf.parameter!==undefined&&(!Number.isFinite(value)||leaf.degree&&(!Number.isInteger(value)||value<0)))fail(n,'Sequence arguments require a finite value, or a positive integer pitch/table position.');if(leaf.random){result.randomTimeSource=source;const defaults:[number,number]=key==='freq'?(leaf.degree?[1,(tuning??parseTuning('12')).cents.length]:[55,1760]):key==='pan'?[-1,1]:key==='index'?[0,20]:[0,9],bounds:[number,number]=leaf.randomBounds?[leaf.randomOpen?.[0]?defaults[0]:leaf.randomBounds[0],leaf.randomOpen?.[1]?defaults[1]:leaf.randomBounds[1]]:defaults,choices=leaf.randomChoices,values=choices??bounds;
            if((!choices&&bounds[0]>bounds[1])||!values.every(Number.isFinite))fail(n,'Random bounds must be ordered and finite.');const id=200000+draw*16384+slot*16+sequenceFields.indexOf(key);
            if(leaf.degree&&(values.some(v=>!Number.isInteger(v)||v<1)))fail(n,'Random pitch positions use positive integers.');
            const domain=key==='pulseWidth'?[0,1]:key==='freq'&&!leaf.degree?[20,20000]:key==='pan'?[-1,1]:key==='index'?[0,20]:key==='freq'?[1,Infinity]:[0,9];if(values.some(v=>v<domain[0]||v>domain[1]))fail(n,'Random cell values are outside the parameter range.');
            value=choices?choices[Math.min(choices.length-1,Math.floor(durationForCycle([0,choices.length],result.seed,id,cycle)))]:key==='freq'&&!leaf.degree?frequencyForCycle(bounds,result.seed,id,cycle):durationForCycle(leaf.degree?[bounds[0],bounds[1]+1]:bounds,result.seed,id,cycle);if(leaf.degree)value=choices?value-1:Math.min(bounds[1],Math.floor(value))-1;
          }
            if(key==='freq'){
              if(leaf.degree){try{value=degreeHz(value,tuning??parseTuning('12'),root)*2**(leaf.octave??0);}catch(error){fail(n,error instanceof Error?error.message:String(error));}}else if(tuning)value=quantizeHz(value,tuning,root);
              if(leaf.path?.length){
                const points=leaf.path.map(point=>{
                  let hz=point.value;
                  if(point.degree){try{hz=degreeHz(hz,tuning??parseTuning('12'),root)*2**(point.octave??0);}catch(error){fail(n,error instanceof Error?error.message:String(error));}}
                  else if(tuning)hz=quantizeHz(hz,tuning,root);
                  return {time:Math.max(0,point.at),value:hz};
                });
                copy[key]={value:points[0].value,end:points.at(-1)!.value,duration:Math.max(.001,end-time),points,step:true};
              }
              else if(leaf.end!==undefined){
                let endValue=leaf.end;
                if(leaf.endDegree){try{endValue=degreeHz(endValue,tuning??parseTuning('12'),root)*2**(leaf.endOctave??0);}catch(error){fail(n,error instanceof Error?error.message:String(error));}}else if(tuning)endValue=quantizeHz(endValue,tuning,root);
                copy[key]={value,end:endValue,duration:end-time};
              } else {
                copy[key]={value};
              }
            } else {
              if(leaf.path?.length){
                copy[key]={value:leaf.path[0].value,end:leaf.path.at(-1)!.value,duration:Math.max(.001,end-time),points:leaf.path.map(point=>({time:Math.max(0,point.at),value:point.value})),step:true};
              } else if(leaf.end!==undefined){
                copy[key]={value,end:leaf.end,duration:end-time};
              } else {
                copy[key]={value};
              }
            }
          }
          if(noteLeaf?.connect)(copy as any).connect=noteLeaf.connect;
          if(rest){lastSlotEvents=[];continue;}
          if(tie){
            if(lastSlotEvents.length){
              const tieEnd=base+n.offset+end;
              for(const ev of lastSlotEvents){
                ev.dur=Math.max(ev.dur,tieEnd-ev.t);
                if(noteLeaf?.from!==undefined&&noteLeaf?.to!==undefined&&noteLeaf.to>noteLeaf.from){
                  ev.traces=[...ev.traces,{from:noteLeaf.from,to:noteLeaf.to}];
                }
              }
            }
            continue;
          }
          const start=result.events.length;
          if(chord){
            const artic = n.rhythmTransforms?.find(t => t.kind === 'chordArtic')?.chordArtic?.style ?? 'pad';
            const strumDelay = n.rhythmTransforms?.find(t => t.kind === 'chordArtic')?.chordArtic?.delay ?? 0.02;
            const voicing = voiceChord(chord, previousVoicing);
            previousVoicing = voicing;
            const chordSpan = end - time;
            if (artic === 'pad' || artic === 'block') {
              const notes = [...new Set([...voicing.left, ...voicing.right])].sort((a,b)=>a-b);
              for (const midi of notes) {
                const hz = 440 * 2 ** ((midi - 69) / 12);
                const part = { ...copy, chord, freq: { value: hz }, duration: chordSpan, gateExplicit: true };
                if (chordLeaf?.from !== undefined && chordLeaf?.to !== undefined) { part.from = chordLeaf.from; part.to = chordLeaf.to; }
                emit([part], base + n.offset + time, args, call, depth + 1);
              }
            } else if (artic === 'up' || artic === 'down') {
              const notes = [...new Set([...voicing.left, ...voicing.right])].sort((a,b)=>a-b);
              if (artic === 'down') notes.reverse();
              const notePulse = chordSpan / Math.max(1, notes.length);
              for (let i = 0; i < notes.length; i++) {
                const midi = notes[i], hz = 440 * 2 ** ((midi - 69) / 12);
                const part = { ...copy, chord, freq: { value: hz }, duration: notePulse, gateExplicit: true };
                if (chordLeaf?.from !== undefined && chordLeaf?.to !== undefined) { part.from = chordLeaf.from; part.to = chordLeaf.to; }
                emit([part], base + n.offset + time + i * notePulse, args, call, depth + 1);
              }
            } else if (artic === 'strum') {
              const notes = [...new Set([...voicing.left, ...voicing.right])].sort((a,b)=>a-b);
              for (let i = 0; i < notes.length; i++) {
                const midi = notes[i], hz = 440 * 2 ** ((midi - 69) / 12);
                const noteOffset = Math.min(i * strumDelay, chordSpan * 0.5);
                const noteDur = Math.max(0.01, chordSpan - noteOffset);
                const part = { ...copy, chord, freq: { value: hz }, duration: noteDur, gateExplicit: true };
                if (chordLeaf?.from !== undefined && chordLeaf?.to !== undefined) { part.from = chordLeaf.from; part.to = chordLeaf.to; }
                emit([part], base + n.offset + time + noteOffset, args, call, depth + 1);
              }
            } else if (artic === 'bass') {
              // One held bass tone per chord, in the bass register: the slash bass or the root.
              const midi = 36 + chord.bass;
              const hz = 440 * 2 ** ((midi - 69) / 12);
              const part = { ...copy, chord, freq: { value: hz }, duration: chordSpan, gateExplicit: true };
              if (chordLeaf?.from !== undefined && chordLeaf?.to !== undefined) { part.from = chordLeaf.from; part.to = chordLeaf.to; }
              emit([part], base + n.offset + time, args, call, depth + 1);
            } else if (artic === 'arp') {
              // Arpeggio: the chord tones in the written order, one sixteenth-note attack grid.
              const arpSpec = n.rhythmTransforms?.find(t => t.kind === 'chordArtic')?.chordArtic?.arp ?? { span: 3, mode: 's' as const, random: false };
              const tones = [...new Set([...voicing.left, ...voicing.right])].sort((a, b) => a - b);
              const bpm = [...(result.tempos ?? [])].filter(x => x.t <= base + n.offset + time + 1e-9).at(-1)?.bpm ?? 60;
              const draw = arpeggioDraw((result.seed ^ Math.imul(cycle + 1, 0x9e3779b9) ^ Math.imul((chordLeaf?.from ?? 0) + 1, 0x85ebca6b) ^ Math.imul(tones.length, 0xc2b2ae35)) >>> 0);
              const plan = arpeggioPlan(arpSpec, chordSpan, bpm, draw, !!n.gateExplicit);
              const attackGate = chordSpan / plan.length;
              for (let attack = 0; attack < plan.length; attack++) {
                const index = plan[attack];
                const midi = tones[index % tones.length] + 12 * Math.floor(index / tones.length);
                const hz = 440 * 2 ** ((midi - 69) / 12);
                const part = { ...copy, chord, freq: { value: hz }, duration: attackGate, gateExplicit: true };
                if (chordLeaf?.from !== undefined && chordLeaf?.to !== undefined) { part.from = chordLeaf.from; part.to = chordLeaf.to; }
                emit([part], base + n.offset + time + attack * attackGate, args, call, depth + 1);
              }
            } else {
              // Explicit 'alberti only; pad is the default above.
              const pattern = albertiNotes(voicing), pulse = (end - time) / 4;
              for (let beat = 0; beat < 4; beat++) {
                for (const hand of ['left', 'right'] as const) {
                  const midi = pattern[hand][beat], hz = 440 * 2 ** ((midi - 69) / 12);
                  const part = { ...copy, chord, freq: { value: hz }, duration: pulse, gateExplicit: true };
                  if (chordLeaf?.from !== undefined && chordLeaf?.to !== undefined) { part.from = chordLeaf.from; part.to = chordLeaf.to; }
                  emit([part], base + n.offset + time + beat * pulse, args, call, depth + 1);
                }
              }
            }
          }
          else {
            if(sampleLeaf?.from!==undefined&&sampleLeaf?.to!==undefined){copy.from=sampleLeaf.from;copy.to=sampleLeaf.to;}
            emit([copy],base+n.offset+time,args,call,depth+1);
          }
          if(!chord&&noteLeaf?.arp){
            const arp=noteLeaf.arp,chance=noteLeaf.arpChance??1;
            let fires=true;
            if(chance<1){
              result.randomTimeSource=source;
              const key=(900000+((noteLeaf.from??0)*131)+((noteLeaf.index??0)*17))>>>0;
              fires=durationForCycle([0,1],result.seed,key,cycle)<chance;
            }
            const offsets=arpNoteOffsets(arp);
            if(fires&&offsets.length>1&&result.events.length===start+1){
              const baseEvent=result.events[start],cellDur=end-time;
              const tempoAt=[...(result.tempos??[])].filter(x=>x.t<=baseEvent.t+1e-9).at(-1)?.bpm??60;
              let unit=arpNoteUnitSeconds(arp,cellDur,tempoAt);
              if(!(unit>0)||!Number.isFinite(unit))fail(n,'An arpeggio unit must be positive.');
              if(unit*offsets.length>cellDur+1e-9)unit=cellDur/offsets.length;
              const steps=offsets.map((offset,index)=>{
                const transpose=(value:number)=>Math.max(20,Math.min(20000,value*2**(offset/12)));
                const at=baseEvent.t+index*unit;
                return {...baseEvent,id:baseEvent.id+index,t:at,dur:Math.max(.001,Math.min(unit,baseEvent.t+cellDur-at)),freq:{start:transpose(baseEvent.freq.start),end:transpose(baseEvent.freq.end),duration:Math.max(0,Math.min(baseEvent.freq.duration??0,unit)),...(baseEvent.freq.points?{points:baseEvent.freq.points.map(point=>({...point,value:transpose(point.value)}))}:{})}};
              });
              result.events.splice(start,1,...steps);
            }
          }
          const slotSlice = result.events.slice(start);
          for(const event of slotSlice){
            event.soli = isSoli;
            if(noteLeaf?.scoreGroup)event.scoreGroup={...noteLeaf.scoreGroup,origin:base+n.offset};
            event.exprRange = call ? { from: call.from, to: call.to } : { from: n.from, to: n.to };
            if(!n.sampleVoice)event.sampleExplicitFreq = (copy as any).sampleExplicitFreq;
            event.sequence={mode:(chord||hasArticulationCells)?'articulated':sequenceMode,step:n.duration,length:duration/n.duration,slot:rawTime/n.duration,name};
            if (hasDirectAccents) {
              event.volume = scaleAccentVolume(event.volume, !!noteLeaf?.accent, true);
            }
            if (noteLeaf?.accentRatio) {
              const gain = 1 + noteLeaf.accentRatio;
              const clamp = (value: number) => Math.min(9, value * gain);
              event.volume = {
                ...event.volume,
                start: clamp(event.volume.start),
                end: clamp(event.volume.end),
                ...(event.volume.points ? { points: event.volume.points.map(p => ({ ...p, value: clamp(p.value) })) } : {}),
              };
            }
            if (noteLeaf?.staccato) {
              event.dur = Math.max(0.02, event.dur * 0.3);
            }
            if(sample&&sampleLeaf?.from!==undefined&&sampleLeaf?.to!==undefined){
              const tokenRange={from:sampleLeaf.from,to:sampleLeaf.to};
              event.from=call?call.from:tokenRange.from;
              event.to=call?call.to:tokenRange.to;
              event.soundRange=tokenRange;
              event.traces=[...(control?[control]:[]),...(call?[{from:call.from,to:call.to}]:[]),tokenRange];
            }else if(chord&&chordLeaf?.from!==undefined&&chordLeaf?.to!==undefined){
              const tokenRange={from:chordLeaf.from,to:chordLeaf.to};
              event.from=call?call.from:tokenRange.from;
              event.to=call?call.to:tokenRange.to;
              event.soundRange=tokenRange;
              event.traces=[...(control?[control]:[]),...(call?[{from:call.from,to:call.to}]:[]),tokenRange];
            }else if(!call&&noteLeaf?.from!==undefined&&noteLeaf?.to!==undefined){
              const tokenRange={from:noteLeaf.from,to:noteLeaf.to};
              event.from=tokenRange.from;
              event.to=tokenRange.to;
              event.soundRange=tokenRange;
              event.traces=[...(control?[control]:[]),tokenRange];
            }else{
              event.soundRange={from:n.from,to:n.to};
            }
          }
          lastSlotEvents = noteLeaf?.staccato ? [] : slotSlice;
          if(noteLeaf?.fillHz?.length&&slotSlice[0]){
            const contour=slotSlice[0];
            const stepDur=contour.dur/(noteLeaf.fillHz.length+1);
            const plain=noteLeaf.accentRatio?contour.volume.start/(1+noteLeaf.accentRatio):contour.volume.start;
            const level=Math.min(9,plain*0.7);
            for(let i=0;i<noteLeaf.fillHz.length;i++){
              if(result.events.length>=MAX_EVENTS)fail(n,`Score exceeds the ${MAX_EVENTS}-event budget.`);
              const hz=noteLeaf.fillHz[i];
              result.events.push({
                ...contour,
                id:result.events.length,
                t:contour.t+(i+1)*stepDur,
                dur:stepDur,
                freq:{start:hz,end:hz,duration:0},
                volume:{start:level,end:level,duration:0},
              });
            }
          }
        }
        const connectedGroups=new Map<number,{kind:'portamento'|'legato'|'glide';end:number;amount?:number;events:NoteEvent[]}>();
        for(const event of result.events.slice(first)){
          const tag=(event as unknown as {connect?:{id:number;kind:'portamento'|'legato'|'glide';end:number;amount?:number}}).connect;
          if(!tag)continue;
          delete (event as unknown as {connect?:unknown}).connect;
          const group=connectedGroups.get(tag.id)??{kind:tag.kind,end:tag.end,...(tag.amount!==undefined?{amount:tag.amount}:{}),events:[]};
          group.events.push(event);connectedGroups.set(tag.id,group);
        }
        for(const group of connectedGroups.values()){
          const notes=[...group.events].sort((a,b)=>a.t-b.t||a.id-b.id);
          if(!notes.length)continue;
          const head=notes[0],last=notes.at(-1)!;
          const span=Math.max(.001,group.end-head.t);
          const final=(event:NoteEvent)=>event.freq.end!==undefined?event.freq.end:event.freq.start;
          if(group.kind==='glide'){
            const amount=Math.max(0,Math.min(1,group.amount??0));
            const points:{time:number;value:number}[]=[];
            const push=(time:number,value:number)=>{const previous=points.at(-1);if(previous&&Math.abs(previous.time-time)<1e-9)previous.value=value;else points.push({time,value});};
            const first=notes[0];push(0,first.freq.start);
            for(let i=1;i<notes.length;i++){
              const note=notes[i],at=note.t-head.t,value=note.freq.start,previous=notes[i-1],previousAt=previous.t-head.t;
              if(amount<=0){push(at,value);continue;}
              // Glide INTO the note: start a little before its onset and reach
              // its pitch at the onset, so the written rhythm is untouched.
              push(Math.max(0,at-amount*(at-previousAt)),previous.freq.start);
              push(at,value);
            }
            head.dur=span;head.freq={start:points[0].value,end:points.at(-1)!.value,duration:span,points};
          }else if(group.kind==='portamento'){
            const amount=Math.max(0,Math.min(1,group.amount??1));
            head.dur=span;head.freq={start:head.freq.start,end:final(last),duration:Math.max(.001,span*amount)};
          }else{
            const points:{time:number;value:number}[]=[];
            const push=(time:number,value:number)=>{const previous=points.at(-1);if(previous&&Math.abs(previous.time-time)<1e-9)previous.value=value;else points.push({time,value});};
            for(const note of notes){
              push(note.t-head.t,note.freq.start);
              if(note.freq.end!==note.freq.start&&note.freq.duration>0)push(note.t-head.t+note.freq.duration,note.freq.end);
            }
            head.dur=span;head.freq={start:points[0].value,end:points.at(-1)!.value,duration:span,points,step:true};
          }
          for(const note of notes.slice(1)){const index=result.events.indexOf(note);if(index>=0)result.events.splice(index,1);}
        }
        const events=result.events.slice(first);
        if(n.rhythmTransforms?.length&&events.length){
          // Apply rhythm transformations across the emitted sequence events
          let transformed=events;
          for(const transform of n.rhythmTransforms){
            if(transform.kind==='up'){
              // Sort pitch/frequency ascending across events, preserving timings
              const freqs=transformed.map(e=>e.freq.start).sort((a,b)=>a-b);
              transformed.forEach((e,i)=>{e.freq={...e.freq,start:freqs[i],end:freqs[i]};});
            }else if(transform.kind==='down'){
              // Sort pitch/frequency descending across events, preserving timings
              const freqs=transformed.map(e=>e.freq.start).sort((a,b)=>b-a);
              transformed.forEach((e,i)=>{e.freq={...e.freq,start:freqs[i],end:freqs[i]};});
            }else if(transform.kind==='reverse'){
              // Reverse event sequence order in time
              const t0=transformed[0].t,total=duration;
              transformed.forEach(e=>{e.t=t0+total-(e.t-t0)-e.dur;});
              transformed.sort((a,b)=>a.t-b.t);
            }else if(transform.kind==='palindrome'){
              // Retrograde inversion or forward + backward symmetry (no-op or reverse)
              const t0=transformed[0].t,total=duration;
              transformed.forEach(e=>{e.t=t0+total-(e.t-t0)-e.dur;});
              transformed.sort((a,b)=>a.t-b.t);
            }else if(transform.kind==='euclid'&&transform.euclid){
              const {k,n:euclidN,rotation}=transform.euclid;
              const pattern=euclideanPattern(k,euclidN,rotation??0);
              const stepTime=duration/euclidN;
              const sourceEvents=[...transformed];
              const newEvents:NoteEvent[]=[];
              let srcIdx=0;
              for(let step=0;step<euclidN;step++){
                if(pattern[step]){
                  const proto=sourceEvents[srcIdx%sourceEvents.length];
                  srcIdx++;
                  newEvents.push({
                    ...proto,
                    id:result.events.length+newEvents.length,
                    t:base+n.offset+step*stepTime,
                    dur:stepTime
                  });
                }
              }
              if(newEvents.length){
                result.events.splice(first,transformed.length,...newEvents);
                transformed=newEvents;
              }
            }else if(transform.kind==='regular'&&transform.regular){
              const count=transform.regular.count;
              if(count>0){
                const stepTime=duration/count;
                const sourceEvents=[...transformed];
                const newEvents:NoteEvent[]=[];
                for(let step=0;step<count;step++){
                  const proto=sourceEvents[step%sourceEvents.length];
                  newEvents.push({
                    ...proto,
                    id:result.events.length+newEvents.length,
                    t:base+n.offset+step*stepTime,
                    dur:stepTime
                  });
                }
                if(newEvents.length){
                  result.events.splice(first,transformed.length,...newEvents);
                  transformed=newEvents;
                }
              }
            }else if(transform.kind==='mask'&&transform.mask){
              const bits=transform.mask.bits;
              if(bits.length>0){
                const stepTime=duration/bits.length;
                const sourceEvents=[...transformed];
                const newEvents:NoteEvent[]=[];
                let srcIdx=0;
                for(let step=0;step<bits.length;step++){
                  if(bits[step]){
                    const proto=sourceEvents[srcIdx%sourceEvents.length];
                    srcIdx++;
                    newEvents.push({
                      ...proto,
                      id:result.events.length+newEvents.length,
                      t:base+n.offset+step*stepTime,
                      dur:stepTime
                    });
                  }
                }
                if(newEvents.length){
                  result.events.splice(first,transformed.length,...newEvents);
                  transformed=newEvents;
                }
              }
            }else if(transform.kind==='talea'&&transform.talea){
              const nodes = parseTaleaPattern(transform.talea.raw, transform.talea.rawOffset ?? 0);
              const topW = taleaTopWeight(nodes);
              const stepUnit = chordSequence && !n.gateExplicit ? n.duration / 4 : n.duration;
              const defaultOnePass = topW > 0 ? topW * stepUnit : duration;
              const { events: newEvents, totalSpan } = realizeTalea(transformed, transform.talea, defaultOnePass, base + n.offset, first, n);
              result.events.splice(first, transformed.length, ...newEvents);
              transformed = newEvents;
              duration = totalSpan;
            }
          }
        }
        if(n.durationControl)duration=controlCursor;
        if(n.conditionals?.length&&result.events.length>first){
          applyConditionalSpecs(first,result.feedback.length,n.conditionals,args,false,n);
        }
        // A per-cell delay or reverb cannot live inside one continuous voice: it
        // would retrigger per step, so such a sequence simply stays articulated.
        const effectOf=(e:NoteEvent,key:'delay'|'reverb'):Ramp|undefined=>key==='delay'?e.delay:(e.reverbRamp??(e.reverb!==undefined?{start:e.reverb,end:e.reverb,duration:0}:undefined));
        const droppedCellEffect=events.length>1&&(['delay','reverb'] as const).some(key=>{const values=events.map(e=>effectOf(e,key)?.start??null);return values.some(value=>value!==values[0]);});
        if(sequenceMode==='continuous'&&!perCandidateRest&&!n.durationControl&&!sequenceFields.some(key=>dynamic(n[key]))&&!dynamic(n.reverb)&&!dynamic(n.delay)&&!droppedCellEffect&&n.wave!=='k'&&events.length&&!growthMode&&!chordSequence&&!sampleSequence&&!hasArticulationCells&&!n.rhythmTransforms?.length&&!n.conditionals?.length){
          const firstEvent=events[0],start=base+n.offset;const merged={...firstEvent,...(n.lyrics?{lyrics:n.lyrics}:{}),soli:isSoli,t:start,dur:duration,sequence:{...firstEvent.sequence!,slot:undefined},from:call?call.from:n.from,to:call?call.to:n.to,soundRange:{from:n.from,to:n.to},exprRange:call?{from:call.from,to:call.to}:{from:n.from,to:n.to},traces:control?[control,{from:call?call.from:n.from,to:call?call.to:n.to}]:[{from:call?call.from:n.from,to:call?call.to:n.to}]};
          // Per-cell modifiers are honoured even when the sound has no sequence for them.
          const cellFields=sequenceFields.filter(key=>!fields.includes(key)&&lists.some(list=>list.leaves.some(leaf=>(leaf as unknown as Record<string,unknown>)[key]!==undefined)));
          const effectiveFields=[...fields,...cellFields];
          const fallback=(key:string):number=>{const setting=(n as unknown as Record<string,Setting|undefined>)[key];return setting?resolve(setting,args,n).start:key==='pan'?0:key==='chop'?1:key==='filter'?20000:key==='index'?1:3;};
          for(const key of effectiveFields){
            const rampOf=(e:NoteEvent)=>(key==='chop'?e.chopRamp:e[key] as Ramp|undefined);
            const base=fallback(key),values=events.map(e=>key==='chop'?(e.chop??base):(rampOf(e)?.start??base));
            if(!values.length||values.some(v=>!Number.isFinite(v)))continue;
            if(events.length===1&&rampOf(events[0])?.end!==undefined&&rampOf(events[0])?.end!==rampOf(events[0])?.start){
              if(key==='chop'){merged.chopRamp=rampOf(events[0])!;merged.chop=rampOf(events[0])!.start;}else (merged as unknown as Record<string,unknown>)[key]=rampOf(events[0]);
              continue;
            }
            // A swept cell contributes its own interpolated segment inside the step.
            const hasSweep=events.some(e=>{const ramp=rampOf(e);return !!ramp&&ramp.end!==ramp.start&&ramp.duration>0;});
            const points:{time:number;value:number;step?:boolean;exponential?:boolean}[]=[];
            events.forEach((event,index)=>{const ramp=rampOf(event),at=event.t-start;
              points.push({time:at,value:values[index],...(hasSweep?{step:true}:{})});
              if(hasSweep&&ramp&&ramp.end!==ramp.start&&ramp.duration>0)points.push({time:Math.min(duration,at+ramp.duration),value:ramp.end,step:false,...(ramp.exponential?{exponential:true}:{})});
            });
            const ramp=hasSweep?{start:points[0].value,end:points.at(-1)!.value,duration,points}:stepped(points,duration);
            if(key==='chop'){merged.chop=ramp.start;merged.chopRamp=ramp;}else (merged as unknown as Record<string,unknown>)[key]=ramp;
          }
          if(events[0].t>start||events.some((e,i)=>i&&e.t>events[i-1].t+events[i-1].dur+1e-9)){const points=[{time:0,value:0}];for(const e of events){points.push({time:e.t-start,value:e.volume.start},{time:e.t-start+e.dur,value:0});}merged.volume=stepped(points,duration);}
          if(n.gateExplicit)for(const key of ['freq','pan','volume','filter','delay','index','modulation','chop','reverb'] as const){if(!n[key]?.followGate)continue;const field=key==='chop'?'chopRamp':key==='reverb'?'reverbRamp':key,ramp=merged[field] as Ramp|undefined;if(ramp)(merged as unknown as Record<string,unknown>)[field]={...ramp,duration,...(ramp.points?{points:ramp.points.map(p=>({...p,time:ramp.duration?p.time*duration/ramp.duration:0}))}:{})};}
          if(n.pulseWidth?.followGate&&merged.pulseWidth)merged.pulseWidth=fitRampDuration(merged.pulseWidth,duration);
          if(n.paramMods)merged.paramMods=n.paramMods.map(m=>({target:m.target,link:resolveModLink(m.link,args,n,duration,m.target==='volume'?merged.volume:m.target==='pan'?(m.link.depth?merged.pan:{start:1,end:1,duration:0}):m.target==='filter'?merged.filter:m.target==='pulseWidth'?merged.pulseWidth:m.target==='pitch'?{start:1,end:1,duration:0}:m.target==='delay'?merged.delay:merged.reverbRamp??{start:merged.reverb,end:merged.reverb,duration:0},true)}));
          if(n.wet?.followGate&&merged.vocoderMix)merged.vocoderMix={...merged.vocoderMix,duration};
          merged.id=first;result.events.splice(first,events.length,merged);
        }
        if(phaseRamps.length){
          const slice=result.events.slice(first);
          if(slice.length===1&&slice[0].sequence?.mode==='continuous'&&slice[0].sequence?.slot===undefined)
            fail(n,`F phases articulated cells; ${name} is merged into one continuous voice (!sc).`);
          const occurrence=base+n.offset;
          const shift=phaseRamps.reduce((sum,p)=>sum+rampValueAt(p.ramp,elapsed+occurrence),0);
          if(shift){
            // A continuous index delays the periodic cell stream. Whole cells are the existing
            // future rotation; the fraction slides the cell grid, wrapping within its period.
            for(const event of slice){
              const local=event.t-occurrence,nominalEnd=event.t+event.dur;
              let wrapped=(((local+shift*n.duration)%duration)+duration)%duration;
              if(wrapped>duration-1e-9||wrapped<1e-9)wrapped=0;
              event.t=occurrence+wrapped;
              phaseNominalEnds.set(event,nominalEnd);
            }
          }
        }
        finish=Math.max(finish,base+n.offset+duration);continue;
      }
      const range = call || n;
      let freq = resolve(n.freq, args, n), volume = resolve(n.volume, args, n), pan = resolve(n.pan, args, n);
      if ([volume.start,volume.end,...(volume.points?.map(point=>point.value)||[])].some(value=>value<0||value>9)) fail(n, 'Volume endpoints must be between 0 and 9.');
      let distortSetting=n.distort&&resolve(n.distort,args,n);if(distortSetting&&[distortSetting.start,distortSetting.end,...(distortSetting.points?.map(point=>point.value)??[])].some(value=>value<0||value>9))fail(n,'Distortion x must be 0–9.');
      if ([pan.start, pan.end].some(v => v < -1 || v > 1)) fail(n, 'Pan must be between -1 and 1.');
      if (!n.sample && n.wave==='z' && !n.pm && (freq.start < 0.01 || freq.start > 2000 || freq.start !== freq.end || freq.points?.some(p=>p.value!==freq.start))) fail(n,'z impulse rates are fixed Hz between 0.01 and 2000.');
      else if (!n.sample && n.wave!=='z' && ((n.wave === 'n' && !n.chord) || n.wave === 'i' ? freq.start < 1 || freq.start > (n.wave==='i'?8:4) || freq.start !== freq.end || freq.points?.some(p=>p.value!==freq.start) || !Number.isInteger(freq.start) : !(n.wave==='s'&&freq.start===0&&freq.end===0&&!freq.points?.some(p=>p.value!==0)) && [freq.start, freq.end].some(v => v < 20 || v > 20000))) fail(n, n.wave==='i'?'Input channel must be an integer from 1 to 8.':(n.wave === 'n' && !n.chord) ? 'Noise variants: n1 white, n2 pink, n3 brown, n4 crackle.' : 'Frequency must be between 20 and 20000 Hz (s0 is a unity carrier for formula audio).');
      let reverb=resolve(n.reverb,args,n),chop=n.chop&&resolve(n.chop,args,n);if([reverb.start,reverb.end].some(v=>v<0||v>9)||chop&&[chop.start,chop.end].some(v=>v<0||v>9)||(n.roomSize!==undefined&&(n.roomSize<0.05||n.roomSize>60)))fail(n,'Reverb r and chopper h must be 0–9; roomsize is 0.05–60 seconds.');
      let delay=n.delay&&resolve(n.delay,args,n);if(delay&&[delay.start,delay.end,...(delay.points?.map(p=>p.value)??[])].some(v=>v<MIN_DELAY_SECONDS||v>MAX_DELAY_SECONDS))fail(n,'Delay d must be 0.001–9 seconds.');
      let filter=n.filter&&resolve(n.filter,args,n);
      if(filter&&[filter.start,filter.end,...(filter.points?.map(p=>p.value)??[])].some(v=>v<0||v>20000))fail(n,'Filter value must be 0–9 (perceptual) or 20–20000 (Hz).');
      let modulation = n.modulation && resolve(n.modulation, args, n);
      const subModulators = n.subModulators?.map(s=>({wave:s.wave,freq:resolve(s.freq,args,n),index:resolve(s.index,args,n)}));
      if(n.wave==='s'&&freq.start===0&&(modulation||n.fmModulators||n.subModulators||n.skew||n.pulseWidth))fail(n,'s0 is a unity carrier for formula audio; it takes no FM, skew, pulse width or generator mix.');
      if((n.wave==='n'||n.wave==='i')&&modulation)fail(n,'FM with a noise carrier is not implemented. Use s, t, a or q.');
      if(n.wave==='k'&&(modulation||n.fmModulators||n.skew||n.sample||n.lyrics))fail(n,'A struck body takes no FM, skew, sample or lyrics; use k<f0>,<modes>,<strike>.');
      let wet=(n.lyrics?.vocoder||(n.sample&&n.modulation))?resolve(n.wet??{value:9},args,n):undefined;if(wet&&[wet.start,wet.end].some(v=>v<0||v>9))fail(n,'Vocoder blend w must be 0–9.');
      if(compilingCloudBody&&n.pulseWidth)fail(n,'Pulse width in cloud grains is not supported yet; use a plain q voice.');
      let pulseWidth=n.pulseWidth&&resolve(n.pulseWidth,args,n);if(pulseWidth&&[pulseWidth.start,pulseWidth.end,...(pulseWidth.points?.map(p=>p.value)??[])].some(v=>v<0||v>1))fail(n,'Pulse width w must be 0–1.');
      let index=resolve(n.index,args,n);if([index.start,index.end].some(value=>value<0||value>20))fail(n,'FM index i must be between 0 and 20.');
      if (modulation && [modulation.start,modulation.end].some(v=>v<.1||v>12000)) fail(n,'FM modulator frequency must be 0.1–12000 Hz.');
      const add = (time: number, node?: NoteEvent['node']) => {
        const previousControl=activeControl;activeControl=makeControl(time,n.duration,node);if(previousControl.event===candidateControlId&&Math.abs(previousControl.time-activeControl.time)<1e-9)activeControl.random=previousControl.random;candidateControlId++;
        const wavesetResolved=n.waveset?resolveWaveset(n.waveset,n,args):undefined;
        const duration=wavesetResolved&&!n.gateExplicit?wavesetResolved.estimate:n.durationPeriods?n.durationPeriods/Math.max(1,n.freqRange?(n.freqRange[0]+n.freqRange[1])/2:freq.start):n.durationControl?onsetControl(n.durationControl,n,activeControl):n.durationChoices?n.durationChoices[Math.min(n.durationChoices.length-1,Math.floor(durationForCycle([0,n.durationChoices.length],result.seed,result.events.length,cycle)))]:n.durationRange?durationForCycle(n.durationRange,result.seed,result.events.length,cycle):n.duration;
        if(!(duration>=(compilingCloudBody?1e-5:.001)&&duration<=MAX_TIME_SECONDS))fail(n,'Duration must be 0.001–86400 seconds.');activeControl.duration=duration;
        if(dynamic(n.freq))freq=controlSettingRamp(n.freq,args,n,duration);if(dynamic(n.volume))volume=controlSettingRamp(n.volume,args,n,duration);if(dynamic(n.pan))pan=controlSettingRamp(n.pan,args,n,duration);
        if(dynamic(n.reverb))reverb=controlSettingRamp(n.reverb,args,n,duration);if(dynamic(n.delay))delay=controlSettingRamp(n.delay!,args,n,duration);if(dynamic(n.filter))filter=controlSettingRamp(n.filter!,args,n,duration);if(dynamic(n.chop))chop=controlSettingRamp(n.chop!,args,n,duration);
        if(dynamic(n.pulseWidth))pulseWidth=controlSettingRamp(n.pulseWidth!,args,n,duration);
        if(dynamic(n.index))index=controlSettingRamp(n.index,args,n,duration);if(dynamic(n.modulation))modulation=controlSettingRamp(n.modulation!,args,n,duration);if(dynamic(n.wet))wet=controlSettingRamp(n.wet!,args,n,duration);if(dynamic(n.distort))distortSetting=controlSettingRamp(n.distort!,args,n,duration);

      const pm = n.pm ? (()=>{
        const {jumpRamp,leakRamp,...rest}=n.pm as unknown as {jumpRamp?:Setting;leakRamp?:Setting}&Omit<import('./types').PulsePmSpec,'jumpRamp'|'leakRamp'>;
        const resolved:import('./types').PulsePmSpec={...rest};
        if(jumpRamp){
          const ramp=fitCondRamp(resolve(jumpRamp,args,n),jumpRamp,duration);
          if([ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[])].some(value=>value<-8000||value>8000))fail(n,'z jump j is Hz per pulse, −8000–8000.');
          resolved.jumpRamp=ramp;
        }
        if(leakRamp){
          const ramp=fitCondRamp(resolve(leakRamp,args,n),leakRamp,duration);
          if([ramp.start,ramp.end,...(ramp.points?.map(point=>point.value)??[])].some(value=>value<0||value>100000))fail(n,'z memory y is 0–100000 s.');
          resolved.leakRamp=ramp;
        }
        return resolved;
      })() : undefined;
        if (result.events.length >= MAX_EVENTS) fail(n, `Score exceeds the ${MAX_EVENTS}-event budget.`);
        const ratio = node && !map && (n.wave !== 'n' || n.chord) && n.wave!=='i' ? 2 ** (((node.y + 1) * 12) / 12) : 1;
        const randomRange=n.freqRange?.map(f=>Math.min(20000,f*ratio)) as [number,number]|undefined;
        const randomEndRange=n.freqEndRange?.map(f=>Math.min(20000,f*ratio)) as [number,number]|undefined;
        if(n.fmModulators&&countFmOperators(n.fmModulators)>16)fail(n,'An FM graph holds at most 16 oscillators.');
        if(n.fmModulators&&(n.wave==='n'||n.wave==='i'||n.wave==='k'))fail(n,'FM graphs are for tonal carriers.');
        const legacyFmGraph = n.skew && modulation ? (()=>{let last:FmOperator={wave:n.modulatorWave||'s',freq:modulation!,index:fitCondRamp(index,n.index,duration)};const root=last;for(let i=0;i<(subModulators?.length??0);i++){const sub=subModulators![i],setting=n.subModulators![i];const node:FmOperator={wave:sub.wave,freq:sub.freq,index:fitCondRamp(sub.index,setting.index,duration)};last.modulators=[node];last=node;}return [root];})() : undefined;
        const fmModulators=n.fmModulators?.map(op=>resolveFmOperator(op,args,n,duration))??legacyFmGraph;
        const skewValue=n.skew?resolve(n.skew,args,n):undefined;
        if(skewValue&&[skewValue.start,skewValue.end,...(skewValue.points?.map(point=>point.value)??[])].some(v=>v< -1||v>1))fail(n,'Frequency skew S is a multiplier around 0: keep values between -1 and 1.');
        if(skewValue&&(n.wave==='n'||n.wave==='i'||n.wave==='k'))fail(n,'Frequency skew applies to tonal oscillator graphs.');
        const e: NoteEvent = { ...range, id: result.events.length, soli: isSoli, ...(n.camMods?{camMods:n.camMods}:{}), ...(n.scoreMark?{scoreMark:true}:{}), t: time, dur: duration,...(n.sample?{sample:scrubArgs(n.sample,args,n)}:{}),...(n.chord?{chord:n.chord}:{}),...(n.modal?(()=>{const count=n.modal!.modes===undefined?naturalModeCount(n.modal!.material):Math.round(settingValue(n.modal!.modes,args));const strike=n.modal!.strike===undefined?DEFAULT_STRIKE:settingValue(n.modal!.strike,args);if(!(count>=1&&count<=16))fail(n,'A struck body keeps 1–16 modes.');if(!(strike>=0&&strike<=1))fail(n,'A struck body strike position is 0–1.');return {modal:modalSpec(n.modal!.material,count,strike)};})():{}),...(n.lyrics?{lyrics:n.lyrics}:{}),...(n.durationRange?{durationRange:n.durationRange}:{}),...(n.durationChoices?{durationChoices:n.durationChoices}:{}), ...(n.invert?{invert:true}:{}),...(n.wave==='i'?{inputChannel:freq.start}:{}),wave:n.waveOptions?timbreForCycle(n.waveOptions,result.seed,result.events.length,0):n.wave,...(n.waveOptions?{waveOptions:n.waveOptions}:{}),
          ...(randomRange?{freqRange:randomRange}:{}),...(randomEndRange?{freqEndRange:randomEndRange}:{}),...(n.freqRandomSweep?{freqRandomSweep:true,freqSweepFollowsGate:n.freqSweepFollowsGate}:{}),
          freq: { ...freq, start: Math.min(20000, freq.start * ratio), end: Math.min(20000, freq.end * ratio),...(freq.points?{points:freq.points.map(p=>({...p,value:Math.min(20000,p.value*ratio)}))}:{}) },
          volume:n.wave==='i'?{...volume,start:volume.start*(inputGains[freq.start]??1),end:volume.end*(inputGains[freq.start]??1),points:volume.points?.map(p=>({...p,value:p.value*(inputGains[freq.start]??1)}))}:volume, pan: node&&!map&&!n.panExplicit ? { start: node.x, end: node.x, duration: 0 } : pan,
          ...(n.combDecay!==undefined?{combDecay:n.combDecay}:{}),...(n.spectral?{spectral:n.spectral}:{}),...(pulseWidth?{pulseWidth}:{}),...(n.spatial?{spatial:resolveSpatial(n.spatial,args,n,duration)}:node&&result.room&&result.speakers&&!n.panExplicit?{spatial:{mode:'xyz' as const,values:[node.x,node.y,node.z].map(value=>({start:value,end:value,duration:0}))}}:{}),envelope: n.envelope,...(wet?{vocoderMix:n.wet?.followGate?{...wet,duration}:wet}:{}),delay, filter,...(n.filterType&&n.filterType!=='lowpass'?{filterType:n.filterType}:{}),...(n.filterQ?{filterQ:n.filterQ}:{}),...(n.vowels?{vowels:n.vowels}:{}), chop:chop?.start,...(chop?.duration?{chopRamp:chop}:{}), ...(distortSetting?{distort:distortSetting}:{}), ...(n.distortCurve!==undefined?{distortCurve:n.distortCurve}:{}), reverb:Math.max(reverb.start,reverb.end,...(reverb.points?.map(p=>p.value)??[])),...(reverb.duration?{reverbRamp:reverb}:{}),...(n.roomSize!==undefined?{roomSize:n.roomSize}:{}),...(n.freeverb?{freeverb:n.freeverb}:{}), modulation, modulatorWave:n.modulatorWave,...(subModulators?{subModulators}:{}),...(fmModulators?{fmModulators}:{}),...(n.durationPeriods?{durationPeriods:n.durationPeriods}:{}),...(n.rangePaths?(compilingCloudBody?{rangePaths:n.rangePaths}:fail(n,"A moving random range needs time to move in: write it inside a cloud, e.g. M40(s?[300:3000>100]'o20eG)'4.")):{}),...(n.cloud?{cloud:resolveCloud(n.cloud,args,n,duration)}:{}),...(n.resonator?{resonator:resolveResonator(n.resonator,n,args)}:{}),...(wavesetResolved?{waveset:{...wavesetResolved.spec,gateExplicit:!!n.gateExplicit}}:{}),...(n.paramMods?{paramMods:n.paramMods.map(m=>{const center=m.target==='volume'?volume:m.target==='pan'?(m.link.depth?pan:{start:1,end:1,duration:0}):m.target==='filter'?filter:m.target==='pulseWidth'?pulseWidth:m.target==='pitch'?{start:1,end:1,duration:0}:m.target==='delay'?delay:reverb;if(m.target==='delay'&&!delay)fail(n,'Delay modulation needs a delay time, e.g. d0.01:s0.2i0.005.');if(m.target==='reverb'&&!(reverb.start>0))fail(n,'Reverb modulation needs a reverb above 0, e.g. r3:s0.2i2.');return {target:m.target,link:resolveModLink(m.link,args,n,duration,center,true)};})}:{}),...(n.conv?{conv:n.conv}:{}), ...(pm?{pm}:{}), ...(n.phaseModulation?{phaseModulation:true}:{}),...(n.tableDomain?{tableDomain:n.tableDomain}:{}),...(n.tableModulator?{tableModulator:n.tableModulator}:{}),...(n.tableCarrier?{tableCarrier:n.tableCarrier}:{}), index, traces: control ? [control, range] : [range], node,...(n.panRandom?{panRandom:n.panRandom}:{}) };
        if(n.sampleVoice){
          const vowel=n.sampleVowel??(n.sampleVoice.initialWildcard
            ? sampleWildcardVowel(n.sampleVoice.instrument,n.sampleVoice.voice,n.sampleVoice.fixedLayer,result.seed,(n.from??0)+result.events.length,cycle)
            : n.sampleVoice.initialVowel);
          const mode=n.sampleMode??n.sampleVoice.initialMode;
          const bank=resolveSampleInstrumentBank(n.sampleVoice.instrument,n.sampleVoice.voice,n.sampleVoice.fixedLayer,vowel,volume.start,n.sampleVoice.preferredBank,mode,e.freq.start,result.seed,e.id,cycle);
          if(!bank)fail(n,`No ${[n.sampleVoice.voice??'available',vowel??'',n.sampleVoice.fixedLayer??'',mode??''].filter(Boolean).join(' ')} sample bank for ${n.sampleVoice.instrument}.`.replace(/\s+/g,' ').replace(' .','.'));
          const resolvedBank=bank!;
          e.sample=resolvedBank.slice?{repo:resolvedBank.repo,name:resolvedBank.name,slice:resolvedBank.slice}:{repo:resolvedBank.repo,name:resolvedBank.name};
          e.sampleExplicitFreq=!resolvedBank.unpitched;
          if(resolvedBank.unpitched&&resolvedBank.slice&&!n.gateExplicit)e.dur=Math.max(e.dur,resolvedBank.slice.duration);
        }
        if(n.sample&&n.samplePitch){
          const target=resolve(n.samplePitch,args,n);
          e.freq={...target,start:Math.max(20,Math.min(20000,target.start)),end:Math.max(20,Math.min(20000,target.end)),...(target.points?{points:target.points.map(p=>({...p,value:Math.max(20,Math.min(20000,p.value))}))}:{})};
          e.sampleExplicitFreq=true;
        }
        if(!n.sampleVoice&&n.sample){
          const timecode=sampleBankTimecode(n.sample.repo,n.sample.name,e.freq.start,result.seed,e.id,cycle);
          if(timecode){
            if(timecode.slice)e.sample={...e.sample!,slice:timecode.slice};
            if(timecode.unpitched)e.sampleExplicitFreq=false;
            if(timecode.unpitched&&timecode.slice&&!n.gateExplicit)e.dur=Math.max(e.dur,timecode.slice.duration);
          }
        }
        e.soundRange={from:n.from,to:n.to};e.exprRange=call?{from:call.from,to:call.to}:{from:n.from,to:n.to};
        if(node){
          const routeA=map??'pov',traj=node.trajectory,weightB=mapB?Math.max(0,Math.min(1,axisWeight??0)):0;
          const scalar=(value:number):Ramp=>({start:value,end:value,duration:0});
          // One map is applied with weight 1; the second half of @a>b refines it toward the other route.
          const applyRoute=(route:string,weight:number)=>{
            if(weight<=0)return;
            for(let axis=0;axis<3;axis++){
              const coordinate=[node.x,node.y,node.z][axis],unit=(coordinate+1)/2,target=route[axis];
              const rampFor=(fn:(coord:number,u:number)=>number):Ramp=>{
                if(!traj||traj.length<2)return scalar(fn(coordinate,unit));
                const pts=traj.map((pt,idx)=>{const c=[pt.x,pt.y,pt.z][axis];return {time:duration*idx/(traj.length-1),value:fn(c,(c+1)/2)};});
                return {start:pts[0].value,end:pts.at(-1)!.value,duration,points:pts};
              };
              const blend=(base:Ramp,targetRamp:Ramp)=>blendRamp(base,targetRamp,weight);
              if(target==='p'&&!n.panExplicit)e.pan=blend(e.pan,rampFor(c=>c));
              else if(target==='o'&&n.wave!=='n'&&n.wave!=='i'&&map){
                const base=e.freq;
                if(traj&&traj.length>=2)e.freq=blend(base,rampFor(c=>Math.min(12000,base.start*2**(c+1))));
                else e.freq=blend(base,{...base,start:Math.min(12000,base.start*2**(coordinate+1)),end:Math.min(12000,base.end*2**(coordinate+1)),...(base.points?{points:base.points.map(p=>({...p,value:Math.min(12000,p.value*2**(coordinate+1))}))}:{})});
              }
              else if(target==='t'&&n.wave!=='n'&&n.wave!=='i'){
                // Symmetric transposition: c = 1 is two octaves up, c = -1 two octaves down.
                const base=e.freq.start;
                if(traj&&traj.length>=2)e.freq=blend(e.freq,rampFor(c=>Math.max(20,Math.min(20000,base*2**(2*weight*c)))));
                else e.freq=mapRamp(e.freq,v=>Math.max(20,Math.min(20000,v*2**(2*weight*coordinate))));
                if(e.chord){const shift=Math.round(24*weight*coordinate),pcp=(x:number)=>((x+shift)%12+12)%12;e.chord={...e.chord,root:pcp(e.chord.root),bass:pcp(e.chord.bass),tones:e.chord.tones.map(pcp)};}
              }
              else if(target==='v'){
                const base=e.volume.start;
                if(traj&&traj.length>=2)e.volume=blend(e.volume,rampFor((_,u)=>base*u));
                else e.volume=mapRamp(e.volume,v=>v*(1+weight*(unit-1)));
              }
              else if(target==='g'&&n.wave!=='n'&&n.wave!=='i'){const base=e.generatorMix??0,targetG=Math.max(0,Math.min(9,unit*9));e.generatorMix=base+(targetG-base)*weight;}
              else if(target==='r'){const targetR=rampFor((_,u)=>u*9);
                if(weight>=1){e.reverb=targetR.points?Math.max(...targetR.points.map(p=>p.value)):targetR.start;e.reverbRamp=targetR.points?targetR:undefined;}
                else {const wanted=targetR.points?Math.max(...targetR.points.map(p=>p.value)):targetR.start;e.reverb=e.reverb+(wanted-e.reverb)*weight;}
              }
              else if(target==='f')e.filter=blend(e.filter??{start:9,end:9,duration:0},rampFor((_,u)=>u*9));
              else if(target==='h'){const hRamp=blend(e.chopRamp??{start:e.chop??0,end:e.chop??0,duration:0},rampFor((_,u)=>u*9));e.chop=hRamp.start;e.chopRamp=hRamp.points?hRamp:undefined;}
              else if(target==='d')e.delay=blend(e.delay??{start:MIN_DELAY_SECONDS,end:MIN_DELAY_SECONDS,duration:0},rampFor((_,u)=>.001*8000**u));
              else if(target==='i')e.index=blend(e.index,rampFor((_,u)=>u*20));
              else if(target==='m'&&e.cloud)e.cloud={...e.cloud,density:blend(e.cloud.density,rampFor((_,u)=>400**u))};
              else if(target==='w'&&e.cloud&&!e.cloud.grain.durationPeriods&&!e.cloud.grain.durationRange){
                const g=e.cloud.grain,size=blend({start:g.dur,end:g.dur,duration:0},rampFor((_,u)=>0.002*500**u));
                e.cloud={...e.cloud,grain:{...g,dur:Math.max(.001,Math.min(30,size.start))}};
              }
              else if(target==='j'&&e.resonator){
                const factor=2**(weight*coordinate),scale=(f:number)=>Math.max(20,Math.min(20000,f*factor));
                e.resonator={...e.resonator,modes:e.resonator.modes.map(m=>({...m,freq:scale(m.freq),...(m.freqRange?{freqRange:[scale(m.freqRange[0]),scale(m.freqRange[1])] as [number,number]}:{}),...(m.freqChoices?{freqChoices:m.freqChoices.map(scale)}:{})}))};
              }
            }
          };
          applyRoute(routeA,1-weightB);
          if(weightB>0)applyRoute(mapB!,weightB);
          const holdsFor=(route:string):string[]=>route.split('').map((target,axis,targets)=>{
            if(target!=='_'&&targets.lastIndexOf(target)!==axis)return 'overridden';
            if(target==='p'&&n.panExplicit)return 'manual';
            if((target==='o'||target==='t')&&(n.wave==='n'||n.wave==='i'))return 'noise/input';
            if(target==='o'&&e.cloud)return 'grain body';
            if(target==='o'&&e.waveset)return 'genome';
            if(target==='g'&&(n.wave==='n'||n.wave==='i'))return 'noise/input';
            if(target==='i'&&!modulation&&!route.includes('g'))return 'no FM';
            if((target==='m'||target==='w')&&!e.cloud)return 'no cloud';
            if(target==='w'&&e.cloud&&(e.cloud.grain.durationPeriods||e.cloud.grain.durationRange))return 'periods';
            if(target==='j'&&!e.resonator)return 'no body';
            return '';
          });
          e.axisMap=routeA;e.axisHolds=holdsFor(routeA);
          if(mapB){e.axisMapB=mapB;e.axisHoldsB=holdsFor(mapB);e.axisAt=[mapAt,mapWidth];}
        }
        if(node&&tuning&&!n.chord&&n.wave!=='n'&&n.wave!=='i'&&n.wave!=='k'){e.freq={...e.freq,start:quantizeHz(e.freq.start,tuning,root),end:quantizeHz(e.freq.end,tuning,root),...(e.freq.points?{points:e.freq.points.map(p=>({...p,value:quantizeHz(p.value,tuning!,root)}))}:{})};}
        if(node&&n.chord){const chord=e.chord??n.chord,allowed=[...new Set([...chord.tones,chord.bass])];const snap=(hz:number)=>{const midi=69+12*Math.log2(hz/440),notes=allowed.flatMap(t=>Array.from({length:10},(_,octave)=>12*(octave+1)+t));const note=notes.reduce((best,note)=>Math.abs(note-midi)<Math.abs(best-midi)?note:best);return 440*2**((note-69)/12);};e.freq={...e.freq,start:snap(e.freq.start),end:snap(e.freq.end),points:e.freq.points?.map(p=>({...p,value:snap(p.value)}))};}
        if(node?.capsule&&e.modulation){const start=e.freq.start/freq.start,end=e.freq.end/freq.end;e.modulation={...e.modulation,start:Math.min(12000,e.modulation.start*start),end:Math.min(12000,e.modulation.end*end),points:e.modulation.points?.map(p=>({...p,value:Math.min(12000,p.value*start)}))};}
        const hasControlPath=[n.freq,n.volume,n.pan,n.index,n.filter,n.delay,n.modulation,n.chop,n.reverb,n.wet,n.skew,n.pulseWidth].some(s=>s?.contour?.control||s?.func);
        const fit=(r:Ramp,s:Setting|undefined):Ramp=>{
          if(dynamic(s))return r;
          if(s?.func&&s.warp)return functionRamp(s,args,n,duration);
          return (n.gateExplicit||hasControlPath)&&s?.followGate?{...r,duration,...(r.points?{points:r.points.map(p=>({...p,time:r.duration?p.time*duration/r.duration:0}))}:{})}:r;
        };
        if(e.pulseWidth)e.pulseWidth=fit(e.pulseWidth,n.pulseWidth);
        e.freq=fit(e.freq,n.freq);e.volume=fit(e.volume,n.volume);e.pan=fit(e.pan,n.pan);e.index=fit(e.index,n.index);


        if(e.filter)e.filter=fit(e.filter,n.filter);if(e.delay)e.delay=fit(e.delay,n.delay);if(e.modulation)e.modulation=fit(e.modulation,n.modulation);if(dynamic(n.chop)){const r=fit(chop!,n.chop);e.chop=r.start;e.chopRamp=r.duration?r:undefined;}else if(e.chopRamp)e.chopRamp=fit(e.chopRamp,n.chop);if(dynamic(n.reverb)){const r=fit(reverb,n.reverb);e.reverb=Math.max(r.start,r.end,...(r.points?.map(p=>p.value)??[]));e.reverbRamp=r.duration?r:undefined;}else if(e.reverbRamp)e.reverbRamp=fit(e.reverbRamp,n.reverb);if(skewValue)e.skew=mapRamp(fit(skewValue,n.skew),value=>Math.max(.01,1+value));
        if(dynamic(n.wet)&&wet)e.vocoderMix=fit(wet,n.wet);if(dynamic(n.distort)&&distortSetting)e.distort=fit(distortSetting,n.distort);
        const checkControl=(s:Setting|undefined,r:Ramp|undefined,lo:number,hi:number,label:string)=>{if(dynamic(s)&&r&&[r.start,r.end,...(r.points?.map(p=>p.value)??[])].some(v=>!Number.isFinite(v)||v<lo||v>hi))fail(n,label+' control is outside '+lo+'–'+hi+'; use clip.');};
        checkControl(n.freq,e.freq,n.wave==='n'||n.wave==='i'?1:20,n.wave==='n'?4:n.wave==='i'?8:20000,'Frequency');
        checkControl(n.pulseWidth,e.pulseWidth,0,1,'Pulse width');
        checkControl(n.volume,e.volume,0,9,'Intensity');checkControl(n.pan,e.pan,-1,1,'Pan');checkControl(n.index,e.index,0,20,'FM index');
        checkControl(n.filter,e.filter,0,20000,'Filter');checkControl(n.delay,e.delay,MIN_DELAY_SECONDS,MAX_DELAY_SECONDS,'Delay');checkControl(n.modulation,e.modulation,.1,12000,'Modulator');
        checkControl(n.chop,e.chopRamp??chop,0,9,'Chopper');checkControl(n.reverb,e.reverbRamp??reverb,0,9,'Reverb');checkControl(n.wet,e.vocoderMix,0,9,'Blend');checkControl(n.distort,e.distort,0,9,'Distortion');
        if(randomRange||randomEndRange)e.freq=frequencyRampForCycle(e,result.seed,cycle);
        if(n.panRandom)e.pan=panForCycle(pan,n.panRandom,result.seed,e.id,cycle,duration);
        if (time + (n.durationRange?.[1]??duration) > MAX_TIME_SECONDS) fail(n, 'Cycle exceeds the 86400-second budget.');
        // A resonator rings past its exciter: the next section waits for the ring; repeats do not.
        if(n.wave==='n'&&!n.chord&&freq.start===4)e.noiseChaos=n.noiseChaos??1.5;
        if(n.chopPartner){if(chopPartnerDepth)fail(n,'A chopper partner is one sound, not another chopper.');e.chopRole='host';if(n.chopPartner.talea)e.chopTalea=n.chopPartner.talea;}
        eventControls.set(e.id,activeControl);result.events.push(e);if(n.chopPartner)spawnChopPartner(e,n.chopPartner,depth); finish = Math.max(finish, time + duration);if(e.resonator)ringEnd=Math.max(ringEnd,time+duration+Math.max(...e.resonator.modes.map(m=>m.ring)));
      };
      if(n.wave==='i'&&growthMode)fail(n,'Keep input channels beside growth voices, in a separate expression.');
      if (growthMode) {
        const instance=growthInstance++,firstGrowthEvent=result.events.length;
        const generator = createGenerator(growthMode, growthMode==='boids'?{ agents: count, ...boids!, cap: 512 }:{ mu, spread, cap: 512, seeds: 2 }, result.seed);
        const born:{node:NonNullable<NoteEvent['node']>;generation:number}[]=[];
        const isDynamicBoids=growthMode==='boids'&&(boids?.speed??0)>0;
        if(isDynamicBoids){
          const step=generator.step();for(const node of step.born)born.push({node,generation:0});
          for(let t=0;t<7;t++)generator.step();
        }else{
          for(let i=0;i<count;i++){const step=generator.step();for(const node of step.born)born.push({node,generation:i});}
        }
        for(const b of born)b.node={...b.node,...(b.node.trajectory?{trajectory:b.node.trajectory.map(p=>({...p}))}:{})};
        const ordered=traverseNodes(born.map(n=>n.node),walk);
        // The hand turns across the organism's own birth span, so N needs no extra number.
        const borns=ordered.map(o=>o.born??0),bornLo=Math.min(...borns),bornHi=Math.max(...borns),bornSpan=bornHi-bornLo;
        // Genealogy: depth in the parent chain, birth step, energy and lineage sector, all normalized.
        const byId=new Map(ordered.map(n=>[n.id,n]));
        const depthOf=(n:typeof ordered[number])=>{let d=0,cur=n;const seen=new Set<number>();while(cur.parent!==null&&byId.has(cur.parent)&&!seen.has(cur.id)){seen.add(cur.id);cur=byId.get(cur.parent)!;d++;}return d;};
        const maxDepth=Math.max(1,...ordered.map(depthOf)),maxKin=Math.max(1,...ordered.map(n=>n.capsule?.lineage??0));
        for(let i=0;i<ordered.length;i++){
          const node=ordered[i],generation=isDynamicBoids?0:walk==='born'?born.find(b=>b.node.id===node.id)!.generation:i;
          axisWeight=mapB?mapTransitionWeight(bornSpan>0?((node.born??0)-bornLo)/bornSpan:0,mapAt,mapWidth):undefined;
          nodeMorph={gen:depthOf(node)/maxDepth,born:bornSpan>0?((node.born??0)-bornLo)/bornSpan:0,energy:Math.max(0,Math.min(1,node.energy??1)),kin:(node.capsule?.lineage??0)/maxKin};
          add(base+n.offset+generation*Math.max(.06,n.duration*.8),node);
        }
        axisWeight=undefined;nodeMorph=undefined;
        const cells=result.events.slice(firstGrowthEvent);for(const event of cells)event.growthInstance=instance;
        if(heredity!==undefined)applyHeredity(cells,{weight:heredity,mu,seed:result.seed,map,mapB,slots:hereditySlots});
        if(growthMode==='apomixis'&&!apomicticScopeDepth)alignApomicticMotif(cells);
        if(n.conditionals?.length)applyConditionalSpecs(firstGrowthEvent,result.feedback.length,n.conditionals,args,false,n);
      } else {
        const firstSingle = result.events.length;
        add(base + n.offset);
        if (n.rhythmTransforms?.length && result.events.length > firstSingle) {
          let transformed = result.events.slice(firstSingle);
          let span = transformed[0].dur;
          for (const transform of n.rhythmTransforms) {
            if (transform.kind === 'talea' && transform.talea) {
              const { events: newEvents, totalSpan } = realizeTalea(transformed, transform.talea, span, base + n.offset, firstSingle, n, true);
              result.events.splice(firstSingle, transformed.length, ...newEvents);
              transformed = newEvents;
              span = totalSpan;
              finish = Math.max(finish, base + n.offset + totalSpan);
            } else if (transform.kind === 'euclid' && transform.euclid) {
              const { k, n: euclidN, rotation } = transform.euclid;
              const pattern = euclideanPattern(k, euclidN, rotation ?? 0);
              const stepTime = span / euclidN;
              const proto = transformed[0];
              const newEvents: NoteEvent[] = [];
              for (let step = 0; step < euclidN; step++) {
                if (pattern[step]) {
                  newEvents.push({ ...proto, id: firstSingle + newEvents.length, t: base + n.offset + step * stepTime, dur: stepTime });
                }
              }
              if (newEvents.length) {
                result.events.splice(firstSingle, transformed.length, ...newEvents);
                transformed = newEvents;
              }
            } else if (transform.kind === 'regular' && transform.regular && transform.regular.count > 0) {
              const count = transform.regular.count;
              const stepTime = span / count;
              const proto = transformed[0];
              const newEvents = Array.from({ length: count }, (_, step) => ({ ...proto, id: firstSingle + step, t: base + n.offset + step * stepTime, dur: stepTime }));
              result.events.splice(firstSingle, transformed.length, ...newEvents);
              transformed = newEvents;
            } else if (transform.kind === 'mask' && transform.mask && transform.mask.bits.length > 0) {
              const bits = transform.mask.bits;
              const stepTime = span / bits.length;
              const proto = transformed[0];
              const newEvents: NoteEvent[] = [];
              for (let step = 0; step < bits.length; step++) {
                if (bits[step]) newEvents.push({ ...proto, id: firstSingle + newEvents.length, t: base + n.offset + step * stepTime, dur: stepTime });
              }
              if (newEvents.length) {
                result.events.splice(firstSingle, transformed.length, ...newEvents);
                transformed = newEvents;
              }
            }
          }
        }
        if (n.conditionals?.length && result.events.length > firstSingle) {
          applyConditionalSpecs(firstSingle, result.feedback.length, n.conditionals, args, false, n);
        }
      }
    }
    closeSectionAgents(finish);
    return finish;
  };
  try {
    const reader = new Reader(midiExtract.source, trace); reader.cycle=cycle; const ast = reader.nodes();definitionNames=new Set(ast.filter((node):node is Ast&{kind:'definition'}=>node.kind==='definition').map(node=>node.name));definitionSources=new Map(ast.filter((node):node is Ast&{kind:'definition'}=>node.kind==='definition').map(node=>[node.name,midiExtract.source.slice(node.from,node.to)]));
    const worlds=ast.filter((n):n is Ast&{kind:'world'}=>n.kind==='world');if(worlds.length>1)fail(worlds[1],'Declare one x[] world per score.');if(worlds.length)result.world=worlds[0].world;
    const directors=ast.filter((n):n is Ast&{kind:'director'}=>n.kind==='director');if(directors.length>1)fail(directors[1],'Write one x&[] director per score.');
    // Before the director's first scene: an empty room at dawn. Its soundscape makes the score
    // playable (Play needs a sounding event), so the transport runs and the first request fires.
    if(directors.length&&!result.world){const stage=parseWorld("x[room0[8,4,6] env[sunrise'8]]",0).world;ast.push({kind:'world',world:stage,from:directors[0].from,to:directors[0].to});result.world=stage;}
  for(const node of ast)if(node.kind==='definition'&&node.points)functions.set(node.name,node.points);
  const rooms=ast.filter((n):n is Ast&{kind:'room'}=>n.kind==='room');if(rooms.length>1)fail(rooms[1],'Declare one room per score.');if(rooms.length)result.room=rooms[0].room;
  const presetNodes=ast.filter((n):n is Ast&{kind:'speakerPreset'}=>n.kind==='speakerPreset');
  const layoutNodes=ast.filter((n):n is Ast&{kind:'speakers'}=>n.kind==='speakers');
  if(layoutNodes.length+presetNodes.length>1)fail(layoutNodes[1]??presetNodes[0],'Declare one speaker layout per score.');if(presetNodes.length){const p=speakerPreset(presetNodes[0].key,result.room);result.speakers=p.speakers;result.speakerLayout={key:p.key,name:p.name,family:p.family,channelMask:p.channelMask};}
  if(layoutNodes.length){result.speakers=layoutNodes[0].speakers.map(s=>layoutNodes[0].compact&&result.room?{...s,x:s.x*result.room[0]/2,y:s.y*result.room[1]/2,z:s.z*result.room[2]/2}:{...s});}

    if(result.world?.showSpeakers&&!result.speakers)fail(worlds[0],'x[spk] needs a !spk speaker layout.');
    if (reader.p < source.length) throw new SyntaxIssue(reader.p, reader.p + 1, 'Unexpected closing parenthesis.');
    for(const n of ast)if(n.kind==='config'&&n.future){if(!ast.some(a=>a.kind==='definition'&&a.name===n.future!.name))fail(n,'Future target must be a named expression.');futures.push(n.future);}
    for(const n of ast)if(n.kind==='config'&&n.phase){if(!ast.some(a=>a.kind==='definition'&&a.name===n.phase!.name))fail(n,'F target must be a named expression.');phases.push(n.phase);}
    const scoreEnd=emit(ast, 0);
    // @name.signal: the entity must exist in x[].
    {const names=new Set((result.world?.props??[]).map(p=>p.name).filter(Boolean));
     for(const m of [...result.events.flatMap(e=>e.camMods??[]),...result.feedback.flatMap(c=>c.camMods??[])])
      if(isEntitySource(m.source)&&!names.has(m.source))fail({from:m.from??0,to:m.to??1},`@${m.source}.${m.signal}: no entity named ${m.source} in x[] (add name[${m.source}]).`);}
    // terrain[] and voxel[]: their phrases are compiled like any phrase and read in space.
    if(result.world){
      const definitions=[...defs.values()].map(d=>source.slice(d.from,d.to)).join('\n'),phrases=new Map<string,NoteEvent[]>();
      const phrase=(name:string,range:Range,what:string)=>{
        if(!defs.has(name))fail(range,`${what}: ${name} is not a named expression (define ${name}=(…) before x[]).`);
        if(!phrases.has(name)){const r=compile(definitions+'\n'+name,result.seed);if(r.diagnostics.length)fail(range,`${what}: ${r.diagnostics[0].message}`);phrases.set(name,r.events);}
        return phrases.get(name)!;};
      for(const prop of result.world.props){
        if(prop.terrain){const t=prop.terrain;t.layers=terrainLayers(phrase(t.expression,t,'terrain['+t.expression+']'),result.seed);if(!t.layers.length)fail(t,`terrain[${t.expression}]: its phrase has no s, t, a, q or n voices to read as relief.`);}
        if(prop.voxel){const v=prop.voxel,room=result.world.rooms.find(r=>r.id===prop.room)!;
          if(v.seq)v.seq.cells=seqCells(phrase(v.seq.name,v,'voxel seq['+v.seq.name+']'),v,v.seq.per,gridDims(v,room.size)[2]);
          if(v.terrain){const events=phrase(v.terrain.name,v,'voxel terrain['+v.terrain.name+']');v.terrain.spec={expression:v.terrain.name,base:0,height:1,island:0,material:v.material,layers:terrainLayers(events,result.seed),from:v.from,to:v.to};}}
      }
    }
    // scan[]: a plane sweeps each voxel grid and plays the cells it crosses, on the grid (DBAP).
    if(result.world)for(const [index,prop] of result.world.props.entries()){
      if(!prop.voxel?.scan)continue;
      const camEnd=result.world.camera?.shots.reduce((sum,shot)=>sum+shot.seconds,0)??0,horizon=Math.max(scoreEnd>.5?scoreEnd:prop.voxel.scan.seconds*4,camEnd);
      const text=scanScore(result.world,prop,horizon,result.seed);if(!text)continue;
      let nodes:Ast[];try{nodes=new Reader(text).nodes();}catch(error){fail(prop.voxel,'scan[]: '+(error instanceof Error?error.message:String(error)));}
      const range={from:prop.voxel.from,to:prop.voxel.to},firstBus=result.outputBuses.length;
      emit([{kind:'bus',nodes:nodes!,effects:[],...range}],0,[],undefined,1,false);result.outputBuses[firstBus].worldProp=index;
    }
    // foley[]: the impacts and rolls of move[] bodies, written in syNo and placed on the body (DBAP follows it).
    if(result.world)for(const [index,prop] of result.world.props.entries()){
      if(!prop.move||(!prop.foley&&!result.world.props.some(q=>q.kind==='voxel')))continue; // without foley a body still strikes note blocks
      if(prop.foley&&!FOLEY_MATERIALS.includes(prop.foley.material)&&!defs.has(prop.foley.material))fail(prop.foley,`foley[${prop.foley.material}]: use ${FOLEY_MATERIALS.join(', ')}, or the name of an expression defined before x[].`);
      if(performedWorld(result.world))continue; // performed (kick[cam]): WORLD plays the foley live
      const camEnd=result.world.camera?.shots.reduce((sum,shot)=>sum+shot.seconds,0)??0,horizon=Math.max(scoreEnd>.5?scoreEnd:60,camEnd);
      const where={from:prop.foley?.from??prop.move.from??0,to:prop.foley?.to??prop.move.to??1};
      const text=foleyScore(prop,result.world,horizon,prop.foley&&defs.has(prop.foley.material)?prop.foley.material:undefined);
      if(text===undefined)fail(where,`foley[${prop.foley?.material}]: use ${FOLEY_MATERIALS.join(', ')}, or the name of an expression defined before x[].`);
      if(!text)continue;
      let nodes:Ast[];try{nodes=new Reader(text).nodes();}catch(error){fail(where,'foley[]: '+(error instanceof Error?error.message:String(error)));}
      const range=where,firstBus=result.outputBuses.length;
      emit([{kind:'bus',nodes:nodes!,effects:[],...range}],0,[],undefined,1,false);
      result.outputBuses[firstBus].worldProp=index;
    }
    for(const cue of result.hydra??[]){
      const visit=(value:unknown):void=>{if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(visit);return;}const node=value as {k?:string;name?:string;from?:number;to?:number};
        if(node.k==='sig'&&node.name!.length>1&&!/^f[0-7]$/.test(node.name!)){const name=node.name!.replace(/\.[oa]$/,'');if(!defs.has(name))fail({from:node.from!,to:node.to!},`$${name} needs a named expression ${name}=(...) in the score.`);}
        for(const child of Object.values(node))visit(child);};
      visit(cue.program.statements);
    }if(result.events.some(e=>e.feedbackBus!==undefined&&e.spatial))fail(result.events.find(e=>e.feedbackBus!==undefined&&e.spatial)!,'Place spatial p on an outer bus around the feedback circuit, not on its internal excitation.');if(usedGrowthModes.size>1)result.generator='mixed';
    if(result.events.some(e=>e.soli)){
      result.events=result.events.filter(e=>e.soli);
    }
    // Reserve identities per hybrid branch so appending to an early regime never
    // renumbers protected voices in later regimes. Musical draws are still
    // checked by accretion; proposals that perturb them are rejected.
    for(const e of result.events)if(e.hybrid)e.id=1_000_000+e.hybrid.process*8192+e.hybrid.regime*512+e.hybrid.ordinal;
    result.events.sort((a,b) => a.t - b.t || a.id - b.id);
    for(const template of midiExtract.instruments){
      const events=result.events.filter(e=>e.voiceName===template.name);
      if(!events.length)continue;
      const origin=Math.min(...events.map(e=>e.t));
      result.events=result.events.filter(e=>e.voiceName!==template.name);
      result.midiChannels=[...new Set([...(result.midiChannels??[]),template.channel])];
      (result.midiInstruments??=[]).push({...template,events:events.map(e=>({...e,t:e.t-origin}))});
    }
    {const links=[...result.events.flatMap(e=>(e.paramMods??[]).map(m=>m.link)),...result.outputBuses.flatMap(bus=>bus.effects.flatMap(e=>e.mod?[e.mod]:[]))],channels=links.filter(l=>l.kind==='midi').map(l=>(l as {channel:number}).channel);if(channels.length)result.midiControls=[...new Set(channels)].sort((a,b)=>a-b);}
    if(livingOrder.length){
      // The cap is for worklet cost: a bare-number control ($name=[=n]) is one constant node, so it counts apart.
      const isNumber=(name:string)=>{const e=livingExprs.get(name)!;return e.kind==='number'||e.kind==='unary'&&e.op==='-'&&e.value.kind==='number';};
      const controlCount=livingOrder.filter(isNumber).length;
      if(livingOrder.length-controlCount>16)fail({from:0,to:source.length},'At most 16 living signal formulas per score (controls $name=[=number] count apart).');
      if(controlCount>32)fail({from:0,to:source.length},'At most 32 controls ($name=[=number]) per score.');
      const resolved:import('./types').LivingSignal[]=[];
      for(const name of livingOrder){
        const expr=livingExprs.get(name)!;
        try{
          const inputs:import('./types').SignalInput[]=[];
          const expression=signalFormula(expr,controlLibrary,ref=>{
            if(ref==='t'||ref==='u')return;
            if(ref===name)throw Error(`Living signal $${name} cannot read itself.`);
            if(livingNames.has(ref)){
              if(livingOrder.indexOf(ref)>=livingOrder.indexOf(name))throw Error(`Living signal $${name} must be defined after $${ref}.`);
              if(!inputs.some(i=>i.kind==='living'&&i.name===ref))inputs.push({kind:'living',name:ref});
              return;
            }
            const channel=/^i[1-8]$/.test(ref)?Number(ref.slice(1)):undefined;
            if(!channel&&(!definitionNames.has(ref)||controls.has(ref)||functions.has(ref)))throw Error(`No audio source $${ref}; use a named voice or $i1–$i8.`);
            if(!inputs.some(i=>i.kind==='voice'?i.name===ref:i.kind==='input'?`i${i.channel}`===ref:false))inputs.push(channel?{kind:'input',channel}:{kind:'voice',name:ref});
          },livingNames);
          if(inputs.length>8)fail(defs.get(name)!,'An audio formula reads at most 8 sources.');
          resolved.push({name,expression,inputs});
        }catch(error){fail(defs.get(name)!,error instanceof Error?error.message:String(error));}
      }
      result.livingSignals=resolved;
    }
    if(result.visualization==='systems'&&!plotRequest&&result.livingSignals?.length){
      const names=result.livingSignals.filter(s=>s.expression.kind!=='number').slice(0,4).map(s=>'$'+s.name);
      if(names.length)plotRequest={names,range:result.viewMessages.at(-1)??{from:0,to:0}};
    }
    if(plotRequest){
      const request=plotRequest,unit:Ramp={start:1,end:1,duration:0};
      const traces:import('./types').SignalPlotTrace[]=request.names.length?request.names.map(name=>({
        label:name,link:resolveModLink({kind:'formula',expression:parseControl(name.startsWith('$')||livingNames.has(name)?(name.startsWith('$')?name:'$'+name):name)},[],request.range,Math.max(1,scoreEnd),unit,true) as Extract<import('./types').ModLink,{kind:'formula'}>
      })):[...result.events.flatMap(e=>(e.paramMods??[]).map(m=>({label:(e.voiceName??e.wave)+' · '+m.target,link:m.link}))),...result.outputBuses.flatMap(b=>b.effects.flatMap(e=>e.mod?[{label:'bus · '+e.kind,link:e.mod}]:[]))].filter((trace):trace is import('./types').SignalPlotTrace=>trace.link.kind==='formula').slice(0,4).map(trace=>({...trace,link:{...trace.link,depth:unit}}));
      if(!traces.length)fail(request.range,'!vplot needs an audio-source formula, or named traces: !vplot[pressure $roll].');
      result.signalPlot={traces};if(!result.viewMessages.some(r=>r.from===request.range.from&&r.to===request.range.to))result.viewMessages.push(request.range);
    }
    if(result.period!==undefined){
      if(result.hydra?.some(c=>c.dur!==undefined))fail({from:0,to:source.length},'Timed Hydra scenes need a finite score clock; use finite repeats inside sections rather than a recurring root period.');
      if(ast.filter(n=>!['view','hydra','quilt','visual','world','director','config','control','definition','speakers','speakerPreset','room','title','agent'].includes(n.kind)).length!==1)fail({from:0,to:source.length},'A timed root loop must contain all musical actions.');
      if(result.feedback.length||result.outputBuses.length)fail({from:0,to:source.length},'Timed recurrence of feedback circuits is not supported yet.');
      if(result.events.some(e=>e.envelope!=='off'))fail({from:0,to:source.length},'Timed overlapping recurrence currently requires e0; shape the voice with v instead.');
      if(result.events.some(e=>e.t>=result.period!))fail({from:0,to:source.length},'Recurring note onsets must be before the loop period.');
      if(result.events.reduce((sum,e)=>sum+Math.ceil((e.durationRange?.[1]??e.dur)/result.period!),0)>48)fail({from:0,to:source.length},'Recurring overlap exceeds 48 voices.');
    }
    if (!result.events.length && !allowSilence && !result.world && !result.visual?.length && !result.hydra?.some(c=>c.dur!==undefined) && !result.midiInstruments?.length) throw new SyntaxIssue(0, Math.min(1, source.length), 'Write a sound, e.g. s220\'1.');
    if(result.hydra?.some(c=>hydraReads(c.program,'v'))&&!result.visual?.length)throw new SyntaxIssue(0,Math.min(1,source.length),'src(v) needs native v[] material in the same score.');
    for(let i=0;i<(result.hydra?.length??0);i++){const cue=result.hydra![i],next=result.hydra![i+1];if(cue.transition&&next&&next.t<cue.t+cue.transition-1e-9)throw new SyntaxIssue(next.from,next.to,'Finish the scene crossfade before entering another Hydra cue.');}
    // Resolve against the final excitations, including apomictic alignment, inheritance and call suffixes.
    const growthHosts=new Set(result.events);
    for(const view of growthViews)for(const host of view.hosts){
      if(!growthHosts.has(host))continue;
      const morph={...(eventControls.get(host.id)?.morph??{}),x:host.node!.x,y:host.node!.y,z:host.node!.z};
      const fields=(()=>{try{return growthVisuals(view.events,view.duration,host,(control,duration,origin)=>{
        try{const ramp=visualControlRamp(control,duration,origin,view.library,morph);controlPointBudget-=ramp.points?.length??1;if(controlPointBudget<0)fail(control,'Control automation exceeds the 262144-point compilation budget.');return ramp;}
        catch(error){return fail(control,error instanceof Error?error.message:String(error));}
      },()=>growthViewId--);}catch(error){if(error instanceof VisualError)return fail(error,error.message);throw error;}})();
      controlPointBudget-=fields[0]?.compositions?.[0].amount.points?.length??0;
      if(controlPointBudget<0)fail(view.range,'Control automation exceeds the 262144-point compilation budget.');
      (result.visual??=[]).push(...fields);
    }
    if(result.world&&!result.world.dome&&(result.world.environment||result.world.props.some(p=>p.texture)))fail(worlds[0],'Generated texture/environment resources currently need an authored dome[] camera.');
    if(result.world?.dome){try{validateDomeWorld(result.world,!!result.visual?.length,!!result.hydra?.length);}catch(error){fail(worlds[0],error instanceof Error?error.message:String(error));}}
    const visualBounds=(result.visual??[]).flatMap(e=>[{t:e.t,d:1},{t:e.t+e.dur,d:-1}]).sort((a,b)=>a.t-b.t||a.d-b.d);let visualCount=0;for(const b of visualBounds){visualCount+=b.d;if(visualCount>16)throw new SyntaxIssue(0,Math.min(1,source.length),'At most 16 simultaneous visual fields.');}
    const boundaries=result.events.flatMap(e=>[{t:e.t,delta:1},{t:e.t+(e.durationRange?.[1]??e.dur),delta:-1}]).sort((a,b)=>a.t-b.t||a.delta-b.delta);
    let polyphony=0;for(const boundary of boundaries){polyphony+=boundary.delta;if(polyphony>128)throw new SyntaxIssue(0,Math.min(1,source.length),'Score exceeds 128 simultaneous voices.');}
    if(result.events.some(e=>e.durationRange)||futures.length||phases.length)result.randomTimeSource=source;
    result.duration = Math.max(scoreEnd,result.world?domeWorldDuration(result.world):0,...result.events.map(e => phaseNominalEnds.get(e) ?? (e.t + e.dur)),...result.feedback.map(c=>c.t+c.dur),...result.outputBuses.map(b=>b.t+b.dur));if(result.midiInstruments?.length)result.duration=Math.max(result.duration,1);
    if(directors.length){
      if(!result.events.length)result.duration=Math.max(result.duration,8);
      const d=directors[0];pushMutation({from:0,to:source.length,algorithm:'&',agent:true,target:'world',directive:d.prompt,locus:{from:d.from,to:d.to},interval:2});
    }
    // credits[] run after the film: after the music and the camera, plus their pause; the score lasts through them.
    if(result.world?.credits){const camEnd=result.world.camera?.shots.reduce((sum,shot)=>sum+shot.seconds,0)??0,credits=result.world.credits;credits.start=Math.max(result.duration,camEnd)+credits.pause;result.duration=credits.start+credits.duration;}
    result.sections?.sort((a,b)=>a.t-b.t||a.from-b.from);result.tempos?.sort((a,b)=>a.t-b.t||a.from-b.from);
    const tableEvent=result.events.find(event=>event.tableDomain&&!event.tableModulator);
    if(tableEvent)result.diagnostics.push({from:tableEvent.from,to:tableEvent.to,message:`TABLE domain [T …] is parsed but cannot run yet: ${tableEvent.tableError??'this expression needs a later step.'}`});
    return result;
  } catch (e) {
    if (!(e instanceof SyntaxIssue)) throw e;
    return { ...result, world:undefined, visual:undefined, events: [],feedback:[],outputBuses:[],period:undefined, duration: 0, diagnostics: [{ from: e.from, to: e.to, message: e.message }] };
  }
}
/** Tooling: source positions of `( … )N` groups that now expand as siblings. */
export function sequenceExpandGroups(source: string, seed = 3181): { open: number; close: number }[] {
  const trace: CompileTrace = {};
  compile(source, seed, 0, 0, false, trace);
  return trace.expandGroups ?? [];
}
/** Tooling: source positions of the `'` durations that now mean a sequence total. */
export function sequenceDurationMarks(source: string, seed = 3181): number[] {
  const trace: CompileTrace = {};
  compile(source, seed, 0, 0, false, trace);
  return trace.sequenceDurations ?? [];
}
export async function sha256(text: string): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function eventData(score: CompiledScore) {
  const busData=(index:number):unknown=>{const {id,from,to,parent,...bus}=score.outputBuses[index];return {...bus,...(parent!==undefined?{parent:busData(parent)}:{})};};
  return score.events.map(({id,hybrid,voiceName,from,to,traces,node,gateLevel,soundRange,exprRange,growthInstance,axisMap,axisMapB,axisHolds,axisHoldsB,axisAt,lSegment,lSegmentArgs,symbol,generation,symbolIndex,lSystemIndex,originId,feedbackBus,outputBus,soli,scoreMark,scoreGroup,...musical})=>{
    let feedback;
    if(feedbackBus!==undefined){const {id,from,to,outputBus,...c}=score.feedback[feedbackBus];feedback={...c,...(outputBus!==undefined?{outputBus:busData(outputBus)}:{})};}
    return {...musical,...(score.room?{room:score.room}:{}),...(score.speakerLayout?{speakerLayout:score.speakerLayout}:{}),...(score.speakers?{speakers:score.speakers}:{}),...(score.period!==undefined?{period:score.period}:{}),...(feedback?{feedback}:{}),...(outputBus!==undefined?{outputBus:busData(outputBus)}:{})};
  });
}
