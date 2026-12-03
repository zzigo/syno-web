/** Bracketed planar turtle; normalized geometry, independent from musical pitch. 0BSD. */
export type MorphSource = 'x' | 'y' | 'z' | 'depth' | 'len' | 'heading' | 'path' | 'order' | 'rand';
export const MORPH_SOURCES: readonly MorphSource[] = ['x', 'y', 'z', 'depth', 'len', 'heading', 'path', 'order', 'rand'];
export interface TurtlePoint {x:number;y:number;z:number}
export interface TurtleSegment {id:number;parent:number|null;symbolIndex:number;depth:number;start:TurtlePoint;end:TurtlePoint;t:number;dur:number;len:number;heading:number;path:number;morph?:Record<MorphSource,number>}
export interface TurtleTrace {angle:number;taper:number;segments:TurtleSegment[]}
function mulberry32(seed:number):()=>number{let a=seed>>>0;return()=>{a|=0;a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export function computeSegmentMorphology(segments:TurtleSegment[],seed=0,lSystemIndex=0):void {
 if(!segments.length)return;
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity,maxDepth=0,maxPath=0;
 for(const s of segments){
  if(s.end.x<minX)minX=s.end.x;if(s.end.x>maxX)maxX=s.end.x;
  if(s.end.y<minY)minY=s.end.y;if(s.end.y>maxY)maxY=s.end.y;
  if(s.end.z<minZ)minZ=s.end.z;if(s.end.z>maxZ)maxZ=s.end.z;
  if(s.depth>maxDepth)maxDepth=s.depth;
  if(s.path>maxPath)maxPath=s.path;
 }
 const dx=maxX-minX,dy=maxY-minY,dz=maxZ-minZ,n=segments.length;
 for(const s of segments){
  const rng=mulberry32((seed^Math.imul(lSystemIndex+1,2654435761)^Math.imul(s.id+1,2246822519))>>>0);
  s.morph={
   x:dx>1e-12?(s.end.x-minX)/dx:0.5,
   y:dy>1e-12?(s.end.y-minY)/dy:0.5,
   z:dz>1e-12?(s.end.z-minZ)/dz:0.5,
   depth:maxDepth>0?s.depth/maxDepth:0,
   len:s.len,
   heading:(((s.heading%(2*Math.PI))+2*Math.PI)%(2*Math.PI))/(2*Math.PI),
   path:maxPath>0?s.path/maxPath:0,
   order:n>1?s.id/(n-1):0,
   rand:rng()
  };
 }
}
export function turtleGeometry(word:string,angle:number,symbols:Set<string>,taper=1,normalize=true):TurtleTrace {
 if(!Number.isFinite(angle)||angle<=0||angle>180)throw new Error('L turtle angle must be greater than 0 and at most 180 degrees.');
 let x=0,y=0,heading=Math.PI/2,parent:number|null=null,depth=0,path=0;
 const stack:{x:number;y:number;heading:number;parent:number|null;depth:number;path:number}[]=[],segments:TurtleSegment[]=[];
 for(let i=0;i<word.length;i++){
  const ch=word[i];
  if(ch==='['){stack.push({x,y,heading,parent,depth,path});depth++;continue;}
  if(ch===']'){const saved=stack.pop();if(!saved)throw new Error('Unbalanced L branch brackets.');({x,y,heading,parent,depth,path}=saved);continue;}
  if(ch==='+'){heading+=angle*Math.PI/180;continue;}
  if(ch==='-'){heading-=angle*Math.PI/180;continue;}
  if(!symbols.has(ch))continue;
  const segLen=taper**depth,start={x,y,z:0};x+=Math.cos(heading)*segLen;y+=Math.sin(heading)*segLen;path+=segLen;
  const segment:TurtleSegment={id:segments.length,parent,symbolIndex:i,depth,start,end:{x,y,z:0},t:0,dur:0,len:segLen,heading,path};segments.push(segment);parent=segment.id;
 }
 if(stack.length)throw new Error('Unbalanced L branch brackets.');
 const points=segments.flatMap(s=>[s.start,s.end]);
 if(points.length&&normalize){
  const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
  const scale=1.8/Math.max(maxX-minX,maxY-minY,1),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  for(const s of segments)for(const p of [s.start,s.end]){p.x=(p.x-cx)*scale;p.y=(p.y-cy)*scale;}
 }
 return {angle,taper,segments};
}
