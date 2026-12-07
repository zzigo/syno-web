import {chordRanges,isMusicalSharp} from './chords';
import type {CompiledScore,NoteEvent} from './types';
import {rampValueAt} from './curves';
export interface EnvelopePoint {time:number;value:number}
/** Grain windows written as one capital after e (The SuperCollider Book, ch. 16, figs. 16.6, 16.9). */
export const WINDOWS={G:'gauss',H:'hann',X:'expodec',R:'rexpodec'} as const;
export type WindowCode=keyof typeof WINDOWS;
export const isWindow=(envelope:string):envelope is WindowCode=>envelope.length===1&&envelope in WINDOWS;
/** Window value at x ∈ [0,1]. Gauss: σ = 0.15 of the grain; expodec falls 60 dB, rexpodec rises 60 dB. */
export function windowValue(code:WindowCode,x:number):number{
 if(x<=0||x>=1)return code==='X'?(x<=0?1:0):code==='R'?(x>=1?1:0):0;
 if(code==='H')return .5-.5*Math.cos(2*Math.PI*x);
 if(code==='G')return Math.exp(-.5*((x-.5)/.15)**2);
 return code==='X'?Math.exp(-6.9*x)*(1-x**8):Math.exp(-6.9*(1-x))*(1-(1-x)**8);
}
/** Curve for setValueCurveAtTime: starts and ends at 0 so a window never clicks. */
export function windowCurve(code:WindowCode,length=256,from=0):Float32Array{
 const curve=new Float32Array(length);for(let i=0;i<length;i++){const x=from+(1-from)*i/(length-1);curve[i]=windowValue(code,x);}
 if(code==='X'&&from===0)curve[0]=0;if(code==='R')curve[length-1]=0;return curve;
}
/** The same breakpoints drive native gain automation and the cursor preview. */
export function adsrPoints(envelope:string,duration:number):EnvelopePoint[]{
 if(envelope==='off')return [{time:0,value:1},{time:duration,value:1}];
 if(isWindow(envelope))return [0,.1,.5,.9,1].map(x=>({time:x*duration,value:windowValue(envelope,x)}));
 const [a,d,s,r]=envelope.split('').map(Number),attack=Math.min(duration*.2,.003+a*.015),decay=Math.min(duration*.2,.01+d*.02),release=Math.min(duration*.4,.02+r*.04);
 return [{time:0,value:0},{time:attack,value:1},{time:attack+decay,value:s/9},{time:Math.max(attack+decay,duration-release),value:s/9},{time:duration,value:0}];
}
export function cursorEvent(score:CompiledScore,source:string,cursor:number):NoteEvent|undefined{
 const start=source.lastIndexOf('\n',Math.max(0,cursor-1))+1,end=source.indexOf('\n',cursor),lineEnd=end<0?source.length:end,comment=[...source.slice(start,lineEnd).matchAll(/#/g)].map(m=>start+m.index!).find(at=>!isMusicalSharp(source,at)&&!chordRanges(source).some(r=>at>=r.from&&at<r.to))??-1;
 if(comment>=start&&comment<=cursor&&comment<lineEnd)return;
 const candidates=score.events.filter(e=>e.from<=cursor&&cursor<=e.to||e.soundRange&&e.soundRange.from<=cursor&&cursor<=e.soundRange.to);
 if(candidates.length)return candidates.sort((a,b)=>(a.soundRange&&a.soundRange.from<=cursor&&cursor<=a.soundRange.to?a.soundRange.to-a.soundRange.from:a.to-a.from)-(b.soundRange&&b.soundRange.from<=cursor&&cursor<=b.soundRange.to?b.soundRange.to-b.soundRange.from:b.to-b.from))[0];
 return score.events.filter(e=>e.from>=start&&e.from<lineEnd&&(!source.slice(e.to,cursor).includes('#'))).sort((a,b)=>Math.min(Math.abs(a.from-cursor),Math.abs(a.to-cursor))-Math.min(Math.abs(b.from-cursor),Math.abs(b.to-cursor)))[0];
}
export function previewEnvelope(event:NoteEvent){
 if(event.envelope!=='off')return adsrPoints(event.envelope,event.dur);
 const times=[0,event.dur,...(event.volume.points?.map(p=>p.time)??[event.volume.duration])].filter(t=>t>=0&&t<=event.dur).sort((a,b)=>a-b);
 const points=[...new Set(times)].map(time=>({time,value:rampValueAt(event.volume,time)}));const peak=Math.max(...points.map(p=>p.value),.000001);
 return points.map(p=>({...p,value:p.value/peak}));
}
