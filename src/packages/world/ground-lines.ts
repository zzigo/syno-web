// SPDX-License-Identifier: 0BSD
// Wire drawings of terrain[] (a grid of height lines) and voxel[] (the edges of exposed cells),
// shared by the Canvas and Three renderers.
import type {World,Prop,Vec3} from './model';
import {terrainHeight} from './terrain';
import {voxelsAt,cellAt,MATERIAL_OF,MATERIAL_COLOUR} from './voxel';
export const TERRAIN_COLOUR='#8fae6f';
/** Line segments (pairs of points) of a terrain grid, at most res lines a side. */
export function terrainSegments(world:World,prop:Prop,time:number,res=48):Vec3[][]{
 const room=world.rooms.find(r=>r.id===prop.room),spec=prop.terrain;if(!room||!spec)return [];const o=room.origin??[0,0,0],[sx,,sz]=room.size;
 const cell=spec.crush?spec.crush[0]:Math.max(sx,sz)/res,nx=Math.max(2,Math.min(160,Math.round(sx/cell))),nz=Math.max(2,Math.min(160,Math.round(sz/cell)));
 const h=(x:number,z:number)=>terrainHeight(spec,room.size,x,z,time),out:Vec3[][]=[],P=(x:number,z:number,y=h(x,z)):Vec3=>[x+o[0],y+o[1],z+o[2]];
 if(spec.crush){
  // Crushed: the top of each column and its vertical steps (voxel columns).
  const dx=sx/nx,dz=sz/nz;
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const x0=i*dx,z0=k*dz,y=h(x0+dx/2,z0+dz/2);
   out.push([P(x0,z0,y),P(x0+dx,z0,y)],[P(x0,z0,y),P(x0,z0+dz,y)]);
   if(i+1<nx){const y2=h(x0+dx*1.5,z0+dz/2);if(y2!==y)out.push([P(x0+dx,z0,y),P(x0+dx,z0,y2)],[P(x0+dx,z0+dz,y),P(x0+dx,z0+dz,y2)]);}
   if(k+1<nz){const y2=h(x0+dx/2,z0+dz*1.5);if(y2!==y)out.push([P(x0,z0+dz,y),P(x0,z0+dz,y2)]);}
  }
  return out;
 }
 for(let i=0;i<=nx;i++){const x=i*sx/nx;for(let k=0;k<nz;k++)out.push([P(x,k*sz/nz),P(x,(k+1)*sz/nz)]);}
 for(let k=0;k<=nz;k++){const z=k*sz/nz;for(let i=0;i<nx;i++)out.push([P(i*sx/nx,z),P((i+1)*sx/nx,z)]);}
 return out;
}
/** Edges of the exposed cells of a voxel grid, with their material colour (at most limit cells). */
export function voxelSegments(world:World,prop:Prop,time:number,seed=3181,limit=12000):{segment:Vec3[];colour:string}[]{
 const room=world.rooms.find(r=>r.id===prop.room),spec=prop.voxel;if(!room||!spec)return [];const o=room.origin??[0,0,0],c=spec.cell,g=voxelsAt(world,prop,time,seed),[nx,ny,nz]=g.n,out:{segment:Vec3[];colour:string}[]=[];
 let count=0;
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const m=cellAt(g,x,y,z);if(!m)continue;
  const open=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].filter(([a,b,d])=>!cellAt(g,x+a,y+b,z+d));if(!open.length)continue;
  if(++count>limit)return out;
  const colour=MATERIAL_COLOUR[MATERIAL_OF[m]]??'#a7a294',p=(a:number,b:number,d:number):Vec3=>[o[0]+(x+a)*c,o[1]+(y+b)*c,o[2]+(z+d)*c];
  // Draw only the edges that border an exposed face: the surface, as in a voxel editor.
  const faces=new Set(open.map(f=>f.join(',')));const edge=(a:Vec3,b:Vec3,f1:string,f2:string)=>{if(faces.has(f1)||faces.has(f2))out.push({segment:[a,b],colour});};
  edge(p(0,0,0),p(1,0,0),'0,-1,0','0,0,-1');edge(p(0,1,0),p(1,1,0),'0,1,0','0,0,-1');edge(p(0,0,1),p(1,0,1),'0,-1,0','0,0,1');edge(p(0,1,1),p(1,1,1),'0,1,0','0,0,1');
  edge(p(0,0,0),p(0,1,0),'-1,0,0','0,0,-1');edge(p(1,0,0),p(1,1,0),'1,0,0','0,0,-1');edge(p(0,0,1),p(0,1,1),'-1,0,0','0,0,1');edge(p(1,0,1),p(1,1,1),'1,0,0','0,0,1');
  edge(p(0,0,0),p(0,0,1),'-1,0,0','0,-1,0');edge(p(1,0,0),p(1,0,1),'1,0,0','0,-1,0');edge(p(0,1,0),p(0,1,1),'-1,0,0','0,1,0');edge(p(1,1,0),p(1,1,1),'1,0,0','0,1,0');
 }
 return out;
}
/** The scan plane of a voxel grid at time t, as four edges. */
export function scanSegments(world:World,prop:Prop,time:number):Vec3[][]{
 const room=world.rooms.find(r=>r.id===prop.room),spec=prop.voxel;if(!room||!spec?.scan)return [];const o=room.origin??[0,0,0],[sx,sy,sz]=room.size,{axis,seconds}=spec.scan,u=(time%seconds)/seconds;
 const q=(a:number,b:number):Vec3=>{const v:Vec3=[0,0,0];v[axis]=u*room.size[axis];const others=[0,1,2].filter(i=>i!==axis);v[others[0]]=a*[sx,sy,sz][others[0]];v[others[1]]=b*[sx,sy,sz][others[1]];return [v[0]+o[0],v[1]+o[1],v[2]+o[2]];};
 return [[q(0,0),q(1,0)],[q(1,0),q(1,1)],[q(1,1),q(0,1)],[q(0,1),q(0,0)]];
}
