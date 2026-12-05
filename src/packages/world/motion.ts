// SPDX-License-Identifier: 0BSD
// move[…]: bodies thrown into their rooms — gravity, drag, bounces on the six walls, on each other and
// on what stands in the room (spheres, cubes, figures; a walking GLB figure kicks), rolling friction
// on the floor (or the ceiling, when g is negative). All bodies of a world are integrated together
// from t = 0 at a fixed step, so the same score gives the same flight at every playback, live or
// offline. kick[cam] lets the performer's camera push a body: those pushes are live (performed) until
// written back as push[…] (composed again).
//
//   move[v[1.2,.4,-.7],g[9.8],bounce[.85],drag[.05],friction[.3],float[.04,.5],kick[cam,1],push[3.2[1,0,-.5]]]
//   v        initial velocity m/s (x right, y up, z towards the front)
//   g        gravity m/s² (default 9.8; 0 floats; negative rises to the ceiling)
//   bounce   restitution 0–1 (1 never loses height; default .85)
//   drag     air drag per second (default 0) · friction  rolling resistance, a fraction of g (default .04)
//   float    a drawn bob amp m, Hz (does not change the physics)
//   kick     cam: the performer's camera pushes it (strength, default 1)
//   push     written pushes: seconds[vx,vy,vz] added to the velocity at that time
import type {World,Prop,Vec3} from './model';
import {worldPoint} from './geometry';
import {pathPose} from './path-motion';
import {groundAt,groundHeight} from './terrain';
import {voxelsAt,cellAt,cellPitch,MATERIAL_OF} from './voxel';
export interface Push {t:number;v:Vec3}
export interface MoveSpec {v:Vec3;g:number;bounce:number;drag:number;friction:number;float?:[number,number];kick?:number;push?:Push[];from?:number;to?:number}
export const MOVE_DEFAULTS:MoveSpec={v:[0,0,0],g:9.8,bounce:.85,drag:0,friction:.04};
export const MOVE_LIMITS={v:[-200,200],g:[-100,100],bounce:[0,1],drag:[0,20],friction:[0,5],float:[0,10],kick:[0,10]} as const;
/** axis 0 1 2: a wall (x, y floor/ceiling, z); 3: another body or a standing thing. */
/** axis 4: the ground (terrain[] or voxel[] cells: voxel carries the struck cell's note). */
export interface Impact {t:number;speed:number;axis:0|1|2|3|4;side:-1|1;position:Vec3;with?:number;voxel?:{index:number;material:string;pitch:number}}
export interface Contact {t:number;speed:number}
export const SAMPLE_RATE=120;const SUB=4;const HORIZON=3600;
interface Body {index:number;prop:Prop;spec:MoveSpec;r:number;m:number;room:Vec3;origin:Vec3}
interface Obstacle {index:number;prop:Prop;r:number;capsule:number;moving:boolean}
interface Live {index:number;t:number;v:Vec3}
interface Sim {
 bodies:Body[];obstacles:Obstacle[];byIndex:Map<number,number>;
 pos:Float32Array;vel:Float32Array;rest:Uint8Array;n:number;
 impacts:Impact[][];contacts:Contact[][];
 p:Vec3[];v:Vec3[];resting:boolean[];grounded:boolean[];t:number;hasGround:boolean;hasTerrain:boolean;hasVoxel:boolean;obstacleCache:Map<number,{c:Vec3;moving:boolean;o:Obstacle}>;
 pushes:Live[];liveRev:number;liveApplied:Live[];
}
// Live pushes (kick[cam]) are shared by every compiled copy of the world (the engine's and WORLD's),
// keyed by entity index: both simulations see the same performance.
const LIVE={rev:0,pushes:[] as Live[]};
export function addLivePush(index:number,t:number,v:Vec3){LIVE.pushes.push({index,t,v});LIVE.pushes.sort((a,b)=>a.t-b.t);LIVE.rev++;}
export function clearLivePushes(){if(!LIVE.pushes.length)return;LIVE.pushes=[];LIVE.rev++;}
export function livePushes(){return LIVE.pushes.map(p=>({...p,v:[...p.v] as Vec3}));}
const cache=new WeakMap<World,Sim>();
const roomOf=(world:World,id:string)=>world.rooms.find(r=>r.id===id);
function build(world:World):Sim{
 const bodies:Body[]=[],obstacles:Obstacle[]=[],byIndex=new Map<number,number>();
 world.props.forEach((prop,index)=>{
  const room=roomOf(world,prop.room);if(!room)return;
  if(prop.move){byIndex.set(index,bodies.length);const r=Math.min(prop.size/2,...room.size.map(x=>x/2-1e-3));bodies.push({index,prop,spec:{...MOVE_DEFAULTS,...prop.move},r,m:Math.max(1e-4,r**3),room:room.size,origin:room.origin??[0,0,0]});return;}
  if(prop.kind==='sphere'||prop.kind==='cube')obstacles.push({index,prop,r:prop.size/2,capsule:0,moving:false});
  else if(prop.kind==='asset'||prop.kind==='chimera')obstacles.push({index,prop,r:prop.size*.18,capsule:prop.kind==='asset'?prop.size/2-prop.size*.18:0,moving:!!prop.path});
 });
 const sim:Sim={bodies,obstacles,byIndex,pos:new Float32Array(0),vel:new Float32Array(0),rest:new Uint8Array(0),n:0,impacts:bodies.map(()=>[]),contacts:bodies.map(()=>[]),p:[],v:[],resting:[],t:0,
  grounded:[],hasGround:false,hasTerrain:false,hasVoxel:false,obstacleCache:new Map(),pushes:bodies.flatMap(b=>(b.spec.push??[]).map(p=>({index:b.index,t:p.t,v:p.v}))).sort((a,b)=>a.t-b.t),liveRev:-1,liveApplied:[]};
 sim.hasGround=world.props.some(p=>p.kind==='terrain'||p.kind==='voxel');sim.hasTerrain=world.props.some(p=>p.kind==='terrain');sim.hasVoxel=world.props.some(p=>p.kind==='voxel');reset(sim);return sim;
}
function reset(sim:Sim){
 sim.p=sim.bodies.map(b=>[...b.prop.position] as Vec3);sim.v=sim.bodies.map(b=>[...b.spec.v] as Vec3);sim.resting=sim.bodies.map(()=>false);sim.grounded=sim.bodies.map(()=>false);sim.t=0;sim.n=0;
 sim.impacts=sim.bodies.map(()=>[]);sim.contacts=sim.bodies.map(()=>[]);sim.liveApplied=[];record(sim);
}
function grow(sim:Sim){const k=sim.bodies.length*3,need=(sim.n+1)*k;if(sim.pos.length>=need)return;let size=Math.max(k*SAMPLE_RATE*8,sim.pos.length);while(size<need)size*=2;
 const pos=new Float32Array(size),vel=new Float32Array(size),rest=new Uint8Array(size/3);pos.set(sim.pos);vel.set(sim.vel);rest.set(sim.rest);sim.pos=pos;sim.vel=vel;sim.rest=rest;}
