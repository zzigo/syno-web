import {chordRanges,isMusicalSharp} from './chords';
import type {Ramp} from './types';
import type {ArpNoteSpec} from './arp-note';
export type SequenceMode='continuous'|'articulated'|'spatial';
export interface ScrubStep {pos:number;/** `*`: the position is an argument, resolved at each call. */posParam?:number;hold?:number;speed?:number;stretch?:number;/** `p~pF` / `p~wF`: this step's algorithm, overriding !stretch. */stretchAlgorithm?:'wsola'|'paul';/** Paulstretch window, phase randomization and stereo spread; dynamic tags. */stretchWindow?:number;stretchPhase?:number;stretchSpread?:number;stretchFreeze?:boolean;/** `p:s>e` / `p:s^e`: speed glides to e across the step (linear / exponential). */speedEnd?:number;speedCurve?:'lin'|'exp';/** Seeded random brackets for any part of the step, drawn per event and loop. */random?:Partial<Record<'pos'|'hold'|'stretch'|'speed'|'speedEnd'|'window'|'phase'|'spread',import('./random-brackets').RandomSpec>>;rest?:boolean}
export interface SampleSpec {repo?:string;name:string;index?:number;url?:string;scrub?:ScrubStep[];slice?:{start:number;duration:number}}
/** A per-cell modifier that moves during the cell: 40f9>1 = filter 9 to 1 across that step. */
export interface ModifierSweep {end:number;exponential?:boolean}
export type ModifierSweeps = Partial<Record<'delay'|'reverb'|'filter'|'volume'|'pan'|'chop',ModifierSweep>>;
export interface Cell {sample?:SampleSpec;chordExpression?:import('./chord-expressions').ChordExpression;chordRef?:string;chord?:import('./chords').Chord;from?:number;to?:number;value?:number;end?:number;endDegree?:boolean;endOctave?:number;parameter?:number;random?:boolean;randomBounds?:[number,number];randomOpen?:[boolean,boolean];randomChoices?:number[];degree?:boolean;octave?:number;rest?:boolean;tie?:boolean;staccato?:boolean;accent?:boolean;/** Bare `v` / `v%40`: this cell is louder by that fraction of its real volume. 0.4 means +40%. */accentRatio?:number;/** Eighths that climb the mode under a held walk note, after its attack. */fillHz?:number[];children?:Cell[];layers?:Cell[][];gap?:number;weight?:number;/** Explicit meter gate on a top-level bar group, in seconds. */gate?:number;/** Local absolute duration exception inside a sample-instrument grid. */gridDuration?:number;delay?:number;reverb?:number;filter?:number;volume?:number;pan?:number;chop?:number;sweep?:ModifierSweeps;/** `( … )_`: one frequency sweep from the first to the last cell. */portamento?:boolean;/** `_1`…`_9`: fraction of the group span used by the sweep (9 = whole span). */portamentoAmount?:number;/** Quote portamento: glide each transition instead of one first→last sweep. */glide?:boolean;/** `(( … ))`: the cells connected without re-attacking. */legato?:boolean;/** A per-cell `'arp…` expansion; arpChance < 1 is a seeded conditional. */arp?:ArpNoteSpec;arpChance?:number;sampleSelectors?:string[]}
export interface Sequence {cells:Cell[];layers?:Cell[][];/** Sample-instrument cells written with per-note durations. */inlineDurations?:number[];/** Sum of explicit top-level bar gates, in seconds. */intrinsicDuration?:number}
/** One pitch point inside a legato group, relative to the group start. */
export interface SeqPathPoint {at:number;value:number;degree?:boolean;octave?:number;end?:number;endDegree?:boolean;endOctave?:number}
export function hasChords(sequence?:Sequence):boolean{return !!sequence?.cells.some(c=>c.chord||c.chordRef||c.chordExpression||c.children&&hasChords({cells:c.children})||c.layers?.some(l=>hasChords({cells:l})))||!!sequence?.layers?.some(l=>hasChords({cells:l}));}
export function hasSamples(sequence?:Sequence):boolean{return !!sequence?.cells.some(c=>c.sample||c.children&&hasSamples({cells:c.children})||c.layers?.some(l=>hasSamples({cells:l})))||!!sequence?.layers?.some(l=>hasSamples({cells:l}));}
export interface SeqLeaf {/** Written subdivision provenance, for Score beaming only. */scoreGroup?:{from:number;to:number;instance:number};sample?:SampleSpec;chordExpression?:import('./chord-expressions').ChordExpression;chordRef?:string;chord?:import('./chords').Chord;from?:number;to?:number;value?:number;end?:number;endDegree?:boolean;endOctave?:number;parameter?:number;random?:boolean;randomBounds?:[number,number];randomOpen?:[boolean,boolean];randomChoices?:number[];degree?:boolean;octave?:number;rest?:boolean;tie?:boolean;staccato?:boolean;accent?:boolean;accentRatio?:number;fillHz?:number[];at:number;dur:number;index:number;layer?:number;weight?:number;delay?:number;reverb?:number;filter?:number;volume?:number;pan?:number;chop?:number;sweep?:ModifierSweeps;portamento?:boolean;portamentoAmount?:number;glide?:boolean;legato?:boolean;arp?:ArpNoteSpec;arpChance?:number;sampleSelectors?:string[];sampleVowel?:string;sampleMode?:string;/** Legato pitch path, relative to `at`. */path?:SeqPathPoint[];/** A legato/portamento phrase: leaves of one group share this tag. */connect?:{id:number;kind:'portamento'|'legato'|'glide';end:number;amount?:number}}
export function sequenceLeaves(sequence:Sequence,step:number,spatial=false,shift=0):SeqLeaf[]{
 const leaves:SeqLeaf[]=[];let serial=0;let connectSerial=0;let scoreGroupSerial=0;
 const walkLayer=(cells:Cell[],at:number,span:number,nested:boolean,layerIdx=0,scoreGroup?:SeqLeaf['scoreGroup'])=>{
  const list=cells.flatMap(cell=>[...(spatial?Array.from({length:cell.gap??0},()=>({rest:true} as Cell)):[]),cell]);
  if(!list.length)throw Error('A sequence cannot be empty.');
  const rotated=list.map((_,i)=>list[((i-shift)%list.length+list.length)%list.length]);
  const hasWeights=rotated.some(c=>c.weight!==undefined&&c.weight!==1);
  const totalWeight=hasWeights?rotated.reduce((sum,c)=>sum+(c.weight??1),0):rotated.length;
  const layerSpan=nested?span:(rotated.length*step);
  let time=at;
  for(const cell of rotated){
    const w=cell.weight??1;
    const unit=nested?(hasWeights?(w/totalWeight)*span:(span/list.length)):(hasWeights?(w/totalWeight)*layerSpan:step);
    const connected=!!(cell.portamento||cell.legato);
    if(connected&&cell.children?.length){
      // The marked group still occupies ONE slot: its cells divide that slot,
      // then the emitter merges them into one event (sweep or legato path).
      const id=connectSerial++,kind=cell.glide?'glide' as const:cell.portamento?'portamento' as const:'legato' as const,before=leaves.length,end=time+unit,amount=kind!=='legato'?(cell.portamentoAmount??1):undefined;
      walkLayer(cell.children,time,unit,true,layerIdx);
      for(let i=before;i<leaves.length;i++)leaves[i].connect={id,kind,end,...(amount!==undefined?{amount}:{})};
      time+=unit;
      continue;
    }
    if(cell.layers?.length&&cell.layers.length>1){
      for(let li=0;li<cell.layers.length;li++)walkLayer(cell.layers[li],time,unit,true,li);
    }else if(cell.children){
      // A metered top-level group is a bar; its inner brackets are the
      // written subdivisions. Keep each execution distinct after repetition.
      const group=cell.gate===undefined&&cell.from!==undefined&&cell.to!==undefined
        ?{from:cell.from,to:cell.to,instance:scoreGroupSerial++}:scoreGroup;
      walkLayer(cell.children,time,unit,true,layerIdx,group);
    }else{
      leaves.push({...cell,at:time,dur:unit,index:serial++,layer:layerIdx,...(scoreGroup?{scoreGroup}:{})});
    }
    time+=unit;
  }
  return time;
 };
 if(sequence.layers?.length&&sequence.layers.length>1){
   const baseLength=sequence.cells.length||sequence.layers[0]?.length||1;
   const totalSpan=baseLength*step;
   for(let li=0;li<sequence.layers.length;li++)walkLayer(sequence.layers[li],0,totalSpan,true,li);
 }else{
   const hasWeights=sequence.cells.some(c=>c.weight!==undefined&&c.weight!==1);
   if(hasWeights){
     const totalSpan=sequence.cells.length*step;
     walkLayer(sequence.cells,0,totalSpan,true,0);
   }else{
     walkLayer(sequence.cells,0,0,false,0);
   }
 }
 leaves.sort((a,b)=>a.at-b.at||a.index-b.index);
 return leaves;
}
export function stepped(points:{time:number;value:number}[],duration:number):Ramp {return {start:points[0].value,end:points.at(-1)!.value,duration,points,step:true};}
export const growthCounts=[1,2,4,8,12,24,32,48,64,128];
export function compactGrowth(digits:string){if(!/^\d{3}$/.test(digits))throw Error('A growth shorthand has three digits: N/U/D.');const [n,u,d]=digits.split('').map(Number);return {count:growthCounts[n],mutation:u/9,spread:.1+2.9*d/9};}
export function traverseNodes<T extends {id:number;parent:number|null;x:number;y:number;z:number}>(nodes:T[],mode:string):T[]{
 if(mode==='born')return nodes;
 const children=new Map<number|null,T[]>();for(const node of nodes){const parent=nodes.some(n=>n.id===node.parent)?node.parent:null;children.set(parent,[...(children.get(parent)??[]),node]);}
 if(mode==='bfs'){const queue=[...(children.get(null)??[])],result:T[]=[];for(let i=0;i<queue.length;i++){result.push(queue[i]);queue.push(...children.get(queue[i].id)??[]);}return result;}
 if(mode==='dfs'){const result:T[]=[];const visit=(n:T)=>{result.push(n);for(const child of children.get(n.id)??[])visit(child);};for(const node of children.get(null)??[])visit(node);return result;}
 const result:T[]=[],available=new Set<number>();while(result.length<nodes.length){const eligible=nodes.filter(n=>!available.has(n.id)&&(n.parent===null||available.has(n.parent)||!nodes.some(p=>p.id===n.parent)));const last=result.at(-1);eligible.sort((a,b)=>last?Math.hypot(a.x-last.x,a.y-last.y,a.z-last.z)-Math.hypot(b.x-last.x,b.y-last.y,b.z-last.z):a.id-b.id);const node=eligible[0];if(!node)break;available.add(node.id);result.push(node);}return result;
}
/** Replace score-level behavior messages; local expression modes remain scoped. */
export function setSequenceMessage(source:string,mode:'sc'|'sa'|'sx'){
 let depth=0,comment=false,result='';const chords=chordRanges(source);
 for(let i=0;i<source.length;i++){const c=source[i];if(c==='\n')comment=false;if(c==='#'&&!isMusicalSharp(source,i,depth>0)&&!chords.some(r=>i>=r.from&&i<r.to))comment=true;
  if(!comment){if('([{'.includes(c))depth++;if(')]}'.includes(c))depth--;if(depth===0&&/^!s[cax]\b/.test(source.slice(i))){i+=2;continue;}}
  result+=c;
 }
 return `!${mode}\n`+result;
}

