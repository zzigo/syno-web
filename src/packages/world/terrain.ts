// SPDX-License-Identifier: 0BSD
// terrain[room0,cerros,…]: the ground as a sound read in space. The named expression is compiled
// like any phrase, then each voice becomes a layer of relief. 1 Hz is one cycle per kilometre, so an
// audible phrase is a walkable land (20 Hz → 50 m hills, 110 Hz → 9 m, 880 Hz → 1.1 m ripples);
// v is metres of height (times height[k]), p turns the waves (0 along x, ±1 along z), the
// onset a shift along it (seconds → metres):
//   s t a q (sine, triangle, saw, square)  ridges, peaks, cliffs, mesas
//   n1 n2 n3 (white, pink, brown)          fractal relief (fBm), rough to smooth; f sets its scale
//                                          (f0 50 m … f2 25 m … f5 3 m features)
//   s.03:s.11i4 (FM)                       domain warping: the folded ground of real landscapes
//   x (distortion)                         waveshaping: plateaus and terraces
//   ramps over 'seconds                    the land changes on the score clock
// crush[cell,step] quantises it (a bitcrusher for landscapes: voxel columns); island[k] lowers the
// edges; base[m] lifts the whole ground. Same score, same seed, same land.
import type {Vec3,World,Prop} from './model';
import type {NoteEvent,Ramp} from '../../core/types';
export interface TerrainLayer {wave:'s'|'t'|'a'|'q'|'n';freq:Ramp;amp:Ramp;angle:number;shift:number;fm?:{freq:number;index:number};drive:number;octaves:number;gain:number;seed:number}
export interface TerrainSpec {expression:string;base:number;height:number;crush?:[number,number];island:number;material:string;layers:TerrainLayer[];from:number;to:number}
export const TERRAIN_MATERIALS=['stone','wood','metal','glass','rubber','earth'];
const rampAt=(r:Ramp,t:number)=>{if(!r.duration||r.start===r.end)return r.start;const u=Math.min(1,Math.max(0,t/r.duration));return r.start+(r.end-r.start)*u;};
/** The voices of the phrase, as layers of relief. */
export function terrainLayers(events:NoteEvent[],seed:number):TerrainLayer[]{
 const km=(r:Ramp):Ramp=>({...r,start:r.start/1000,end:r.end/1000});
 return events.filter(e=>'stqan'.includes(e.wave)).slice(0,64).map((e,i)=>{
  const noise=e.wave==='n',colour=noise?Math.round(e.freq.start):0,base=10*Math.pow(2,e.filter?.start??2)/1000;
  return {wave:e.wave as TerrainLayer['wave'],freq:noise?{start:base,end:base,duration:0}:km(e.freq),amp:e.volume,angle:(e.pan?.start??0)*Math.PI/2,shift:e.t,
   fm:e.modulation&&e.index?{freq:e.modulation.start/1000,index:e.index.start}:undefined,
   drive:e.distort?Math.max(0,e.distort.start):0,octaves:noise?6:1,gain:colour===1?.7:colour===3?.3:.5,seed:seed*7919+i*104729};
 });
}
// Value noise on a lattice, smooth (quintic), seeded: the n of the ground.
const hash=(x:number,z:number,s:number)=>{let h=(x*374761393+z*668265263+s*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
const fade=(t:number)=>t*t*t*(t*(t*6-15)+10);
function noise2(x:number,z:number,s:number){const xi=Math.floor(x),zi=Math.floor(z),u=fade(x-xi),v=fade(z-zi);
 const a=hash(xi,zi,s),b=hash(xi+1,zi,s),c=hash(xi,zi+1,s),d=hash(xi+1,zi+1,s);return (a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1;}
const shape=(wave:TerrainLayer['wave'],phase:number)=>{const u=phase-Math.floor(phase);
 return wave==='s'?Math.sin(2*Math.PI*u):wave==='t'?1-4*Math.abs(u-.5):wave==='a'?2*u-1:u<.5?1:-1;};
// A still land (no ramps) is sampled once on a lazily filled lattice (≈ 25 cm) and read bilinearly;
// a crushed one is exact per cell. Physics, figures and the camera read it many times a second.
const RES=400;
const latticeByContent=new Map<string,{key:string;n:number;dx:number;dz:number;data:Float32Array;cells?:Map<number,number>}>();
const lattices=new WeakMap<TerrainSpec,{key:string;n:number;dx:number;dz:number;data:Float32Array;cells?:Map<number,number>}>();
export function terrainHeight(spec:TerrainSpec,size:Vec3,x:number,z:number,t=0){
 if(terrainAnimated(spec))return terrainHeightExact(spec,size,x,z,t);
 const key=size.join(',');let L=lattices.get(spec);
 if(!L||L.key!==key){const content=key+JSON.stringify([spec.layers,spec.base,spec.height,spec.island,spec.crush]);L=latticeByContent.get(content);if(!L){L={key,n:RES,dx:size[0]/RES,dz:size[2]/RES,data:new Float32Array((RES+1)*(RES+1)).fill(NaN)};latticeByContent.set(content,L);if(latticeByContent.size>6)latticeByContent.delete(latticeByContent.keys().next().value!);}lattices.set(spec,L);}
 if(spec.crush){const c=spec.crush[0],i=Math.floor(x/c),k=Math.floor(z/c),id=(i+65536)*131072+(k+65536);L.cells??=new Map();let h=L.cells.get(id);if(h===undefined){h=terrainHeightExact(spec,size,x,z,0);L.cells.set(id,h);}return h;}
 const fx=Math.min(RES,Math.max(0,x/L.dx)),fz=Math.min(RES,Math.max(0,z/L.dz)),i=Math.min(RES-1,Math.floor(fx)),k=Math.min(RES-1,Math.floor(fz)),u=fx-i,v=fz-k;
 const at=(a:number,b:number)=>{const j=a+(RES+1)*b;let h=L!.data[j];if(Number.isNaN(h)){h=terrainHeightExact(spec,size,a*L!.dx,b*L!.dz,0);L!.data[j]=h;}return h;};
 const h00=at(i,k),h10=at(i+1,k),h01=at(i,k+1),h11=at(i+1,k+1);
 return h00*(1-u)*(1-v)+h10*u*(1-v)+h01*(1-u)*v+h11*u*v;
}
/** Height above the room floor at local (x,z), time t: base + Σ layers, island-masked, crushed. */
export function terrainHeightExact(spec:TerrainSpec,size:Vec3,x:number,z:number,t=0){
 if(spec.crush){const c=spec.crush[0];x=(Math.floor(x/c)+.5)*c;z=(Math.floor(z/c)+.5)*c;}
 let h=0;
 for(const L of spec.layers){
  const f=rampAt(L.freq,t),a=rampAt(L.amp,t);if(!a)continue;
  let value:number;
  if(L.wave==='n'){let sum=0,amp=1,norm=0,fx=f;for(let o=0;o<L.octaves;o++){sum+=amp*noise2(x*fx+L.shift,z*fx,L.seed+o);norm+=amp;amp*=L.gain;fx*=2;}value=sum/norm;}
  else{const u=x*Math.cos(L.angle)+z*Math.sin(L.angle)+L.shift,w=-x*Math.sin(L.angle)+z*Math.cos(L.angle);
   const warp=L.fm?L.fm.index/(2*Math.PI)*Math.sin(2*Math.PI*L.fm.freq*w):0;value=shape(L.wave,f*u+warp);}
  if(L.drive>0)value=Math.tanh(L.drive*value)/Math.tanh(L.drive);
  h+=a*spec.height*value;
 }
 if(spec.island>0){const dx=(x/size[0])*2-1,dz=(z/size[2])*2-1,r=Math.min(1,Math.hypot(dx,dz));h=h*(1-spec.island*r*r)-spec.island*r*r*Math.abs(spec.base)*.5;}
 h+=spec.base;
 if(spec.crush){const s=spec.crush[1];h=Math.round(h/s)*s;}
 return Math.max(0,Math.min(size[1]-.05,h));
}
/** Only the height of the ground under a world point (no slope): for figures and quick tests. */
export function groundHeight(world:World,roomId:string,x:number,z:number,t=0){
 const room=world.rooms.find(r=>r.id===roomId);if(!room)return 0;const o=room.origin??[0,0,0];let h=o[1];
 for(const prop of world.props)if(prop.kind==='terrain'&&prop.room===roomId&&prop.terrain)h=Math.max(h,terrainHeight(prop.terrain,room.size,x-o[0],z-o[2],t)+o[1]);
 return h;
}
/** Ground under a world point: the highest terrain of its room (0 = the floor), the slope there. */
export function groundAt(world:World,roomId:string,x:number,z:number,t=0):{height:number;slope:number;normal:Vec3;prop?:Prop}{
 const room=world.rooms.find(r=>r.id===roomId);if(!room)return {height:0,slope:0,normal:[0,1,0]};
 const o=room.origin??[0,0,0],lx=x-o[0],lz=z-o[2];let best:{height:number;prop?:Prop}={height:0};
 for(const prop of world.props)if(prop.kind==='terrain'&&prop.room===roomId&&prop.terrain){const h=terrainHeight(prop.terrain,room.size,lx,lz,t);if(h>best.height)best={height:h,prop};}
 if(!best.prop)return {height:o[1],slope:0,normal:[0,1,0]};
 const e=best.prop.terrain!.crush?best.prop.terrain!.crush[0]:.15,hx=(terrainHeight(best.prop.terrain!,room.size,lx+e,lz,t)-terrainHeight(best.prop.terrain!,room.size,lx-e,lz,t))/(2*e),hz=(terrainHeight(best.prop.terrain!,room.size,lx,lz+e,t)-terrainHeight(best.prop.terrain!,room.size,lx,lz-e,t))/(2*e);
 const n:Vec3=[-hx,1,-hz],l=Math.hypot(...n);
 return {height:best.height+o[1],slope:Math.hypot(hx,hz),normal:n.map(v=>v/l) as Vec3,prop:best.prop};
}
export const terrainAnimated=(spec:TerrainSpec)=>spec.layers.some(L=>(L.freq.duration&&L.freq.start!==L.freq.end)||(L.amp.duration&&L.amp.start!==L.amp.end));
