// SPDX-License-Identifier: 0BSD
import type {NoteEvent,Ramp} from '../core/types';
import {rampValueAt} from '../core/curves';
import {adsrPoints,isWindow,windowValue} from '../core/envelope';
import {resolveVisualControls,VisualError,type VisualControl,type VisualEvent,type VisualTransform} from './native';
import type {VisualComposition} from './native-composition';
/** A visual body is fitted to a real excitation, after growth and call transforms finish. */
export function growthVisuals(template:VisualEvent[],span:number,host:NoteEvent,resolve:(control:VisualControl,duration:number,origin:number)=>Ramp,id:()=>number):VisualEvent[]{
 const factor=host.dur/span,ramps=new Map<Ramp,Ramp>(),geometries=new Map<VisualTransform,VisualTransform>(),compositions=new Map<VisualComposition,VisualComposition>(),ids=new Map<number,number>();
 const ramp=(r:Ramp):Ramp=>{let found=ramps.get(r);if(!found){found={...r,duration:r.duration*factor,...(r.points?{points:r.points.map(p=>({...p,time:p.time*factor}))}:{})};ramps.set(r,found);}return found;};
 const key=(value:number)=>{let found=ids.get(value);if(found===undefined){found=id();ids.set(value,found);}return found;};
 const geometry=(g:VisualTransform)=>{let found=geometries.get(g);if(!found){found={...g,value:ramp(g.value),strength:ramp(g.strength),offset:g.offset*factor};geometries.set(g,found);}return found;};
 const composition=(c:VisualComposition)=>{let found=compositions.get(c);if(!found){found={...c,id:key(c.id),amount:ramp(c.amount),offset:c.offset*factor};compositions.set(c,found);}return found;};
 const events=template.map(e=>({...e,t:host.t+e.t*factor,dur:e.dur*factor,growthAudioId:host.id,
  frequency:ramp(e.frequency),index:ramp(e.index),volume:ramp(e.volume),...(e.phase?{phase:ramp(e.phase)}:{}),
  ...(e.modulator?{modulator:{...e.modulator,frequency:ramp(e.modulator.frequency),...(e.modulator.phase?{phase:ramp(e.modulator.phase)}:{})}}:{}),
  ...(e.size?{size:e.size.map(ramp) as [Ramp,Ramp]}:{}),...(e.position?{position:e.position.map(ramp) as [Ramp,Ramp]}:{}),
  ...(e.transforms?{transforms:e.transforms.map(geometry)}:{}),...(e.compositions?{compositions:e.compositions.map(composition)}:{}),
  ...(e.processes?{processes:e.processes.map(p=>p.type==='geometry'?{...p,id:key(p.id),geometry:geometry(p.geometry)}:{...p,composition:composition(p.composition)})}:{})}));
 const envelope=adsrPoints(host.envelope,host.dur),edge=Math.min(.003,host.dur/4);
 const env=(t:number)=>{
  if(host.envelope==='off')return Math.max(0,Math.min(1,t/edge,(host.dur-t)/edge));
  if(isWindow(host.envelope))return windowValue(host.envelope,t/host.dur);
  let a=envelope[0];for(const b of envelope.slice(1)){if(t<=b.time)return b.time===a.time?b.value:a.value+(b.value-a.value)*(t-a.time)/(b.time-a.time);a=b;}return a.value;
 };
 const n=Math.min(8192,Math.max(2,Math.ceil(host.dur*100)));
 const times=[...Array.from({length:n+1},(_,i)=>host.dur*i/n),...envelope.map(p=>p.time),edge,host.dur-edge,...(host.volume.points?.map(p=>p.time)??[])].sort((a,b)=>a-b).filter((t,i,a)=>!i||t-a[i-1]>1e-9);
 const points=times.map(time=>({time,value:rampValueAt(host.volume,time)/9*env(time)}));
 const amount:Ramp={start:points[0].value,end:points.at(-1)!.value,duration:host.dur,points},gainId=id();
 return resolveVisualControls(events,resolve).map(event=>{
  // Apply the excitation once to the completed image, preserving mask and warp-driver levels.
  const gain:VisualComposition={id:gainId,kind:'O',branch:0,amount,offset:event.t-host.t};
  if((event.processes?.length??0)>=8)throw new VisualError(event.from,event.to,'A growth visual template reserves one of eight process levels for its shared excitation envelope.');
  return {...event,compositions:[gain,...(event.compositions??[])],processes:[{type:'composition' as const,composition:gain},...(event.processes??[])]};
 });
}