/**
 * Standard Bjorklund Euclidean rhythm generator: E(k, n) distributes k pulses over n steps as evenly as possible.
 * Returns boolean array of length n, where true represents a trigger and false represents a rest.
 * Optional rotation parameter offsets the pattern.
 */
export function euclideanPattern(k: number, n: number, rotation = 0): boolean[] {
  if (n <= 0) return [];
  if (k <= 0) return Array(n).fill(false);
  if (k >= n) return Array(n).fill(true);

  // Bjorklund algorithm
  let pattern: number[][] = [];
  for (let i = 0; i < n; i++) {
    pattern.push([i < k ? 1 : 0]);
  }

  let count0 = n - k;
  let count1 = k;

  while (count0 > 1 && count1 > 0) {
    const min = Math.min(count0, count1);
    for (let i = 0; i < min; i++) {
      pattern[i] = pattern[i].concat(pattern[pattern.length - 1 - i]);
    }
    pattern.splice(pattern.length - min, min);
    if (count1 <= count0) {
      count0 -= count1;
    } else {
      const nextCount1 = count0;
      count0 = count1 - count0;
      count1 = nextCount1;
    }
  }

  const flat = pattern.flat();
  const rotated = flat.map((_, i) => flat[((i - rotation) % n + n) % n]);
  return rotated.map(v => v === 1);
}

