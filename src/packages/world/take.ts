// SPDX-License-Identifier: 0BSD
// A take: the camera's kicks (live pushes) written back into each body's move[…] as push[…].
// kick[cam] stays, so the next loop can overdub; remove it to make the flight composed again
// (then foley is written at compile time and renders offline).
import type {World,Vec3} from './model';
import {MOVE_DEFAULTS,type MoveSpec,type Push} from './motion';
const r=(x:number)=>Number(x.toFixed(3)).toString();
const vec=(v:Vec3)=>`[${v.map(r).join(',')}]`;
export function moveText(spec:MoveSpec){
 const parts=[`v${vec(spec.v)}`];
 if(spec.g!==MOVE_DEFAULTS.g)parts.push(`g[${r(spec.g)}]`);
 if(spec.bounce!==MOVE_DEFAULTS.bounce)parts.push(`bounce[${r(spec.bounce)}]`);
 if(spec.drag!==MOVE_DEFAULTS.drag)parts.push(`drag[${r(spec.drag)}]`);
 if(spec.friction!==MOVE_DEFAULTS.friction)parts.push(`friction[${r(spec.friction)}]`);
 if(spec.float)parts.push(`float[${r(spec.float[0])},${r(spec.float[1])}]`);
 if(spec.kick)parts.push(spec.kick===1?'kick[cam]':`kick[cam,${r(spec.kick)}]`);
 if(spec.push?.length)parts.push(`push[${spec.push.map(p=>`${r(p.t)}${vec(p.v)}`).join(' ')}]`);
 return `move[${parts.join(',')}]`;
}
export function writeTake(source:string,world:World,pushes:{index:number;t:number;v:Vec3}[]){
 const edits:{from:number;to:number;text:string}[]=[];let count=0;
 world.props.forEach((prop,index)=>{
  const mine=pushes.filter(p=>p.index===index);if(!mine.length||!prop.move||prop.move.from===undefined||prop.move.to===undefined)return;
  const push:Push[]=[...(prop.move.push??[]),...mine.map(p=>({t:p.t,v:p.v}))].sort((a,b)=>a.t-b.t);count+=mine.length;
  edits.push({from:prop.move.from,to:prop.move.to,text:moveText({...prop.move,push})});
 });
 if(!edits.length)return undefined;
 let out=source;for(const e of edits.sort((a,b)=>b.from-a.from))out=out.slice(0,e.from)+e.text+out.slice(e.to);
 return {source:out,count};
}
