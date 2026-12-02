// SPDX-License-Identifier: 0BSD
import {metres,type World,type Room,type Vec3} from './model';
export interface Camera {position:Vec3;yaw:number;pitch:number}
type Segment=[Vec3,Vec3];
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
export function cameraAt(room:Room,position:Vec3):Camera{return {position:metres(position,room),yaw:0,pitch:0};}
export function move(camera:Camera,room:Room,forward:number,side:number,vertical=0){
  const s=Math.sin(camera.yaw),c=Math.cos(camera.yaw);
  const delta=[s*forward+c*side,vertical,-c*forward+s*side];
  camera.position=camera.position.map((v,i)=>{const margin=Math.min(.04,room.size[i]/4);return Math.max(margin,Math.min(room.size[i]-margin,v+delta[i]));}) as Vec3;
}
export function drawWorld(ctx:CanvasRenderingContext2D,width:number,height:number,world:World,room:Room,camera:Camera){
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
  box([0,0,0],room.size).forEach(s=>line(s,'#678c7d'));
  for(let i=1;i<10;i++){const x=room.size[0]*i/10,z=room.size[2]*i/10;line([[x,0,0],[x,0,room.size[2]]],'#263e36');line([[0,0,z],[room.size[0],0,z]],'#263e36');}
  for(const prop of world.props){if(prop.room!==room.id)continue;const p=metres(prop.position,room),r=prop.size/2;
    const segments=prop.kind==='cube'?box(p.map(x=>x-r) as Vec3,p.map(x=>x+r) as Vec3):sphere(p,r);
    segments.forEach(s=>line(s,prop.kind==='cube'?'#b6f29a':'#9edbd8'));
  }
  ctx.strokeStyle='#8da394';ctx.beginPath();ctx.moveTo(width/2-4,height/2);ctx.lineTo(width/2+4,height/2);ctx.moveTo(width/2,height/2-4);ctx.lineTo(width/2,height/2+4);ctx.stroke();
}
