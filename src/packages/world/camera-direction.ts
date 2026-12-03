// SPDX-License-Identifier: 0BSD
// cam[] shot lists: a pure function from score time to a camera. Same score, same time, same frame.
import type {World,Vec3,Shot} from './model';
import {worldPoint} from './geometry';
import {emitterPosition} from './listening';
import {pathPose} from './path-motion';
export interface DirectedCamera {position:Vec3;yaw:number;pitch:number}
export interface DirectedFrame {camera:DirectedCamera;shot:number;label:string}
const ease=(u:number)=>{const v=Math.max(0,Math.min(1,u));return v*v*(3-2*v);};
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
/** Forward is (sin yaw, ·, −cos yaw), as in renderer.move(); positive pitch looks up. */
export function lookAt(from:Vec3,to:Vec3):{yaw:number;pitch:number}{
 const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],flat=Math.hypot(dx,dz);
 return {yaw:flat>1e-9?Math.atan2(dx,-dz):0,pitch:Math.atan2(dy,flat||1e-9)};
}
/** Target anchor and scale: an entity's (moving) anchor and size, or a room's centre and half its smallest side. */
export function shotTarget(world:World,target:string,time=0,seed=3181):{centre:Vec3;size:number;heading:number}|undefined{
 const index=world.props.findIndex(prop=>prop.name===target);
 if(index>=0){const prop=world.props[index],centre=emitterPosition(world,index,time,seed);return centre&&{centre,size:prop.size,heading:prop.path?pathPose(world,prop,time).heading:0};}
 const room=world.rooms.find(r=>r.id===target);if(!room)return;
 return {centre:worldPoint(world,room.id,room.size.map(v=>v/2) as Vec3),size:Math.min(...room.size)/2,heading:0};
}
/** Camera of one shot at its local phase u ∈ [0,1]. Distances default to multiples of the target size s. */
export function shotCamera(shot:Shot,centre:Vec3,s:number,u:number,heading=0):DirectedCamera{
 // Offsets are written in the figure's frame (front +Z) and turned with its walking heading.
 const c=Math.cos(heading),n=Math.sin(heading),turn=(v:Vec3):Vec3=>[v[0]*c+v[2]*n,v[1],-v[0]*n+v[2]*c];
 const add=(a:Vec3,b:Vec3):Vec3=>{const r=turn(b);return [a[0]+r[0],a[1]+r[1],a[2]+r[2]];};
 const [a,b]=shot.args,head=add(centre,[0,.36*s,0]),chest=add(centre,[0,.1*s,0]),e=ease(u);
 const aimed=(position:Vec3,aim:Vec3)=>({position,...lookAt(position,aim)});
 switch(shot.kind){
  case 'wide':return aimed(add(centre,[0,b??.15*s,a??2.2*s]),centre);
  case 'close':return aimed(add(head,[0,0,a??.55*s]),head);
  case 'zoom':{const aim=[0,1,2].map(i=>lerp(centre[i],head[i],e)) as Vec3;return aimed(add(aim,[0,0,lerp(a??3*s,b??.6*s,e)]),aim);}
  case 'track':{const span=b??2.5*s;return {position:add(chest,[lerp(-span/2,span/2,e),0,a??1.6*s]),yaw:-heading,pitch:0};}
  case 'orbit':{const angle=2*Math.PI*(b??.5)*e,d=a??1.8*s;return aimed(add(chest,[d*Math.sin(angle),.1*s,d*Math.cos(angle)]),chest);}
  case 'low':return aimed(add(centre,[0,-.42*s,a??1.4*s]),head);
  case 'side':return aimed(add(chest,[a??2*s,0,0]),chest);
  case 'top':return {position:add(centre,[0,a??2.5*s,0]),yaw:-heading,pitch:-Math.PI/2+1e-3};
 }
}
/** Shots loop over their total length; cuts between shots, eased motion within. */
export function directedFrame(world:World,time:number,seed=3181):DirectedFrame|undefined{
 const shots=world.camera?.shots;if(!shots?.length)return;
 const period=shots.reduce((sum,shot)=>sum+shot.seconds,0),t=((Math.max(0,time)%period)+period)%period;
 let index=0,start=0;while(index<shots.length-1&&t>=start+shots[index].seconds){start+=shots[index].seconds;index++;}
 const shot=shots[index],target=shotTarget(world,shot.target,time,seed);if(!target)return;
 return {camera:shotCamera(shot,target.centre,target.size,(t-start)/shot.seconds,target.heading),shot:index,label:shot.kind+' · '+shot.target};
}
