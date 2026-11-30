import {chordRanges} from './chords';
import type {Ramp} from './types';
export type SequenceMode='continuous'|'articulated'|'spatial';
export interface ScrubStep {pos:number;hold?:number;speed?:number;rest?:boolean}
export interface SampleSpec {repo?:string;name:string;index?:number;url?:string;scrub?:ScrubStep[]}
export interface Cell {sample?:SampleSpec;chordExpression?:import('./chord-expressions').ChordExpression;chordRef?:string;chord?:import('./chords').Chord;from?:number;to?:number;value?:number;end?:number;endDegree?:boolean;endOctave?:number;parameter?:number;random?:boolean;randomBounds?:[number,number];randomOpen?:[boolean,boolean];randomChoices?:number[];degree?:boolean;octave?:number;rest?:boolean;children?:Cell[];layers?:Cell[][];gap?:number;delay?:number;reverb?:number;filter?:number;volume?:number;pan?:number;chop?:number}
export interface Sequence {cells:Cell[];layers?:Cell[][]}
export function hasChords(sequence?:Sequence):boolean{return !!sequence?.cells.some(c=>c.chord||c.chordRef||c.chordExpression||c.children&&hasChords({cells:c.children})||c.layers?.some(l=>hasChords({cells:l})))||!!sequence?.layers?.some(l=>hasChords({cells:l}));}
export function hasSamples(sequence?:Sequence):boolean{return !!sequence?.cells.some(c=>c.sample||c.children&&hasSamples({cells:c.children})||c.layers?.some(l=>hasSamples({cells:l})))||!!sequence?.layers?.some(l=>hasSamples({cells:l}));}
export interface SeqLeaf {sample?:SampleSpec;chordExpression?:import('./chord-expressions').ChordExpression;chordRef?:string;chord?:import('./chords').Chord;from?:number;to?:number;value?:number;end?:number;endDegree?:boolean;endOctave?:number;parameter?:number;random?:boolean;randomBounds?:[number,number];randomOpen?:[boolean,boolean];randomChoices?:number[];degree?:boolean;octave?:number;rest?:boolean;at:number;dur:number;index:number;layer?:number;delay?:number;reverb?:number;filter?:number;volume?:number;pan?:number;chop?:number}
export function sequenceLeaves(sequence:Sequence,step:number,spatial=false,shift=0):SeqLeaf[]{
 const leaves:SeqLeaf[]=[];let serial=0;
 const walkLayer=(cells:Cell[],at:number,span:number,nested:boolean,layerIdx=0)=>{
  const list=cells.flatMap(cell=>[...(spatial?Array.from({length:cell.gap??0},()=>({rest:true} as Cell)):[]),cell]);
  if(!list.length)throw Error('A sequence cannot be empty.');let time=at;const unit=nested?span/list.length:step;
  const rotated=list.map((_,i)=>list[((i-shift)%list.length+list.length)%list.length]);
  for(const cell of rotated){
    if(cell.layers?.length&&cell.layers.length>1){
      for(let li=0;li<cell.layers.length;li++)walkLayer(cell.layers[li],time,unit,true,li);
    }else if(cell.children){
      walkLayer(cell.children,time,unit,true,layerIdx);
    }else{
      leaves.push({...cell,at:time,dur:unit,index:serial++,layer:layerIdx});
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
   walkLayer(sequence.cells,0,0,false,0);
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
 for(let i=0;i<source.length;i++){const c=source[i];if(c==='\n')comment=false;if(c==='#'&&!chords.some(r=>i>=r.from&&i<r.to))comment=true;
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
