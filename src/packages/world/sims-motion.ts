// SPDX-License-Identifier: 0BSD
// Fixed-step spring/oscillator surrogate with gravity and floor/room contacts.
import type {World,Prop,Vec3} from './model';
import {simsModel,simsPose,rotateVector,type SimsPose} from './sims';
type State={step:number;root:Vec3;velocity:Vec3;angles:number[];rates:number[]};
const DT=1/60,copy=(s:State):State=>({...s,root:[...s.root],velocity:[...s.velocity],angles:[...s.angles],rates:[...s.rates]});
function bounds(poses:SimsPose[],scale:number){
 const min:Vec3=[Infinity,Infinity,Infinity],max:Vec3=[-Infinity,-Infinity,-Infinity];
 for(const pose of poses)for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
  const corner=rotateVector([pose.size[0]*x/2,pose.size[1]*y/2,pose.size[2]*z/2],pose.rotation);
  for(let k=0;k<3;k++){const v=(pose.position[k]+corner[k])*scale;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);}
 }return {min,max};
}
class Motion {
 readonly model:ReturnType<typeof simsModel>;readonly scale:number;
 private state:State;private frames=new Map<number,State>();private checkpoints=new Map<number,State>();
 constructor(private prop:Prop,private roomSize:Vec3,seed:number){
  this.model=simsModel(prop.sims??{generations:4,population:8},seed);this.scale=prop.size/(2*this.model.radius);
  this.state=this.initial();this.frames.set(0,copy(this.state));
 }
 private initial():State{return {step:0,root:[...this.prop.position],velocity:[0,0,0],angles:this.model.genome.segments.map(s=>s.amplitude*Math.sin(s.phase)+s.offset),rates:this.model.genome.segments.map(()=>0)};}
 private step(){
  const s=this.state,t=s.step*DT,oldBounds=bounds(simsPose(this.model.genome,t,s.angles),this.scale),contact=s.root[1]+oldBounds.min[1]<=.002;
  s.velocity[1]-=9.8*DT;
  for(let i=1;i<s.angles.length;i++){
   const segment=this.model.genome.segments[i],target=segment.amplitude*Math.sin(2*Math.PI*segment.frequency*t+segment.phase)+segment.offset,torque=40*(target-s.angles[i])-5*s.rates[i];
   s.rates[i]=(s.rates[i]+torque*DT)*.98;s.angles[i]=Math.max(-1.8,Math.min(1.8,s.angles[i]+s.rates[i]*DT));
   if(contact){const axis=segment.axis==='z'?0:2;s.velocity[axis]+=torque*.03*Math.sin(s.angles[i])*segment.side*this.scale*DT;}
  }
  for(const axis of [0,2])s.velocity[axis]*=contact?.92:.999;
  for(let k=0;k<3;k++)s.root[k]+=s.velocity[k]*DT;
  const nextBounds=bounds(simsPose(this.model.genome,t+DT,s.angles),this.scale);
  for(let k=0;k<3;k++){
   const lo=-nextBounds.min[k],hi=this.roomSize[k]-nextBounds.max[k];
   if(lo>hi){s.root[k]=this.roomSize[k]/2;s.velocity[k]=0;continue;}
   if(s.root[k]<lo){s.root[k]=lo;s.velocity[k]=Math.abs(s.velocity[k])*(k===1?.15:.6);}
   else if(s.root[k]>hi){s.root[k]=hi;s.velocity[k]=-Math.abs(s.velocity[k])*.6;}
  }
  s.step++;this.frames.set(s.step,copy(s));if(this.frames.size>32)this.frames.delete(this.frames.keys().next().value!);
  if(s.step%120===0){this.checkpoints.set(s.step,copy(s));if(this.checkpoints.size>64)this.checkpoints.delete(this.checkpoints.keys().next().value!);}
 }
 sample(time:number){
  if(!Number.isFinite(time))throw Error('Sims time must be finite.');const step=Math.floor(Math.max(0,time)/DT+1e-8);
  let sampled=this.frames.get(step);
  if(!sampled){
   if(this.state.step>step){let start=this.initial();for(const checkpoint of this.checkpoints.values())if(checkpoint.step<=step&&checkpoint.step>start.step)start=checkpoint;this.state=copy(start);}
   while(this.state.step<step)this.step();sampled=this.state;
  }
  return {root:[...sampled.root] as Vec3,poses:simsPose(this.model.genome,step*DT,sampled.angles),model:this.model,scale:this.scale};
 }
}
const motions=new Map<string,Motion>();
/** One deterministic trajectory shared by Three, Canvas, live DBAP and offline automation. */
export function simsFrame(world:World,prop:Prop,time:number,seed=3181){
 const size=world.rooms.find(r=>r.id===prop.room)!.size,key=JSON.stringify([prop.sims,prop.position,prop.size,size,seed]);
 if(!motions.has(key)){if(motions.size>=256)motions.delete(motions.keys().next().value!);motions.set(key,new Motion(prop,size,seed));}
 return motions.get(key)!.sample(time);
}
