// SPDX-License-Identifier: 0BSD
import {hydraRanges,type HydraCue} from './hydra';
/** Authored simulation cadence; output fps only samples this timeline. */
export const HYDRA_SIMULATION_FPS=60;
export function hasHydraDirector(score:{hydra?:HydraCue[]}){return !!score.hydra?.some(cue=>cue.dur!==undefined);}
export function hydraSceneAt(cues:HydraCue[]|undefined,time:number){
 let index=-1;for(let i=0;i<(cues?.length??0);i++)if(cues![i].t<=time+1e-9)index=i;
 if(index<0)return undefined;const cue=cues![index];
 return cue.dur!==undefined&&time>=cue.t+cue.dur-1e-9?undefined:{cue,index};
}
export function hydraSceneClock(cues:HydraCue[]|undefined,cue:HydraCue|undefined,time:number,end:number){
 if(!cue)return {elapsed:0,phase:0,duration:0};
 const duration=cue.dur??Math.max(0,(cues?.find(c=>c.t>cue.t+1e-9)?.t??end)-cue.t),elapsed=Math.max(0,time-cue.t);
 return {elapsed,phase:duration>0?Math.min(1,elapsed/duration):0,duration};
}
/** Lexical duration/memory suffixes for highlighting and musical identity, including incomplete drafts. */
export function hydraSceneRanges(source:string){return hydraRanges(source).map(range=>{
 const tail=source.slice(range.to).match(/^('[^\s#;)]*)/);return {...range,bodyTo:range.to,to:range.to+(tail?.[0].length??0),duration:tail?.[0].match(/^'[bn]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/(?:\d+(?:\.\d*)?|\.\d+))?/)?.[0]??tail?.[0]};
 });}
