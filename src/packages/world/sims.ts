// SPDX-License-Identifier: 0BSD
// Inspired by the user's articulated-chain experiment and Sims' evolutionary approach.
// A seeded spring/oscillator surrogate, not a reproduction of the 1994 neural/rigid-body system.
import type {Vec3,SimsConfig} from './model';
export type Quaternion=[number,number,number,number];
export interface SimsSegment {size:Vec3;axis:'x'|'z';frequency:number;amplitude:number;phase:number;offset:number;side:number}
export interface SimsGenome {segments:SimsSegment[]}
export interface SimsPose {position:Vec3;rotation:Quaternion;size:Vec3}
function random(seed:number){let a=seed>>>0;return()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const copy=(g:SimsGenome):SimsGenome=>({segments:g.segments.map(s=>({...s,size:[...s.size]}))});
export function multiplyQuaternion(a:Quaternion,b:Quaternion):Quaternion{return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
export function rotateVector(v:Vec3,q:Quaternion):Vec3{const [x,y,z]=v,[qx,qy,qz,qw]=q,tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);return [x+qw*tx+qy*tz-qz*ty,y+qw*ty+qz*tx-qx*tz,z+qw*tz+qx*ty-qy*tx];}
/** Pure articulated pose; anchored at the score transform, without an independent audio clock. */
export function simsPose(genome:SimsGenome,time:number,angles?:number[]):SimsPose[]{
 const poses:SimsPose[]=[];
 for(const [i,s] of genome.segments.entries()){
  if(!i){poses.push({position:[0,0,0],rotation:[0,0,0,1],size:s.size});continue;}
  const parent=poses[i-1],angle=angles?.[i]??(s.amplitude*Math.sin(2*Math.PI*s.frequency*time+s.phase)+s.offset);
  const axis=s.axis==='x'?2:0,q:Quaternion=[0,0,0,Math.cos(angle/2)];q[axis]=Math.sin(angle/2);
  const rotation=multiplyQuaternion(parent.rotation,q),attach:Vec3=s.axis==='x'?[parent.size[0]/2*s.side,0,0]:[0,0,parent.size[2]/2*s.side];
  const extension:Vec3=s.axis==='x'?[s.size[0]/2*s.side,0,0]:[0,0,s.size[2]/2*s.side],a=rotateVector(attach,parent.rotation),b=rotateVector(extension,rotation);
  poses.push({position:parent.position.map((v,k)=>v+a[k]+b[k]) as Vec3,rotation,size:s.size});
 }return poses;
}
/** Fixed-step surrogate evaluates forward displacement under oscillator reaction, floor and friction. */
function fitness(genome:SimsGenome){
 let x=0,z=0,y=genome.segments[0].size[1]/2,vy=0,vx=0,vz=0;const dt=1/60,angles=genome.segments.map(()=>0),velocity=genome.segments.map(()=>0);
 for(let step=0;step<120;step++){
  const t=step*dt;vy-=9.8*dt;y+=vy*dt;const ground=genome.segments[0].size[1]/2;
  if(y<ground){y=ground;vy=Math.max(0,-vy*.3);vx*=.92;vz*=.92;}
  for(let i=1;i<genome.segments.length;i++){
   const s=genome.segments[i],target=s.amplitude*Math.sin(2*Math.PI*s.frequency*t+s.phase)+s.offset,torque=40*(target-angles[i])-5*velocity[i];
   velocity[i]=(velocity[i]+torque*dt)*.98;angles[i]=clamp(angles[i]+velocity[i]*dt,-1.8,1.8);
   const reaction=torque*.03*Math.sin(angles[i])*s.side;
   if(s.axis==='z')vx+=reaction*dt;else vz+=reaction*dt;
  }
  x+=vx*dt;z+=vz*dt;
 }return Math.max(0,x)+.05*Math.abs(z);
}
export function evolveSims(config:SimsConfig,scoreSeed=3181){
 if(!Number.isInteger(config.population)||config.population<2||config.population>16||!Number.isInteger(config.generations)||config.generations<0||config.generations>12)throw Error('Sims budget: 0–12 generations, 2–16 individuals.');
 const seed=config.seed??scoreSeed,rng=random(seed),segment=():SimsSegment=>({size:[.3+rng()*1.5,.2+rng()*.8,.3+rng()*1.2],axis:rng()<.5?'x':'z',frequency:.3+rng()*3,amplitude:.3+rng()*1.5,phase:rng()*Math.PI*2,offset:(rng()-.5)*.5,side:rng()<.5?1:-1});
 const genome=():SimsGenome=>({segments:Array.from({length:2+Math.floor(rng()*5)},segment)});
 let population=Array.from({length:config.population},genome),best:SimsGenome|undefined,bestFitness=-Infinity;const history:number[]=[];
 for(let generation=0;generation<=config.generations;generation++){
  const ranked=population.map(g=>({g,f:fitness(g)})).sort((a,b)=>b.f-a.f);
  if(ranked[0].f>bestFitness){bestFitness=ranked[0].f;best=copy(ranked[0].g);}history.push(bestFitness);
  if(generation===config.generations)break;
  const select=()=>{let winner=ranked[Math.floor(rng()*ranked.length)];for(let k=1;k<3;k++){const candidate=ranked[Math.floor(rng()*ranked.length)];if(candidate.f>winner.f)winner=candidate;}return winner.g;};
  const next=[copy(best!)];
  while(next.length<config.population){
   const a=select(),b=select(),n=Math.min(a.segments.length,b.segments.length),child:SimsGenome={segments:[]};
   for(let i=0;i<n;i++)child.segments.push(copy({segments:[rng()<.5?a.segments[i]:b.segments[i]]}).segments[0]);
   const longer=a.segments.length>b.segments.length?a:b;if(longer.segments.length>n&&rng()<.5)child.segments.push(copy({segments:[longer.segments[n]]}).segments[0]);
   for(const s of child.segments){for(let i=0;i<3;i++)if(rng()<.12)s.size[i]=clamp(s.size[i]+(rng()-.5)*.4,.15,2.5);if(rng()<.12)s.frequency=clamp(s.frequency+(rng()-.5)*.6,.1,5);if(rng()<.12)s.amplitude=clamp(s.amplitude+(rng()-.5)*.4,.05,2.5);if(rng()<.12)s.phase+=(rng()-.5)*.8;if(rng()<.04)s.side*=-1;}
   if(rng()<.06&&child.segments.length<8)child.segments.push(segment());if(rng()<.04&&child.segments.length>2)child.segments.splice(1+Math.floor(rng()*(child.segments.length-1)),1);next.push(child);
  }population=next;
 }
 const radius=best!.segments.reduce((sum,s)=>sum+Math.hypot(...s.size),0);
 return {genome:best!,fitness:bestFitness,history,seed,radius};
}
const cache=new Map<string,ReturnType<typeof evolveSims>>();
export function simsModel(config:SimsConfig,seed=3181){const key=JSON.stringify([config,seed]);if(!cache.has(key)){if(cache.size>=256)cache.delete(cache.keys().next().value!);cache.set(key,evolveSims(config,seed));}return cache.get(key)!;}