export interface TaleaStepNode {
  kind: 'hit' | 'accent' | 'rest' | 'tie' | 'random';
  weight: number;
  staccato?: boolean;
  chance?: number;
  /** Accent multiplier for `v` / `v%N`. Absent on `X`, which stays at 1.7×. */
  boost?: number;
  from?: number;
  to?: number;
  children?: TaleaStepNode[];
}

export interface FlatTaleaStep {
  kind: 'hit' | 'accent' | 'rest' | 'tie' | 'random';
  dur: number;
  offset: number;
  staccato?: boolean;
  chance?: number;
  boost?: number;
  from?: number;
  to?: number;
}

/**
 * Parses a Talea pattern string (e.g. `(x x .)4  x . x . [x .]`, `X . x. x_ ?`)
 * Supported tokens:
 *   `x` / `1`: normal attack (takes next Color event)
 *   `X`: accented attack (markedly louder, 1.7×)
 *   `v` / `v%40`: accent at a fraction of the written volume (bare `v` is +40%)
 *   `x.` / `X.`: staccato attack (shortened gate within the full step slot)
 *   `x_` / `X_`: attack followed immediately by a tied step (or standalone `_` / `-` tie)
 *   `.` / `~` / `0`: rest / silence (when standalone)
 *   `?` / `?1..9`: probabilistic hit (50% default, or 10%..90%)
 *   `( ... )N`: repeat group N times
 *   `[ ... ]`: subdivide one beat
 *   `x'3`: local duration weight of 3
 */
