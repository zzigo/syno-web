// SPDX-License-Identifier: 0BSD
// Pure control kernel, composed by hybrid-process.ts and the finite Y audio adapter.
export type Digits = readonly [number, number, number];
export interface HybridConfig {
  sensitivity: number; memorySeconds: number; plasticity: number;
  thresholdSeconds: number; reference: number; fadeSeconds: number;
  refractorySeconds: number; dt: number; regimes: number;
}
export interface HybridState {
  tick: number; q: number; x: number; m: number; theta: number;
  age: number; weights: readonly number[]; edge: -1 | 0 | 1;
}
const clip=(x:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const relax=(a:number,b:number,dt:number,tau:number)=>a+(b-a)*(-Math.expm1(-dt/tau));
export function hybridConfig(digits:Digits=[5,5,5],regimes=2):HybridConfig {
  if(digits.length!==3||digits.some(d=>!Number.isInteger(d)||d<0||d>9))
    throw new RangeError('Y requires three digits 0–9');
  if(!Number.isInteger(regimes)||regimes<2||regimes>16) throw new RangeError('2–16 regimes');
  const [s,m,p]=digits;
  return {sensitivity:s/9,memorySeconds:.1*100**(m/9),plasticity:p/9,
    thresholdSeconds:1.5,reference:.5,fadeSeconds:.14,refractorySeconds:.08,dt:.01,regimes};
}
export function initHybrid(c:HybridConfig):HybridState {
  validate(c);
  return {tick:0,q:0,x:c.reference,m:c.reference,theta:c.reference,age:0,
    weights:Array.from({length:c.regimes},(_,i)=>+(i===0)),edge:0};
}
function validate(c:HybridConfig){
  if(!Number.isInteger(c.regimes)||c.regimes<2||c.regimes>16||
     ![c.sensitivity,c.plasticity,c.reference].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||
     ![c.dt,c.memorySeconds,c.thresholdSeconds,c.fadeSeconds].every(x=>Number.isFinite(x)&&x>0)||
     !Number.isFinite(c.refractorySeconds)||c.refractorySeconds<0)
    throw new RangeError('Invalid hybrid config');
}
// No implicit RNG, wall clock, audio or UI access. Stimulus supplied per fixed tick.
export function stepHybrid(c:HybridConfig,s:HybridState,stimulus:number):HybridState {
  validate(c);
  if(!Number.isFinite(stimulus)) throw new RangeError('Nonfinite context');
  const x=clip(stimulus);
  const m=relax(s.m,x,c.dt,c.memorySeconds);
  const theta=clip(relax(s.theta,c.reference+c.plasticity*(m-c.reference),c.dt,c.thresholdSeconds));
  const h=(.19-.18*c.sensitivity)/(c.regimes-1);
  // Adjacent states only. Internal thresholds stay ordered, shift with context.
  const boundary=(k:number)=>clip((k+1)/c.regimes+theta-.5,h,1-h);
  let q=s.q;
  if(s.age+c.dt>=c.refractorySeconds){
    if(q<c.regimes-1&&x>=boundary(q)+h) q++;
    else if(q>0&&x<=boundary(q-1)-h) q--;
  }
  const edge=Math.sign(q-s.q) as -1|0|1;
  const weights=s.weights.map((w,i)=>relax(w,+(i===q),c.dt,c.fadeSeconds));
  return {tick:s.tick+1,q,x,m,theta,age:edge?0:s.age+c.dt,weights,edge};
}
export function autonomousStimulus(tick:number,dt:number):number {
  const t=tick*dt;
  return clip(.5+.3*Math.sin(2*Math.PI*.35*t)+.12*Math.sin(2*Math.PI*.07*t));
}
// Structural agency: an admissible proposal is not automatically adopted.
export interface GrowthBudget { maxNodes:number; maxDepth:number; maxPerTick:number }
export interface GrowthProposal { parent:string; depth:number; nodes:number; regime:number }
export interface GrowthFrame { nodes:number; acceptedThisTick:number; activeRegime:number; parents:ReadonlyMap<string,number> }
export function growthAllowed(b:GrowthBudget,f:GrowthFrame,p:GrowthProposal):boolean {
  const parentDepth=f.parents.get(p.parent);
  return [b.maxNodes,b.maxDepth,b.maxPerTick,f.nodes,f.acceptedThisTick,f.activeRegime,p.nodes,p.depth,p.regime].every(x=>Number.isSafeInteger(x)&&x>=0)
    &&parentDepth!==undefined&&p.depth===parentDepth+1&&p.nodes>0
    &&p.regime===f.activeRegime&&p.depth<=b.maxDepth
    &&f.nodes+p.nodes<=b.maxNodes&&f.acceptedThisTick+1<=b.maxPerTick;
}
