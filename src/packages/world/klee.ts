// SPDX-License-Identifier: 0BSD
// klee[] · after Paul Klee, Thema als Kreislauf durch 6 Ebenen (Theme circulating through six
// planes, 1931), and toward Loser Knäul (Loose Coil, 1932).
//
// DIVIDUAL AND INDIVIDUAL. In his Bauhaus teaching Klee set the dividual — structural units that
// repeat and can be divided without loss (a grid, a metre, a module) — against the individual —
// the organic, which cannot be divided without being destroyed. Here the dividual is the module:
// one square in each plane, drawn by the same nine straight segments. The individual is the line
// that walks between modules: the link that crosses the gap from one plane to the next, and the
// coil it can become. Growth that respects the theme grows the link or the whole square (an
// augmentation); stretch deforms the theme itself and is kept apart, as a violence on it.
//
// Every bending parameter is a ramp a>b'seconds read on one phase x + t/seconds, where x is the
// place along the work (plane index or arc length, 0…1) and t the score time: without 'seconds the
// value grows across the planes (space); with it the same value travels round the circuit (space
// as time). The circuit closes when nothing bends it; otherwise the pen jumps back to begin again.
import type {Vec3} from './model';

export interface KleeRamp {from:number;to:number;seconds?:number}
export type KleeValue=number|KleeRamp;
export interface KleeSpec {
 planes:number;turns:number;height:number;thick:number;speed:number;draw:boolean;
 twist:KleeValue;tilt:KleeValue;grow:KleeValue;stretch:KleeValue;gap:KleeValue;coil:KleeValue;noise:KleeValue;smooth:KleeValue;
}
export const KLEE_DEFAULTS:KleeSpec={planes:6,turns:1,height:0,thick:0,speed:.5,draw:false,twist:0,tilt:0,grow:0,stretch:0,gap:0,coil:0,noise:0,smooth:0};
export const KLEE_RAMPS=['twist','tilt','grow','stretch','gap','coil','noise','smooth'] as const;
export interface KleeGeometry {frames:Vec3[][];stroke:Vec3[];cumulative:number[];length:number;closed:boolean;frameAlpha:number}

const frac=(x:number)=>x-Math.floor(x);
/** Value of a ramp at place x (0…1) and time t: across the work without seconds, round it with. */
export function rampAt(value:KleeValue,x:number,t=0):number{
 if(typeof value==='number')return value;
 const u=value.seconds?1-Math.abs(2*frac(x+t/value.seconds)-1):Math.min(1,Math.max(0,x));
 return value.from+(value.to-value.from)*u;
}
export const isMoving=(spec:KleeSpec)=>KLEE_RAMPS.some(k=>typeof spec[k]==='object'&&!!(spec[k] as KleeRamp).seconds)||rampAt(spec.noise,.5)>0;

/** One plane's module, after the drawing: nine straight segments, no diagonals, every gap equal
    (g = 1/(2·turns+2); turns 1 gives g = ¼). In plane coordinates (u along, v up):
    (1,1) top right → (0,1) → (0,g) → (1−g,g) → (1−g,1−g) → (g,1−g) [inner square, repeated inward
    for more turns] → down to (k·g,0) → out to (−g,0) → up the hinge to (−g,1), where the next
    plane begins with its own (1,1): the only turn about the vertical is on that ninth segment. */
export function kleeModule(turns=1):[number,number][]{
 const t=Math.max(1,Math.round(turns)),g=1/(2*t+2),out:[number,number][]=[[1,1],[0,1],[0,g]];
 for(let k=1;k<=t;k++){
  if(k>1)out.push([(k-1)*g,k*g]);
  out.push([1-k*g,k*g],[1-k*g,1-k*g],[k*g,1-k*g]);
 }
 out.push([t*g,0],[-g,0],[-g,1]);
 return out;
}
const add=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale=(a:Vec3,s:number):Vec3=>[a[0]*s,a[1]*s,a[2]*s];
const dist=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lerp3=(a:Vec3,b:Vec3,u:number):Vec3=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];