export function parseTaleaPattern(text: string, baseOffset = 0): TaleaStepNode[] {
  let p = 0;
  function parseSeq(): TaleaStepNode[] {
    const list: TaleaStepNode[] = [];
    while (p < text.length) {
      while (p < text.length && /[\s,]/.test(text[p])) p++;
      if (p >= text.length) break;

      if (text[p] === '[') {
        const openAt = p++;
        let depth = 1;
        const start = p;
        while (p < text.length && depth > 0) {
          if (text[p] === '[') depth++;
          else if (text[p] === ']') {
            depth--;
            if (depth === 0) break;
          }
          p++;
        }
        const inner = text.slice(start, p);
        if (p < text.length && text[p] === ']') p++;
        let weight = 1;
        if (text[p] === "'") {
          p++;
          const m = text.slice(p).match(/^\d+(?:\.\d+)?/);
          if (m) { weight = Number(m[0]); p += m[0].length; }
        }
        const sub = parseTaleaPattern(inner, baseOffset + start);
        list.push({ kind: 'hit', weight, children: sub, from: baseOffset + openAt, to: baseOffset + p });
      } else if (text[p] === '(') {
        p++;
        let depth = 1;
        const start = p;
        while (p < text.length && depth > 0) {
          if (text[p] === '(') depth++;
          else if (text[p] === ')') {
            depth--;
            if (depth === 0) break;
          }
          p++;
        }
        const inner = text.slice(start, p);
        if (p < text.length && text[p] === ')') p++;
        let rep = 1;
        const repM = text.slice(p).match(/^\d+/);
        if (repM) { rep = Number(repM[0]); p += repM[0].length; }
        let weight = 1;
        if (text[p] === "'") {
          p++;
          const m = text.slice(p).match(/^\d+(?:\.\d+)?/);
          if (m) { weight = Number(m[0]); p += m[0].length; }
        }
        const sub = parseTaleaPattern(inner, baseOffset + start);
        for (let r = 0; r < rep; r++) {
          for (const item of sub) {
            list.push({ ...item, weight: item.weight * weight });
          }
        }
      } else {
        const tokStart = p;
        const ch = text[p++];
        let kind: TaleaStepNode['kind'] = 'hit';
        let staccato = false;
        let chance: number | undefined;
        let boost: number | undefined;
        if (ch === 'X') kind = 'accent';
        else if (ch === 'v') {
          kind = 'accent';
          boost = 1.4;
          if (text[p] === '%') {
            const pct = text.slice(p + 1).match(/^\d+(?:\.\d+)?/);
            if (pct) {
              boost = 1 + Number(pct[0]) / 100;
              p += 1 + pct[0].length;
            }
          }
        }
        else if (ch === 'x' || ch === '1') kind = 'hit';
        else if (ch === '?') {
          kind = 'random';
          const dMatch = text.slice(p).match(/^[1-9](?!\d)/);
          if (dMatch) {
            chance = Number(dMatch[0]) / 10;
            p += 1;
          } else {
            chance = 0.5;
          }
        }
        else if (ch === '.' || ch === '~' || ch === '0') kind = 'rest';
        else if (ch === '_' || ch === '-') kind = 'tie';
        else continue;

        // Attached dot directly after x / X / ? => staccato articulation on this step!
        if ((kind === 'hit' || kind === 'accent' || kind === 'random') && text[p] === '.') {
          staccato = true;
          p++;
        }

        const tokEnd = p;
        let rep = 1;
        if (text[p] === ')') {
          p++;
          const repM = text.slice(p).match(/^\d+/);
          if (repM) { rep = Number(repM[0]); p += repM[0].length; }
        }
        let weight = 1;
        if (text[p] === "'") {
          p++;
          const m = text.slice(p).match(/^\d+(?:\.\d+)?/);
          if (m) { weight = Number(m[0]); p += m[0].length; }
        }
        for (let r = 0; r < rep; r++) {
          list.push({
            kind,
            weight,
            ...(staccato ? { staccato: true } : {}),
            ...(chance !== undefined ? { chance } : {}),
            ...(boost !== undefined ? { boost } : {}),
            from: baseOffset + tokStart,
            to: baseOffset + tokEnd,
          });
        }
      }
    }
    return list;
  }
  return parseSeq();
}

