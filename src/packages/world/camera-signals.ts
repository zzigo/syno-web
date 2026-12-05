// SPDX-License-Identifier: 0BSD
// Camera → sound: the values behind @cam.… and @shot.… (src/core/cam-signals.ts), all 0…1.
// cam  = the camera on screen (the director's shot, or yours with WASD / drag): performed, live.
// shot = the camera cam[] writes, even while you fly: composed, the same at every playback.
import type {World,Vec3} from './model';
import {emitterPosition} from './listening';
import {directedFrame} from './camera-direction';
import {roomAt,worldPoint} from './geometry';
import {hitAt} from './motion';
import {groundAt} from './terrain';
import {voxelAtPoint} from './voxel';
export interface CamPose {position:Vec3;yaw:number;pitch:number}
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
/** Speed, turning and cuts need memory: one tracker per source, smoothed. */
export class CamTracker {
 private last?:{pose:CamPose;t:number};private shot=-1;speed=0;turn=0;cutAt=-Infinity;
 update(pose:CamPose,t:number,shot?:number){
  if(this.last&&t>this.last.t){
   const dt=Math.min(.25,t-this.last.t),[a,b]=[this.last.pose,pose];
   const v=Math.hypot(b.position[0]-a.position[0],b.position[1]-a.position[1],b.position[2]-a.position[2])/dt;
   let dyaw=b.yaw-a.yaw;dyaw=Math.atan2(Math.sin(dyaw),Math.cos(dyaw));const w=Math.hypot(dyaw,b.pitch-a.pitch)/dt;
   const k=1-Math.exp(-dt/.12);this.speed+=(v-this.speed)*k;this.turn+=(w-this.turn)*k;
  }else if(this.last&&t<this.last.t){this.speed=0;this.turn=0;} // the loop came round
  if(shot!==undefined&&shot!==this.shot){if(this.shot>=0)this.cutAt=t;this.shot=shot;}
  this.last={pose,t};
 }
 cut(t:number){return t>=this.cutAt?Math.exp(-(t-this.cutAt)/.4)*(t-this.cutAt<2?1:0):0;}
}
/** Values for the keys a score needs, e.g. "cam.speed", "shot.near:3". */
export function camSignalValues(world:World,keys:readonly string[],sources:{cam:{pose:CamPose;tracker:CamTracker};shot:{pose:CamPose;tracker:CamTracker}},time:number,seed=3181,room=world.player.room){
 const out:Record<string,number>={},range=world.hearing?.range??12;
 const sounding=world.props.map((p,i)=>({p,i})).filter(({p})=>p.sound||p.parts?.length||p.listen);
 const forward=(pose:CamPose):Vec3=>[Math.sin(pose.yaw)*Math.cos(pose.pitch),Math.sin(pose.pitch),-Math.cos(pose.yaw)*Math.cos(pose.pitch)];
 const relation=(pose:CamPose,index:number)=>{const at=emitterPosition(world,index,time,seed);if(!at)return {near:0,facing:0};
  const d=[at[0]-pose.position[0],at[1]-pose.position[1],at[2]-pose.position[2]],dist=Math.hypot(...d)||1e-6,f=forward(pose);
  return {near:clamp(1-dist/range),facing:clamp((f[0]*d[0]+f[1]*d[1]+f[2]*d[2])/dist)};};
 for(const key of keys){
  const [head,prop]=key.split(':'),[source,signal]=head.split('.') as ['cam'|'shot',string];
  if(source!=='cam'&&source!=='shot'){out[key]=entitySignalAt(world,source,signal,time,seed);continue;}
  const {pose,tracker}=sources[source];
  let value=0;
  switch(signal){
   case 'speed':value=clamp(1-Math.exp(-tracker.speed/2.5));break; // walking ≈ .33, Shift (10 m/s) ≈ 1
   case 'turn':value=clamp(tracker.turn/3);break;
   case 'yaw':value=(1-Math.cos(pose.yaw))/2;break;
   case 'pitch':value=clamp((pose.pitch+Math.PI/2)/Math.PI);break;
   case 'x':case 'y':case 'z':{const id=roomAt(world,pose.position,room),r=world.rooms.find(q=>q.id===id)??world.rooms[0],o=worldPoint(world,r.id,[0,0,0]),k='xyz'.indexOf(signal);value=clamp((pose.position[k]-o[k])/r.size[k]);break;}
   case 'near':case 'facing':{
    if(prop!==undefined)value=relation(pose,Number(prop))[signal];
    else{const all=sounding.map(({i})=>relation(pose,i));value=all.length?(signal==='near'?Math.max(...all.map(r=>r.near)):all.reduce((best,r)=>r.near>best.near?r:best,all[0]).facing):0;}
    break;}
   case 'cut':value=tracker.cut(time);break;
   case 'ground':case 'slope':case 'above':{const id=roomAt(world,pose.position,room),r=world.rooms.find(q=>q.id===id)??world.rooms[0],g=groundAt(world,r.id,pose.position[0],pose.position[2],time),cell=voxelAtPoint(world,[pose.position[0],pose.position[1]-.3,pose.position[2]],time,seed);
    const height=Math.max(g.height,cell?.top??-Infinity),floor=r.origin?.[1]??0;
    value=signal==='ground'?clamp((height-floor)/r.size[1]):signal==='slope'?clamp(g.slope):clamp((pose.position[1]-height)/10);break;}
  }
  out[key]=value;
 }
 return out;
}
/** The directed pose at this time (cam[]), or undefined when the world has no camera. */
export function shotPose(world:World,time:number,seed=3181){const frame=directedFrame(world,time,seed);return frame?{pose:frame.camera as CamPose,shot:frame.shot}:undefined;}
/** @name.signal: what an entity does on the score clock (deterministic: move[], path[], klee pens, sims). */
export function entitySignalAt(world:World,name:string,signal:string,time:number,seed=3181){
 const index=world.props.findIndex(p=>p.name===name);if(index<0)return 0;const prop=world.props[index];
 const at=(t:number)=>emitterPosition(world,index,Math.max(0,t),seed)??worldPoint(world,prop.room,prop.position);
 switch(signal){
  case 'speed':{const a=at(time-.025),b=at(time+.025);return clamp(1-Math.exp(-Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.05/2.5));}
  case 'hit':return prop.move?hitAt(world,prop,time):0;
  case 'x':case 'y':case 'z':{const k='xyz'.indexOf(signal),r=world.rooms.find(q=>q.id===prop.room)??world.rooms[0],o=worldPoint(world,r.id,[0,0,0]);return clamp((at(time)[k]-o[k])/r.size[k]);}
 }
 return 0;
}
