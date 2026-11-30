import {parseChordExpression,resolveChordExpression,hasRandomChord} from './chord-expressions';
import {parseChord,chordFromFrequencies,voiceChord,albertiNotes,type Chord,type ChordVoicing} from './chords';
import {normalizeScoreSeparators} from './score-separators';
import {alignApomicticMotif} from './apomixis';
import {speakerPreset} from './speaker-presets';
import {validateSpeakers,type Speaker,type SpatialPan} from './spatial';
import {randomBracket,type RandomSpec} from './random-brackets';
import {lyricDuration,stripScoreComments} from './lyrics';
import {parseTuning,degreeHz,quantizeHz,type Tuning} from './tuning';
import {sequenceLeaves,hasChords,hasSamples,stepped,compactGrowth,traverseNodes,euclideanPattern,type Sequence,type Cell,type SequenceMode} from './sequences';
import {turtleGeometry} from './lsystem-turtle';
import {durationForCycle,frequencyForCycle,panForCycle,frequencyRampForCycle,timbreForCycle} from './timbre';
import {echoTail,reverbSeconds,MIN_DELAY_SECONDS,MAX_DELAY_SECONDS} from '../audio/effects';
import {intensityContour,parameterContour,fitRampDuration,rampPeak,MAX_TIME_SECONDS} from './curves';
import {deriveLSystem,type RewriteRule} from './lsystem';
import type { VisualMode } from './visualization';
import {hydraRanges,parseHydra,HydraError,type HydraProgram} from './hydra';
import { createGenerator } from '../vendor/fold-generators.js';
import type { CompiledScore, Diagnostic, BusEffect, FeedbackCircuit, NoteEvent, Ramp, Range, Wave } from './types';

export interface LocalModifiers {
  delay?: number;
  reverb?: number;
  filter?: number;
  volume?: number;
  pan?: number;
  chop?: number;
}

