// SPDX-License-Identifier: 0BSD
import {type World,type Room,type Vec3} from './model';
import {SPACE_COLORS} from '../../visuals/spatial-colors';
import type {Speaker} from '../../core/spatial';
import {rotateVector} from './sims';
import {simsFrame} from './sims-motion';
import {connectedRooms,worldPoint} from './geometry';
import {pathPose} from './path-motion';
import {terrainSegments,voxelSegments,scanSegments,TERRAIN_COLOUR} from './ground-lines';
import {kleePen,kleeDrawn} from './klee';
export interface Camera {position:Vec3;yaw:number;pitch:number}
export type Segment=[Vec3,Vec3];
const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
function box(lo:Vec3,hi:Vec3):Segment[]{
  const [x,y,z]=lo,[a,b,c]=hi;
  const points:Vec3[]=[[x,y,z],[a,y,z],[a,b,z],[x,b,z],[x,y,c],[a,y,c],[a,b,c],[x,b,c]];
  return edges.map(([i,j])=>[points[i],points[j]]);
}
function sphere(p:Vec3,r:number):Segment[]{
  const out:Segment[]=[];
  for(let axis=0;axis<3;axis++)for(let i=0;i<24;i++){
    const point=(a:number):Vec3=>{const v=[...p] as Vec3;v[(axis+1)%3]+=r*Math.cos(a);v[(axis+2)%3]+=r*Math.sin(a);return v;};
    out.push([point(i*Math.PI/12),point((i+1)*Math.PI/12)]);
  }return out;
}
export function cameraAt(position:Vec3):Camera{return {position:[...position],yaw:0,pitch:0};}
export function move(camera:Camera,forward:number,side:number,vertical=0){
  const s=Math.sin(camera.yaw),c=Math.cos(camera.yaw);
  const delta=[s*forward+c*side,vertical,-c*forward+s*side];
  camera.position=camera.position.map((v,i)=>v+delta[i]) as Vec3;
}
export function drawWorld(ctx:CanvasRenderingContext2D,width:number,height:number,world:World,room:Room,camera:Camera,speakers?:Speaker[],time=0,seed=3181,simsTime=time){
  ctx.clearRect(0,0,width,height);if(!width||!height)return;
  const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch),near=.03,focal=Math.min(width,height)*.8;
  const view=(p:Vec3):Vec3=>{const [x,y,z]=p.map((v,i)=>v-camera.position[i]);const forward=x*sy-z*cy;return [x*cy+z*sy,y*cp-forward*sp,y*sp+forward*cp];};
  const line=(segment:Segment,color:string)=>{
    let a=view(segment[0]),b=view(segment[1]);if(a[2]<near&&b[2]<near)return;
    const clip=(u:Vec3,v:Vec3):Vec3=>{const t=(near-u[2])/(v[2]-u[2]);return [u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1]),near];};
    if(a[2]<near)a=clip(a,b);if(b[2]<near)b=clip(b,a);
    const project=(p:Vec3)=>[width/2+p[0]*focal/p[2],height/2-p[1]*focal/p[2]];
    const u=project(a),v=project(b);ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.stroke();
  };
  ctx.lineWidth=1;
  const wire=collectWorldLines(world,room,speakers,time,seed,true,simsTime);
  for(const segment of wire.segments)line(segment.points,segment.color);
  for(const item of wire.labels){const label=view(item.position);if(label[2]>=near){ctx.fillStyle=item.color;ctx.font='10px monospace';ctx.fillText(item.text,width/2+label[0]*focal/label[2]+6,height/2-label[1]*focal/label[2]-6);}}
  ctx.strokeStyle='#8da394';ctx.beginPath();ctx.moveTo(width/2-4,height/2);ctx.lineTo(width/2+4,height/2);ctx.moveTo(width/2,height/2-4);ctx.lineTo(width/2,height/2+4);ctx.stroke();
}

