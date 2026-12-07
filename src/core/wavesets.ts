// SPDX-License-Identifier: 0BSD
import {rng} from '../vendor/fold-generators.js';
/**
 * Wavesets (de Campo, "Microsound", in The SuperCollider Book, ch. 16, pp. 491–503) as a genome.
 * A waveset runs from one ascending zero crossing to the next (zero crossing to the third,
 * counting both directions). D contiguous wavesets form a gene. Wishart's transformations
 * (table 16.1, p. 493) are the mutations; every operation is seeded, so a score reproduces its lineage.
 */
export interface WavesetOps {
  /** Tandem duplication: every gene repeated n times (waveset stretching, "pitch beads"). */
  repeat?:number;
  /** Bottleneck: keep one gene in every n. */
  shrink?:number;
  /** Deletion: each gene becomes silence with this probability. */
  omit?:number;
  /** Chromosomal inversion: each gene reversed in time. */
  reverse?:boolean;
  /** Mirror allele: each gene inverted in polarity. */
  invert?:boolean;
  /** Translocation: neighbouring genes trade places at random. */
  shuffle?:boolean;
  /** Point mutation: the shape becomes this wave, keeping each waveset's length and peak. */
  substitute?:'s'|'t'|'a'|'q';
  /** Polyploidy: copies read 2×, 3×… faster, layered inside each waveset at 1/k level. */
  harmonics?:number[];
  /** Regression to the mean, 0–1: each waveset converges toward its gene's average length and shape. */
  average?:number;
  /** Extra random mutation per gene, 0–1, drawn from the same set. */
  mutation?:number;
  /** Wavesets per gene. */
  gene?:number;
}
/** Cut points: 0, every ascending zero crossing, the end. Concatenating the pieces restores the input. */
export function wavesetCuts(x:Float32Array):number[]{
  const cuts=[0];for(let i=1;i<x.length;i++)if(x[i-1]<0&&x[i]>=0)cuts.push(i);
  if(cuts[cuts.length-1]!==x.length)cuts.push(x.length);return cuts;
}
export function wavesets(x:Float32Array):Float32Array[]{const cuts=wavesetCuts(x),out:Float32Array[]=[];for(let i=1;i<cuts.length;i++)if(cuts[i]>cuts[i-1])out.push(x.slice(cuts[i-1],cuts[i]));return out;}
const peakOf=(w:Float32Array)=>{let p=0;for(const v of w)p=Math.max(p,Math.abs(v));return p;};
const shape=(wave:'s'|'t'|'a'|'q',phase:number)=>wave==='s'?Math.sin(2*Math.PI*phase):wave==='t'?1-4*Math.abs(((phase+.75)%1)-.5):wave==='a'?2*((phase+.5)%1)-1:phase<.5?1:-1;
/** Linear resampling of one waveset to n samples. */
export function resample(w:Float32Array,n:number):Float32Array{const out=new Float32Array(Math.max(1,n));if(w.length<2){out.fill(w[0]??0);return out;}for(let i=0;i<out.length;i++){const x=i*(w.length-1)/Math.max(1,out.length-1),k=Math.floor(x),f=x-k;out[i]=w[k]+((w[Math.min(w.length-1,k+1)])-w[k])*f;}return out;}
function concat(parts:Float32Array[],cap:number):Float32Array{let n=0;for(const p of parts){n+=p.length;if(n>=cap)break;}const out=new Float32Array(Math.min(n,cap));let at=0;for(const p of parts){if(at>=out.length)break;out.set(p.subarray(0,Math.min(p.length,out.length-at)),at);at+=p.length;}return out;}
const OPS:((g:Float32Array[],r:()=>number)=>Float32Array[])[]=[
  g=>g.map(w=>w.slice().reverse()),
  g=>g.map(w=>w.map(v=>-v)),
  g=>[...g,...g],
  g=>g.map(w=>new Float32Array(w.length)),
  g=>g.map(w=>{const p=peakOf(w);return w.map((_,i)=>p*shape('s',i/w.length));}),
];
/** One generation: the mutations applied once to a genome. Output is capped at `cap` samples. */
export function mutate(x:Float32Array,ops:WavesetOps,seed:number,cap=48000*60):Float32Array{
  const random=rng(seed>>>0),sets=wavesets(x),size=Math.max(1,Math.round(ops.gene??1));
  let genes:Float32Array[][]=[];for(let i=0;i<sets.length;i+=size)genes.push(sets.slice(i,i+size));
  if(ops.shrink&&ops.shrink>1)genes=genes.filter((_,i)=>i%Math.round(ops.shrink!)===0);
  if(ops.shuffle)for(let i=0;i+1<genes.length;i++)if(random()<.5){[genes[i],genes[i+1]]=[genes[i+1],genes[i]];i++;}
  const out:Float32Array[]=[];
  for(const gene of genes){
    let g=gene;
    if(ops.average){const mean=Math.round(g.reduce((s,w)=>s+w.length,0)/g.length),avg=new Float32Array(mean);for(const w of g){const r=resample(w,mean);for(let i=0;i<mean;i++)avg[i]+=r[i]/g.length;}
      const a=Math.max(0,Math.min(1,ops.average));g=g.map(w=>{const n=Math.max(1,Math.round(w.length+(mean-w.length)*a)),own=resample(w,n),mid=resample(avg,n);return own.map((v,i)=>v+(mid[i]-v)*a);});}
    if(ops.substitute){const wave=ops.substitute;g=g.map(w=>{const p=peakOf(w);return w.map((_,i)=>p*shape(wave,i/w.length));});}
    if(ops.harmonics?.length){const ks=ops.harmonics;g=g.map(w=>{const o=new Float32Array(w.length);for(const k of ks)for(let i=0;i<w.length;i++)o[i]+=w[Math.floor((i*k)%w.length)]/k;const norm=ks.reduce((s,k)=>s+1/k,0);return o.map(v=>v/norm);});}
    if(ops.reverse)g=g.map(w=>w.slice().reverse());
    if(ops.invert)g=g.map(w=>w.map(v=>-v));
    if(ops.mutation&&random()<ops.mutation)g=OPS[Math.floor(random()*OPS.length)](g,random);
    if(ops.omit&&random()<ops.omit)g=g.map(w=>new Float32Array(w.length));
    const times=Math.max(1,Math.round(ops.repeat??1));
    for(let k=0;k<times;k++)out.push(...g);
  }
  return concat(out,cap);
}
/** Generation `generation` (1 = the source mutated once): each one mutates the previous output. */
export function lineage(x:Float32Array,ops:WavesetOps,seed:number,generation:number,cap=48000*60):Float32Array{
  let y=x;for(let g=1;g<=Math.max(1,generation);g++)y=mutate(y,ops,(seed^Math.imul(g,2654435761))>>>0,cap);return y;
}
/** D digit of W<N><U><D>: wavesets per gene. */
export const GENE_SIZES=[1,2,3,4,5,8,12,16,24,32];