/** A loose coil (Loser Knäul): one closed line winding round itself, loops over loops. */
export function knaeulPoint(centre:Vec3,r:number,height:number,s:number):Vec3{
 const q=2*Math.PI*s,R=r*.55,a=r*.34;
 return [centre[0]+(R+a*Math.cos(5*q))*Math.cos(3*q)+.14*r*Math.sin(7*q),
  centre[1]+height*.5+a*.9*Math.sin(5*q)+.1*r*Math.cos(11*q),
  centre[2]+(R+a*Math.cos(5*q))*Math.sin(3*q)+.14*r*Math.cos(7*q)];
}
/** A smooth, slowly drifting displacement along the line (no hard steps): the noise of ?. */
function drift(s:number,t:number,seed:number):Vec3{
 const w=(k:number,f:number)=>Math.sin(2*Math.PI*(f*s+.07*t*(1+k*.31))+seed*(k+1)*1.7);
 return [w(0,7)*.6+w(1,13)*.4,w(2,5)*.6+w(3,17)*.4,w(4,9)*.6+w(5,11)*.4];
}

/** Planes, module and line at score time t. centre on the floor, r = ring radius. */
export function kleeGeometry(centre:Vec3,r:number,spec:KleeSpec,t=0):KleeGeometry{
 const n=Math.max(1,Math.round(spec.planes)),module=kleeModule(spec.turns),g=-module.at(-1)![0];
 const at01=(i:number)=>n>1?i/(n-1):0,v=(key:typeof KLEE_RAMPS[number],x:number)=>rampAt(spec[key],x,t);
 const base=n<=2?r:2*r*Math.sin(Math.PI/n)/(1+g);  // with no gap, hinge to hinge is a side of the ring; one or two planes: r is the side
 const frames:Vec3[][]=[],corners:Vec3[]=[];
 let right:Vec3=[0,0,0],heading=0;
 for(let i=0;i<n;i++){
  const x=at01(i),size=base*(1+v('grow',x)),width=size*(1+v('stretch',x)),height=spec.height>0?spec.height*(1+v('grow',x)):size,link=g+v('gap',x);
  const along:Vec3=[Math.cos(heading),0,Math.sin(heading)],normal:Vec3=[-Math.sin(heading),0,Math.cos(heading)],lean=v('tilt',x)*i*Math.PI/180;
  const up=add(scale([0,1,0],Math.cos(lean)),scale(normal,Math.sin(lean)));
  // u = 1 is this square's right edge; the module walks toward −u and leaves by the link (g + gap).
  const p=(u:number,w:number)=>add(add(right,scale(along,(u-1)*width)),scale(up,w*height));
  frames.push([p(0,0),p(1,0),p(1,1),p(0,1),p(0,0)]);
  const shaped=module.map(([u,w],k)=>k>=module.length-2?[-link,w] as [number,number]:[u,w] as [number,number]);
  for(const [u,w] of i===0?shaped:shaped.slice(1))corners.push(p(u,w));
  right=p(-link,0);heading+=((n===2?90:360/n)+v('twist',x))*Math.PI/180;
 }
 // Centre the figure on the point (horizontally), standing on its floor.
 const all=frames.flat(),mid:Vec3=[(Math.min(...all.map(q=>q[0]))+Math.max(...all.map(q=>q[0])))/2,0,(Math.min(...all.map(q=>q[2]))+Math.max(...all.map(q=>q[2])))/2];
 const shift=(q:Vec3):Vec3=>[q[0]-mid[0]+centre[0],q[1]+centre[1],q[2]-mid[2]+centre[2]];
 const framesOut=frames.map(f=>f.map(shift));let line=corners.map(shift);
 const closed=n>1&&dist(line[0],line.at(-1)!)<1e-6;
 const individual=[0,.25,.5,.75,1].some(x=>v('coil',x)>0||v('noise',x)>0||v('smooth',x)>0);
 if(individual){
  // Resample densely so the line can bend; then coil, noise and smoothing act per point.
  const step=Math.max(.02,r*.05),dense:Vec3[]=[line[0]];
  for(let k=1;k<line.length;k++){const a=line[k-1],b=line[k],m=Math.max(1,Math.ceil(dist(a,b)/step));for(let j=1;j<=m;j++)dense.push(lerp3(a,b,j/m));if(dense.length>2400)break;}
  const lengths=[0];for(let k=1;k<dense.length;k++)lengths.push(lengths[k-1]+dist(dense[k-1],dense[k]));
  const total=lengths.at(-1)||1,height=spec.height>0?spec.height:base;
  line=dense.map((q,k)=>{
   const s=lengths[k]/total,c=v('coil',s),e=c*c*(3-2*c),amp=v('noise',s);
   let out=e>0?lerp3(q,knaeulPoint(centre,r,height,s),e):q;
   if(amp>0){const d=drift(s,t,7);out=add(out,scale(d,amp));}
   return out;
  });
  // Smoother: corners round off as neighbours pull each point toward their mean.
  const passes=12;
  for(let pass=0;pass<passes;pass++){
   const next=line.map(q=>q);
   for(let k=1;k<line.length-1;k++){const w=v('smooth',lengths[k]/total)*.5;if(w<=0)continue;next[k]=lerp3(line[k],lerp3(line[k-1],line[k+1],.5),w);}
   if(closed){const w=v('smooth',0)*.5;if(w>0){const m=lerp3(line[line.length-2],line[1],.5);next[0]=lerp3(line[0],m,w);next[line.length-1]=next[0];}}
   line=next;
  }
 }
 const cumulative=[0];for(let k=1;k<line.length;k++)cumulative.push(cumulative[k-1]+dist(line[k-1],line[k]));
 const coilMean=[0,.25,.5,.75,1].reduce((sum,x)=>sum+v('coil',x),0)/5;
 return {frames:framesOut,stroke:line,cumulative,length:cumulative.at(-1)!,closed,frameAlpha:Math.max(0,1-coilMean*1.4)};
}
/** Point and unit tangent at arc length d (wrapping around the circuit). */
export function kleeAt(geometry:KleeGeometry,d:number):{point:Vec3;tangent:Vec3;index:number}{
 const L=geometry.length||1,s=((d%L)+L)%L,c=geometry.cumulative;let lo=0,hi=c.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(c[mid]<=s)lo=mid;else hi=mid;}
 const a=geometry.stroke[lo],b=geometry.stroke[hi],seg=c[hi]-c[lo]||1,u=(s-c[lo])/seg;
 const point:Vec3=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u],len=dist(a,b)||1;
 return {point,tangent:[(b[0]-a[0])/len,(b[1]-a[1])/len,(b[2]-a[2])/len],index:lo};
}
/** The stroke drawn so far (draw[1]): points up to the pen. */
export function kleeDrawn(geometry:KleeGeometry,d:number):Vec3[]{
 if(d>=geometry.length)return geometry.stroke;const pen=kleeAt(geometry,d);return [...geometry.stroke.slice(0,pen.index+1),pen.point];
}

// ---------------------------------------------------------------- in a world
import type {World,Prop} from './model';
import {worldPoint} from './geometry';
const cache=new WeakMap<Prop,KleeGeometry>();
/** Geometry of a klee[] prop at score time t (cached when nothing in it moves with time). */
export function kleeOf(world:World,prop:Prop,t=0):KleeGeometry{
 const spec=prop.klee??KLEE_DEFAULTS;
 if(isMoving(spec))return kleeGeometry(worldPoint(world,prop.room,prop.position),prop.size,spec,t);
 let geometry=cache.get(prop);
 if(!geometry){geometry=kleeGeometry(worldPoint(world,prop.room,prop.position),prop.size,spec,0);cache.set(prop,geometry);}
 return geometry;
}
/** The pen: it travels the line at speed m/s on the score clock; its sound travels with it. */
export function kleePen(world:World,prop:Prop,time:number){
 const geometry=kleeOf(world,prop,time),distance=Math.max(0,time)*(prop.klee?.speed??KLEE_DEFAULTS.speed);
 return {...kleeAt(geometry,distance),distance,lap:geometry.length?distance%geometry.length:0,geometry};
}
