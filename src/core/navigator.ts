import type {CompiledScore,NoteEvent} from './types';
import {scoreSections} from './sections';

/** One sounding block on the NAVIGATOR timeline (an atom or a sequence cell). */
export interface NavigatorCell {from:number;to:number;eventId:number;sourceFrom:number;sourceTo:number;volume?:import('./types').Ramp;lyrics?:boolean;captions?:boolean}
/** One horizontal row: a named instrument (voiceName) or an oscillator family. */
export interface NavigatorLane {key:string;label:string;color:string;cells:NavigatorCell[]}
export interface NavigatorSection {name:string;t:number;from:number}
export interface NavigatorModel {duration:number;lanes:NavigatorLane[];sections:NavigatorSection[];period?:number;eventCount:number;voiceCount:number}

/** Distinct hues for instruments/voices; stable because lanes are sorted by key. */
export const NAVIGATOR_COLORS=['#b6f29a','#9edbd8','#eeae96','#d2bee8','#f0d38a','#90c9e8','#e8a0b4','#a8e6c0','#c9b1f0','#f2c58a','#8fd6a8','#e8b090'];
const WAVE_LABEL:Record<string,string>={s:'sine',t:'triangle',a:'saw',q:'square',n:'noise',i:'input'};

export function navigatorVoice(event:NoteEvent):{key:string;label:string}{
  if(event.voiceName)return {key:`def:${event.voiceName}`,label:event.voiceName};
  if(event.chord)return {key:'chord',label:'chord'};
  return {key:`wave:${event.wave}`,label:WAVE_LABEL[event.wave]??event.wave};
}

/** A stepped list (s[100 200 300]'2) is one event with stepped points: show its cells. */
function eventCells(event:NoteEvent):{from:number;to:number}[]{
  const end=event.t+event.dur;
  const points=event.freq.points;
  if(!event.freq.step||!points||points.length<2)return [{from:event.t,to:end}];
  const cuts=[0,...points.map(point=>Math.max(0,Math.min(event.dur,point.time))),event.dur]
    .filter((time,index,all)=>index===0||time>all[index-1]+1e-9);
  return cuts.slice(0,-1).map((time,index)=>({from:event.t+time,to:event.t+cuts[index+1]}));
}

/**
 * Build the whole-piece overview: time-proportional cells, one lane per voice,
 * section marks and the root-loop period. No rounding of the time axis: the
 * view fits to width and clamps only the drawn minimum width per cell.
 */
export function buildNavigatorModel(score:CompiledScore):NavigatorModel{
  const rows=new Map<string,{label:string;cells:NavigatorCell[]}>();
  let end=0,count=0;
  for(const event of score.events){
    if(!(event.dur>0))continue;
    end=Math.max(end,event.t+event.dur);
    const {key,label}=navigatorVoice(event);
    let row=rows.get(key);
    if(!row){row={label,cells:[]};rows.set(key,row);}
    for(const cell of eventCells(event)){
      if(cell.to<=cell.from+1e-12)continue;
      row.cells.push({from:cell.from,to:cell.to,eventId:event.id,sourceFrom:event.from,sourceTo:event.to,volume:event.volume,...(event.lyrics?{lyrics:true,captions:event.lyrics.captions===true}:{})});
      count++;
    }
  }
  const duration=Math.max(score.duration,end);
  const keys=[...rows.keys()].sort();
  const lanes=keys.map((key,index)=>{
    const row=rows.get(key)!;
    row.cells.sort((a,b)=>a.from-b.from||a.eventId-b.eventId);
    return {key,label:row.label,color:NAVIGATOR_COLORS[index%NAVIGATOR_COLORS.length],cells:row.cells};
  });
  const sections=scoreSections(score)
    .filter(section=>section.t<=duration+1e-9)
    .map(section=>({name:section.name,t:Math.max(0,Math.min(duration,section.t)),from:section.from}));
  const period=score.period&&score.period>0?score.period:undefined;
  return {duration,lanes,sections,period,eventCount:count,voiceCount:lanes.length};
}

/** Absolute-time scores (e.g. generated Stria) carry sections as `# Name · origin 12 s` headers. */
export function commentNavigatorSections(source:string):NavigatorSection[]{
  const out:NavigatorSection[]=[];
  const pattern=/^#\s*([A-Za-z0-9][\w .:-]{0,40}?)\s*·\s*(?:section\s+)?origin\s+(\d+(?:\.\d+)?)\s*s\b/gm;
  let match:RegExpExecArray|null;
  while((match=pattern.exec(source)))out.push({name:match[1].replace(/^Section:\s*/i,'').trim(),t:Number(match[2]),from:match.index});
  return out;
}

export function navigatorCellAt(model:NavigatorModel,time:number):{lane:NavigatorLane;cell:NavigatorCell}|undefined{
  for(const lane of model.lanes){
    const cell=lane.cells.find(item=>time>=item.from-1e-9&&time<item.to-1e-9);
    if(cell)return {lane,cell};
  }
  return undefined;
}

/** Playhead position inside the full piece while a (possibly section-scoped) score plays. */
export function navigatorPosition(totalTime:number,duration:number):number{
  if(!(duration>0))return 0;
  const wrapped=((totalTime%duration)+duration)%duration;
  return wrapped;
}

export function navigatorClock(seconds:number):string{
  const value=Math.max(0,seconds);
  const minutes=Math.floor(value/60),rest=value-minutes*60;
  return `${minutes}:${rest.toFixed(2).padStart(5,'0')}`;
}
