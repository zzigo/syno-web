// SPDX-License-Identifier: 0BSD
// voxel[room0,.5,…]: a grid of cells, the discrete twin of terrain[]. A cell is a sample: its size is
// the sampling rate, its height step the bit depth. The grid is a score in three dimensions:
// x is time, y pitch (scale degrees above root), z the voice; the material is the timbre.
//   seq[phrase]       a syNo phrase leaves cells: onset → x, pitch → y, pan → z, wave → material
//   terrain[cerros]   a ground, quantised into columns
//   L[n:axiom/angle rules]  a 3D turtle grows (F forward, + − turn, & ^ pitch, [ ] branch)
//   life[B5-7/S5-8,.3'2]    a 3D cellular automaton: born with B neighbours, survives with S (of 26),
//                           initial fill .3 (else it grows from the other sources), a generation every 2 s
//   box[x0,y0,z0,x1,y1,z1]  solid cells (in cells)
//   material[wood] scale[0 2 4 7 9] root[110]   how the cells sound
//   scan[x'8]         a plane sweeps the grid every 8 s and plays each cell it crosses
// Cells are stepped on (the camera plays them like note blocks) and struck (bodies bounce on them).
import type {Vec3,World,Prop} from './model';
import type {NoteEvent} from '../../core/types';
import {terrainHeight,type TerrainSpec} from './terrain';
export const VOXEL_MATERIALS=['stone','wood','metal','glass','rubber','earth'] as const;
export type VoxelMaterial=typeof VOXEL_MATERIALS[number];
const MATERIAL_CODE:Record<string,number>={stone:1,wood:2,metal:3,glass:4,rubber:5,earth:6};
export const MATERIAL_OF=['','stone','wood','metal','glass','rubber','earth'];
export const MATERIAL_COLOUR:Record<string,string>={stone:'#a7a294',wood:'#c9a36b',metal:'#b8c8d2',glass:'#9edbd8',rubber:'#e08a74',earth:'#8fae6f'};
const WAVE_MATERIAL:Record<string,string>={s:'glass',t:'wood',a:'metal',q:'stone',n:'rubber',k:'metal',i:'wood'};
export interface LifeRule {born:Set<number>;survive:Set<number>;fill:number;period:number}
export interface VoxelSpec {
 cell:number;material:string;scale:number[];root:number;
 seq?:{name:string;per:number;cells:{x:number;y:number;z:number;len:number;material:string}[]};
 terrain?:{name:string;spec?:TerrainSpec};lsystem?:{iterations:number;axiom:string;angle:number;rules:Record<string,string>};
 life?:LifeRule;boxes:[number,number,number,number,number,number][];scan?:{axis:0|1|2;seconds:number};from:number;to:number;
}
export interface Grid {n:[number,number,number];cells:Uint8Array;cell:number}
const MAX_DIM=96,MAX_LIFE=40;
export function gridDims(spec:VoxelSpec,size:Vec3):[number,number,number]{return size.map(s=>Math.max(1,Math.min(MAX_DIM,Math.floor(s/spec.cell)))) as [number,number,number];}
/** Cells to place from a phrase: onset → x (per seconds a cell), semitones above root → y (in the scale), pan → z. */
export function seqCells(events:NoteEvent[],spec:Pick<VoxelSpec,'scale'|'root'>,per:number,nz:number){
 return events.filter(e=>e.freq&&e.freq.start>0).slice(0,4096).map(e=>{
  const semis=12*Math.log2(e.freq.start/spec.root),octave=Math.floor(semis/12),within=semis-octave*12;
  let degree=0,best=Infinity;spec.scale.forEach((d,i)=>{const dist=Math.abs(d-within);if(dist<best){best=dist;degree=i;}});
  return {x:Math.max(0,Math.round(e.t/per)),y:Math.max(0,octave*spec.scale.length+degree),z:Math.round(((e.pan?.start??0)+1)/2*Math.max(0,nz-1)),len:Math.max(1,Math.round(e.dur/per)),material:WAVE_MATERIAL[e.wave]??'stone'};
 });
}
/** The frequency of a cell at height y (scale degrees above root). */
export function cellPitch(spec:VoxelSpec,y:number){const n=spec.scale.length,octave=Math.floor(y/n),degree=spec.scale[((y%n)+n)%n];return spec.root*Math.pow(2,octave+degree/12);}
function rewrite(axiom:string,rules:Record<string,string>,iterations:number){let s=axiom;for(let i=0;i<iterations;i++){let next='';for(const c of s){next+=rules[c]??c;if(next.length>60000)return next;}s=next;}return s;}
/** The grid before life: every source laid down. */
function baseGrid(spec:VoxelSpec,size:Vec3,seed:number):Grid{
 const n=gridDims(spec,size),cells=new Uint8Array(n[0]*n[1]*n[2]),idx=(x:number,y:number,z:number)=>x+n[0]*(y+n[1]*z);
 const set=(x:number,y:number,z:number,m:number)=>{x=Math.round(x);y=Math.round(y);z=Math.round(z);if(x<0||y<0||z<0||x>=n[0]||y>=n[1]||z>=n[2])return;cells[idx(x,y,z)]=m;};
 const own=MATERIAL_CODE[spec.material]??1;
 if(spec.terrain?.spec){for(let x=0;x<n[0];x++)for(let z=0;z<n[2];z++){const h=terrainHeight(spec.terrain.spec,size,(x+.5)*spec.cell,(z+.5)*spec.cell,0),top=Math.floor(h/spec.cell);for(let y=0;y<=top&&y<n[1];y++)set(x,y,z,y===top?MATERIAL_CODE.earth:own);}}
 for(const c of spec.seq?.cells??[])for(let k=0;k<c.len;k++)set(c.x+k,c.y,c.z,MATERIAL_CODE[c.material]??own);
 for(const [x0,y0,z0,x1,y1,z1] of spec.boxes)for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++)for(let z=Math.min(z0,z1);z<=Math.max(z0,z1);z++)set(x,y,z,own);
 if(spec.lsystem){
  const L=spec.lsystem,s=rewrite(L.axiom,L.rules,L.iterations),a=L.angle*Math.PI/180;
  let pos:Vec3=[n[0]/2,0,n[2]/2],dir:Vec3=[0,1,0],right:Vec3=[1,0,0];const stack:{pos:Vec3;dir:Vec3;right:Vec3}[]=[];let placed=0;
  const rot=(v:Vec3,axis:Vec3,ang:number):Vec3=>{const c=Math.cos(ang),si=Math.sin(ang),d=v[0]*axis[0]+v[1]*axis[1]+v[2]*axis[2],cr:Vec3=[axis[1]*v[2]-axis[2]*v[1],axis[2]*v[0]-axis[0]*v[2],axis[0]*v[1]-axis[1]*v[0]];return [0,1,2].map(i=>v[i]*c+cr[i]*si+axis[i]*d*(1-c)) as Vec3;};
  for(const ch of s){
   if(ch==='F'||ch==='G'){pos=pos.map((v,i)=>v+dir[i]) as Vec3;set(pos[0],pos[1],pos[2],own);if(++placed>20000)break;}
   else if(ch==='+'||ch==='-'){const up:Vec3=[dir[1]*right[2]-dir[2]*right[1],dir[2]*right[0]-dir[0]*right[2],dir[0]*right[1]-dir[1]*right[0]];const ang=ch==='+'?a:-a;dir=rot(dir,up,ang);right=rot(right,up,ang);}
   else if(ch==='&'||ch==='^'){const ang=ch==='&'?a:-a;dir=rot(dir,right,ang);}
   else if(ch==='['){stack.push({pos:[...pos] as Vec3,dir:[...dir] as Vec3,right:[...right] as Vec3});}
   else if(ch===']'){const top=stack.pop();if(top){pos=top.pos;dir=top.dir;right=top.right;}}
  }
 }
 if(spec.life&&spec.life.fill>0){
  const box=n.map(d=>Math.min(d,MAX_LIFE)),o=n.map((d,i)=>Math.floor((d-box[i])/2)),k=0;
  for(let x=0;x<box[0];x++)for(let y=0;y<box[1];y++)for(let z=0;z<box[2];z++){const r=hashCell(x,y,z,seed+k);if(r<spec.life.fill)set(o[0]+x,o[1]+y,o[2]+z,own);}
 }
 return {n,cells,cell:spec.cell};
}
const hashCell=(x:number,y:number,z:number,s:number)=>{let h=(x*73856093^y*19349663^z*83492791^s*2654435761)|0;h=Math.imul(h^(h>>>15),2246822519);h=Math.imul(h^(h>>>13),3266489917);return ((h^(h>>>16))>>>0)/4294967295;};
function lifeStep(g:Grid,rule:LifeRule,own:number):Grid{
 const [nx,ny,nz]=g.n,next=new Uint8Array(g.cells.length),idx=(x:number,y:number,z:number)=>x+nx*(y+ny*z);
 // Only the active region (cells and their neighbours) is visited.
 let lo=[nx,ny,nz],hi=[-1,-1,-1];for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(g.cells[idx(x,y,z)]){lo=[Math.min(lo[0],x),Math.min(lo[1],y),Math.min(lo[2],z)];hi=[Math.max(hi[0],x),Math.max(hi[1],y),Math.max(hi[2],z)];}
 if(hi[0]<0)return {...g,cells:next};
 for(let z=Math.max(0,lo[2]-1);z<=Math.min(nz-1,hi[2]+1);z++)for(let y=Math.max(0,lo[1]-1);y<=Math.min(ny-1,hi[1]+1);y++)for(let x=Math.max(0,lo[0]-1);x<=Math.min(nx-1,hi[0]+1);x++){
  let count=0,material=0;
  for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy&&!dz)continue;const X=x+dx,Y=y+dy,Z=z+dz;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const c=g.cells[idx(X,Y,Z)];if(c){count++;material=c;}}
  const here=g.cells[idx(x,y,z)];
  if(here?rule.survive.has(count):rule.born.has(count))next[idx(x,y,z)]=here||material||own;
 }
 return {...g,cells:next};
}
const cache=new WeakMap<Prop,{base:Grid;generations:Grid[]}>();
/** The grid at score time t (life advances a generation every period). */
export function voxelsAt(world:World,prop:Prop,t=0,seed=3181):Grid{
 const spec=prop.voxel!,size=world.rooms.find(r=>r.id===prop.room)?.size??[3,3,3];
 let entry=cache.get(prop);if(!entry){const base=baseGrid(spec,size,seed);entry={base,generations:[base]};cache.set(prop,entry);}
 if(!spec.life)return entry.base;
 const g=Math.max(0,Math.min(2000,Math.floor(t/spec.life.period))),own=MATERIAL_CODE[spec.material]??1;
 while(entry.generations.length<=g)entry.generations.push(lifeStep(entry.generations.at(-1)!,spec.life,own));
 return entry.generations[g];
}
export const cellAt=(g:Grid,x:number,y:number,z:number)=>x<0||y<0||z<0||x>=g.n[0]||y>=g.n[1]||z>=g.n[2]?0:g.cells[x+g.n[0]*(y+g.n[1]*z)];
/** A solid cell at a world point, if any. */
export function voxelAtPoint(world:World,point:Vec3,t=0,seed=3181){
 for(const [index,prop] of world.props.entries()){
  if(prop.kind!=='voxel'||!prop.voxel)continue;const room=world.rooms.find(r=>r.id===prop.room);if(!room)continue;const o=room.origin??[0,0,0],c=prop.voxel.cell;
  const x=Math.floor((point[0]-o[0])/c),y=Math.floor((point[1]-o[1])/c),z=Math.floor((point[2]-o[2])/c),g=voxelsAt(world,prop,t,seed),m=cellAt(g,x,y,z);
  if(m)return {index,prop,cell:[x,y,z] as Vec3,material:MATERIAL_OF[m],pitch:cellPitch(prop.voxel,y),top:o[1]+(y+1)*c};
 }
 return undefined;
}
// The sound of a cell: the foley materials' modal rings at the cell's pitch (a note block).
const PARTIALS:Record<string,[number,number,number][]>={stone:[[1,.25,1],[2.01,.12,.3]],wood:[[1,.35,1],[2.76,.12,.4]],metal:[[1,1.6,.8],[2.76,.9,.45],[5.4,.5,.25]],glass:[[1,.9,.7],[2.32,.5,.4],[4.25,.3,.2]],rubber:[[1,.15,1]],earth:[[1,.12,.9],[1.5,.08,.3]]};
const f3=(x:number,d=3)=>Number(x.toFixed(d)).toString();
export function voxelNote(material:string,freq:number,level=1,pan?:number){
 const p=pan===undefined?'':`p${f3(Math.max(-1,Math.min(1,pan)),2)}`;
 const ring=(PARTIALS[material]??PARTIALS.stone).map(([r,d,a])=>`s${f3(Math.min(12000,freq*r),1)}'${f3(d)}v${f3(a*level)}${p}e0152r2`).join(' ');
 return material==='wood'||material==='stone'||material==='earth'?`(n1'.015v${f3(.5*level)}fb${f3(Math.min(9000,freq*4),0)},4${p}e0131r2 ${ring})`:`(${ring})`;
}
/** scan[x'8]: the plane's crossings up to the horizon, as syNo (cells of one slice sound together). */
export function scanScore(world:World,prop:Prop,horizon:number,seed=3181){
 const spec=prop.voxel!;if(!spec.scan)return '';const {axis,seconds}=spec.scan,parts:string[]=[];
 const n=voxelsAt(world,prop,0,seed).n,steps=n[axis];
 for(let k=0;k*seconds<horizon&&parts.length<3000;k++)for(let i=0;i<steps;i++){
  const t=k*seconds+(i+.5)/steps*seconds;if(t>=horizon)break;const g=voxelsAt(world,prop,t,seed),hits:{y:number;z:number;m:number}[]=[];
  for(let a=0;a<n[axis===0?1:0];a++)for(let b=0;b<n[axis===2?1:2];b++){const [x,y,z]=axis===0?[i,a,b]:axis===1?[a,i,b]:[a,b,i],m=cellAt(g,x,y,z);
   // A cell sounds where it is exposed along the scan: the surface, not the inside.
   if(m&&!cellAt(g,x+(axis===0?-1:0),y+(axis===1?-1:0),z+(axis===2?-1:0)))hits.push({y,z,m});}
  const chosen=hits.sort((p,q)=>q.y-p.y).filter((h,j,all)=>all.findIndex(o=>o.y===h.y)===j).slice(0,6);
  for(const h of chosen)parts.push(`${f3(t)}${voxelNote(MATERIAL_OF[h.m],cellPitch(spec,h.y),.5/Math.sqrt(chosen.length),n[2]>1?h.z/(n[2]-1)*2-1:0)}`);
 }
 return parts.join(' ');
}
