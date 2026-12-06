// SPDX-License-Identifier: 0BSD
import type {VisualComposition,CompositionKind} from './native-composition';
import type {Ramp} from '../core/types';
import {rampValueAt} from '../core/curves';
export type VisualWave='s'|'n';
export interface VisualTransform {kind:'S'|'M'|'R';value:Ramp;strength:Ramp;offset:number}
export type VisualProcess={type:'geometry';id:number;geometry:VisualTransform}|{type:'composition';composition:VisualComposition};
export interface VisualEvent {
 t:number;dur:number;age?:number;audio?:boolean;wave:VisualWave;frequency:Ramp;
 phase?:Ramp;modulator?:{wave:VisualWave;frequency:Ramp;phase?:Ramp};index:Ramp;volume:Ramp;from:number;to:number;
 processes?:VisualProcess[];compositions?:VisualComposition[];shape?:'point'|'bar';size?:[Ramp,Ramp];position?:[Ramp,Ramp];transforms?:VisualTransform[];
}
export class VisualError extends Error {constructor(public from:number,public to:number,message:string){super(message);}}
/** Bounded, scoped visual grammar. Geometry transforms never duplicate an audio send. */
export function parseVisual(source:string,from:number,to:number):{events:VisualEvent[];duration:number}{
 let p=from+2,count=0;
 const error=(message:string):never=>{throw new VisualError(p,Math.min(to,p+1),message);};
 const space=()=>{while(p<to-1){if(/\s/.test(source[p]))p++;else if(source[p]==='#'){while(p<to-1&&source[p]!=='\n')p++;}else break;}};
 const number=()=>{const m=source.slice(p,to-1).match(/^-?(?:\d+(?:\.\d*)?|\.\d+)/);if(!m)return error('Expected a finite visual value.');p+=m[0].length;const n=Number(m[0]);if(!Number.isFinite(n))return error('Visual values must be finite.');return n;};
 const path=(lo:number,hi:number):number[]=>{const values=[number()];while(source[p]==='>'){p++;values.push(number());if(values.length>16)error('Visual paths accept at most 16 values.');}if(values.some(v=>v<lo||v>hi))error(`Visual values must be between ${lo} and ${hi}.`);return values;};
 const ramp=(values:number[],duration:number):Ramp=>({start:values[0],end:values.at(-1)!,duration,...(values.length>1?{points:values.map((value,i)=>({time:i*duration/(values.length-1),value}))}:{})});
 const wave=():VisualWave=>{const w=source[p++];if(w!=='s'&&w!=='n')return error('Visual phase modulators use s (sine) or n (seeded noise).');return w;};
 type Body={events:VisualEvent[];duration:number};
 const checked=(body:Body):Body=>{if(body.events.some(e=>(e.transforms?.length??0)+(e.compositions?.length??0)>8))error('At most eight nested visual processes, including chained operations.');return body;};
 const compose=(kind:CompositionKind,id:number,beginning:number,left:Body,right:Body|undefined,values:number[]):Body=>{
  const duration=Math.max(left.duration,right?.duration??0),amount=ramp(values,duration),events:VisualEvent[]=[];
  for(const [branch,body]of [[0,left],[1,right]] as const)if(body)events.push(...body.events.map(event=>{const composition:VisualComposition={id,kind,branch,amount,offset:event.t-beginning};return {...event,compositions:[composition,...(event.compositions??[])],processes:[{type:'composition' as const,composition},...(event.processes??[])]};}));
  return checked({events,duration});
 };
 const scope=(base:number,depth:number,syntaxDepth=0):Body=>{
  if(syntaxDepth>32)error('At most 32 nested visual body delimiters.');
  let origin=base,finish=base;const events:VisualEvent[]=[];
  while(true){
   space();if(p>=to-1){if(syntaxDepth)error('Close the visual process with ).');break;}
   if(source[p]===')'){if(!syntaxDepth)error('Unexpected ) in v[].');p++;break;}
   if(source[p]===';'){p++;origin=finish;continue;}
   const start=p;let onset=0;if(/[\d.]/.test(source[p])){onset=number();if(onset<0||onset>86400)error('Visual onset must be 0–86400 seconds.');}
   const atom=source[p++];
   if(atom==='('){
    const beginning=origin+onset;let receiver=scope(beginning,depth,syntaxDepth+1);
    while(source[p]==='K'||source[p]==='D'||source[p]==='O'||source[p]==='W'){
     const id=p,kind=source[p++] as CompositionKind,values=/[-.0-9]/.test(source[p]??'')?path(kind==='W'?-1:0,1):[kind==='W'?.1:1];let right:Body|undefined;
     if(kind!=='O'){space();if(source[p++]!=='(')error(`${kind} suffix needs another body, for example (material)${kind}(other field).`);right=scope(beginning,depth+1,syntaxDepth+1);}
     receiver=compose(kind,id,beginning,receiver,right,values);
    }
    if(source[p]==='(')error('Separate independent visual bodies with whitespace; suffix O takes only its amount.');
    if(p<to-1&&!/[\s;)\]#]/.test(source[p]))error('Receiver suffixes are K, D, O or W. Separate independent visual bodies with whitespace.');
    events.push(...receiver.events);finish=Math.max(finish,beginning+receiver.duration);continue;
   }
   if(atom==='K'||atom==='D'||atom==='O'||atom==='W'){
    if(depth>=8)error('At most eight nested visual processes.');
    space();const values=source[p]==='('? [atom==='W'?.1:1]:path(atom==='W'?-1:0,1);space();if(source[p++]!=='(')error('A visual composition needs a parenthesized body.');
    const beginning=origin+onset,left=scope(beginning,depth+1,syntaxDepth+1);let right:Body|undefined;
    if(atom!=='O'){space();if(source[p++]!=='(')error(`${atom} needs two bodies: ${atom}(material)(other field).`);right=scope(beginning,depth+1,syntaxDepth+1);}
    if(source[p]==='(')error('Separate independent visual bodies with whitespace.');
    const composition=compose(atom,start,beginning,left,right,values);
    events.push(...composition.events);finish=Math.max(finish,beginning+composition.duration);continue;
   }
   if(atom==='S'||atom==='M'||atom==='R'){
    if(depth>=8)error('At most eight nested visual processes.');
    const values=path(atom==='S'?1:-36000,atom==='S'?32:36000);if(atom==='S'&&(values.length!==1||!Number.isInteger(values[0])))error('S requires one integer order from 1 to 32.');
    let strength=[1];if(source[p]==='i'){p++;if(atom==='R')error('R takes an angle path; strength i belongs to S or M.');strength=path(0,1);}
    space();if(source[p++]!=='(')error('A visual process needs a parenthesized body.');
    const beginning=origin+onset,children=scope(beginning,depth+1,syntaxDepth+1),duration=children.duration;
    if(source[p]==='(')error('Separate independent visual bodies with whitespace.');
    const value=ramp(values,duration),amount=ramp(strength,duration);
    events.push(...children.events.map(event=>{const geometry:VisualTransform={kind:atom as VisualTransform['kind'],value,strength:amount,offset:event.t-beginning};return {...event,transforms:[geometry,...(event.transforms??[])],processes:[{type:'geometry' as const,id:start,geometry},...(event.processes??[])]};}));
    finish=Math.max(finish,beginning+duration);continue;
   }
   const shape=atom==='p'?'point':atom==='b'?'bar':undefined;
   if(!shape&&atom!=='s'&&atom!=='n')error(`Unknown visual atom '${atom}'. Use s/n fields, p points, b bars, S/M/R geometry or K/D/O/W processes.`);
   const audio=source[p]==='!';if(audio){p++;if(shape)error('Only s/n generators send audio with !; localized marks remain visual.');}
   const frequency=shape?[1]:path(.001,512);
   let width=shape?path(.0001,2):[1],height=width;if(shape==='bar'){if(source[p++]!==',')error('b requires width,height.');height=path(.0001,2);}
   let modulator:{wave:VisualWave;frequency:number[];phase?:number[]}|undefined,phase=[0],index=[1],volume=[5],x=[0],y=[0],duration=10;
   const used=new Set<string>();
   while(p<to-1&&!/[\s;\])]/.test(source[p])){
    const op=source[p++],key=op==='p'?(modulator?'modulator phase':'carrier phase'):op;if(used.has(key))error(`Visual control ${key} is repeated.`);used.add(key);
    if(op===':'&&!shape)modulator={wave:wave(),frequency:path(.001,512)};
    else if(op==='i'&&!shape)index=path(0,32);
    else if(op==='p'&&!shape){const values=path(-36000,36000);if(modulator)modulator.phase=values;else phase=values;}
    else if(op==='v')volume=path(0,9);
    else if(op==='x'&&shape)x=path(-2,2);
    else if(op==='y'&&shape)y=path(-2,2);
    else if(op==="'"){
     duration=number();if(source[p]==='/'){p++;const denominator=number();if(denominator<=0)error('Duration denominator must be positive.');duration/=denominator;}
     if(duration<.001||duration>86400)error('Visual duration must be 0.001–86400 seconds.');
    }else error(`Unsupported visual control '${op}'. Fields use :s/:n, i and phase p; marks use x/y; both use v, > and 'seconds.`);
   }
   const event:VisualEvent={t:origin+onset,dur:duration,...(audio?{audio:true}:{}),wave:shape?'s':atom as VisualWave,frequency:ramp(frequency,duration),...(used.has('carrier phase')?{phase:ramp(phase,duration)}:{}),modulator:modulator?{wave:modulator.wave,frequency:ramp(modulator.frequency,duration),...(modulator.phase?{phase:ramp(modulator.phase,duration)}:{})}:undefined,index:ramp(index,duration),volume:ramp(volume,duration),from:start,to:p,
    ...(shape?{shape,size:[ramp(width,duration),ramp(height,duration)] as [Ramp,Ramp],position:[ramp(x,duration),ramp(y,duration)] as [Ramp,Ramp]}:{})};
   events.push(event);if(++count>256)error('At most 256 visual elements per block.');finish=Math.max(finish,event.t+duration);
  }
  if(!events.length)error('Write visual material, for example s12 or p.02.');
  return checked({events,duration:finish-base});
 };
 return scope(0,0);
}
/** Half-open event gates tolerate floating-point differences at exact video frame boundaries. */
export function visualFields(events:VisualEvent[],time:number){return events.filter(e=>time>=e.t-1e-9&&time<e.t+e.dur-1e-9).map(e=>{
 const age=Math.max(0,time-e.t)+(e.age??0);
 return {phase:e.phase?rampValueAt(e.phase,age):0,modPhase:e.modulator?.phase?rampValueAt(e.modulator.phase,age):0,wave:e.wave,frequency:rampValueAt(e.frequency,age),modulator:e.modulator?.wave??'s',modFrequency:e.modulator?rampValueAt(e.modulator.frequency,age):0,index:e.modulator?rampValueAt(e.index,age):0,volume:rampValueAt(e.volume,age)/9,
  ...(e.shape?{shape:e.shape,size:e.size!.map(r=>rampValueAt(r,age)) as [number,number],position:e.position!.map(r=>rampValueAt(r,age)) as [number,number]}:{}),
  ...(e.compositions?{compositions:e.compositions.map(c=>({id:c.id,kind:c.kind,branch:c.branch,amount:rampValueAt(c.amount,age+c.offset)}))}:{}),
  ...(e.transforms?{transforms:e.transforms.map(t=>({kind:t.kind,value:rampValueAt(t.value,age+t.offset),strength:rampValueAt(t.strength,age+t.offset)}))}:{})};
 });}