export function taleaTopWeight(nodes: TaleaStepNode[]): number {
  return nodes.reduce((sum, n) => sum + (n.weight || 1), 0);
}

/**
 * Flattens hierarchical Talea nodes into timed steps across `totalDur`.
 */
export function flattenTaleaPattern(nodes: TaleaStepNode[], totalDur: number, offset = 0): FlatTaleaStep[] {
  const totalWeight = nodes.reduce((sum, n) => sum + (n.weight || 1), 0);
  if (!totalWeight) return [];
  const result: FlatTaleaStep[] = [];
  let curr = offset;
  for (const n of nodes) {
    const stepDur = ((n.weight || 1) / totalWeight) * totalDur;
    if (n.children && n.children.length) {
      result.push(...flattenTaleaPattern(n.children, stepDur, curr));
    } else {
      result.push({
        kind: n.kind,
        dur: stepDur,
        offset: curr,
        ...(n.staccato ? { staccato: true } : {}),
        ...(n.chance !== undefined ? { chance: n.chance } : {}),
        ...(n.boost !== undefined ? { boost: n.boost } : {}),
        ...(n.from !== undefined ? { from: n.from } : {}),
        ...(n.to !== undefined ? { to: n.to } : {}),
      });
    }
    curr += stepDur;
  }
  return result;
}
