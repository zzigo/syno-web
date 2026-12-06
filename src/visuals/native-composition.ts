// SPDX-License-Identifier: 0BSD
import type {Ramp} from '../core/types';
export type CompositionKind='K'|'D'|'O'|'W';
export interface VisualComposition {id:number;kind:CompositionKind;branch:0|1;amount:Ramp;offset:number}
export interface CompositionValue {id:number;kind:CompositionKind;branch:0|1;amount:number}
export type Layer=[number,number]; // Premultiplied luminance and alpha.
export interface CompositionNode {kind:CompositionKind;slot:number;branches:[CompositionItem[],CompositionItem[]]}
export type CompositionItem={field:number}|CompositionNode;
export interface CompositionPlan {root:CompositionItem[];amounts:number[];key:string;glsl:string}
export function addLayer(a:Layer,b:Layer):Layer{return [Math.min(1,a[0]+b[0]),Math.min(1,a[1]+b[1])];}
export function overLayer(a:Layer,b:Layer):Layer{return [b[0]+a[0]*(1-b[1]),b[1]+a[1]*(1-b[1])];}
export function composeLayer(kind:CompositionKind,a:Layer,b:Layer,amount:number):Layer{
 if(kind==='W')throw Error('W requires coordinate sampling, not a colour blend.');
 if(kind==='O')return [a[0]*amount,a[1]*amount];
 if(kind==='K'){const mask=1-amount+amount*b[0];return [a[0]*mask,a[1]*mask];}
 return [a[0]*(1-amount)+Math.abs(a[0]-b[0])*amount,a[1]*(1-amount)+Math.max(a[1],b[1])*amount];
}
/** Flat timed leaves retain their shared composition ancestry, including empty branches. */
export function compositionPlan(fields:{compositions?:CompositionValue[]}[]):CompositionPlan{
 const root:CompositionItem[]=[],nodes=new Map<number,CompositionNode>(),amounts:number[]=[];
 fields.forEach((field,index)=>{
  let list=root;
  for(const process of field.compositions??[]){
   let node=nodes.get(process.id);if(!node){node={kind:process.kind,slot:amounts.length,branches:[[],[]]};if(amounts.length>=128)throw Error('At most 128 active visual composition processes.');amounts.push(process.amount);nodes.set(process.id,node);list.push(node);}
   list=node.branches[process.branch];
  }
  list.push({field:index});
 });
 const lines:string[]=[];let serial=0;
 const emitList=(list:CompositionItem[]):string=>{let result='vec2(0.)';for(const item of list){if('field'in item){result=`addLayer(${result},layers[${item.field}])`;continue;}
   if(item.kind==='W')throw Error('W requires the native coordinate graph.');
   const a=emitList(item.branches[0]),b=emitList(item.branches[1]),value=`amounts[${Math.floor(item.slot/4)}].${'xyzw'[item.slot%4]}`,name=`layer${serial++}`;
   lines.push(`vec2 ${name}=${item.kind==='O'?`${a}*${value}`:item.kind==='K'?`${a}*mix(1.,(${b}).x,${value})`:`mix(${a},vec2(abs((${a}).x-(${b}).x),max((${a}).y,(${b}).y)),${value})`};`);
   result=`overLayer(${result},${name})`;
  }return result;};
 const result=emitList(root);lines.push(`vec2 result=${result};`);const glsl=lines.join('\n');return {root,amounts,key:glsl,glsl};
}
export function evaluateComposition(plan:CompositionPlan,fields:Layer[]):Layer{
 const list=(items:CompositionItem[]):Layer=>items.reduce<Layer>((a,item)=>'field'in item?addLayer(a,fields[item.field]):overLayer(a,composeLayer(item.kind,list(item.branches[0]),list(item.branches[1]),plan.amounts[item.slot])),[0,0]);return list(plan.root);
}
