// SPDX-License-Identifier: 0BSD
import type {TunnelSpec} from './surface';
import type {Vec3} from './model';
/** User-supplied Blender construction: horizontal rings, sinusoidal radius and accumulated bend.
 * Rotate Blender +Z into WORLD +Y: (x,y,z) -> (x,z,-y). UV seam duplicates the final vertex. */
export function tunnelData(radius:number,spec:TunnelSpec){
 const positions:number[]=[],uv:number[]=[],indices:number[]=[],centres:Vec3[]=[];
 let direction:Vec3=[0,0,1],position:Vec3=[0,0,0];const step=spec.length/spec.segments,stride=spec.resolution+1;
 for(let i=0;i<=spec.segments;i++){
  const z=i*step,r=radius+spec.amplitude*Math.sin(z*2*Math.PI/spec.period);centres.push([position[0],position[2],-position[1]]);
  for(let j=0;j<=spec.resolution;j++){const a=2*Math.PI*j/spec.resolution;positions.push(position[0]+r*Math.cos(a),position[2],-(position[1]+r*Math.sin(a)));uv.push(j/spec.resolution,i/spec.segments);}
  if(i<spec.segments){const bend:Vec3=[Math.sin(z*spec.curve),Math.cos(z*spec.curve),1],norm=Math.hypot(...bend);
   direction=direction.map((d,k)=>d+bend[k]/norm*spec.bend) as Vec3;const length=Math.hypot(...direction);direction=direction.map(d=>d/length) as Vec3;position=position.map((p,k)=>p+direction[k]*step) as Vec3;}
 }
 for(let i=0;i<spec.segments;i++)for(let j=0;j<spec.resolution;j++){const a=i*stride+j,b=a+1,c=a+stride+1,d=a+stride;indices.push(a,b,d,b,c,d);}
 return {positions,uv,indices,centres};
}
