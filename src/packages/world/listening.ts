import {simsFrame} from './sims-motion';
// SPDX-License-Identifier: 0BSD
import {dbapMetres,type Speaker} from '../../core/spatial';
import type {World,Vec3} from './model';
import {connectedRooms,worldPoint} from './geometry';
import {pathPose} from './path-motion';
import {kleePen} from './klee';
export interface WorldListener {room:string;position:Vec3;yaw:number}
export function spawnListener(world:World):WorldListener{return {...world.player,position:worldPoint(world,world.player.room,world.player.position),yaw:0};}
export function emitterPosition(world:World,propIndex:number,time=0,seed=3181,part?:number):Vec3|undefined{
 const prop=world.props[propIndex];if(!prop)return;
 if(prop.path||prop.move)return pathPose(world,prop,time).position;
 if(prop.kind==='klee')return prop.klee&&prop.klee.speed>0?kleePen(world,prop,time).point:worldPoint(world,prop.room,prop.position);
 if(prop.kind!=='sims')return worldPoint(world,prop.room,prop.position);
 const frame=simsFrame(world,prop,time,seed),pose=part===undefined?undefined:frame.poses[part];
 if(part!==undefined&&!pose)return;
 return worldPoint(world,prop.room,frame.root.map((v,i)=>v+(pose?.position[i]??0)*frame.scale) as Vec3);
}
/** Listener reach is separate from the fixed physical speaker distribution. */
export function worldListening(world:World,propIndex:number,listener:WorldListener,time=0,seed=3181,part?:number){
 const prop=world.props[propIndex];
 if(!prop||!connectedRooms(world,listener.room).has(prop.room))return {gain:0,pan:0,distance:Infinity};
 const position=emitterPosition(world,propIndex,time,seed,part);if(!position)return {gain:0,pan:0,distance:Infinity};
 const [x,y,z]=position.map((v,i)=>v-listener.position[i]);
 const distance=Math.hypot(x,y,z),horizontal=Math.hypot(x,z),right=x*Math.cos(listener.yaw)+z*Math.sin(listener.yaw);
 const reference=world.hearing?.reference??1,range=world.hearing?.range??Infinity;
 const fade=Number.isFinite(range)?Math.max(0,Math.min(1,(range-distance)/(range-reference)))**2:1;
 return {gain:Math.min(1,reference/Math.max(reference,distance))*fade,pan:horizontal?Math.max(-1,Math.min(1,right/horizontal)):0,distance};
}
const VIRTUAL_STEREO:Speaker[]=[{id:1,x:-1,y:0,z:0},{id:2,x:1,y:0,z:0}];
export function worldGains(world:World,propIndex:number,listener:WorldListener,speakers?:Speaker[],time=0,seed=3181,part?:number){
 const listening=worldListening(world,propIndex,listener,time,seed,part),prop=world.props[propIndex];
 if(!prop||!listening.gain)return (speakers??VIRTUAL_STEREO).map(()=>0);
 const position=emitterPosition(world,propIndex,time,seed,part)!;
 let point:number[]=position;
 if(!speakers){
  const [x,y,z]=position.map((v,i)=>v-listener.position[i]),d=Math.hypot(x,y,z)||1;
  point=[(x*Math.cos(listener.yaw)+z*Math.sin(listener.yaw))/d,y/d,(x*Math.sin(listener.yaw)-z*Math.cos(listener.yaw))/d];
 }
 return dbapMetres(point,speakers??VIRTUAL_STEREO).map(value=>value*listening.gain);
}