/** Unified process order is needed when coordinate transforms and warps do not commute. */
export function visualProcessPaths(events:VisualEvent[],time:number){
 return events.filter(e=>time>=e.t-1e-9&&time<e.t+e.dur-1e-9).map(e=>{
  const age=Math.max(0,time-e.t)+(e.age??0);
  const processes=e.processes??[...(e.transforms??[]).map((geometry,i)=>({type:'geometry' as const,id:-(e.from+1)*16-i,geometry})),...(e.compositions??[]).map(composition=>({type:'composition' as const,composition}))];
  let geometryIndex=0;
  return processes.map(process=>process.type==='geometry'?{type:'geometry' as const,id:process.id,index:geometryIndex++,kind:process.geometry.kind,value:rampValueAt(process.geometry.value,age+process.geometry.offset),strength:rampValueAt(process.geometry.strength,age+process.geometry.offset)}:{type:'composition' as const,...process.composition,amount:rampValueAt(process.composition.amount,age+process.composition.offset)});
 });
}
/** CPU reference for shader coordinate folding; transformations are read outermost first. */
export function visualCoordinate(x:number,y:number,transforms:{kind:'S'|'M'|'R';value:number;strength:number}[]=[]):[number,number]{
 for(const t of transforms){
  if(t.kind==='R'){const a=-t.value*Math.PI/180,c=Math.cos(a),s=Math.sin(a);[x,y]=[c*x-s*y,s*x+c*y];}
  else if(t.kind==='M'){const a=t.value*Math.PI/180,nx=-Math.sin(a),ny=Math.cos(a),d=Math.min(0,x*nx+y*ny);x-=2*d*nx*t.strength;y-=2*d*ny*t.strength;}
  else if(t.value>1){const sector=2*Math.PI/t.value,r=Math.hypot(x,y),angle=((Math.atan2(y,x)+sector/2)%sector+sector)%sector-sector/2;x+=(r*Math.cos(angle)-x)*t.strength;y+=(r*Math.sin(angle)-y)*t.strength;}
 }
 return [x,y];
}
