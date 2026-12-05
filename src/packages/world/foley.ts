// SPDX-License-Identifier: 0BSD
// foley[…]: the sound of a move[] body, written in syNo from its flight. After the friction/grasp
// study (library/simulation/01): each wall impact is a contact noise burst plus a short modal ring,
// louder and brighter with the impact speed, lower for a larger body; a body rolling on the floor
// is noise through a band-pass gated by the chopper (stick-slip), its rate following the speed.
// Materials: rubber, wood, metal, glass, stone; or the name of an expression, played at each impact.
import type {World,Prop} from './model';
import {moveEvents,type Impact} from './motion';
import {voxelNote} from './voxel';
interface Material {base:number;noise:(a:number,f:number)=>string;ring:(a:number,f:number)=>string;roll:number}
const n=(x:number,d=3)=>Number(x.toFixed(d)).toString();
const ring=(f:number,partials:[number,number,number][],r=2)=>(a:number)=>partials.map(([ratio,dur,amp])=>`s${n(Math.min(12000,f*ratio),1)}'${n(dur)}v${n(amp*a)}e0152r${r}`).join(' ');
const MATERIALS:Record<string,Material>={
 rubber:{base:110,noise:(a,f)=>`n1'.03v${n(1.6*a)}fb${n(Math.min(9000,f*3),0)},2e0131r1`,ring:(a,f)=>ring(f,[[1,.12,1.1]],1)(a),roll:.6},
 wood:{base:380,noise:(a,f)=>`n1'.02v${n(1.4*a)}fb${n(Math.min(9000,f*4),0)},4e0131r2`,ring:(a,f)=>ring(f,[[1,.18,1],[2.76,.09,.5]])(a),roll:1},
 metal:{base:620,noise:(a,f)=>`n1'.012v${n(a)}fb${n(Math.min(9000,f*6),0)},6e0131r2`,ring:(a,f)=>ring(f,[[1,1.4,.8],[2.76,.9,.5],[5.4,.5,.3]])(a),roll:1.3},
 glass:{base:1400,noise:(a,f)=>`n1'.008v${n(.8*a)}fb${n(Math.min(9000,f*3),0)},8e0131r2`,ring:(a,f)=>ring(f,[[1,.7,.6],[2.32,.45,.4],[4.25,.25,.25]])(a),roll:.8},
 stone:{base:240,noise:(a,f)=>`n1'.04v${n(1.8*a)}fb${n(Math.min(9000,f*2.5),0)},2e0131r2`,ring:(a,f)=>ring(f,[[1,.08,.7]])(a),roll:1.1},
};
export const FOLEY_MATERIALS=Object.keys(MATERIALS);
const fundamental=(prop:Prop,material?:Material)=>Math.max(40,Math.min(6000,(material?.base??200)*Math.pow(.25/Math.max(.01,prop.size/2),.8)));
/** One impact as syNo, starting at 0: '' when too soft. Walls ring a little higher than the floor;
 *  a body struck by another body, or a figure, a little lower and duller. */
export function foleyImpact(prop:Prop,impact:Impact,expression?:string){
 // A struck voxel cell is a note block: it sounds its own note, whatever strikes it.
 const block=impact.voxel?voxelNote(impact.voxel.material,impact.voxel.pitch,Math.min(1,Math.pow(impact.speed/5,.6))):'';
 const foley=prop.foley,material=foley?MATERIALS[foley.material]:undefined;
 const a=foley?Math.min(1,Math.pow(impact.speed/7,.7))*foley.level:0;
 if(!foley||a<.01||(!material&&!expression))return block;
 if(expression)return block?`(${expression} ${block})`:expression;
 const f=fundamental(prop,material)*(impact.axis===1||impact.axis===4?1:impact.axis===3?.94:1.06);
 return `(${material!.noise(a,f)} ${material!.ring(a,f)}${block?' '+block:''})`;
}
const MAX_IMPACTS=600;
/** The syNo text of a body's foley up to the horizon: '' when silent, undefined for an unknown material. */
export function foleyScore(prop:Prop,world:World,horizon:number,expression?:string):string|undefined{
 const foley=prop.foley??{material:'',level:0,from:0,to:0},material=MATERIALS[foley.material];if(prop.foley&&!material&&!expression)return undefined;
 const {impacts,contacts}=moveEvents(world,prop,horizon),parts:string[]=[];
 const f0=fundamental(prop,material);
 let last=-1;
 for(const impact of impacts){
  if(impact.t-last<.015||parts.length>=MAX_IMPACTS)continue;last=impact.t;
  const one=foleyImpact(prop,impact,expression);if(one)parts.push(`${n(impact.t)}${one}`);
 }
 // Rolling: runs of contact samples (every .1 s) become friction phrases of up to 2 s.
 if(material&&foley.level>0){
  let run:typeof contacts=[];
  const flush=()=>{if(run.length<2){run=[];return;}const t0=run[0].t,dur=run.at(-1)!.t-t0+.1,s0=run[0].speed,s1=run.at(-1)!.speed,
   rate=(s:number)=>Math.max(1,Math.min(9,s/(Math.PI*prop.size)*2)),level=Math.min(1.5,.25+(s0+s1)/2*.5)*material.roll*foley.level;
   parts.push(`${n(t0)}n1'${n(dur)}v${n(level)}h${n(rate(s0),1)}>${n(rate(s1),1)}fb${n(Math.min(6000,f0*1.5),0)},3e0123r2`);run=[];};
  for(const c of contacts){if(run.length&&(c.t-run.at(-1)!.t>.15||c.t-run[0].t>=2))flush();run.push(c);}
  flush();
 }
 return parts.join(' ');
}