export function extractLocalCellModifiers(raw: string): { base: string; modifiers: LocalModifiers; modsList: { mod: string; val: number; offset: number }[] } {
  let s = raw;
  const modifiers: LocalModifiers = {};
  const modsList: { mod: string; val: number; offset: number }[] = [];
  while (true) {
    const m = s.match(/([vrfphd])(-?(?:\d+(?:\.\d*)?|\.\d+))$/);
    if (!m) break;
    const mod = m[1];
    const valStr = m[2];
    const prefix = s.slice(0, m.index);
    if (!prefix) break;
    if (mod === 'd' && valStr === '7' && /^[a-gA-G][#b]?$/.test(prefix)) {
      break;
    }
    if (!valStr.includes('.') && /^[a-gA-G][#b]?$/.test(prefix)) {
      let isChord = false;
      try { parseChord(s); isChord = true; } catch {}
      if (isChord) break;
    }
    const val = Number(valStr);
    if (mod === 'd') modifiers.delay = val;
    else if (mod === 'r') modifiers.reverb = val;
    else if (mod === 'f') modifiers.filter = val;
    else if (mod === 'v') modifiers.volume = val;
    else if (mod === 'p') modifiers.pan = val;
    else if (mod === 'h') modifiers.chop = val;
    modsList.unshift({ mod, val, offset: m.index! });
    s = prefix;
  }
  return { base: s, modifiers, modsList };
}

export interface RhythmTransform {
  kind: 'up' | 'down' | 'palindrome' | 'reverse' | 'euclid' | 'chordArtic' | 'regular' | 'mask';
  euclid?: { k: number; n: number; rotation?: number };
  chordArtic?: { style: 'pad' | 'block' | 'up' | 'down' | 'alberti' | 'strum'; delay?: number };
  regular?: { count: number };
  mask?: { bits: number[] };
}
type Argument=number|{parameter:number};
type Value=Argument|{choices:number[]};
interface Setting {func?:string;followGate?:boolean;random?:([number,number]|undefined)[]; value: Value; end?: Value; duration?: number; exponential?:boolean; contour?:{values:Value[];times:(number|undefined)[];control?:boolean;reverse?:boolean;ranges?:([number,number]|undefined)[];logarithmic?:boolean;bounds?:[number,number]};sequence?:Sequence }
interface SpatialSetting {mode:'xyz'|'outputs';values:Setting[];route?:number[]}
type Ast = Range & { soli?: boolean } & (
  | {kind:'shift';nodes:Ast[];offset:number}
  | {kind:'rest';nodes:Ast[];chance:number}
  | {kind:'speakerPreset';key:string}
  | {kind:'room';room:import('./spatial').Room}
  | {kind:'speakers';speakers:Speaker[];compact?:boolean}
  | {kind:'section';wait:number;name?:string}
  | {kind:'title';text:string}
  | { kind: 'sound'; sample?:import('./sequences').SampleSpec; chord?:Chord; spatial?:SpatialSetting; lyrics?:NoteEvent['lyrics'];wet?:Setting;durationValue?:Argument;durationChoices?:number[]; wave: Wave;waveOptions?:Wave[];freqRange?:[number,number];freqEndRange?:[number,number];freqRandomSweep?:boolean;freqSweepFollowsGate?:boolean;durationRange?:[number,number];durationEnd?:number;durationPath?:number[];gateExplicit?:boolean; freq: Setting; modulation?: Setting; modulatorWave?: Exclude<Wave,'n'|'i'>; subModulators?:{wave:Exclude<Wave,'n'|'i'>;freq:Setting;index:Setting}[]; conv?:import('./sequences').SampleSpec; index: Setting; volume: Setting; pan: Setting;panRandom?:import('./types').PanRandom; panExplicit:boolean; duration: number; envelope: string; reverb: Setting;roomSize?:number;delay?:Setting; filter?: Setting; filterType?:'lowpass'|'highpass'|'bandpass'; filterQ?:number; vowels?:string[]; chop?: Setting; offset: number; rhythmTransforms?: RhythmTransform[] }
  | { kind:'lsystem'; iterations:number; axiom?:string; angle?:number;taper?:number; headerTo:number; rules:(RewriteRule&Range)[]; bindings:({symbol:string;name:string;args:number[]}&Range)[] }
  | {kind:'config';bpm?:number;mode?:SequenceMode;tuning?:Tuning;root?:Argument;map?:string;walk?:string;input?:{channel:number;gain:number};future?:{name:string;every:number;count:number;shift:number};monitor?:boolean}
  | { kind: 'view'; mode: VisualMode }
  | { kind: 'hydra'; program: HydraProgram }
  | { kind: 'loop'; nodes: Ast[]; count: number; repeatRandom?:RandomSpec; scoped?:boolean;period?:number;mutation?:import('./mutation').MutationRegion }
  | {kind:'bus';nodes:Ast[];effects:(BusEffect&{setting?:Setting;spatialSetting?:SpatialSetting})[];volume?:Setting;duration?:number}
  | {kind:'feedback';nodes:Ast[];delay:Setting;delayRight?:Setting;gain:Setting;gainRight?:Setting;filter:Setting;volume:Setting;cross:number;crossSetting?:Setting;band?:[Setting,Setting];rq?:[Setting,Setting];drive?:Setting;filterExplicit?:boolean;duration?:number}
  | { kind: 'definition'; name: string; nodes: Ast[]; parameters: number; collection?:Sequence; points?:{t:number;v:number}[] }
  | { kind: 'call'; name: string; args: number[];offset?:number }
  | { kind: 'control'; operator: string; value?: number; boids?: {sep:number;ali:number;coh:number;perception:number;vmax:number;sepR?:number;aliR?:number;cohR?:number;fov?:number;vmin?:number;force?:number;drag?:number;target?:number;obstacle?:number;wander?:number} }
);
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
  'bd','sd','hh','oh','cp','cb','cl','rm','rim','lt','mt','ht','cr','cy','rd','sh','tam','wb','ag','cg','bg','cu','pe'
]);
class Reader {
  p = 0; parameter = 0;tempo=120;tempoExplicit=false;
  aliases = new Map<string, string>();
  sampleDefs = new Map<string, string[]>();
  constructor(private text: string) {}
  error(message: string): never { throw new SyntaxIssue(this.p, Math.min(this.text.length, this.p + 1), message); }
  peek() { return this.text[this.p] || ''; }
  spaces() {
    while (this.p < this.text.length) {
      if (/\s/.test(this.peek())) this.p++;
      else if (this.peek() === '#') { while (this.p < this.text.length && this.peek() !== '\n') this.p++; }
      else break;
    }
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
    const m = this.text.slice(this.p).match(/^-?(?:\d+(?:\.\d*)?|\.\d+)/);
    if (!m) { if (required) this.error('Expected a number.'); return undefined; }
    this.p += m[0].length;
    const n = Number(m[0]); if (!Number.isFinite(n)) this.error('Number must be finite.');
    return n;
  }
  parameterValue():{parameter:number} {
    this.p++;const reference=this.number(false);
    if(reference!==undefined){if(!Number.isInteger(reference)||reference<1||reference>this.parameter)this.error('Parameter references *1, *2 ... must refer to an already opened argument.');return {parameter:reference-1};}
    return {parameter:this.parameter++};
  }
  randomSpec(defaults:[number,number],legal:[number,number]=defaults):RandomSpec {
    this.p++;if(this.peek()!=='[')return {range:defaults};this.p++;const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the random bracket with ].');const body=this.text.slice(this.p,end);this.p=end+1;
    try{return randomBracket(body,defaults,legal);}catch(error){this.error(error instanceof Error?error.message:String(error));}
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
      if(!/[-.\d@]/.test(this.peek()))return undefined;
      const pos=this.number(false);if(pos===undefined)return undefined;
      if(pos<0||pos>1)this.error('A scrub position is 0..1 (fraction of the file).');
      const step:import('./sequences').ScrubStep={pos};
      if(this.peek()==="'"){this.p++;step.hold=this.time();if(!(step.hold>0))this.error('A scrub hold time must be positive.');}
      if(this.peek()===':'){this.p++;const sp=this.number();if(sp===undefined||sp===0||sp< -16||sp>16)this.error('A scrub speed is -16..16 (negative reverses playback), not 0.');step.speed=sp;}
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
  time(tempo=this.tempo){
    const unit=this.peek();if(unit==='b'||unit==='n')this.p++;
    let value=this.number()!;if(this.peek()==='/'){this.p++;const denominator=this.number()!;if(!(denominator>0))this.error('Time denominator must be positive.');value/=denominator;}
    if(unit==='b')value*=60/tempo;else if(unit==='n'){if(!(value>0))this.error('Note value must be positive.');value=4/value*60/tempo;}
    if(!(value>=0&&value<=MAX_TIME_SECONDS))this.error('Time must fit within 86400 seconds.');return value;
  }
  sequence(depth=0,pitchMode=false,legacy=false,chordMode=false,strictPitch=false,closeChar=']',frequencyMode=false):Sequence{
    if(depth>16)this.error('Sequence nesting is limited to 16 levels.');this.p++;
    const chordMarker=this.text.slice(this.p).match(/^\s*c(?=[\s,\]])/);if(chordMarker&&!chordMode){chordMode=true;this.p+=chordMarker[0].length;}
    const remainder=this.text.slice(this.p),first=remainder.match(/^\s*n/);
    if(first&&!chordMode){let nesting=1,end=this.p;for(;end<this.text.length;end++){if(this.text[end]==='[')nesting++;if(this.text[end]===']'&&!--nesting)break;}
      const body=this.text.slice(this.p,end),markers=body.match(/n(?=[\d-])/g)??[];
      legacy=!strictPitch&&(markers.length>1||/^\s*n0(?:\s|\]|$)/.test(body));pitchMode=!legacy;
      if(pitchMode){this.p+=first[0].length;}
    }
    let activeRepo:string|undefined;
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
      const cellFrom=this.p;
      if(this.peek()==='['){
        const subSeq=this.sequence(depth+1,pitchMode,legacy,chordMode,strictPitch,']',frequencyMode);
        cell={children:subSeq.cells,...(subSeq.layers?.length&&subSeq.layers.length>1?{layers:subSeq.layers}:{})};
      }
      else if(this.peek()==='('){
        const subSeq=this.sequence(depth+1,pitchMode,legacy,chordMode,strictPitch,')',frequencyMode);
        const count=this.number(false)??1;
        const repeated:Cell[]=[];
        for(let r=0;r<count;r++)repeated.push(...subSeq.cells);
        cell={children:repeated};
      }
      else if(this.peek()==='"'||this.peek()==="'"){
        const q=this.peek();this.p++;const end=this.text.indexOf(q,this.p);if(end<0)this.error('Close the string quote with '+q+'.');
        const str=this.text.slice(this.p,end);this.p=end+1;
        const name=str.split('/').pop()?.replace(/\.[^.]+$/,'')||'sample';
        cell={sample:{url:str,name}};
      }
      else if(chordMode&&this.peek()!=='~'){
        const tokenMatch=this.text.slice(this.p).match(/^[^\s,\]\[()]+/);
        if(!tokenMatch)this.error('Expected a chord or rest in [c ...].');
        const rawToken = tokenMatch[0];
        const { base, modifiers } = extractLocalCellModifiers(rawToken);
        try{cell=base.includes('?')||/\+(?=[a-z_?])/.test(base)?{chordExpression:parseChordExpression(base),...modifiers}:{chord:parseChord(base),...modifiers};}
        catch(error){if(/^[a-z_][A-Za-z_]+$/.test(base))cell={chordRef:base,...modifiers};else this.error(error instanceof Error?error.message:String(error));}
        this.p+=rawToken.length;
      }
      else if(this.peek()==='*'){const p=this.parameterValue() as {parameter:number};cell={parameter:p.parameter,degree:pitchMode};}
      else if(this.peek()==='~'){this.p++;cell={rest:true};}
      else if(this.peek()==='?'){if(this.text[this.p+1]==='['){const spec=this.randomSpec([-20000,20000],[-20000,20000]);cell={random:true,...('choices'in spec?{randomChoices:spec.choices}:{randomBounds:spec.range,randomOpen:spec.open}),degree:pitchMode};}else{this.p++;cell={random:true,degree:pitchMode};}}
      else if(pitchMode){
        const m=this.text.slice(this.p).match(/^([+]+|[-]+)?(\d+)/);
        if(!m)this.error('Pitch positions are positive integers; prefix + / - for octave registers.');
        this.p+=m[0].length;const position=Number(m[2]);
        if(position<1)this.error('Pitch positions start at 1.');
        const signs=m[1]??'';
        cell={value:position-1,degree:true,octave:signs.length*(signs[0]==='-'?-1:1)};
      }
      else {
        const tokenMatch=this.text.slice(this.p).match(/^[^\s,\]\[()]+/);
        if(!tokenMatch)this.error('Expected a note, chord, sample or rest.');
        const token=tokenMatch[0];
        if(/^https?:\/\//.test(token)){
          this.p+=token.length;const name=token.split('/').pop()?.replace(/\.[^.]+$/,'')||'sample';
          cell={sample:{url:token,name}};
        }
        else if(token.startsWith('@')){
          this.p+=token.length;const target=this.aliases.get(token)||this.aliases.get(token.slice(1));
          if(!target)this.error('Unknown alias '+token+'; define it with '+token+' = repo/path.');
          activeRepo=target;
          continue;
        }
        else if(/^github:[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(token)){
          this.p+=token.length;activeRepo=token.slice(7);   // Strudel-style github:owner/repo shorthand
          continue;
        }
        else if(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(token)){
          let chordParsed:import('./chords').Chord|undefined;
          try{chordParsed=parseChord(token);}catch{}
          if(chordParsed){
            this.p+=token.length;cell={chord:chordParsed};
          }else{
            this.p+=token.length;activeRepo=token;
            continue;
          }
        }
        else {
          const { base, modifiers } = extractLocalCellModifiers(token);
          if(this.sampleDefs.has(base.split(':')[0])||this.aliases.has(base.split(':')[0])){
            this.p+=token.length;const [sName,sIdx]=base.split(':');
            const target=this.aliases.get(sName);const urls=this.sampleDefs.get(sName);
            const idx=sIdx!==undefined?Number(sIdx):undefined;
            if(urls&&urls.length>0){
              const url=urls[idx!==undefined?idx%urls.length:0];
              if(/^https?:\/\//.test(url))cell={sample:{url,name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
              else if(url.includes('/'))cell={sample:{repo:url,name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
              else cell={sample:{name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
            }else if(target&&target.includes('/')){
              cell={sample:{repo:target,name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
            }else{
              cell={sample:{name:sName,...(idx!==undefined?{index:idx}:{})},...modifiers};
            }
          }
          else if(STANDARD_DRUMS.has(base.split(':')[0])){
            this.p+=token.length;const [sName,sIdx]=base.split(':');
            cell={sample:{repo:activeRepo,name:sName,...(sIdx!==undefined?{index:Number(sIdx)}:{})},...modifiers};
          }
          else if(base.includes(':')&&/^[A-Za-z0-9_-]+:\d+$/.test(base)){
            this.p+=token.length;const [sName,sIdx]=base.split(':');
            cell={sample:{repo:activeRepo,name:sName,index:Number(sIdx)},...modifiers};
          }
          else {
            const sweepMatch=base.match(/^([+-]?(?:n)?\d+(?:\.\d+)?|[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)([><])([+-]?(?:n)?\d+(?:\.\d+)?|[a-gA-G][#b]?(?:-?\d+(?:\.\d+)?)?)$/);
            if(sweepMatch){
              const parseVal=(str:string)=>{
                const noteHzVal = noteToHz(str);
                if (noteHzVal !== null && !/^[+-]?(?:n)?\d+$/.test(str)) {
                  return { val: noteHzVal, deg: false, oct: 0 };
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
              this.p+=token.length;
              cell={value:pStart.val,degree:pStart.deg,octave:pStart.oct,end:p2.val,endDegree:p2.deg,endOctave:p2.oct,...modifiers};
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
                this.p += token.length;
                if(!deg&&frequencyMode&&Number.isInteger(numVal)&&numVal>=1&&numVal<=12){
                  cell={value:numVal-1,degree:true,...modifiers};
                }else{
                  cell={value:numVal,degree:deg,...modifiers};
                }
              } else {
                let chordParsed:import('./chords').Chord|undefined;
                try{chordParsed=parseChord(base);}catch{}
                if(chordParsed){
                  this.p+=token.length;cell={chord:chordParsed,...modifiers};
                }else{
                  this.p+=token.length;cell={sample:{repo:activeRepo,name:base},...modifiers};
                }
              }
            }
          }
        }
      }
      if(cell.sample&&this.peek()==='[')cell.sample={...cell.sample,scrub:this.scrubList()};
      cell.gap=gap;cell.from=cellFrom;cell.to=this.p;
      cells.push(cell);if(cells.length>128)this.error('At most 128 cells per sequence layer.');if(this.peek()!==closeChar&&!/[\s,]/.test(this.peek()))this.error('Separate sequence values with spaces.');
    }
    if(this.peek()!==closeChar)this.error(`Close the sequence with ${closeChar}.`);this.p++;
    const validLayers=layers.filter(l=>l.length>0);
    if(!validLayers.length)this.error('A sequence cannot be empty.');
    return {cells:validLayers[0],...(validLayers.length>1?{layers:validLayers}:{})};
  }
  value(fallback: number,onRandom?:(part:number)=>Value,bounds:[number,number]=[0,9]): Setting {
    if(this.peek()==='['){const sequence=this.sequence(0,false,false,false,false,']',bounds[1]===20000);if((hasChords(sequence)||hasSamples(sequence))&&bounds[1]!==20000&&bounds[1]!==3)this.error('Chord and sample lists belong to a tonal sound frequency or noise resonator.');return {value:fallback,sequence};}
    const random:([number,number]|undefined)[]=[];let part=0;const read = (): Value => {
      const index=part++;if(onRandom&&this.peek()==='?')return onRandom(index);if(this.peek()==='?'){const spec=this.randomSpec(bounds);if('choices'in spec)return {choices:spec.choices};random[index]=spec.range;return fallback;}
      if (this.peek() === '*') return this.parameterValue();
      return this.number(false) ?? fallback;
    };
    const values=[read()],times:(number|undefined)[]=[undefined],directions:string[]=[];
    while('><^'.includes(this.peek())&&this.peek()){
      if(values.length>=16)this.error('Control contours support at most 16 values.');
      directions.push(this.peek());this.p++;values.push(read());
      let time:number|undefined;if(this.peek()==="'"&&this.text[this.p+1]!=='?'){this.p++;time=this.time();if(!(time>0&&time<=MAX_TIME_SECONDS))this.error('Sweep time must be positive and at most 86400 seconds.');}times.push(time);
    }
    const result:Setting={value:values[0]};
    if(values.length===2){const direction=directions[0];result.end=values[1];result.duration=times[1]??2;result.followGate=times[1]===undefined;if(direction==='^')result.exponential=true;if(direction==='<'){[result.value,result.end]=[result.end,result.value];random.reverse();}}
    else if(values.length>2){
      if(new Set(directions).size>1)this.error('Use one direction throughout a control path: >, < or ^.');
      const reverse=directions[0]==='<',exponential=directions[0]==='^';let duration:number;
      try{duration=parameterContour(values.map(()=>1),times,reverse,exponential).duration;}catch(error){this.error(error instanceof Error?error.message:String(error));}
      result.end=values.at(-1);result.duration=duration!;result.followGate=times.every(t=>t===undefined);result.contour={values,times,control:true,reverse,bounds};if(exponential)result.exponential=true;
    }
    this.functionApply(result);
    if(random.some(Boolean))result.random=random;return result;
  }
  functionApply(result:Setting){
    if(this.peek()==='['&&/[a-z_]/.test(this.text[this.p+1]??'')){const close=this.text.indexOf(']',this.p);if(close>this.p){const name=this.text.slice(this.p+1,close).trim();if(/^[a-z_][A-Za-z_0-9]*$/.test(name)){this.p=close+1;result.func=name;result.followGate=true;}}}
  }
  nodes(end = '', depth = 0): Ast[] {
    if (depth > 16) this.error('Maximum nesting depth is 16.');
    const tempoBefore=this.tempo,tempoExplicitBefore=this.tempoExplicit;const nodes: Ast[] = [];
    this.spaces();
    while (this.p < this.text.length && (!end || this.peek() !== end)) {
      let soli = false;
      while (this.peek() === '§') {
        soli = true;
        this.p++;
        while (/[ \t]/.test(this.peek())) this.p++;
      }
      const beforeLen = nodes.length;
      const from = this.p; let ch = this.peek();
      const groupDelay=this.text.slice(this.p).match(/^(\d+(?:\.\d*)?|\.\d+)(?=\()/);
      if(groupDelay){this.p+=groupDelay[0].length;ch='(';}
      const prefix=this.text.slice(this.p).match(/^([GASHRK])(\d{3})?(?:@([pofvrhdig_]{3})(?:\/(born|dfs|bfs|nnb))?)?(&)?[ \t]*\(/);
      const bareAgent=this.text.slice(this.p).match(/^([GASHRKL])(\d{3})?(?:@([pofvrhdig_]{3})(?:\/(born|dfs|bfs|nnb))?)?&[ \t]*(?![ \t]*\()/);
      const agentL=ch==='L'&&/^L&[ \t]*\(/.test(this.text.slice(this.p));
      const legacyArgs=prefix&&!prefix[2]&&!prefix[5]&&/^\s*\d+(?:\.\d+)?\s*,/.test(this.text.slice(this.p+prefix[0].length));
      if(/^spk(?=[0-9A-Z])/.test(this.text.slice(this.p))){if(depth)this.error('Speaker presets belong at score level.');this.p+=3;const key=this.text.slice(this.p).match(/^(?:\d+(?:\.\d+){0,2}|[A-Z]{3})/)?.[0];if(!key)this.error('Choose a speaker layout.');this.p+=key.length;try{speakerPreset(key);}catch(e){this.error(String(e));}nodes.push({kind:'speakerPreset',key,from,to:this.p});}
      else if(bareAgent&&!prefix&&!agentL){
        this.p+=bareAgent[0].length;const bodyFrom=this.p,children=this.nodes(end,depth+1),bodyTo=this.p;
        if(!children.length)this.error('Growth needs a sound expression or a parenthesized body.');
        const parameters=bareAgent[2]?compactGrowth(bareAgent[2]):undefined;
        nodes.push({kind:'loop',nodes:[...(bareAgent[3]?[{kind:'config' as const,map:bareAgent[3],walk:bareAgent[4],from,to:bodyFrom}]:[]),...children],count:1,scoped:true,from,to:this.p,mutation:{from:bodyFrom,to:bodyTo,algorithm:ch as import('./mutation').MutationAlgorithm,agent:true,...(parameters?{parameters}:{})}});
      }else if((prefix&&!legacyArgs)||agentL){
        const algorithm=ch as import('./mutation').MutationAlgorithm,agent=agentL||!!prefix?.[5];
        this.p+=agentL?this.text.slice(this.p).match(/^L&[ \t]*\(/)![0].length:prefix![0].length;
        const bodyFrom=this.p,children=this.nodes(')',depth+1);if(this.peek()!==')')this.error('Missing closing growth scope.');const bodyTo=this.p++;
        const parameters=prefix?.[2]?compactGrowth(prefix[2]):undefined;
        const controls:Ast[]=!agent?[{kind:'control',operator:ch,from,to:from+1},...(parameters?['N','U','D'].map((operator,i)=>({kind:'control' as const,operator,value:[parameters.count,parameters.mutation,parameters.spread][i],from,to:from+4})):[])]:[];
        if(prefix?.[3])controls.push({kind:'config',map:prefix[3],walk:prefix[4],from,to:bodyFrom-1});
        nodes.push({kind:'loop',nodes:[...controls,...children],count:1,scoped:true,from,to:this.p,...(agent?{mutation:{from:bodyFrom,to:bodyTo,algorithm,agent:true,...(parameters?{parameters}:{})}}:{})});
      }else if(ch===';'){
        this.p++;
        // Only an adjacent value belongs to the separator; a following line can start with an onset.
        const wait=/^(?:[bn])?-?(?:\d|\.\d)/.test(this.text.slice(this.p))?this.time():0;
        let name:string|undefined;
        if(!wait&&!/^(?:[bn])?-?(?:\d|\.\d)/.test(this.text.slice(from+1))){
          if(this.peek()==='<'){this.p++;const end=this.text.indexOf('>',this.p);if(end<0)this.error('Close the section name with >.');name=this.text.slice(this.p,end).trim();this.p=end+1;if(!name||name.length>80)this.error('Section names need 1–80 characters.');}
          else {name=this.text.slice(this.p).match(/^[A-Za-z_][A-Za-z_0-9-]*/)?.[0];if(name)this.p+=name.length;}
        }
        nodes.push({kind:'section',wait,...(name?{name}:{}),from,to:this.p});
      }else if(ch==='!'){
        this.p++;const command=this.text.slice(this.p).match(/^[a-z]+/)?.[0];if(!command)this.error('Expected a message after !.');this.p+=command!.length;
        if(command==='room'||command==='r'){if(depth)this.error('Room dimensions belong at score level.');if(this.peek()!=='[')this.error('Use !room[width height depth] in metres.');this.p++;const room:number[]=[];while(this.peek()&&this.peek()!==']'){while(/[\s,]/.test(this.peek())&&this.peek())this.p++;if(this.peek()===']')break;room.push(this.number()!);if(room.length>3)this.error('Room needs width, height and depth.');}if(this.peek()!==']')this.error('Close the room with ].');this.p++;if(room.length!==3||room.some(v=>v<.1||v>1000))this.error('Room dimensions must be three values from 0.1 to 1000 metres.');nodes.push({kind:'room',room:room as import('./spatial').Room,from,to:this.p});}
        else if((command==='spk'||command==='speakers')&&this.peek()!=='['){if(depth)this.error('Speaker presets belong at score level.');const key=this.text.slice(this.p).match(/^(?:\d+(?:\.\d+){0,2}|[A-Z]{3})/)?.[0];if(!key)this.error('Use !spk8, !spkOCT or !spk[...].');this.p+=key.length;try{speakerPreset(key);}catch(e){this.error(String(e));}nodes.push({kind:'speakerPreset',key,from,to:this.p});}
        else if(command==='spk'||command==='speakers'){if(depth)this.error('Speaker layouts belong at score level.');if(this.peek()!=='[')this.error('Use !spk[[1 x y z] [2 x y z] ...].');this.p++;const speakers:Speaker[]=[];let compact=false;const skip=()=>{while(/[\s,]/.test(this.peek())&&this.peek())this.p++;};skip();if(this.peek()!=='['){compact=true;while(this.peek()&&this.peek()!==']'){const token=this.text.slice(this.p).match(/^\d{3}(?=[\s,\]])/);if(!token)this.error('Compact speakers use XYZ triplets, e.g. !spk[132 323 432].');this.p+=3;const [x,y,z]=[...token[0]].map(d=>Number(d)/4.5-1);speakers.push({id:speakers.length+1,x,y,z});if(speakers.length>32)this.error('At most 32 speakers.');skip();}}while(this.peek()==='['){this.p++;skip();const id=this.number()!;skip();const x=this.number()!;skip();const y=this.number()!;skip();const z=this.number()!;skip();if(this.peek()!==']')this.error('Each speaker is [id x y z].');this.p++;speakers.push({id,x,y,z});if(speakers.length>32)this.error('At most 32 speakers.');skip();}if(this.peek()!==']')this.error('Close !spk with ].');this.p++;try{validateSpeakers(speakers);}catch(e){this.error(String(e));}nodes.push({kind:'speakers',speakers,compact,from,to:this.p});}
        else if(command==='t'||command==='title'){if(depth)this.error('Piece titles belong at score level.');if(this.peek()!=='[')this.error('Use !t[Piece title].');this.p++;const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the piece title with ].');const text=this.text.slice(this.p,end).trim();if(!text||text.length>200)this.error('A piece title needs 1–200 characters.');this.p=end+1;nodes.push({kind:'title',text,from,to:this.p});}
        else if(['sc','sa','sx'].includes(command!))nodes.push({kind:'config',mode:command==='sc'?'continuous':command==='sa'?'articulated':'spatial',from,to:this.p});
        else if(command==='i'){if(depth)this.error('Input gain declarations belong at score level.');const channel=this.number(false)??1;if(!Number.isInteger(channel)||channel<1||channel>8)this.error('Input channels are 1–8.');if(this.peek()!=='=')this.error('Use !i1=(0.9) for input trim.');this.p++;const paren=this.peek()==='(';if(paren)this.p++;const gain=this.number()!;if(paren){if(this.peek()!==')')this.error('Close input trim with ).');this.p++;}if(gain<0||gain>1)this.error('Input trim is 0–1.');nodes.push({kind:'config',input:{channel,gain},from,to:this.p});}
        else if(command==='b'){const bpm=this.number()!;if(!(bpm>=1&&bpm<=999))this.error('Tempo !b must be 1–999 BPM.');this.tempo=bpm;this.tempoExplicit=true;nodes.push({kind:'config',bpm,from,to:this.p});}
        else if(command==='f'){if(depth)this.error('Schedule future at score level.');const every=this.time();if(!(every>0))this.error('Future interval must be positive.');if(this.peek()!==':')this.error('Use !f6:48 name 1 (interval:count, target, shift).');this.p++;const count=this.number()!;if(!Number.isInteger(count)||count<1||count>128)this.error('Future count must be 1–128.');while(/[ \t]/.test(this.peek()))this.p++;const name=this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];if(!name)this.error('Future needs a named expression.');this.p+=name!.length;while(/[ \t]/.test(this.peek()))this.p++;const shift=this.number()!;if(!Number.isInteger(shift))this.error('Future shift is an integer.');nodes.push({kind:'config',future:{name:name!,every,count,shift},from,to:this.p});}
        else if(command==='mon'){if(depth)this.error('Monitor colour !mon belongs at score level.');nodes.push({kind:'config',monitor:true,from,to:this.p});}
        else if(['vc','vp','vf','vl','vs','vt','vh','st','stocky'].includes(command!)){if(depth>0)this.error('Visual messages belong at score level.');nodes.push({kind:'view',mode:command==='vh'?'hydra':command==='vc'?'cube':command==='vp'?'parameters':command==='vf'?'phyllotaxis':command==='vl'?'lsystem':command==='vs'?'spatial':'stocky',from,to:this.p});}
        else this.error('Unknown message. Use !sc, !sa, !sx, !b, !f, !mon or !vc/!vp/!vl/!vh.');
      } else if(ch==='u'&&/[\[A-Z0-9]/.test(this.text[this.p+1]??'')){
        this.p++;const start=this.p;if(this.peek()==='['){const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the tuning list with ].');this.p=end+1;if(this.peek()===':'){this.p++;this.number();if(this.peek()!=='/')this.error('A period is a ratio n/d.');this.p++;this.number();}}
        else {const token=this.text.slice(this.p).match(/^(?:[A-Z]{3}|\d+)/)?.[0];if(!token)this.error('Use u12, uJMA or u[...].');this.p+=token!.length;}
        let tuning:Tuning;try{tuning=parseTuning(this.text.slice(start,this.p));}catch(e){this.error(e instanceof Error?e.message:String(e));}nodes.push({kind:'config',tuning:tuning!,from,to:this.p});
      } else if(ch==='@'){
        this.p++;
        const aliasMatch = this.text.slice(this.p).match(/^([a-zA-Z0-9_-]+)[ \t]*=[ \t]*([^\s;)\n]+)/);
        if (aliasMatch && !/^[pofvrhdig_]{3}$/.test(this.text.slice(this.p, this.p+3))) {
          this.p += aliasMatch[0].length;
          const target = aliasMatch[2].replace(/^["']|["']$/g, '');
          this.aliases.set('@' + aliasMatch[1], target);
          this.aliases.set(aliasMatch[1], target);
          this.spaces();
          continue;
        }
        const map=this.text.slice(this.p,this.p+3);if(!/^[pofvrhdig_]{3}$/.test(map))this.error('XYZ map uses three targets: p/o/f/v/r/h/d/i/g/_.');this.p+=3;let walk:string|undefined;if(this.peek()==='/'){this.p++;walk=this.text.slice(this.p).match(/^[a-z]+/)?.[0];if(!walk||!['dfs','bfs','nnb','born'].includes(walk))this.error('Use dfs, bfs, nnb or born traversal.');this.p+=walk.length;}nodes.push({kind:'config',map,walk,from,to:this.p});
      } else if(ch==='o'&&/[\d.*a-gA-G]/.test(this.text[this.p+1]??'')&&!this.text.slice(this.p).startsWith('off')){
        this.p++;
        let root: Argument | undefined;
        if(this.peek()==='*'){root=this.parameterValue();}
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
        const effects:(BusEffect&{setting?:Setting;spatialSetting?:SpatialSetting})[]=[];let hasReturn=false,requiresReturn=false;
        const circuit:Ast&{kind:'feedback'}={kind:'feedback',nodes:children,delay:{value:.012},gain:{value:.85},filter:{value:6.6},volume:{value:2},cross:.35,from,to:this.p};
        const add=(kind:BusEffect['kind'],setting:Setting,roomSize?:number)=>{if(setting.sequence)this.error('Bus processors take scalar values or ramps.');effects.push({kind,value:typeof setting.value==='number'?setting.value:NaN,setting,roomSize});};
        while(this.p<this.text.length&&!/\s|#|[)}]/.test(this.peek())){
          const op=this.peek();this.p++;
          if(op==='r'){
            let setting:Setting;let roomSize:number|undefined;
            if(this.peek()==='['){
              this.p++;setting=this.value(1);
              if(this.peek()===','||/\s/.test(this.peek())){if(this.peek()===',')this.p++;while(/\s/.test(this.peek()))this.p++;roomSize=this.number()??undefined;}
              if(this.peek()===']')this.p++;
            }else{
              setting=this.value(1);
              if(this.peek()===','){this.p++;roomSize=this.number()??undefined;}
            }
            if(roomSize!==undefined&&(roomSize<0.05||roomSize>60))this.error('Reverb roomsize must be 0.05–60 seconds.');
            add('reverb',setting,roomSize);
          }
          else if(op==='h')add('chop',this.value(1));
          else if(op==='p'){if(/^\[\s*(?:(?:xyz|x|o)(?:[\s,])|o\d|\d{3}(?:[><]|\]))/.test(this.text.slice(this.p)))effects.push({kind:'pan',value:0,spatialSetting:this.spatialValue()});else add('pan',this.value(0,undefined,[-1,1]));}
          else if(op==='d'){circuit.delay=this.value(.3,undefined,[MIN_DELAY_SECONDS,MAX_DELAY_SECONDS]);add('delay',circuit.delay);if(this.peek()===','){requiresReturn=true;this.p++;circuit.delayRight=this.value(.029,undefined,[MIN_DELAY_SECONDS,MAX_DELAY_SECONDS]);}}
          else if(op==='g'){hasReturn=true;circuit.gain=this.value(.85,undefined,[0,1.5]);if(this.peek()===','){this.p++;circuit.gainRight=this.value(.68,undefined,[0,1.5]);}}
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
              if(ftype==='bandpass'&&this.peek()===','){this.p++;const q=this.number()!;if(!(q>0&&q<=36))this.error('Bandpass Q must be between 0 and 36.');filterQ=q;}
              if(setting.sequence)setting.followGate=true;  // a sequenced bus cutoff steps across the bus gate
              circuit.filter=setting;circuit.filterExplicit=true;
              effects.push({kind:'filter',value:typeof setting.value==='number'?setting.value:NaN,setting,...(ftype!=='lowpass'?{filterType:ftype}:{}),...(filterQ?{filterQ}:{})});
            }
          }
          else if(op==='v'){const v=this.intensity();circuit.volume=v.setting;if(v.gate!==undefined)circuit.duration=v.gate;add('volume',v.setting);}
          else if(op==='x'){requiresReturn=true;circuit.crossSetting=this.value(.35,undefined,[0,1]);}else if(op==="'")circuit.duration=this.time();else this.error(`Unknown bus/circuit control '${op}'. Use v/p/f/h/d/r; g explicitly enables feedback.`);
        }
        circuit.to=this.p;
        if(requiresReturn&&!hasReturn)this.error('Feedback controls b/q/k/x and paired delays require an explicit return g.');
        if(hasReturn&&effects.some(e=>e.kind==='filter'&&(e.vowels||e.setting?.sequence||e.filterType)))this.error('A feedback filter takes a scalar 0–9; sequence, Hz and vowel filters apply to plain {…} buses.');
        if(hasReturn)for(let i=effects.length-1;i>=0;i--)if(['delay','filter','volume'].includes(effects[i].kind))effects.splice(i,1);
        if(effects.length>8)this.error('At most eight effects per output bus.');
        if(hasReturn&&!effects.length)nodes.push(circuit);
        else nodes.push({kind:'bus',nodes:hasReturn?[circuit]:children,effects,duration:!hasReturn?circuit.duration:undefined,from,to:this.p});
      } else if(ch==='L'){
        nodes.push(this.lsystem());
      } else if(ch==='h'&&this.text[this.p+1]==='['){
        if(depth)this.error('h[] Hydra material belongs at score level; place it after a ; section to cue it in time.');
        const range=hydraRanges(this.text.slice(this.p))[0];if(!range||range.from!==0||this.text[this.p+range.to-1]!==']')this.error('Close the Hydra material with ].');
        let program:HydraProgram;try{program=parseHydra(range.text,this.p+2);}catch(error){if(error instanceof HydraError)throw new SyntaxIssue(error.from,error.to,error.message);throw error;}
        this.p+=range.to;nodes.push({kind:'hydra',program:program!,from,to:this.p});
      } else if (ch === '(') {
        const groupBodyFrom=++this.p; const children = this.nodes(')', depth + 1);
        if (this.peek() !== ')') this.error('Missing closing parenthesis.');
        const bodyTo=this.p;this.p++; const repeatRandom=this.peek()==='?'?this.randomSpec([1,9],[1,128]):undefined;
        const repeatValues=repeatRandom&&('choices'in repeatRandom?repeatRandom.choices:repeatRandom.range);if(repeatValues?.some(v=>!Number.isInteger(v)))this.error('Random repeat counts must be integers from 1 to 128.');
        const count = repeatRandom?undefined:this.number(false);
        if (count !== undefined && (!Number.isInteger(count) || count < 1 || count > 128)) this.error('Repeat count must be an integer from 1 to 128.');
        let period:number|undefined;
        if(this.peek()==="'"){this.p++;period=this.time();if(depth!==0||count!==undefined||repeatRandom)this.error('A recurring period belongs on one uncounted root loop.');if(!(period!>=.025&&period!<=86400))this.error('Loop period must be 0.025–86400 seconds.');}
        let mutation:import('./mutation').MutationRegion|undefined;const agent=this.peek()==='&';if(agent)this.p++;if(agent||/[GASHRKL]/.test(this.peek())&&this.peek()){const algorithm=this.peek();if(!'GASHRKL'.includes(algorithm)||!algorithm)this.error('Mutation suffix uses G/A/S/H/R/K/L, optionally preceded by & for AI.');this.p++;mutation={from:groupBodyFrom,to:bodyTo,algorithm:algorithm as import('./mutation').MutationAlgorithm,agent};}
        const group:Ast={kind:'loop',from,to:this.p,nodes:children,count:count??0,repeatRandom,period,mutation};
        const effects:(BusEffect&{setting?:Setting;spatialSetting?:SpatialSetting})[]=[];let lifetime:number|undefined;
        while(this.peek()&&'vrhd'.includes(this.peek())){
          const op=this.peek();this.p++;let setting:Setting;let roomSize:number|undefined;
          if(op==='v'){const volume=this.intensity();setting=volume.setting;if(volume.gate!==undefined)lifetime=volume.gate;}
          else if(op==='r'){
            if(this.peek()==='['){
              this.p++;setting=this.value(1);
              if(this.peek()===','||/\s/.test(this.peek())){if(this.peek()===',')this.p++;while(/\s/.test(this.peek()))this.p++;roomSize=this.number()??undefined;}
              if(this.peek()===']')this.p++;
            }else{
              setting=this.value(1);
              if(this.peek()===','){this.p++;roomSize=this.number()??undefined;}
            }
            if(roomSize!==undefined&&(roomSize<0.05||roomSize>60))this.error('Reverb roomsize must be 0.05–60 seconds.');
          }
          else setting=this.value(op==='d'?.3:1,undefined,op==='d'?[MIN_DELAY_SECONDS,MAX_DELAY_SECONDS]:[0,9]);
          if(setting.sequence)this.error('Group processors take scalar values or ramps; put parameter lists inside the group.');
          effects.push({kind:op==='v'?'volume':op==='r'?'reverb':op==='h'?'chop':'delay',value:typeof setting.value==='number'?setting.value:NaN,setting,roomSize});
          if(effects.length>8)this.error('At most eight processors after a group.');
        }
        if(this.peek()&&/[a-z:]/.test(this.peek()))this.error('After a group use v/r/h/d. Sound atoms and FM colon are not group processors.');
        nodes.push(effects.length?{kind:'bus',nodes:[group],effects,duration:lifetime,from,to:this.p}:group);
      } else if (/[A-Z]/.test(ch)) {
        if (!'GASHRKBNUD'.includes(ch)) this.error(`Operator ${ch} is not implemented in this prototype. Open the language guide for supported syntax.`);
        this.p++;
        if(ch==='B'){
          // Compact 1–4 digits: B<quantity><separation><alignment><cohesion>. Missing digits take defaults
          // (B1 = 10 agents with default steering; bare B = all defaults, global count).
          const packed=this.text.slice(this.p).match(/^\d{1,4}(?![\d.])/)?.[0];
          if(packed){this.p+=packed.length;const d=packed.split('').map(Number);
            const boids={sep:d[1]!==undefined?d[1]/9:.5,ali:d[2]!==undefined?d[2]/9:.5,coh:d[3]!==undefined?d[3]/9:.5,perception:.5,vmax:.5};
            nodes.push({kind:'control',operator:'B',from,to:this.p,boids},{kind:'control',operator:'N',value:Math.max(10,d[0]*10),from,to:this.p});
            this.spaces();continue;}
          if(this.peek()==='('){this.p++;
            // B(count, sep, ali, coh [, perception [, maxSpeed]] [, <tag><0-9> ...]) — full Reynolds set as named tags.
            const pos:number[]=[];const named:Record<string,number>={};const tagRe=/^(sw|aw|cw|sr|ar|cr|pr|fv|vx|vn|fx|dg|tw|ow|ww)(\d(?:\.\d+)?)/;
            for(;;){while(this.peek()===' '||this.peek()==='\t')this.p++;const m=this.text.slice(this.p).match(tagRe);
              if(m){named[m[1]]=Number(m[2]);this.p+=m[0].length;}else{const num=this.number(false);if(num===undefined)break;pos.push(num);}
              while(this.peek()===' '||this.peek()==='\t')this.p++;if(this.peek()===',')this.p++;else break;}
            if(this.peek()!==')')this.error('Close boids arguments with ).');this.p++;
            if(!pos.length)this.error('Boids long form needs a count: B(32, …). Steering/kinematics are 2-letter tags, e.g. B(48, sw5, aw4, cw5, vx6, dg2).');
            const [cnt,s,a,c,per,vm]=pos;
            if(!Number.isInteger(cnt)||cnt<1||cnt>128)this.error('Boids count is 1–128 agents.');
            for(const [label,v] of [['separation',s],['alignment',a],['cohesion',c],['perception',per],['maxSpeed',vm]] as const)if(v!==undefined&&(v<0||v>9))this.error(`Boids ${label} is 0–9.`);
            for(const [k,v] of Object.entries(named))if(v<0||v>9)this.error(`Boids ${k} is 0–9.`);
            const boids:{sep:number;ali:number;coh:number;perception:number;vmax:number;sepR?:number;aliR?:number;cohR?:number;fov?:number;vmin?:number;force?:number;drag?:number;target?:number;obstacle?:number;wander?:number}={sep:(named.sw??s??4.5)/9,ali:(named.aw??a??4.5)/9,coh:(named.cw??c??4.5)/9,perception:(named.pr??per??4.5)/9,vmax:(named.vx??vm??4.5)/9};
            if(named.sr!==undefined)boids.sepR=named.sr/9;if(named.ar!==undefined)boids.aliR=named.ar/9;if(named.cr!==undefined)boids.cohR=named.cr/9;
            if(named.fv!==undefined)boids.fov=named.fv/9;if(named.vn!==undefined)boids.vmin=named.vn/9;if(named.fx!==undefined)boids.force=named.fx/9;
            if(named.dg!==undefined)boids.drag=named.dg/9;if(named.tw!==undefined)boids.target=named.tw/9;if(named.ow!==undefined)boids.obstacle=named.ow/9;if(named.ww!==undefined)boids.wander=named.ww/9;
            nodes.push({kind:'control',operator:'B',from,to:this.p,boids},{kind:'control',operator:'N',value:cnt,from,to:this.p});
            this.spaces();continue;}
          nodes.push({kind:'control',operator:'B',from,to:this.p,boids:{sep:.5,ali:.5,coh:.5,perception:.5,vmax:.5}});this.spaces();continue;
        }
        if('GASHRK'.includes(ch)){
              const packed=this.text.slice(this.p).match(/^\d{3}(?![\d.])/)?.[0];
          if(packed){this.p+=3;const c=compactGrowth(packed);nodes.push({kind:'control',operator:ch,from,to:this.p},{kind:'control',operator:'N',value:c.count,from,to:this.p},{kind:'control',operator:'U',value:c.mutation,from,to:this.p},{kind:'control',operator:'D',value:c.spread,from,to:this.p});this.spaces();continue;}
          if(this.peek()==='('){this.p++;const values=[this.number()!];for(let i=0;i<2;i++){if(this.peek()!==',')this.error('Use A(30,0.8,3).');this.p++;values.push(this.number()!);}if(this.peek()!==')')this.error('Close growth arguments with ).');this.p++;nodes.push({kind:'control',operator:ch,from,to:this.p},...['N','U','D'].map((operator,i)=>({kind:'control' as const,operator,value:values[i],from,to:this.p})));this.spaces();continue;}
        }
        const value = this.number(false);
        if ('GASHRK'.includes(ch) && value !== undefined) this.error('Use G N32 U0.08 D1, G(32,0.08,1) or G583.');
        nodes.push({ kind: 'control', from, to: this.p, operator: ch, value });
      } else {
        const delayed=this.text.slice(this.p).match(/^(\d+(?:\.\d*)?|\.\d+)(?=[a-z_][A-Za-z_]+)/);const offset=delayed?Number(delayed[0]):undefined;if(delayed)this.p+=delayed[0].length;
        const name = this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];
        if (name&&!/^[staqn][^\s=]*\[\s*c(?=[\s,\]])/.test(this.text.slice(this.p))&&!this.text.slice(this.p).startsWith('l_[')&&!/^i[vpfhrde][\d.?]/.test(this.text.slice(this.p))) {
          this.p += name.length;
          const assignment=this.text.slice(this.p).match(/^[ \t]*=/);
          if (assignment) {
            if(offset!==undefined)this.error('An onset prefix belongs on a call, not a definition.');
            this.p+=assignment[0].length;this.spaces(); const before = this.parameter; this.parameter = 0;
            let children: Ast[];let collection:Sequence|undefined;
            if(this.peek()==='['){const gclose=this.text.indexOf(']',this.p);if(gclose>this.p&&/^\[[^\]]*\d\s*:\s*-?[\d.]/.test(this.text.slice(this.p,gclose+1))){if(offset!==undefined)this.error('An onset prefix belongs on a call, not a definition.');this.p++;const pts:{t:number;v:number}[]=[];while(this.peek()&&this.peek()!==']'){while(/[\s,]/.test(this.peek())&&this.peek())this.p++;if(this.peek()===']')break;const t=this.number()!;while(/\s/.test(this.peek()))this.p++;if(this.peek()!==':')this.error('A function point is time:value, e.g. amp=[0:0 5:1 511:0].');this.p++;while(/\s/.test(this.peek()))this.p++;const v=this.number()!;pts.push({t,v});if(pts.length>64)this.error('A function has at most 64 points.');}if(this.peek()!==']')this.error('Close the function with ].');this.p++;if(pts.length<2)this.error('A function needs at least two time:value points.');if(pts.some((q,i)=>i&&q.t<pts[i-1].t))this.error('Function times must be non-decreasing.');if(pts.at(-1)!.t<=pts[0].t)this.error('A function must span a positive time range.');nodes.push({kind:'definition',from,to:this.p,name,nodes:[],parameters:0,points:pts});this.spaces();continue;}if(/^\[\s*n0(?:[\s,\]])/.test(this.text.slice(this.p)))this.error('Pitch positions start at 1; collection n0 is not supported.');collection=this.sequence(0,false,false,false,true);if(collection.cells.some(c=>c.children||c.rest||c.random||c.parameter!==undefined||c.chord||c.chordRef||c.chordExpression))this.error('A chord collection is a flat list of literal pitches, [n 1 3 5] or [220 275 330].');if(collection.cells.some(c=>c.degree)!==collection.cells.every(c=>c.degree))this.error('Use one n at the start of the collection.');children=[];}
            else
            if (this.peek() === '(') { this.p++; children = this.nodes(')', depth + 1); if (this.peek() !== ')') this.error('Missing definition parenthesis.'); this.p++; }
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
              children = [this.sound(depth)];
            }
            const parameters = this.parameter; this.parameter = before;
            nodes.push({ kind: 'definition', from, to: this.p, name, nodes: children, parameters,collection });
          } else {
            const args: number[] = []; const first = this.number(false);
            if (first !== undefined) args.push(first);
            while (this.peek() === ',') { this.p++; args.push(this.number()!); }
            nodes.push({ kind: 'call', name, args, offset,from, to: this.p });
          }
        } else {if(delayed)this.p=from;nodes.push(this.sound(depth));}
      }
      if(this.peek()==='~'){this.p++;let chance=1;if(this.peek()==='?'){this.p++;const digit=this.text.slice(this.p).match(/^\d/)?.[0];chance=digit===undefined?.5:Number(digit)/10;if(digit)this.p++;}const child=nodes.pop()!;nodes.push({kind:'rest',nodes:[child],chance,from:child.from,to:this.p});}
      if(groupDelay){const child=nodes.pop()!;nodes.push({kind:'shift',nodes:[child],offset:Number(groupDelay[0]),from,to:this.p});}
      if (nodes.length > 2048) this.error('Score exceeds the 2048-statement budget.');
      if (this.p === from) this.error('Unexpected input.');
      if (soli) {
        for (let i = beforeLen; i < nodes.length; i++) {
          nodes[i].soli = true;
        }
      }
      if (nodes.at(-1)?.kind==='control'&&/[A-Z0-9a-z?]/.test(this.peek())&&this.peek()){this.spaces();continue;}
      if (this.p < this.text.length && !/\s|#|[)}]/.test(this.peek())) this.error(`Unexpected character '${this.peek()}'. Separate actions with a space.`);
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
    if(this.peek()==='[')return {setting:{value:0,sequence:this.sequence()} as Setting,random:undefined};
    const saved=this.p,parameter=this.parameter,candidate=this.value(0,undefined,[-1,1]);if(candidate.contour)return {setting:candidate,random:undefined};this.p=saved;this.parameter=parameter;
    const ranges:([number,number]|undefined)[]=[];
    const read=():Value=>{if(this.peek()==='?'){const spec=this.randomSpec([-1,1]);if('choices'in spec){ranges.push(undefined);return {choices:spec.choices};}ranges.push(spec.range);return 0;}ranges.push(undefined);if(this.peek()==='*')return this.parameterValue();return this.number(false)??0;};
    const setting:Setting={value:read()};let sweep=false,explicitTime=false;
    const direction=this.peek();if(direction==='>'||direction==='<'||direction==='^'){this.p++;sweep=true;setting.end=read();setting.duration=2;if(direction==='^')setting.exponential=true;if(this.peek()==="'"&&this.text[this.p+1]!=='?'){this.p++;setting.duration=this.time();explicitTime=true;}if(!(setting.duration!>0&&setting.duration!<=MAX_TIME_SECONDS))this.error('Sweep time must be positive and at most 86400 seconds.');if(direction==='<'){[setting.value,setting.end]=[setting.end!,setting.value];ranges.reverse();}}
    const random=ranges.some(Boolean)?{start:ranges[0],end:ranges[1],sweep,followDuration:sweep&&!explicitTime}:undefined;
    if(random&&setting.exponential)this.error('Random pan uses > or < interpolation.');
    setting.followGate=sweep&&!explicitTime;
    if(random?.followDuration)setting.duration=0;
    return {setting,random};
  }
  intensity():{setting:Setting;gate?:number} {
    if(this.peek()==='[')return {setting:{value:3,sequence:this.sequence()}};
    if(this.peek()==='?')return {setting:this.value(3)};
    const read=():Value=>{if(this.peek()==='*')return this.parameterValue();return this.number(false)??3;};
    const values:Value[]=[read()],times:(number|undefined)[]=[],directions:string[]=[];
    const time=()=>{if(this.peek()!=="'"||this.text[this.p+1]==='?')return undefined;this.p++;return this.time();};
    times.push(time());
    while(this.peek()==='>'||this.peek()==='<'){
      if(values.length>=16)this.error('Intensity contours support at most 16 values.');
      directions.push(this.peek());this.p++;values.push(read());times.push(time());
    }
    if(values.length===1){const setting:Setting={value:values[0]};this.functionApply(setting);if(setting.func)return {setting};return {setting,gate:times[0]};}
    if(directions.includes('<')){
      if(values.length!==2)this.error('Use > between multipoint intensity values; < is supported for two-value ramps.');
      [values[0],values[1]]=[values[1],values[0]];
    }
    let duration:number;
    try{duration=intensityContour(values.map(()=>0),times).duration;}catch(error){this.error(error instanceof Error?error.message:String(error));}
    return {setting:{value:values[0],end:values.at(-1),duration:duration!,followGate:times.every(t=>t===undefined),contour:{values,times}}};
  }
  lsystem():Ast {
    const from=this.p++;const digits=this.text.slice(this.p).match(/^\d+/)?.[0];let iterations=this.number(false)??4,packedAngle:number|undefined,taper:number|undefined;if(digits?.length===3){iterations=Number(digits[0]);packedAngle=5+Number(digits[1])*10;taper=.45+Number(digits[2])*.05;}let axiom:string|undefined;
    if(this.peek()===':'){this.p++;axiom=this.text.slice(this.p).match(/^[A-Z+\[\]-]+/)?.[0];if(!axiom)this.error('Expected an uppercase L-system axiom after colon.');this.p+=axiom!.length;}
    let angle:number|undefined=packedAngle;if(this.peek()==='/'){this.p++;angle=this.number();if(!(angle!>0&&angle!<=180))this.error('L turtle angle must be greater than 0 and at most 180 degrees.');if(this.peek()===','){this.p++;taper=this.number();if(!(taper!>=.1&&taper!<=1))this.error('L taper must be 0.1–1.');}}
    const headerTo=this.p,rules:(RewriteRule&Range)[]=[],bindings:({symbol:string;name:string;args:number[]}&Range)[]=[];
    while(this.p<this.text.length){
      while(/[ \t\r]/.test(this.peek())&&this.peek())this.p++;
      if(!this.peek()||this.peek()==='\n'||this.peek()==='#'||this.peek()===')'||this.peek()==='}')break;
      const start=this.p;
      if(this.peek()==='@'){
        this.p++;const symbol=this.peek();if(!/^[A-Z]$/.test(symbol))this.error('A musical binding needs an uppercase symbol: @A=aa.');this.p++;
        if(this.peek()!=='=')this.error('Expected = in a musical binding: @A=aa.');this.p++;
        const name=this.text.slice(this.p).match(/^[a-z_][A-Za-z_]+/)?.[0];if(!name)this.error('Bind the symbol to an existing expression with a name of two or more letters.');this.p+=name!.length;
        const args:number[]=[];const first=this.number(false);if(first!==undefined)args.push(first);
        while(this.peek()===','){this.p++;args.push(this.number()!);}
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
  sound(_depth: number): Ast {
    const from = this.p,soundTempo=this.tempo;if(!this.tempoExplicit&&/^[^\s\[\]{}()]*\[\s*c(?=[\s,\]])/.test(this.text.slice(this.p)))this.tempo=60;
    const offset = this.number(false) ?? 0;
    let lyrics:NoteEvent['lyrics'];
    if(/^l_?\[/.test(this.text.slice(this.p))){
      const captions=this.text[this.p+1]==='_';this.p+=captions?3:2;const end=this.text.indexOf(']',this.p);if(end<0)this.error('Close the lyric text with ].');
      const text=this.text.slice(this.p,end);if(!text.trim()||text.length>500||text.includes('['))this.error('Lyrics need 1–500 characters, without nested brackets.');
      this.p=end+1;lyrics={text,vocoder:this.peek()===':',...(captions?{captions:true}:{})};if(lyrics.vocoder){this.p++;if(!this.peek()||!'staq'.includes(this.peek()))this.error('Use l[text]:s[notes], :t, :a or :q for a vocoder carrier.');}
    }
    let wave=lyrics&&!lyrics.vocoder?'s':this.peek() as Wave;let waveOptions:Wave[]|undefined;
    if(lyrics&&!lyrics.vocoder){ /* Literal voice uses the ordinary effect suffixes. */ }else if(this.peek()==='?'){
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
    }else{if (!'staqni'.includes(wave)||!wave)this.error(`Expected s, t, a, q, n, i or ?; found '${wave||'end of score'}'.`);this.p++;}
    const ranges:([number,number]|undefined)[]=[];const frequencyFrom=this.p;
    const freq=this.value(wave==='n'||wave==='i'?1:440,part=>{
      if(wave==='n'||wave==='i')this.error('Random Hz frequency requires a tonal oscillator.');
      const spec=this.randomSpec([55,1760],[20,20000]);if('choices'in spec){ranges[part]=undefined;return {choices:spec.choices};}ranges[part]=spec.range;return 440;
    },wave==='n'?[1,3]:wave==='i'?[1,8]:[20,20000]);
    if(hasChords(freq.sequence)&&!this.tempoExplicit)this.tempo=60;
    if(freq.contour&&ranges.some(Boolean)){freq.contour.ranges=ranges;freq.contour.logarithmic=true;}
    const frequencyText=this.text.slice(frequencyFrom,this.p);if(!freq.contour&&frequencyText.includes('<')){const first=ranges[0];ranges[0]=ranges[1];ranges[1]=first;}
    const freqRange=freq.contour?undefined:ranges[0],freqEndRange=freq.contour?undefined:ranges[1],freqRandomSweep=(!!freqRange||!!freqEndRange)&&freq.end!==undefined,freqSweepFollowsGate=freqRandomSweep&&!frequencyText.includes("'");
    let explicitDuration=false;
    const result: Ast & {kind:'sound'} = { kind: 'sound', lyrics,wave,waveOptions,freqRange,freqEndRange,freqRandomSweep,freqSweepFollowsGate, freq, from, to: this.p, offset,
      index: { value: 1 }, volume: { value: wave==='i'?9:3 }, pan: { value: 0 }, panExplicit:false, duration: freq.duration ?? (lyrics?lyricDuration(lyrics.text):wave==='i'?8:1), envelope: lyrics||wave==='i'?'off':'0253', reverb: {value:0} };
    let fmDepth=0;
    while (this.p < this.text.length && !/\s|#|~|[)}]/.test(this.peek())) {
      const op = this.peek(); this.p++;
      if(op==='['){this.p--;if(!/^\[\s*c(?=[\s,\]])/.test(this.text.slice(this.p)))this.error('A delayed pitch list uses [c ...].');if(result.freq.sequence)this.error('Use only one frequency list per sound.');if(result.wave==='n'&&/^[123]/.test(frequencyText))this.error('Noise resonators use n[c ...]; omit the noise variant number.');result.freq={value:440,sequence:this.sequence()};}
      else if (op === ':') {
        if(this.peek()==='['){if(result.conv)this.error('One impulse response per sound.');result.conv=this.convIR();continue;}
        const mod = this.peek();
        if (!mod||!'staq'.includes(mod)) this.error('FM requires a sound atom after colon, or :[repo ir] for convolution.');
        this.p++; const modFreq=this.value(100,undefined,[20,12000]);
        if(!result.modulation){ result.modulatorWave=mod as Exclude<Wave,'n'|'i'>; result.modulation=modFreq; fmDepth=1; }
        else if(hasSamples(result.freq.sequence)||lyrics?.vocoder){ this.error('A sampled or lyric carrier takes one : voice; cascade FM is for tonal sounds.'); }
        else { (result.subModulators??=[]).push({wave:mod as Exclude<Wave,'n'|'i'>,freq:modFreq,index:{value:1}}); fmDepth++; if(result.subModulators.length>2)this.error('FM cascade is at most four operators: carrier and three : modulators.'); }
      } else if (op === 'o') {
        const noteMatch=this.text.slice(this.p).match(/^([a-gA-G][#b]?(?:-?\d+(?:\.\d+)?|\b))/);
        let noteHz: number | null = null;
        if(noteMatch){
          noteHz=noteToHz(noteMatch[1]);
          if(noteHz!==null){this.p+=noteMatch[0].length;result.freq={value:noteHz,duration:0};}
        }
        if(noteHz===null)result.freq=this.value(440,undefined,[20,20000]);
      }
      else if(op==='w'){if(!lyrics?.vocoder&&!result.modulation)this.error('w is a vocoder blend: l[text]:s220w4 or s[...]:s220w4.');result.wet=this.value(9,undefined,[0,9]);if(result.wet.sequence)this.error('Vocoder blend w takes one value or an interpolation.');}
      else if (op === 'i'){const idx=this.value(1,undefined,[0,20]);if(fmDepth>=2&&result.subModulators)result.subModulators[fmDepth-2].index=idx;else result.index=idx;}
      else if (op === 'v') {const volume=this.intensity();result.volume=volume.setting;if(volume.gate!==undefined){result.duration=volume.gate;result.durationValue=undefined;explicitDuration=true;}}
      else if(op==='p'&&/^\[\s*(?:(?:xyz|x|o)(?:[\s,])|o\d|\d{3}(?:[><]|\]))/.test(this.text.slice(this.p))){result.spatial=this.spatialValue();result.panExplicit=true;}
      else if (op === 'p') {const pan=this.panValue();result.pan=pan.setting;result.panRandom=pan.random;result.panExplicit=true;}
      else if (op === "'") {
        if (this.peek() === '[') {
          // Rhythm sequence or Euclidean operator: '[up], '[down], '[3, 8], '[3, 8, 1], '[rev], '[pal], '[pad], '[block], '[alberti], '[strum 0.02], '[16], '[1 0 1 1 0 1]
          this.p++;
          const transforms: RhythmTransform[] = [];
          const remainderToBracket = this.text.slice(this.p, this.text.indexOf(']', this.p));
          const binaryTokens = remainderToBracket.trim().split(/[\s,]+/);
          if (binaryTokens.length > 1 && binaryTokens.every(t => t === '0' || t === '1')) {
            transforms.push({ kind: 'mask', mask: { bits: binaryTokens.map(Number) } });
            this.p += remainderToBracket.length;
          } else {
            while (this.peek() && this.peek() !== ']') {
              while (/[\s,]/.test(this.peek())) this.p++;
              if (this.peek() === ']') break;
              const tokenMatch = this.text.slice(this.p).match(/^([a-zA-Z]+|\d+)/);
              if (!tokenMatch) this.error("Expected rhythm operator (up, down, rev, pal, pad, block, alberti, strum) or Euclidean/pulse numbers in '[...].");
              const token = tokenMatch[0].toLowerCase();
              this.p += tokenMatch[0].length;
              if (token === 'pad' || token === 'block') {
                transforms.push({ kind: 'chordArtic', chordArtic: { style: token as 'pad' | 'block' } });
              } else if (token === 'alberti') {
                transforms.push({ kind: 'chordArtic', chordArtic: { style: 'alberti' } });
              } else if (token === 'strum') {
                while (/[\s,]/.test(this.peek())) this.p++;
                let delay = 0.02;
                const dMatch = this.text.slice(this.p).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
                if (dMatch) {
                  delay = Number(dMatch[0]);
                  this.p += dMatch[0].length;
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
                while (/[\s,]/.test(this.peek())) this.p++;
                const nMatch = this.text.slice(this.p).match(/^\d+/);
                if (!nMatch) {
                  // Single number like '[16]: regular pulse divider of N pulses across duration
                  transforms.push({ kind: 'regular', regular: { count: k } });
                } else {
                  // Euclidean k, n or k, n, rotation
                  const n = Number(nMatch[0]);
                  this.p += nMatch[0].length;
                  let rot = 0;
                  while (/[\s,]/.test(this.peek())) this.p++;
                  if (/^\d+$/.test(this.text.slice(this.p).match(/^\d+/)?.[0] || '')) {
                    const rotMatch = this.text.slice(this.p).match(/^\d+/)!;
                    rot = Number(rotMatch[0]);
                    this.p += rotMatch[0].length;
                  }
                  transforms.push({ kind: 'euclid', euclid: { k, n, rotation: rot } });
                }
              } else {
                this.error(`Unknown rhythm operator '${token}'. Use up, down, rev, pal, pad, block, alberti, strum or Euclidean numbers in '[...].`);
              }
              while (/[\s,]/.test(this.peek())) this.p++;
            }
          }
          if (this.peek() !== ']') this.error("Close the rhythm operator with '].");
          this.p++;
          result.rhythmTransforms = [...(result.rhythmTransforms ?? []), ...transforms];
          continue;
        }
        const wordMatch = this.text.slice(this.p).match(/^(pad|block|alberti|strum(?:\s*(?:\d+(?:\.\d*)?|\.\d+))?|up|down|rev(?:erse)?|pal(?:indrome)?)(?![a-zA-Z])/i);
        if (wordMatch) {
          const fullWord = wordMatch[0];
          this.p += fullWord.length;
          const lower = fullWord.toLowerCase();
          if (lower.startsWith('pad') || lower.startsWith('block')) {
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
        result.durationPath=undefined;result.durationValue=undefined;
        if(this.peek()==='*'){result.durationValue=this.parameterValue();result.durationRange=undefined;result.durationChoices=undefined;result.durationEnd=undefined;}
        else if(this.peek()==='?'){
          const spec=this.randomSpec([.1,2],[.001,MAX_TIME_SECONDS]);result.durationChoices='choices'in spec?spec.choices:undefined;const range:[number,number]='choices'in spec?[Math.min(...spec.choices),Math.max(...spec.choices)]:spec.range;result.durationRange=range;result.duration=range[1];
        }else {result.duration=this.time(hasChords(result.freq.sequence)&&!this.tempoExplicit?60:this.tempo);result.durationRange=undefined;result.durationChoices=undefined;result.durationEnd=undefined;if(this.peek()==='>'||this.peek()==='<'){const direction=this.peek(),values=[result.duration];while(this.peek()==='>'||this.peek()==='<'){if(this.peek()!==direction)this.error('Use one direction throughout a time path.');this.p++;values.push(this.time(hasChords(result.freq.sequence)&&!this.tempoExplicit?60:this.tempo));if(values.length>16)this.error('Time paths support at most 16 values.');}if(direction==='<')values.reverse();result.duration=values[0];result.durationEnd=values.at(-1);if(values.length>2)result.durationPath=values;}}
        explicitDuration=true;
      }
      else if (op === 'e') {
        if(this.peek()==='0'&&!/\d/.test(this.text[this.p+1]||'')){this.p++;result.envelope='off';continue;}
        const digits = this.text.slice(this.p).match(/^\d{4}(?!\d)/)?.[0];
        if (!digits) this.error('Envelope requires four digits, e.g. e0253.');
        result.envelope = digits; this.p += 4;
      } else if (op === 'r') {
        if (this.peek() === '[') {
          this.p++;
          result.reverb = this.value(1);
          if (this.peek() === ',' || /\s/.test(this.peek())) {
            if (this.peek() === ',') this.p++;
            while (/\s/.test(this.peek())) this.p++;
            const num = this.number();
            if (num !== null) result.roomSize = num;
          }
          if (this.peek() === ']') this.p++;
        } else {
          result.reverb = this.value(1);
          if (this.peek() === ',') {
            this.p++;
            const num = this.number();
            if (num !== null) result.roomSize = num;
          }
        }
        if (result.roomSize !== undefined && (result.roomSize < 0.05 || result.roomSize > 60)) this.error('Reverb roomsize must be 0.05–60 seconds.');
      }
      else if (op === 'f') {
        let ftype:'lowpass'|'highpass'|'bandpass'='lowpass';
        if(this.peek()==='h'){this.p++;ftype='highpass';}
        else if(this.peek()==='b'){this.p++;ftype='bandpass';}
        if(ftype==='lowpass'&&this.peek()==='['&&this.isVowelList()){
          result.vowels=this.vowelList();
        }else{
          result.filter=this.value(9,undefined,[0,20000]);  // <20 = 0..9 perceptual, >=20 = Hz
          result.filterType=ftype;
          if(ftype==='bandpass'&&this.peek()===','){this.p++;const q=this.number()!;if(!(q>0&&q<=36))this.error('Bandpass Q must be between 0 and 36.');result.filterQ=q;}
        }
      }
      else if(op==='d')result.delay=this.value(.3,undefined,[MIN_DELAY_SECONDS,MAX_DELAY_SECONDS]);
      else if (op === 'h') result.chop = this.value(1);
      else this.error(`Unknown modifier '${op}'.`);
    }
    // A timed input effect defines its gate when no separate gate was written;
    // the eight-second input fallback must not swallow a short timed gesture.
    if(wave==='i'&&!explicitDuration){const timed=[result.freq,result.pan,result.volume,result.modulation,result.index,result.filter,result.delay,result.chop,result.reverb,...(result.spatial?.values??[])].filter(v=>v?.duration&&!v.followGate);if(timed.length){result.duration=Math.max(...timed.map(v=>v!.duration!));explicitDuration=true;}}
    if(!explicitDuration)result.duration=Math.max(result.duration,result.pan.duration||0,result.volume.duration||0,result.modulation?.duration||0,result.index.duration||0,result.filter?.duration||0,result.delay?.duration||0,result.wet?.duration||0,result.chop?.duration||0,result.reverb.duration||0,...(result.spatial?.values.map(v=>v.duration??0)??[]));
    if([result.freq,result.pan,result.volume,result.filter,result.chop,result.index].some(v=>v?.sequence)&&!explicitDuration)result.duration=(hasChords(result.freq.sequence)?4:1)*60/(hasChords(result.freq.sequence)&&!this.tempoExplicit?60:this.tempo);
    if(result.durationEnd!==undefined&&(![result.freq,result.pan,result.volume,result.filter,result.chop,result.index].some(v=>v?.sequence)||result.durationEnd<.001||result.durationPath?.some(t=>!Number.isFinite(t)||t<.001||t>MAX_TIME_SECONDS)))this.error('A time transition requires a parameter sequence and positive step durations.');
    result.gateExplicit=explicitDuration;result.to = this.p;
    if (!(result.duration >= .001 && result.duration <= MAX_TIME_SECONDS)) this.error('Note duration must be between 0.001 and 86400 seconds.');
    if (!(offset >= 0 && offset <= 120)) this.error('Time offset must be between 0 and 120 seconds.');
    this.tempo=soundTempo;return result;
  }
}

const modes: Record<string, string> = { G: 'phyllotaxis', A: 'apomixis', S: 'stolon', H: 'apical', R: 'tropism', K: 'colonisation', B: 'boids' };
export const MAX_EVENTS = 2048;
export function compile(source: string, seed = 3181, cycle = 0, elapsed = 0, allowSilence = false): CompiledScore {
  const stripped=stripScoreComments(normalizeScoreSeparators(source));
  const canonical = /!sx(?:\s|$)/.test(stripped)?stripped.trim():stripped.trim().replace(/\s+/g,' ');
  const result: CompiledScore = { events: [], feedback:[], outputBuses:[], duration: 0, canonical, seed: seed >>> 0, generator: null, visualization:'cube', viewMessages:[], lSystems:[], diagnostics: [] };
  if (source.length > 64000) return { ...result, diagnostics: [{ from: 0, to: source.length, message: 'Score exceeds 64,000 characters.' }] };
  const defs = new Map<string, Ast & {kind:'definition'}>();
  let count = 24, mu = .08, spread = 1, control: Range | undefined;
  let boids: {sep:number;ali:number;coh:number;perception:number;vmax:number}|undefined;
  let growthMode:string|null=null;const usedGrowthModes=new Set<string>();
  let workBudget = 20000,growthInstance=0;
  const inputGains:Record<number,number>={};
  const functions=new Map<string,{t:number;v:number}[]>();
  let sequenceMode:SequenceMode='continuous',tuning:Tuning|undefined,root=110,map:string|undefined,walk='born';
  let apomicticScopeDepth=0,restDraw=0,repeatDraw=0;
  let parameterDraw=0,sequenceDraw=0,inheritedGate:number|undefined;
  const futures:{name:string;every:number;count:number;shift:number}[]=[];
  const fail = (n: Range, message: string): never => { throw new SyntaxIssue(n.from, n.to, message); };
  const resolve = (s: Setting, args: number[], n: Range): Ramp => {
    const get = (v: Value) => {if(typeof v==='number')return v;if('parameter'in v)return args[v.parameter];result.randomTimeSource=source;return v.choices[Math.min(v.choices.length-1,Math.floor(durationForCycle([0,v.choices.length],result.seed,2000000+parameterDraw++,cycle)))];};
    if(s.func){const fn=functions.get(s.func);if(!fn)fail(n,`Unknown function '${s.func}'. Define it first, e.g. ${s.func}=[0:0 1:1 2:0].`);const mag=get(s.value);if(!Number.isFinite(mag))fail(n,'A function needs a numeric magnitude, e.g. v4['+s.func+'].');const base=fn![0].t,span=fn!.at(-1)!.t-base;const points=fn!.map(q=>({time:q.t-base,value:(q.v as number)*(mag as number)}));return {start:points[0].value,end:points.at(-1)!.value,duration:span,points};}
    if(s.contour){try{const c=s.contour,values=c.values.map((v,i)=>{const range=c.ranges?.[i]??s.random?.[i];if(range){result.randomTimeSource=source;const id=1000000+parameterDraw++;return c.logarithmic?frequencyForCycle(range,result.seed,id,cycle):durationForCycle(range,result.seed,id,cycle);}return get(v);});if(c.bounds&&values.some(v=>v<c.bounds![0]||v>c.bounds![1]))fail(n,'A contour waypoint is outside the parameter range.');return c.control?parameterContour(values,c.times,c.reverse,s.exponential):intensityContour(values,c.times);}catch(error){if(error instanceof SyntaxIssue)throw error;fail(n,error instanceof Error?error.message:String(error));}}
    let start = get(s.value), end = s.end === undefined ? start : get(s.end);if(s.random){result.randomTimeSource=source;const id=1000000+parameterDraw++;if(s.random[0])start=durationForCycle(s.random[0],result.seed,id,cycle);end=s.end===undefined?start:s.random[1]?durationForCycle(s.random[1],result.seed^0xabc,id,cycle):end;}
    if (!Number.isFinite(start) || !Number.isFinite(end)) fail(n, 'Missing function argument.');
    if(s.exponential&&!(start>0&&end>0))fail(n,'Exponential sweep ^ needs positive endpoints.');
    return { start, end, duration: s.duration ?? 0,...(s.exponential?{exponential:true}:{}) };
  };
  const resolveSpatial=(setting:SpatialSetting,args:number[],range:Range,duration:number):SpatialPan=>{
    if(!result.speakers)fail(range,'Spatial p needs !spk[[1 x y z] [2 x y z] ...].');
    if(setting.route){const route=setting.route,speakers=result.speakers!;if(route.some(id=>!speakers.some(s=>s.id===id)))fail(range,'Raw p paths need declared speaker IDs.');return {mode:'outputs',values:speakers.map(s=>{const values=route.map(id=>s.id===id?9:0),points=values.map((value,i)=>({time:route.length>1?duration*i/(route.length-1):0,value}));return {start:values[0],end:values.at(-1)!,duration:route.length>1?duration:0,...(route.length>1?{points}:{})};})};}
    if(setting.mode==='outputs'&&setting.values.length!==result.speakers!.length)fail(range,'p[o ...] needs exactly one gain per declared speaker, in row order.');
    const values=setting.values.map(v=>{const ramp=resolve(v,args,range);if([ramp.start,ramp.end].some(x=>setting.mode==='xyz'?x< -1||x>1:x<0||x>9))fail(range,setting.mode==='xyz'?'Spatial XYZ is -1 to 1.':'Output gains are 0–9.');return v.followGate?fitRampDuration(ramp,duration):ramp;});
    return {mode:setting.mode,values};
  };
  const emit = (nodes: Ast[], base: number, args: number[] = [], call?: Range & {soli?: boolean}, depth = 0, parentSoli = false): number => {
    if (--workBudget < 0) fail(call || nodes[0] || {from:0,to:1}, 'Score exceeds the expansion budget.');
    if (depth > 16) fail(call || nodes[0] || {from:0,to:1}, 'Recursive definition exceeds 16 calls.');
    let finish = base;
    const autoSections=new Set<Ast>();if(depth===0&&nodes.some(n=>n.kind==='section')){let segment:Ast[]=[];const flush=()=>{if(segment.length===1&&segment[0].kind==='call'&&!segment[0].args.length&&segment[0].offset===undefined)autoSections.add(segment[0]);segment=[];};for(const node of nodes){if(node.kind==='section')flush();else if(!['definition','config','title','view','hydra','control','speakers','speakerPreset','room'].includes(node.kind))segment.push(node);}flush();}
    for (let n of nodes) {
      const isSoli = !!(n.soli || parentSoli || call?.soli);
      if(n.kind==='sound'&&n.durationValue!==undefined){const duration=typeof n.durationValue==='number'?n.durationValue:args[n.durationValue.parameter];if(!Number.isFinite(duration)||duration<.001||duration>MAX_TIME_SECONDS)fail(n,'Duration argument must be 0.001–86400 seconds.');n={...n,duration,durationValue:undefined};}
      if(n.kind==='sound'&&!n.gateExplicit&&inheritedGate!==undefined&&![n.freq,n.pan,n.volume,n.filter,n.chop,n.index].some(v=>v?.sequence)&&![n.freq,n.pan,n.volume,n.filter,n.chop,n.index,n.modulation,n.reverb,n.delay,n.wet,...(n.spatial?.values??[])].some(v=>v?.duration&&!v.followGate)){const duration=inheritedGate-base-n.offset;if(duration<.001)fail(n,'An inherited bus gate must end after the sound onset; give sequenced/repeated sounds their own times.');n={...n,duration,gateExplicit:true};}
      if(n.kind==='speakers'||n.kind==='speakerPreset'||n.kind==='room')continue;
      if(n.kind==='title'){result.title=n.text;continue;}
      if(n.kind==='section'){base=finish+n.wait;if(n.name)(result.sections??=[]).push({name:n.name,t:base,from:n.from,to:n.to});if(base>MAX_TIME_SECONDS)fail(n,'Section time exceeds 86400 seconds.');finish=base;continue;}
      if(n.kind==='shift'){finish=Math.max(finish,emit(n.nodes,base+n.offset,args,call,depth+1,isSoli));continue;}
      if(n.kind==='rest'){const first=result.events.length;const key=restDraw++,stop=emit(n.nodes,base,args,call,depth+1,isSoli);for(const e of result.events.slice(first))e.restGates=[...(e.restGates??[]),{key,chance:n.chance}];finish=Math.max(finish,stop);continue;}
      if(n.kind==='config'){if(n.monitor)result.monitor=true;if(n.bpm)(result.tempos??=[]).push({bpm:n.bpm,t:base,from:n.from,to:n.to});if(n.input)inputGains[n.input.channel]=n.input.gain;if(n.mode)sequenceMode=n.mode;if(n.tuning)tuning=n.tuning;if(n.root!==undefined){const value=typeof n.root==='number'?n.root:args[n.root.parameter];if(!Number.isFinite(value)||value<20||value>12000)fail(n,'Root argument o must be 20–12000 Hz.');root=value;}if(n.map)map=n.map;if(n.walk)walk=n.walk;continue;}
      if(n.kind==='bus'){
        if(result.outputBuses.length>=32)fail(n,'At most 32 output buses.');
        const effects:BusEffect[]=n.effects.map(e=>{if(e.spatialSetting)return {kind:e.kind,value:0,spatial:resolveSpatial(e.spatialSetting,args,n,0),roomSize:e.roomSize};if(e.vowels)return {kind:e.kind,value:0,vowels:e.vowels};
          if(e.kind==='filter'&&e.setting?.sequence){const cells=e.setting.sequence.cells;if(cells.some(c=>c.children||c.random||c.rest||c.chord||c.chordRef||c.chordExpression||c.parameter!==undefined||typeof c.value!=='number'))fail(n,'A bus filter sequence is a flat list of cutoff values, e.g. f[400 800 1600].');const vals=cells.map(c=>c.value as number);const points=vals.map((v,i)=>({time:vals.length>1?i/vals.length:0,value:v}));points.push({time:1,value:vals.at(-1)!});return {kind:'filter',value:vals[0],ramp:stepped(points,1),...(e.filterType?{filterType:e.filterType}:{}),...(e.filterQ?{filterQ:e.filterQ}:{})};}
          const r=e.setting?resolve(e.setting,args,n):{start:e.value,end:e.value,duration:0},follow=e.setting?.followGate&&(['pan','filter'].includes(e.kind)||e.setting?.contour?.control);return {kind:e.kind,value:r.start,...(r.duration||follow?{ramp:r}:{}),roomSize:e.roomSize,...(e.filterType?{filterType:e.filterType}:{}),...(e.filterQ?{filterQ:e.filterQ}:{})};});
        if(effects.some(e=>e.vowels?false:[e.value,e.ramp?.end??e.value,...(e.ramp?.points?.map(p=>p.value)??[])].some(v=>!Number.isFinite(v)||(e.kind==='delay'?v<MIN_DELAY_SECONDS||v>MAX_DELAY_SECONDS:e.kind==='pan'?v< -1||v>1:e.kind==='filter'?v<0||v>20000:v<0||v>9))||(e.roomSize!==undefined&&(e.roomSize<0.05||e.roomSize>60))))fail(n,'Bus v/r/h must be 0–9; f is 0–9 or 20–20000 Hz; p is -1–1; d is 0.001–9 seconds; roomsize is 0.05–60 seconds.');
        if(result.outputBuses.reduce((sum,b)=>sum+b.effects.length,0)+n.effects.length>32)fail(n,'At most 32 shared output effects.');
        const volume=resolve(n.volume??{value:9},args,n);
        if([volume.start,volume.end,...(volume.points?.map(p=>p.value)||[])].some(v=>v<0||v>9))fail(n,'Bus output v must be 0–9.');
        const firstEvent=result.events.length,firstCircuit=result.feedback.length,id=result.outputBuses.length;
        const bus={id,t:base,dur:0,tail:effects.reduce((sum,e)=>sum+(e.kind==='reverb'?(e.roomSize??reverbSeconds((e.ramp?rampPeak(e.ramp):e.value))):e.kind==='delay'?echoTail((e.ramp?rampPeak(e.ramp):e.value)):0),0),effects,volume,from:n.from,to:n.to};result.outputBuses.push(bus);
        const previousGate=inheritedGate,gate=n.duration??Math.max(0,...n.effects.map((e,i)=>e.setting?.followGate===false?effects[i].ramp?.duration??0:0));if(gate>0)inheritedGate=base+gate;let end:number;try{end=emit(n.nodes,base,args,call,depth+1,isSoli);}finally{inheritedGate=previousGate;}bus.dur=n.duration??Math.max(.001,end-base,volume.duration,...effects.map((e,i)=>(n.effects[i].setting?.followGate&&(['pan','filter'].includes(n.effects[i].kind)||n.effects[i].setting?.contour?.control))?0:e.ramp?.duration??0));
        effects.forEach((effect,i)=>{if(effect.spatial)effect.spatial=resolveSpatial(n.effects[i].spatialSetting!,args,n,bus.dur);if(effect.ramp&&(n.effects[i].setting?.followGate&&(['pan','filter'].includes(n.effects[i].kind)||n.effects[i].setting?.contour?.control)))effect.ramp=fitRampDuration(effect.ramp,bus.dur);});
        if(firstEvent===result.events.length)fail(n,'An output bus needs a sound or a circuit.');
        if(n.duration!==undefined&&result.events.slice(firstEvent).some(e=>e.t+(e.durationRange?.[1]??e.dur)>base+bus.dur)||bus.dur<end-base||bus.dur<=0||base+bus.dur>MAX_TIME_SECONDS)fail(n,'Output bus lifetime must cover its contents and fit within 86400 seconds.');
        let childTail=0;
        for(const event of result.events.slice(firstEvent))if(event.feedbackBus===undefined&&event.outputBus===undefined){event.outputBus=id;childTail=Math.max(childTail,event.roomSize??(event.reverb?reverbSeconds(event.reverb):0));}
        for(const c of result.feedback.slice(firstCircuit))if(c.outputBus===undefined)c.outputBus=id;
        for(const child of result.outputBuses.slice(id+1))if(child.parent===undefined){child.parent=id;childTail=Math.max(childTail,child.tail);}
        bus.tail+=childTail;
        finish=Math.max(finish,base+bus.dur);continue;
      }
      if(n.kind==='feedback'){
        if(result.feedback.length>=16)fail(n,'At most 16 feedback circuits.');
        const id=result.feedback.length,first=result.events.length,firstOutput=result.outputBuses.length;
        const circuit:FeedbackCircuit={id,t:base,dur:n.duration??8,from:n.from,to:n.to,delay:resolve(n.delay,args,n),gain:resolve(n.gain,args,n),filter:resolve(n.filter,args,n),volume:resolve(n.volume,args,n),cross:n.cross,...(n.crossSetting?{crossRamp:resolve(n.crossSetting,args,n)}:{})};if(circuit.crossRamp)circuit.cross=circuit.crossRamp.start;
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
        for(const key of ['delay','gain','filter','volume','delayRight','gainRight'] as const){const setting=n[key];if(setting?.followGate&&setting.contour?.control&&circuit[key])circuit[key]=fitRampDuration(circuit[key]!,circuit.dur);}
        if(n.crossSetting?.followGate&&n.crossSetting.contour?.control&&circuit.crossRamp)circuit.crossRamp=fitRampDuration(circuit.crossRamp,circuit.dur);
        if(band){band.frequency=band.frequency.map((r,i)=>n.band?.[i].followGate&&n.band?.[i].contour?.control?fitRampDuration(r,circuit.dur):r) as [Ramp,Ramp];if(band.rqRamps)band.rqRamps=band.rqRamps.map((r,i)=>n.rq?.[i].followGate&&n.rq?.[i].contour?.control?fitRampDuration(r,circuit.dur):r) as [Ramp,Ramp];if(n.drive?.followGate&&n.drive.contour?.control)band.drive=fitRampDuration(band.drive,circuit.dur);}
        if(result.events.slice(first).some(e=>e.t+(e.durationRange?.[1]??e.dur)>base+circuit.dur)||!(circuit.dur>=.025&&base+circuit.dur<=MAX_TIME_SECONDS)||end>base+circuit.dur)fail(n,'Circuit lifetime must cover its sounds and fit within 86400 seconds.');
        for(const event of result.events.slice(first)){event.feedbackBus=id;event.traces=[{from:n.from,to:n.to},...event.traces];}
        finish=Math.max(finish,base+circuit.dur);continue;
      }
      if(n.kind==='lsystem'){
        let trace:ReturnType<typeof deriveLSystem>;
        try{trace=deriveLSystem(n.rules,n.iterations,n.axiom);}catch(error){fail(n,error instanceof Error?error.message:String(error));}
        const branched=n.angle!==undefined||/[+\[\]-]/.test(trace!.word);
        const lSystemIndex=result.lSystems.length;
        if(branched)trace!.turtle=turtleGeometry(trace!.word,n.angle??25,new Set(n.bindings.map(b=>b.symbol)),n.taper??1);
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
          const firstEvent=result.events.length;
          cursor=emit([{kind:'call',name:binding.name,args:binding.args,from:binding.from,to:binding.to}],cursor,args,undefined,depth+1);
          if(segment){segment.t=at;segment.dur=cursor-at;}
          const parent=trace!.generations.at(-1)!.parents[index];
          const parentSymbol=n.iterations>0?trace!.generations[n.iterations-1].word[parent]:undefined;
          const rule=n.rules.find(rule=>rule.symbol===parentSymbol);
          for(let i=firstEvent;i<result.events.length;i++){
            const event=result.events[i];if(segment){event.lSegment=segment.id;event.node={id:segment.id,parent:segment.parent,...segment.end,kind:'l-system'};}event.symbol=symbol;event.generation=n.iterations;event.symbolIndex=index;event.lSystemIndex=lSystemIndex;
            event.traces=[{from:n.from,to:n.headerTo},...(rule?[{from:rule.from,to:rule.to}]:[]),...event.traces];
          }
        }
        finish=Math.max(finish,cursor,branchEnd);continue;
      }
      if(n.kind==='view'){result.visualization=n.mode;result.viewMessages.push({from:n.from,to:n.to});continue;}
      if(n.kind==='hydra'){(result.hydra??=[]).push({t:base,program:n.program,from:n.from,to:n.to});continue;}
      if (n.kind === 'definition') { defs.set(n.name, {...n, soli: isSoli}); continue; }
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
        if(def!.collection)fail(n,'A pitch collection is played inside a chord list: s[c '+n.name+'].');
        if(def!.points)fail(n,n.name+' is a function; apply it to a parameter, e.g. v4['+n.name+'].');
        if (n.args.length !== def!.parameters) fail(n, `${n.name} expects ${def!.parameters} arguments.`);
        if(autoSections.has(n)&&!(result.sections??[]).some(s=>s.t===base)) (result.sections??=[]).push({name:n.name,t:base,from:n.from,to:n.to,implicit:true,definition:{from:def!.from,to:def!.to}});
        const previous={count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,walk};
        const callSoli = isSoli || !!def!.soli;
        const firstNamed=result.events.length;
        try{finish=Math.max(finish,emit(def!.nodes,base+(n.offset??0),n.args,{...n,soli:callSoli},depth+1,callSoli));}
        finally{({count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,walk}=previous);}
        for(const event of result.events.slice(firstNamed))event.voiceName??=n.name;continue;
      }
      if (n.kind === 'loop') {
        if(n.mutation){result.mutations??=[];if(!result.mutations.some(r=>r.from===n.mutation!.from&&r.to===n.mutation!.to))result.mutations.push(n.mutation);}
        if(n.period!==undefined){if(result.period!==undefined)fail(n,'Only one recurring root loop is supported.');result.period=n.period;}
        // A timed root loop can restart while its preceding notes still sound.
        let repeats=n.count||1;
        if(n.repeatRandom){result.randomTimeSource=source;const spec=n.repeatRandom,draw=durationForCycle([0,1],result.seed,450000+repeatDraw++,cycle);repeats='choices'in spec?spec.choices[Math.min(spec.choices.length-1,Math.floor(draw*spec.choices.length))]:Math.min(spec.range[1],spec.range[0]+Math.floor(draw*(spec.range[1]-spec.range[0]+1)));}
        const firstScopedEvent=result.events.length;
        const apomicticScope=apomicticScopeDepth===0&&n.scoped&&!n.mutation&&n.nodes[0]?.kind==='control'&&n.nodes[0].operator==='A';
        let loopEnd = base;
        const previous={count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,walk};
        const previousGate=inheritedGate;if(repeats>1)inheritedGate=undefined;
        if(apomicticScope)apomicticScopeDepth++;
        try{for (let i = 0; i < repeats; i++) loopEnd = emit(n.nodes, loopEnd, args, call, depth + 1, isSoli);}
        finally{if(apomicticScope)apomicticScopeDepth--;inheritedGate=previousGate;if(n.scoped)({count,mu,spread,boids,growthMode,control,sequenceMode,tuning,root,map,walk}=previous);}
        if(apomicticScope){const motif=result.events.slice(firstScopedEvent);alignApomicticMotif(motif,motif[0]?.growthInstance);loopEnd=Math.max(loopEnd,...motif.map(e=>e.t+e.dur));}
        finish = Math.max(finish, loopEnd); continue;
      }
      if (n.kind === 'sound' && n.freq.sequence?.layers && n.freq.sequence.layers.length > 1) {
        const layers = n.freq.sequence.layers;
        let layerFinish = base;
        const totalDuration = n.duration;
        const layerEvents: NoteEvent[] = [];
        for (const layer of layers) {
          const subSound: Ast & { kind: 'sound' } = {
            ...n,
            rhythmTransforms: undefined, // transforms will be applied to the combined layer events below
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
        finish = Math.max(finish, layerFinish);
        continue;
      }
      const sequenceFields=['freq','pan','volume','filter','chop','index'] as const;
      const fields=sequenceFields.filter(key=>n[key]?.sequence);
      if(fields.length){
        const draw=sequenceDraw++;if(n.durationRange)result.randomTimeSource=source;
        const name=(call as Range&{name?:string})?.name;
        const rotation=futures.filter(f=>f.name===name).reduce((sum,f)=>sum+Math.min(f.count,Math.floor((elapsed+base+1e-9)/f.every))*f.shift,0);
        if(n.freq.sequence&&n.wave==='i'&&hasChords(n.freq.sequence))fail(n,'Chord lists require a sound generator: s, t, a, q, n or ?.');
        const lists=fields.map(key=>({key,leaves:sequenceLeaves(n[key]!.sequence!,n.duration,sequenceMode==='spatial',rotation)}));
        const lengths=lists.map(l=>Math.round((l.leaves.at(-1)!.at+l.leaves.at(-1)!.dur)/n.duration));
        const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;const steps=lengths.reduce((a,b)=>a*b/gcd(a,b),1);if(steps>128)fail(n,'Combined sequence period exceeds 128 steps.');const durationAt=(i:number)=>{const values=n.durationPath;if(!values)return n.durationEnd===undefined?n.duration:n.duration+(n.durationEnd-n.duration)*(steps===1?0:i/(steps-1));const position=steps===1?0:i/(steps-1)*(values.length-1),low=Math.floor(position),high=Math.min(values.length-1,low+1);return values[low]+(values[high]-values[low])*(position-low);};const stepDurations=Array.from({length:steps},(_,i)=>n.durationChoices?n.durationChoices[Math.min(n.durationChoices.length-1,Math.floor(durationForCycle([0,n.durationChoices.length],result.seed,100000+draw*128+i,cycle)))]:n.durationRange?durationForCycle(n.durationRange,result.seed,100000+draw*128+i,cycle):durationAt(i));const boundaries=[0];for(const d of stepDurations)boundaries.push(boundaries.at(-1)!+d);const warp=(time:number)=>{const step=time/n.duration,index=Math.min(steps-1,Math.floor(step+1e-9));return step>=steps?boundaries[steps]:boundaries[index]+(step-index)*stepDurations[index];};const duration=boundaries[steps];
        const times=[...new Set(lists.flatMap((l,index)=>Array.from({length:steps/lengths[index]},(_,repeat)=>l.leaves.map(v=>Number((v.at+repeat*lengths[index]*n.duration).toFixed(12)))).flat()))].sort((a,b)=>a-b);
        const chordCache=new Map<string,Chord>();
        const resolveReference=(name:string)=>{const def=defs.get(name);if(!def?.collection)fail(n,'Define the pitch collection '+name+' before using it in [c ...].');const frequencies=def!.collection!.cells.map(cell=>cell.degree?degreeHz(cell.value!,tuning??parseTuning('12'),root)*2**(cell.octave??0):cell.value!);return chordFromFrequencies(name,frequencies);};
        const first=result.events.length;let previousVoicing:ChordVoicing|undefined;
        const chordSequence=lists.some(l=>l.leaves.some(leaf=>leaf.chord||leaf.chordRef||leaf.chordExpression));
        const sampleSequence=lists.some(l=>l.leaves.some(leaf=>leaf.sample));
        for(let slot=0;slot<times.length;slot++){
          const rawTime=times[slot],time=warp(rawTime),end=slot+1<times.length?warp(times[slot+1]):duration;let rest=false,chord:Chord|undefined,chordLeaf:import('./sequences').SeqLeaf|undefined;
          let sample:import('./sequences').SampleSpec|undefined,sampleLeaf:import('./sequences').SeqLeaf|undefined;
          let noteLeaf:import('./sequences').SeqLeaf|undefined;
          const copy={...n,...(n.lyrics?{lyrics:{...n.lyrics,from:time/duration,to:end/duration}}:{}),offset:0,duration:end-time,durationRange:undefined,durationChoices:undefined,durationEnd:undefined,durationPath:undefined};
          for(const {key,leaves} of lists){
            const span=leaves.at(-1)!.at+leaves.at(-1)!.dur,local=rawTime%span,leaf=[...leaves].reverse().find(v=>v.at<=local+1e-9)!;
            if(leaf.rest){rest=true;break;}
            if(key==='freq'||!noteLeaf)noteLeaf=leaf;
            if(leaf.delay!==undefined) copy.delay = { value: leaf.delay };
            if(leaf.reverb!==undefined) copy.reverb = { value: leaf.reverb };
            if(leaf.filter!==undefined) copy.filter = { value: leaf.filter };
            if(leaf.volume!==undefined) copy.volume = { value: leaf.volume };
            if(leaf.pan!==undefined) copy.pan = { value: leaf.pan };
            if(leaf.chop!==undefined) copy.chop = { value: leaf.chop };
            if(leaf.sample){
              sample=leaf.sample;sampleLeaf=leaf;
              copy.sample=leaf.sample;copy.freq={value:220};
              (copy as any).sampleExplicitFreq = leaf.value !== undefined || leaf.degree;
              continue;
            }
            if(leaf.chord||leaf.chordRef||leaf.chordExpression){chordLeaf=leaf;if(key!=='freq')fail(n,'Chord lists belong to the frequency of a tonal sound.');try{if(leaf.chordExpression){if(hasRandomChord(leaf.chordExpression))result.randomTimeSource=source;const repeat=Math.floor((rawTime+1e-9)/span),cacheKey=leaf.index+':'+repeat;chord=chordCache.get(cacheKey);if(!chord){chord=resolveChordExpression(leaf.chordExpression,result.seed,draw*16384+repeat*128+leaf.index,cycle,resolveReference);chordCache.set(cacheKey,chord);}}else chord=leaf.chord??resolveReference(leaf.chordRef!);}catch(error){if(error instanceof SyntaxIssue)throw error;fail(n,error instanceof Error?error.message:String(error));}continue;}let value=leaf.parameter===undefined?leaf.value!:args[leaf.parameter]-(leaf.degree?1:0);if(leaf.parameter!==undefined&&(!Number.isFinite(value)||leaf.degree&&(!Number.isInteger(value)||value<0)))fail(n,'Sequence arguments require a finite value, or a positive integer pitch/table position.');if(leaf.random){result.randomTimeSource=source;const defaults:[number,number]=key==='freq'?(leaf.degree?[1,(tuning??parseTuning('12')).cents.length]:[55,1760]):key==='pan'?[-1,1]:key==='index'?[0,20]:[0,9],bounds:[number,number]=leaf.randomBounds?[leaf.randomOpen?.[0]?defaults[0]:leaf.randomBounds[0],leaf.randomOpen?.[1]?defaults[1]:leaf.randomBounds[1]]:defaults,choices=leaf.randomChoices,values=choices??bounds;
            if((!choices&&bounds[0]>bounds[1])||!values.every(Number.isFinite))fail(n,'Random bounds must be ordered and finite.');const id=200000+draw*16384+slot*16+sequenceFields.indexOf(key);
            if(leaf.degree&&(values.some(v=>!Number.isInteger(v)||v<1)))fail(n,'Random pitch positions use positive integers.');
            const domain=key==='freq'&&!leaf.degree?[20,20000]:key==='pan'?[-1,1]:key==='index'?[0,20]:key==='freq'?[1,Infinity]:[0,9];if(values.some(v=>v<domain[0]||v>domain[1]))fail(n,'Random cell values are outside the parameter range.');
            value=choices?choices[Math.min(choices.length-1,Math.floor(durationForCycle([0,choices.length],result.seed,id,cycle)))]:key==='freq'&&!leaf.degree?frequencyForCycle(bounds,result.seed,id,cycle):durationForCycle(leaf.degree?[bounds[0],bounds[1]+1]:bounds,result.seed,id,cycle);if(leaf.degree)value=choices?value-1:Math.min(bounds[1],Math.floor(value))-1;
          }
            if(key==='freq'){
              if(leaf.degree){try{value=degreeHz(value,tuning??parseTuning('12'),root)*2**(leaf.octave??0);}catch(error){fail(n,error instanceof Error?error.message:String(error));}}else if(tuning)value=quantizeHz(value,tuning,root);
              if(leaf.end!==undefined){
                let endValue=leaf.end;
                if(leaf.endDegree){try{endValue=degreeHz(endValue,tuning??parseTuning('12'),root)*2**(leaf.endOctave??0);}catch(error){fail(n,error instanceof Error?error.message:String(error));}}else if(tuning)endValue=quantizeHz(endValue,tuning,root);
                copy[key]={value,end:endValue,duration:end-time};
              } else {
                copy[key]={value};
              }
            } else {
              if(leaf.end!==undefined){
                copy[key]={value,end:leaf.end,duration:end-time};
              } else {
                copy[key]={value};
              }
            }
          }
          if(rest)continue;
          const start=result.events.length;
          if(chord){
            const artic = n.rhythmTransforms?.find(t => t.kind === 'chordArtic')?.chordArtic?.style ?? 'alberti';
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
            } else {
              // Default: alberti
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
          for(const event of result.events.slice(start)){
            event.soli = isSoli;
            event.sampleExplicitFreq = (copy as any).sampleExplicitFreq;
            event.sequence={mode:chord?'articulated':sequenceMode,step:n.duration,length:duration/n.duration,slot:rawTime/n.duration,name};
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
            }
          }
        }
        if(sequenceMode==='continuous'&&events.length&&!growthMode&&!chordSequence&&!sampleSequence&&!n.rhythmTransforms?.length){
          const firstEvent=events[0],start=base+n.offset;const merged={...firstEvent,...(n.lyrics?{lyrics:n.lyrics}:{}),soli:isSoli,t:start,dur:duration,sequence:{...firstEvent.sequence!,slot:undefined},from:call?call.from:n.from,to:call?call.to:n.to,soundRange:{from:n.from,to:n.to},traces:control?[control,{from:call?call.from:n.from,to:call?call.to:n.to}]:[{from:call?call.from:n.from,to:call?call.to:n.to}]};
          for(const key of fields){const points=events.map(e=>({time:e.t-start,value:key==='chop'?e.chop??0:(e[key] as Ramp|undefined)?.start??0}));if(!points.length)continue;const values=events.map(e=>key==='chop'?e.chop??0:(e[key] as Ramp|undefined)?.start);
            if(values.some(v=>v===undefined))continue;
            if(events.length===1&&(events[0][key] as Ramp|undefined)?.end!==undefined&&(events[0][key] as Ramp|undefined)?.end!==(events[0][key] as Ramp|undefined)?.start){
              (merged as unknown as Record<string,unknown>)[key]=events[0][key];
            } else {
              const ramp=stepped(points,duration);if(key==='chop'){merged.chop=ramp.start;merged.chopRamp=ramp;}else (merged as unknown as Record<string,unknown>)[key]=ramp;
            }
          }
          if(events[0].t>start||events.some((e,i)=>i&&e.t>events[i-1].t+events[i-1].dur+1e-9)){const points=[{time:0,value:0}];for(const e of events){points.push({time:e.t-start,value:e.volume.start},{time:e.t-start+e.dur,value:0});}merged.volume=stepped(points,duration);}
          if(n.gateExplicit)for(const key of ['freq','pan','volume','filter','delay','index','modulation','chop','reverb'] as const){if(!n[key]?.followGate)continue;const field=key==='chop'?'chopRamp':key==='reverb'?'reverbRamp':key,ramp=merged[field] as Ramp|undefined;if(ramp)(merged as unknown as Record<string,unknown>)[field]={...ramp,duration,...(ramp.points?{points:ramp.points.map(p=>({...p,time:ramp.duration?p.time*duration/ramp.duration:0}))}:{})};}
          if(n.wet?.followGate&&merged.vocoderMix)merged.vocoderMix={...merged.vocoderMix,duration};
          merged.id=first;result.events.splice(first,events.length,merged);
        }
        finish=Math.max(finish,base+n.offset+duration);continue;
      }
      const range = call || n;
      const freq = resolve(n.freq, args, n), volume = resolve(n.volume, args, n), pan = resolve(n.pan, args, n);
      if ([volume.start,volume.end,...(volume.points?.map(point=>point.value)||[])].some(value=>value<0||value>9)) fail(n, 'Volume endpoints must be between 0 and 9.');
      if ([pan.start, pan.end].some(v => v < -1 || v > 1)) fail(n, 'Pan must be between -1 and 1.');
      if (!n.sample && ((n.wave === 'n' && !n.chord) || n.wave === 'i' ? freq.start < 1 || freq.start > (n.wave==='i'?8:3) || freq.start !== freq.end || freq.points?.some(p=>p.value!==freq.start) || !Number.isInteger(freq.start) : [freq.start, freq.end].some(v => v < 20 || v > 20000))) fail(n, n.wave==='i'?'Input channel must be an integer from 1 to 8.':(n.wave === 'n' && !n.chord) ? 'Noise variants: n1 white, n2 pink, n3 brown.' : 'Frequency must be between 20 and 20000 Hz.');
      const reverb=resolve(n.reverb,args,n),chop=n.chop&&resolve(n.chop,args,n);if([reverb.start,reverb.end].some(v=>v<0||v>9)||chop&&[chop.start,chop.end].some(v=>v<0||v>9)||(n.roomSize!==undefined&&(n.roomSize<0.05||n.roomSize>60)))fail(n,'Reverb r and chopper h must be 0–9; roomsize is 0.05–60 seconds.');
      const delay=n.delay&&resolve(n.delay,args,n);if(delay&&[delay.start,delay.end].some(v=>v<MIN_DELAY_SECONDS||v>MAX_DELAY_SECONDS))fail(n,'Delay d must be 0.001–9 seconds.');
      const filter=n.filter&&resolve(n.filter,args,n);
      if(filter&&[filter.start,filter.end,...(filter.points?.map(p=>p.value)??[])].some(v=>v<0||v>20000))fail(n,'Filter value must be 0–9 (perceptual) or 20–20000 (Hz).');
      const modulation = n.modulation && resolve(n.modulation, args, n);
      const subModulators = n.subModulators?.map(s=>({wave:s.wave,freq:resolve(s.freq,args,n),index:resolve(s.index,args,n)}));
      if((n.wave==='n'||n.wave==='i')&&modulation)fail(n,'FM with a noise carrier is not implemented. Use s, t, a or q.');
      const wet=(n.lyrics?.vocoder||(n.sample&&n.modulation))?resolve(n.wet??{value:9},args,n):undefined;if(wet&&[wet.start,wet.end].some(v=>v<0||v>9))fail(n,'Vocoder blend w must be 0–9.');
      const index=resolve(n.index,args,n);if([index.start,index.end].some(value=>value<0||value>20))fail(n,'FM index i must be between 0 and 20.');
      if (modulation && [modulation.start,modulation.end].some(v=>v<.1||v>12000)) fail(n,'FM modulator frequency must be 0.1–12000 Hz.');
      const add = (time: number, node?: NoteEvent['node']) => {
        const duration=n.durationChoices?n.durationChoices[Math.min(n.durationChoices.length-1,Math.floor(durationForCycle([0,n.durationChoices.length],result.seed,result.events.length,cycle)))]:n.durationRange?durationForCycle(n.durationRange,result.seed,result.events.length,cycle):n.duration;
        if (result.events.length >= MAX_EVENTS) fail(n, `Score exceeds the ${MAX_EVENTS}-event budget.`);
        const ratio = node && !map && (n.wave !== 'n' || n.chord) && n.wave!=='i' ? 2 ** (((node.y + 1) * 12) / 12) : 1;
        const randomRange=n.freqRange?.map(f=>Math.min(20000,f*ratio)) as [number,number]|undefined;
        const randomEndRange=n.freqEndRange?.map(f=>Math.min(20000,f*ratio)) as [number,number]|undefined;
        const e: NoteEvent = { ...range, id: result.events.length, soli: isSoli, t: time, dur: duration,...(n.sample?{sample:n.sample}:{}),...(n.chord?{chord:n.chord}:{}),...(n.lyrics?{lyrics:n.lyrics}:{}),...(n.durationRange?{durationRange:n.durationRange}:{}),...(n.durationChoices?{durationChoices:n.durationChoices}:{}), ...(n.wave==='i'?{inputChannel:freq.start}:{}),wave:n.waveOptions?timbreForCycle(n.waveOptions,result.seed,result.events.length,0):n.wave,...(n.waveOptions?{waveOptions:n.waveOptions}:{}),
          ...(randomRange?{freqRange:randomRange}:{}),...(randomEndRange?{freqEndRange:randomEndRange}:{}),...(n.freqRandomSweep?{freqRandomSweep:true,freqSweepFollowsGate:n.freqSweepFollowsGate}:{}),
          freq: { ...freq, start: Math.min(20000, freq.start * ratio), end: Math.min(20000, freq.end * ratio),...(freq.points?{points:freq.points.map(p=>({...p,value:Math.min(20000,p.value*ratio)}))}:{}) },
          volume:n.wave==='i'?{...volume,start:volume.start*(inputGains[freq.start]??1),end:volume.end*(inputGains[freq.start]??1),points:volume.points?.map(p=>({...p,value:p.value*(inputGains[freq.start]??1)}))}:volume, pan: node&&!map&&!n.panExplicit ? { start: node.x, end: node.x, duration: 0 } : pan,
          ...(n.spatial?{spatial:resolveSpatial(n.spatial,args,n,duration)}:node&&result.room&&result.speakers&&!n.panExplicit?{spatial:{mode:'xyz' as const,values:[node.x,node.y,node.z].map(value=>({start:value,end:value,duration:0}))}}:{}),envelope: n.envelope,...(wet?{vocoderMix:n.wet?.followGate?{...wet,duration}:wet}:{}),delay, filter,...(n.filterType&&n.filterType!=='lowpass'?{filterType:n.filterType}:{}),...(n.filterQ?{filterQ:n.filterQ}:{}),...(n.vowels?{vowels:n.vowels}:{}), chop:chop?.start,...(chop?.duration?{chopRamp:chop}:{}), reverb:Math.max(reverb.start,reverb.end,...(reverb.points?.map(p=>p.value)??[])),...(reverb.duration?{reverbRamp:reverb}:{}),...(n.roomSize!==undefined?{roomSize:n.roomSize}:{}), modulation, modulatorWave:n.modulatorWave,...(subModulators?{subModulators}:{}),...(n.conv?{conv:n.conv}:{}), index, traces: control ? [control, range] : [range], node,...(node?{axisMap:map??'pov',axisHolds:(map??'pov').split('').map((target,axis,targets)=>target!=='_'&&targets.lastIndexOf(target)!==axis?'overridden':target==='p'&&n.panExplicit?'manual':target==='o'&&(n.wave==='n'||n.wave==='i')?'noise/input':target==='g'&&(n.wave==='n'||n.wave==='i')?'noise/input':target==='i'&&!modulation&&!(map??'pov').includes('g')?'no FM':'')} :{}),soundRange:{from:n.from,to:n.to},...(n.panRandom?{panRandom:n.panRandom}:{}) };
        if(node){
          const route=map??'pov',routedVolume=e.volume;
          for(let axis=0;axis<3;axis++){const coordinate=[node.x,node.y,node.z][axis],unit=(coordinate+1)/2,target=route[axis];
            const scalar=(value:number):Ramp=>({start:value,end:value,duration:0});
            if(target==='p'&&!n.panExplicit)e.pan=scalar(coordinate);else if(target==='o'&&n.wave!=='n'&&n.wave!=='i')e.freq={...e.freq,start:Math.min(12000,freq.start*2**(coordinate+1)),end:Math.min(12000,freq.end*2**(coordinate+1)),...(freq.points?{points:freq.points.map(p=>({...p,value:Math.min(12000,p.value*2**(coordinate+1))}))}:{})};
            else if(target==='v')e.volume={...routedVolume,start:routedVolume.start*unit,end:routedVolume.end*unit,points:routedVolume.points?.map(p=>({...p,value:p.value*unit}))};
            else if(target==='g'&&n.wave!=='n'&&n.wave!=='i')e.generatorMix=Math.max(0,Math.min(9,unit*9));else if(target==='r'){e.reverb=unit*9;e.reverbRamp=undefined;}else if(target==='f')e.filter=scalar(unit*9);else if(target==='h'){e.chop=unit*9;e.chopRamp=undefined;}else if(target==='d')e.delay=scalar(.001*8000**unit);else if(target==='i')e.index=scalar(unit*20);
          }
        }
        if(node&&tuning&&!n.chord&&n.wave!=='n'&&n.wave!=='i'){e.freq={...e.freq,start:quantizeHz(e.freq.start,tuning,root),end:quantizeHz(e.freq.end,tuning,root),...(e.freq.points?{points:e.freq.points.map(p=>({...p,value:quantizeHz(p.value,tuning!,root)}))}:{})};}
        if(node&&n.chord){const allowed=[...new Set([...n.chord.tones,n.chord.bass])];const snap=(hz:number)=>{const midi=69+12*Math.log2(hz/440),notes=allowed.flatMap(t=>Array.from({length:10},(_,octave)=>12*(octave+1)+t));const note=notes.reduce((best,note)=>Math.abs(note-midi)<Math.abs(best-midi)?note:best);return 440*2**((note-69)/12);};e.freq={...e.freq,start:snap(e.freq.start),end:snap(e.freq.end),points:e.freq.points?.map(p=>({...p,value:snap(p.value)}))};}
        if(node?.capsule&&e.modulation){const start=e.freq.start/freq.start,end=e.freq.end/freq.end;e.modulation={...e.modulation,start:Math.min(12000,e.modulation.start*start),end:Math.min(12000,e.modulation.end*end),points:e.modulation.points?.map(p=>({...p,value:Math.min(12000,p.value*start)}))};}
        const hasControlPath=[n.freq,n.volume,n.pan,n.index,n.filter,n.delay,n.modulation,n.chop,n.reverb,n.wet].some(s=>s?.contour?.control||s?.func);
        const fit=(r:Ramp,s:Setting|undefined):Ramp=>(n.gateExplicit||hasControlPath)&&s?.followGate?{...r,duration,...(r.points?{points:r.points.map(p=>({...p,time:r.duration?p.time*duration/r.duration:0}))}:{})}:r;
        e.freq=fit(e.freq,n.freq);e.volume=fit(e.volume,n.volume);e.pan=fit(e.pan,n.pan);e.index=fit(e.index,n.index);
        if(e.filter)e.filter=fit(e.filter,n.filter);if(e.delay)e.delay=fit(e.delay,n.delay);if(e.modulation)e.modulation=fit(e.modulation,n.modulation);if(e.chopRamp)e.chopRamp=fit(e.chopRamp,n.chop);if(e.reverbRamp)e.reverbRamp=fit(e.reverbRamp,n.reverb);
        if(randomRange||randomEndRange)e.freq=frequencyRampForCycle(e,result.seed,cycle);
        if(n.panRandom)e.pan=panForCycle(pan,n.panRandom,result.seed,e.id,cycle,duration);
        if (time + (n.durationRange?.[1]??duration) > MAX_TIME_SECONDS) fail(n, 'Cycle exceeds the 86400-second budget.');
        result.events.push(e); finish = Math.max(finish, time + duration);
      };
      if(n.wave==='i'&&growthMode)fail(n,'Keep input channels beside growth voices, in a separate expression.');
      if (growthMode) {
        const instance=growthInstance++,firstGrowthEvent=result.events.length;
        const generator = createGenerator(growthMode, growthMode==='boids'?{ agents: count, ...boids!, cap: 512 }:{ mu, spread, cap: 512, seeds: 2 }, result.seed);
        const born:{node:NonNullable<NoteEvent['node']>;generation:number}[]=[];
        for(let i=0;i<count;i++){const step=generator.step();for(const node of step.born)born.push({node:{...node},generation:i});}
        const ordered=traverseNodes(born.map(n=>n.node),walk);
        for(let i=0;i<ordered.length;i++){const node=ordered[i],generation=walk==='born'?born.find(b=>b.node.id===node.id)!.generation:i;add(base+n.offset+generation*Math.max(.06,n.duration*.8),node);}
        const cells=result.events.slice(firstGrowthEvent);for(const event of cells)event.growthInstance=instance;
        if(growthMode==='apomixis'&&!apomicticScopeDepth)alignApomicticMotif(cells);
      } else add(base + n.offset);
    }
    return finish;
  };
  try {
    const reader = new Reader(normalizeScoreSeparators(source)); const ast = reader.nodes();
  for(const node of ast)if(node.kind==='definition'&&node.points)functions.set(node.name,node.points);
  const rooms=ast.filter((n):n is Ast&{kind:'room'}=>n.kind==='room');if(rooms.length>1)fail(rooms[1],'Declare one room per score.');if(rooms.length)result.room=rooms[0].room;
  const presetNodes=ast.filter((n):n is Ast&{kind:'speakerPreset'}=>n.kind==='speakerPreset');
  const layoutNodes=ast.filter((n):n is Ast&{kind:'speakers'}=>n.kind==='speakers');
  if(layoutNodes.length+presetNodes.length>1)fail(layoutNodes[1]??presetNodes[0],'Declare one speaker layout per score.');if(presetNodes.length){const p=speakerPreset(presetNodes[0].key,result.room);result.speakers=p.speakers;result.speakerLayout={key:p.key,name:p.name,family:p.family,channelMask:p.channelMask};}
  if(layoutNodes.length){result.speakers=layoutNodes[0].speakers.map(s=>layoutNodes[0].compact&&result.room?{...s,x:s.x*result.room[0]/2,y:s.y*result.room[1]/2,z:s.z*result.room[2]/2}:{...s});}

    if (reader.p < source.length) throw new SyntaxIssue(reader.p, reader.p + 1, 'Unexpected closing parenthesis.');
    for(const n of ast)if(n.kind==='config'&&n.future){if(!ast.some(a=>a.kind==='definition'&&a.name===n.future!.name))fail(n,'Future target must be a named expression.');futures.push(n.future);}
    const scoreEnd=emit(ast, 0);
    for(const cue of result.hydra??[]){
      const visit=(value:unknown):void=>{if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(visit);return;}const node=value as {k?:string;name?:string;from?:number;to?:number};
        if(node.k==='sig'&&node.name!.length>1&&!/^f[0-7]$/.test(node.name!)){const name=node.name!.replace(/\.[oa]$/,'');if(!defs.has(name))fail({from:node.from!,to:node.to!},`$${name} needs a named expression ${name}=(...) in the score.`);}
        for(const child of Object.values(node))visit(child);};
      visit(cue.program.statements);
    }if(result.events.some(e=>e.feedbackBus!==undefined&&e.spatial))fail(result.events.find(e=>e.feedbackBus!==undefined&&e.spatial)!,'Place spatial p on an outer bus around the feedback circuit, not on its internal excitation.');if(usedGrowthModes.size>1)result.generator='mixed';
    if(result.events.some(e=>e.soli)){
      result.events=result.events.filter(e=>e.soli);
    }
    result.events.sort((a,b) => a.t - b.t || a.id - b.id);
    if(result.period!==undefined){
      if(ast.filter(n=>!['view','hydra','config','control','definition','speakers','speakerPreset','room','title'].includes(n.kind)).length!==1)fail({from:0,to:source.length},'A timed root loop must contain all musical actions.');
      if(result.feedback.length||result.outputBuses.length)fail({from:0,to:source.length},'Timed recurrence of feedback circuits is not supported yet.');
      if(result.events.some(e=>e.envelope!=='off'))fail({from:0,to:source.length},'Timed overlapping recurrence currently requires e0; shape the voice with v instead.');
      if(result.events.some(e=>e.t>=result.period!))fail({from:0,to:source.length},'Recurring note onsets must be before the loop period.');
      if(result.events.reduce((sum,e)=>sum+Math.ceil((e.durationRange?.[1]??e.dur)/result.period!),0)>48)fail({from:0,to:source.length},'Recurring overlap exceeds 48 voices.');
    }
    if (!result.events.length && !allowSilence) throw new SyntaxIssue(0, Math.min(1, source.length), 'Write a sound, e.g. s220\'1.');
    const boundaries=result.events.flatMap(e=>[{t:e.t,delta:1},{t:e.t+(e.durationRange?.[1]??e.dur),delta:-1}]).sort((a,b)=>a.t-b.t||a.delta-b.delta);
    let polyphony=0;for(const boundary of boundaries){polyphony+=boundary.delta;if(polyphony>48)throw new SyntaxIssue(0,Math.min(1,source.length),'Score exceeds 48 simultaneous voices.');}
    if(result.events.some(e=>e.durationRange)||futures.length)result.randomTimeSource=source;
    result.duration = Math.max(scoreEnd,...result.events.map(e => e.t + e.dur),...result.feedback.map(c=>c.t+c.dur),...result.outputBuses.map(b=>b.t+b.dur));
    result.sections?.sort((a,b)=>a.t-b.t||a.from-b.from);result.tempos?.sort((a,b)=>a.t-b.t||a.from-b.from);
    return result;
  } catch (e) {
    if (!(e instanceof SyntaxIssue)) throw e;
    return { ...result, events: [],feedback:[],outputBuses:[],period:undefined, duration: 0, diagnostics: [{ from: e.from, to: e.to, message: e.message }] };
  }
}
export async function sha256(text: string): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function eventData(score: CompiledScore) {
  const busData=(index:number):unknown=>{const {id,from,to,parent,...bus}=score.outputBuses[index];return {...bus,...(parent!==undefined?{parent:busData(parent)}:{})};};
  return score.events.map(({id,voiceName,from,to,traces,node,gateLevel,soundRange,growthInstance,axisMap,axisHolds,lSegment,symbol,generation,symbolIndex,lSystemIndex,originId,feedbackBus,outputBus,soli,...musical})=>{
    let feedback;
    if(feedbackBus!==undefined){const {id,from,to,outputBus,...c}=score.feedback[feedbackBus];feedback={...c,...(outputBus!==undefined?{outputBus:busData(outputBus)}:{})};}
    return {...musical,...(score.room?{room:score.room}:{}),...(score.speakerLayout?{speakerLayout:score.speakerLayout}:{}),...(score.speakers?{speakers:score.speakers}:{}),...(score.period!==undefined?{period:score.period}:{}),...(feedback?{feedback}:{}),...(outputBus!==undefined?{outputBus:busData(outputBus)}:{})};
  });
}