export function collectWorldLines(world:World,room:Room,speakers?:Speaker[],time=0,seed=3181,proxies=true,simsTime=time){
  const segments:{points:Segment;color:string}[]=[],labels:{position:Vec3;text:string;color:string}[]=[];
  const line=(points:Segment,color:string)=>segments.push({points,color});
  const visible=connectedRooms(world,room.id);
  for(const r of world.rooms){
    if(!visible.has(r.id))continue;
    const origin=r.origin??[0,0,0],point=(p:Vec3)=>worldPoint(world,r.id,p);
    box(origin,point(r.size)).forEach(s=>line(s,'#678c7d'));
    for(let i=1;i<10;i++){const x=r.size[0]*i/10,z=r.size[2]*i/10;line([point([x,0,0]),point([x,0,r.size[2]])],'#263e36');line([point([0,0,z]),point([r.size[0],0,z])],'#263e36');}
  }
  for(const passage of world.passages??[]){
    if(!visible.has(passage.from)||!visible.has(passage.to))continue;
    const a=world.rooms.find(r=>r.id===passage.from)!,b=world.rooms.find(r=>r.id===passage.to)!;
    const centre=(r:Room)=>worldPoint(world,r.id,r.size.map(v=>v/2) as Vec3),ca=centre(a),cb=centre(b);
    const dx=cb[0]-ca[0],dz=cb[2]-ca[2],d=Math.hypot(dx,dz);if(d<1e-8)continue;
    const ux=dx/d,uz=dz/d,exit=(r:Room)=>Math.min(Math.abs(ux)>1e-8?r.size[0]/2/Math.abs(ux):Infinity,Math.abs(uz)>1e-8?r.size[2]/2/Math.abs(uz):Infinity);
    const height=Math.min(passage.height,a.size[1],b.size[1]);
    const start:Vec3=[ca[0]+ux*exit(a),(a.origin?.[1]??0)+height/2,ca[2]+uz*exit(a)],end:Vec3=[cb[0]-ux*exit(b),(b.origin?.[1]??0)+height/2,cb[2]-uz*exit(b)];
    const corners=(p:Vec3):Vec3[]=>[-1,1].flatMap(y=>[-1,1].map(side=>[p[0]-uz*passage.width/2*side,p[1]+y*height/2,p[2]+ux*passage.width/2*side] as Vec3));
    const points=[...corners(start),...corners(end)];
    for(const [i,j] of [[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]])line([points[i],points[j]],'#7eaaa0');
  }
  for(const prop of world.props){
    if(!visible.has(prop.room))continue;const p=prop.path||prop.move?pathPose(world,prop,time).position:worldPoint(world,prop.room,prop.position),r=prop.size/2;
    if(prop.kind==='asset'){
      if(proxies){box(p.map(v=>v-r) as Vec3,p.map(v=>v+r) as Vec3).forEach(s=>line(s,'#769b9e'));labels.push({position:p,text:prop.name??prop.asset??'asset',color:'#9edbd8'});}continue;
    }
    if(prop.kind==='sims'){
      if(proxies){const frame=simsFrame(world,prop,simsTime,seed),scale=frame.scale,root=worldPoint(world,prop.room,frame.root);
        for(const [index,pose] of frame.poses.entries()){const segments=box(pose.size.map(v=>-v/2) as Vec3,pose.size.map(v=>v/2) as Vec3);for(const segment of segments)line(segment.map(v=>{const rotated=rotateVector(v,pose.rotation);return root.map((n,i)=>n+(rotated[i]+pose.position[i])*scale) as Vec3;}) as Segment,prop.parts?.some(part=>part.index===index)||prop.sound?'#e9c784':'#9edbd8');}}
      continue;
    }
    if(prop.kind==='klee'){
      // Canvas draws everything; Three draws the klee itself, live (frames, line or tube, pen).
      if(proxies){const pen=kleePen(world,prop,time),geometry=pen.geometry;
        if(geometry.frameAlpha>.05)for(const frame of geometry.frames)for(let i=1;i<frame.length;i++)line([frame[i-1],frame[i]],'#678c7d');
        const drawn=prop.klee?.draw?kleeDrawn(geometry,pen.lap):geometry.stroke;
        for(let i=1;i<drawn.length;i++)line([drawn[i-1],drawn[i]],prop.sound?'#e9c784':'#e8e2cf');
        const q=pen.point,k=.04;box([q[0]-k,q[1]-k,q[2]-k],[q[0]+k,q[1]+k,q[2]+k]).forEach(s=>line(s,'#f3b37a'));
        if(prop.name)labels.push({position:worldPoint(world,prop.room,prop.position),text:prop.name,color:'#9edbd8'});}
      continue;
    }
    if(prop.kind==='terrain'||prop.kind==='voxel'){
      // Canvas draws them coarser; Three draws them itself (live: animated land, life, the scan plane).
      if(proxies){if(prop.kind==='terrain')terrainSegments(world,prop,time,24).forEach(s=>line(s as Segment,TERRAIN_COLOUR));
        else{voxelSegments(world,prop,time,seed,3000).forEach(v=>line(v.segment as Segment,v.colour));scanSegments(world,prop,time).forEach(s=>line(s as Segment,'#f3b37a'));}}
      continue;
    }
    if(prop.move&&!proxies)continue; // Three draws moving bodies itself
    const segments=prop.kind==='cube'?box(p.map(x=>x-r) as Vec3,p.map(x=>x+r) as Vec3):sphere(p,r);
    segments.forEach(s=>line(s,prop.sound?'#e9c784':prop.kind==='cube'?'#b6f29a':'#9edbd8'));
  }
  if(world.showSpeakers)for(const speaker of speakers??[]){
    const p:Vec3=[speaker.x,speaker.y,speaker.z],size=.12;
    box(p.map(v=>v-size) as Vec3,p.map(v=>v+size) as Vec3).forEach(s=>line(s,SPACE_COLORS.speaker));
    labels.push({position:p,text:'SPK '+speaker.id,color:SPACE_COLORS.speaker});
  }
  return {segments,labels};
}