function record(sim:Sim){grow(sim);const k=sim.bodies.length;sim.bodies.forEach((_,b)=>{const i=(sim.n*k+b)*3;sim.pos.set(sim.p[b],i);sim.vel.set(sim.v[b],i);sim.rest[sim.n*k+b]=sim.resting[b]?1:0;});sim.n++;}
/** Go back to sample s (keeping it), dropping what happened after. */
function rewind(sim:Sim,s:number){
 if(s<=0){reset(sim);return;}
 const k=sim.bodies.length;sim.n=Math.min(sim.n,s+1);const t=s/SAMPLE_RATE;
 sim.bodies.forEach((_,b)=>{const i=(s*k+b)*3;sim.p[b]=[sim.pos[i],sim.pos[i+1],sim.pos[i+2]];sim.v[b]=[sim.vel[i],sim.vel[i+1],sim.vel[i+2]];sim.resting[b]=sim.rest[s*k+b]===1;});
 sim.t=t;sim.impacts=sim.impacts.map(list=>list.filter(x=>x.t<=t));sim.contacts=sim.contacts.map(list=>list.filter(x=>x.t<=t));sim.liveApplied=sim.liveApplied.filter(p=>p.t<=t);
}
/** Bring the simulation in line with the live pushes (a new kick rewinds to it). */
function syncLive(sim:Sim){
 if(sim.liveRev===LIVE.rev)return;sim.liveRev=LIVE.rev;
 const mine=LIVE.pushes.filter(p=>sim.byIndex.has(p.index)),applied=sim.liveApplied;
 let first=Infinity;
 for(const p of mine)if(!applied.some(a=>a.index===p.index&&Math.abs(a.t-p.t)<1e-9))first=Math.min(first,p.t);
 for(const a of applied)if(!mine.some(p=>p.index===a.index&&Math.abs(a.t-p.t)<1e-9))first=Math.min(first,a.t);
 if(first<Infinity&&first<sim.t+1e-9)rewind(sim,Math.max(0,Math.floor(first*SAMPLE_RATE)-1));
}
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function obstacleAt(world:World,o:Obstacle,t:number,origin:Vec3,withVelocity=true):{c:Vec3;vel:Vec3}{
 const at=(s:number)=>{const w=o.prop.path?pathPose(world,o.prop,s).position:worldPoint(world,o.prop.room,o.prop.position);return [w[0]-origin[0],w[1]-origin[1],w[2]-origin[2]] as Vec3;};
 const c=at(t);if(!o.moving||!withVelocity)return {c,vel:[0,0,0]};const a=at(Math.max(0,t-.05)),b=at(t+.05);return {c,vel:[(b[0]-a[0])/.1,(b[1]-a[1])/.1,(b[2]-a[2])/.1]};
}
function step(world:World,sim:Sim,dt:number){
 const {bodies}=sim,t=sim.t;sim.obstacleCache.clear();
 if(sim.pushes.length||LIVE.pushes.length)for(const p of [...sim.pushes,...LIVE.pushes])if(p.t>t&&p.t<=t+dt){const b=sim.byIndex.get(p.index);if(b===undefined)continue;const v=sim.v[b];v[0]+=p.v[0];v[1]+=p.v[1];v[2]+=p.v[2];if(p.v[1]!==0||Math.hypot(p.v[0],p.v[2])>0)sim.resting[b]=false;if(LIVE.pushes.includes(p))sim.liveApplied.push(p);}
 bodies.forEach((body,b)=>{
  const {spec,r,room}=body,p=sim.p[b],v=sim.v[b],surface=spec.g>=0?1:-1;
  if(!sim.resting[b])v[1]-=spec.g*dt;
  if(spec.drag){const d=Math.exp(-spec.drag*dt);v[0]*=d;v[1]*=d;v[2]*=d;}
  if(sim.resting[b]){v[1]=0;const h=Math.hypot(v[0],v[2]);if(h>0){const s=Math.max(0,h-spec.friction*Math.abs(spec.g)*dt)/h;v[0]*=s;v[2]*=s;}}
  for(let a=0;a<3;a++){
   p[a]+=v[a]*dt;
   for(const [edge,side] of [[r,-1],[room[a]-r,1]] as const){
    if(side===-1?p[a]>=edge:p[a]<=edge)continue;
    const speed=Math.abs(v[a]),over=p[a]-edge,frac=v[a]?Math.min(1,Math.max(0,over/(v[a]*dt))):0;
    p[a]=edge-over*spec.bounce;v[a]=-v[a]*spec.bounce;
    if(speed>.04)sim.impacts[b].push({t:t+dt*(1-frac),speed,axis:a as 0|1|2,side:side as -1|1,position:[...p] as Vec3});
    if(a===1&&side===-surface&&spec.g!==0&&Math.abs(v[1])<Math.sqrt(2*Math.abs(spec.g)*.002)){sim.resting[b]=true;v[1]=0;p[1]=edge;}
   }
  }
  // The ground: terrain[] (a heightfield: bounce or slide along its slope) and voxel[] cells.
  sim.grounded[b]=false;
  if(sim.hasGround){
   const o=body.origin,contact=(n:Vec3,impact?:Omit<Impact,'t'|'speed'|'axis'|'side'|'position'>)=>{
    const vn=dot(v,n);if(n[1]>.7)sim.grounded[b]=true;if(vn>=0)return;
    if(-vn>.35){for(let k=0;k<3;k++)v[k]-=(1+spec.bounce)*vn*n[k];sim.impacts[b].push({t,speed:-vn,axis:4,side:-1,position:[...p] as Vec3,...impact});}
    else for(let k=0;k<3;k++)v[k]-=vn*n[k];
   };
   if(sim.hasTerrain&&p[1]-r<groundHeight(world,body.prop.room,p[0]+o[0],p[2]+o[2],t)-o[1]){
    const ground=groundAt(world,body.prop.room,p[0]+o[0],p[2]+o[2],t);if(ground.prop){p[1]=ground.height-o[1]+r;contact(ground.normal,{with:world.props.indexOf(ground.prop)});}}
   for(const [vi,vp] of world.props.entries()){
    if(!sim.hasVoxel)break;if(vp.kind!=='voxel'||!vp.voxel||vp.room!==body.prop.room)continue;const c=vp.voxel.cell,g=voxelsAt(world,vp,t);
    for(let x=Math.floor((p[0]-r)/c);x<=Math.floor((p[0]+r)/c);x++)for(let y=Math.floor((p[1]-r)/c);y<=Math.floor((p[1]+r)/c);y++)for(let z=Math.floor((p[2]-r)/c);z<=Math.floor((p[2]+r)/c);z++){
     const m=cellAt(g,x,y,z);if(!m)continue;
     const q:Vec3=[Math.max(x*c,Math.min((x+1)*c,p[0])),Math.max(y*c,Math.min((y+1)*c,p[1])),Math.max(z*c,Math.min((z+1)*c,p[2]))],d:Vec3=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],dist=Math.hypot(...d);
     if(dist>=r)continue;const n:Vec3=dist>1e-9?d.map(x=>x/dist) as Vec3:[0,1,0];
     for(let k=0;k<3;k++)p[k]=q[k]+n[k]*r;
     contact(n,{with:vi,voxel:{index:vi,material:MATERIAL_OF[m],pitch:cellPitch(vp.voxel,y)}});
    }
   }
   if(sim.grounded[b]&&!sim.resting[b]){const h=Math.hypot(v[0],v[2]);if(h>0){const s=Math.max(0,h-spec.friction*Math.abs(spec.g)*dt)/h;v[0]*=s;v[2]*=s;}}
  }
  // What stands in the room: spheres and cubes (immovable), figures (a walking one kicks).
  for(const o of sim.obstacles){
   if(o.prop.room!==body.prop.room)continue;
   let seen=sim.obstacleCache.get(o.index);if(!seen){seen={c:obstacleAt(world,o,t,[0,0,0],false).c,moving:o.moving,o};sim.obstacleCache.set(o.index,seen);}
   const c:Vec3=[seen.c[0]-body.origin[0],seen.c[1]-body.origin[1],seen.c[2]-body.origin[2]];
   if(Math.abs(p[0]-c[0])>r+o.r+.05||Math.abs(p[2]-c[2])>r+o.r+.05)continue;
   const vel=o.moving?obstacleAt(world,o,t,body.origin,true).vel:[0,0,0] as Vec3;
   const q:Vec3=o.capsule?[c[0],Math.min(c[1]+o.capsule,Math.max(c[1]-o.capsule,p[1])),c[2]]:c,d:Vec3=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],dist=Math.hypot(...d),reach=r+o.r;
   if(dist>=reach||dist<1e-9)continue;const n=d.map(x=>x/dist) as Vec3,rel:Vec3=[v[0]-vel[0],v[1]-vel[1],v[2]-vel[2]],vn=dot(rel,n);
   for(let k=0;k<3;k++)p[k]=q[k]+n[k]*reach;
   if(vn>=0)continue;const e=Math.max(spec.bounce,.4);for(let k=0;k<3;k++)v[k]-=(1+e)*vn*n[k];
   // A figure in motion kicks: the toe lifts the ball a little.
   if(o.moving&&Math.hypot(vel[0],vel[2])>.05){v[1]+=Math.min(3,-vn*.6);sim.resting[b]=false;}
   if(-vn>.04)sim.impacts[b].push({t,speed:-vn,axis:3,side:1,position:[...p] as Vec3,with:o.index});
  }
 });
 // Bodies on bodies: elastic spheres, masses by volume, the lower restitution of the two.
 for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
  const A=bodies[i],B=bodies[j];if(A.prop.room!==B.prop.room)continue;
  const pa=sim.p[i],pb=sim.p[j],d:Vec3=[pb[0]-pa[0],pb[1]-pa[1],pb[2]-pa[2]],dist=Math.hypot(...d),reach=A.r+B.r;if(dist>=reach||dist<1e-9)continue;
  const n=d.map(x=>x/dist) as Vec3,va=sim.v[i],vb=sim.v[j],vn=(vb[0]-va[0])*n[0]+(vb[1]-va[1])*n[1]+(vb[2]-va[2])*n[2],overlap=reach-dist,wa=B.m/(A.m+B.m),wb=A.m/(A.m+B.m);
  for(let k=0;k<3;k++){pa[k]-=n[k]*overlap*wa;pb[k]+=n[k]*overlap*wb;}
  if(vn>=0)continue;const e=Math.min(A.spec.bounce,B.spec.bounce),J=-(1+e)*vn/(1/A.m+1/B.m);
  for(let k=0;k<3;k++){va[k]-=J/A.m*n[k];vb[k]+=J/B.m*n[k];}
  if(Math.abs(n[1])>.2){sim.resting[i]=false;sim.resting[j]=false;}
  if(-vn>.04){const at:Vec3=[(pa[0]+pb[0])/2,(pa[1]+pb[1])/2,(pa[2]+pb[2])/2];sim.impacts[i].push({t,speed:-vn,axis:3,side:1,position:at,with:B.index});sim.impacts[j].push({t,speed:-vn,axis:3,side:-1,position:at,with:A.index});}
 }
 sim.t+=dt;
}
function advance(world:World,sim:Sim,t:number){
 syncLive(sim);const target=Math.min(HORIZON,t),dt=1/(SAMPLE_RATE*SUB);
 while(sim.n<=target*SAMPLE_RATE+1){
  for(let k=0;k<SUB;k++)step(world,sim,dt);
  record(sim);
  if(sim.n%12===0)sim.bodies.forEach((_,b)=>{if(!sim.resting[b]&&!sim.grounded[b])return;const h=Math.hypot(sim.v[b][0],sim.v[b][2]);if(h>.03)sim.contacts[b].push({t:sim.t,speed:h});});
 }
}
// A recompile that leaves the world as it was (a music edit) keeps its flight: simulations are also
// kept by content, so live coding does not pay for the physics again.
const byContent=new Map<string,Sim>();
function simOf(world:World){
 let sim=cache.get(world);if(sim)return sim;
 const key=JSON.stringify([world.rooms,world.props.map(({sound:_s,listen:_l,parts:_p,...rest})=>rest)]);
 sim=byContent.get(key);
 if(!sim){sim=build(world);byContent.set(key,sim);if(byContent.size>6)byContent.delete(byContent.keys().next().value!);}
 else{byContent.delete(key);byContent.set(key,sim);}
 cache.set(world,sim);return sim;
}
export interface MovePose {position:Vec3;velocity:Vec3}
/** Where a body is at score time t (world coordinates), and how fast it moves. */
export function movePose(world:World,prop:Prop,time:number):MovePose{
 const sim=simOf(world),index=world.props.indexOf(prop),b=sim.byIndex.get(index);
 if(b===undefined)return {position:worldPoint(world,prop.room,prop.position),velocity:[0,0,0]};
 const t=Math.max(0,Math.min(HORIZON,time));advance(world,sim,t);
 const k=sim.bodies.length,x=t*SAMPLE_RATE,i=Math.min(sim.n-2,Math.floor(x)),u=Math.min(1,x-i);
 const at=(arr:Float32Array,c:number)=>{const a=arr[(i*k+b)*3+c],z=arr[((i+1)*k+b)*3+c];return a+(z-a)*u;};
 const local=[0,1,2].map(c=>at(sim.pos,c)) as Vec3,velocity=[0,1,2].map(c=>at(sim.vel,c)) as Vec3;
 const f=prop.move?.float;if(f&&f[0]>0)local[1]+=f[0]*Math.sin(2*Math.PI*f[1]*time);
 return {position:worldPoint(world,prop.room,local),velocity};
}
/** A body's impacts (walls, bodies, figures) and rolling contacts up to time t. */
export function moveEvents(world:World,prop:Prop,until:number){
 const sim=simOf(world),b=sim.byIndex.get(world.props.indexOf(prop));if(b===undefined)return {impacts:[],contacts:[]};
 advance(world,sim,until);return {impacts:sim.impacts[b].filter(i=>i.t<=until),contacts:sim.contacts[b].filter(c=>c.t<=until)};
}
/** Impacts of every body in (from, to]: for live foley. */
export function impactsBetween(world:World,from:number,to:number){
 const sim=simOf(world);advance(world,sim,to);
 return sim.bodies.flatMap((body,b)=>sim.impacts[b].filter(i=>i.t>from&&i.t<=to).map(impact=>({index:body.index,impact})));
}
/** A struck body: each impact jumps toward 1 with its speed (4 m/s ≈ full) and decays over .25 s. */
export function hitAt(world:World,prop:Prop,time:number){
 const {impacts}=moveEvents(world,prop,time);let value=0;
 for(let k=impacts.length-1;k>=0;k--){const d=time-impacts[k].t;if(d>1.5)break;value+=Math.min(1,impacts[k].speed/4)*Math.exp(-d/.25);}
 return Math.min(1,value);
}
/** Is the world performed? (a body takes kick[cam]: its flight, foley and signals are live) */
export const performedWorld=(world:World)=>world.props.some(p=>(p.move?.kick??0)>0);
/** The performer's camera (a .35 m capsule from the eye down 1.6 m, moving at vel) touches the kickable bodies: live pushes. */
export function cameraKick(world:World,time:number,camera:Vec3,vel:Vec3){
 const sim=simOf(world);advance(world,sim,time);const kicked:number[]=[];
 sim.bodies.forEach((body,b)=>{
  const kick=body.spec.kick??0;if(!kick)return;
  // The camera is a body: a .35 m capsule from the eye down 1.6 m (the feet kick).
  const p=movePose(world,body.prop,time).position,q:Vec3=[camera[0],Math.min(camera[1],Math.max(camera[1]-1.6,p[1])),camera[2]],d:Vec3=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],dist=Math.hypot(...d),reach=body.r+.35;
  if(dist>=reach||dist<1e-6)return;const n=d.map(x=>x/dist) as Vec3,v=sim.v[b],rel:Vec3=[v[0]-vel[0],v[1]-vel[1],v[2]-vel[2]],vn=dot(rel,n);
  if(vn>=-.05)return;const e=Math.max(body.spec.bounce,.5),push:Vec3=n.map(x=>-(1+e)*vn*x*kick) as Vec3;push[1]+=Math.min(4,-vn*.5*kick);
  addLivePush(body.index,time,push);kicked.push(body.index);
 });
 return kicked;
}
