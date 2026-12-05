// SPDX-License-Identifier: 0BSD
// Locomotion along written waypoints on the score clock. Pure: same score, same time, same place.
import type {World,Prop,Vec3} from './model';
import {worldPoint} from './geometry';
import {movePose} from './motion';
import {groundHeight} from './terrain';
export interface PathPose {position:Vec3;heading:number}
const routes=new WeakMap<Prop,{world:World;points:Vec3[];headings:number[];period:number;ground:boolean}>();
const TURN=.35;
const ease=(u:number)=>{const v=Math.max(0,Math.min(1,u));return v*v*(3-2*v);};
const wrapAngle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
/** Heading h faces (sin h, 0, cos h): 0 is the glTF front +Z. Walking is linear; turns ease over ≤0.35 s at each waypoint. */
export function pathPose(world:World,prop:Prop,time:number):PathPose{
 if(prop.move){const m=movePose(world,prop,time),h=Math.hypot(m.velocity[0],m.velocity[2]);return {position:m.position,heading:h>.05?Math.atan2(m.velocity[0],m.velocity[2]):0};}
 const path=prop.path;if(!path?.length)return {position:worldPoint(world,prop.room,prop.position),heading:0};
 let route=routes.get(prop);
 if(!route||route.world!==world){
  const points=path.map(point=>worldPoint(world,point.room,point.position)),n=points.length;
  const moving=points.map((a,k)=>{const b=points[(k+1)%n],dx=b[0]-a[0],dz=b[2]-a[2];return Math.hypot(dx,dz)>1e-6?Math.atan2(dx,dz):undefined;});
  const headings=moving.map((h,k)=>{if(h!==undefined)return h;for(let j=1;j<=n;j++){const previous=moving[(k-j+n)%n];if(previous!==undefined)return previous;}return 0;});
  route={world,points,headings,period:path.reduce((sum,point)=>sum+point.seconds,0),ground:prop.kind==='asset'&&world.props.some(q=>q.kind==='terrain'&&q.room===prop.room)};routes.set(prop,route);
 }
 const {points,headings,period}=route,n=points.length;
 if(n===1)return {position:[...points[0]] as Vec3,heading:0};
 const t=Math.max(0,time),cycle=t%period;
 let k=0,start=0;while(k<n-1&&cycle>=start+path[k].seconds){start+=path[k].seconds;k++;}
 const tau=cycle-start,u=Math.min(1,tau/path[k].seconds),a=points[k],b=points[(k+1)%n];
 const position=[0,1,2].map(i=>a[i]+(b[i]-a[i])*u) as Vec3;
 const turn=Math.min(TURN,path[k].seconds/2),previous=headings[(k-1+n)%n],first=t<period&&k===0;
 const heading=first||tau>=turn?headings[k]:previous+wrapAngle(headings[k]-previous)*ease(tau/turn);
 // On a terrain[] the figure walks on the ground (it may still be written higher: then it flies).
 if(route.ground){const g=groundHeight(world,prop.room,position[0],position[2],time)+prop.size/2;if(position[1]<g)position[1]=g;}
 return {position,heading:wrapAngle(heading)};
}
