// SPDX-License-Identifier: 0BSD
import {composeLayer,addLayer,overLayer,type CompositionKind,type Layer} from './native-composition';
import {visualCoordinate,type visualProcessPaths} from './native';
type Process=ReturnType<typeof visualProcessPaths>[number][number];
export interface WarpNode {process:Process;slot:number;transform:number;branches:[WarpItem[],WarpItem[]]}
export type WarpItem={field:number}|WarpNode;
export interface WarpPlan {root:WarpItem[];amounts:number[];key:string;functions:string;glsl:string}
export function displacedCoordinate(p:[number,number],amount:number,driver:Layer):[number,number]{return [p[0]-amount*(2*driver[0]-driver[1]),p[1]];}
/** Generate bounded, nonrecursive GPU functions: coordinate operators preserve layer order. */
export function warpPlan(paths:ReturnType<typeof visualProcessPaths>):WarpPlan{
 const root:WarpItem[]=[],nodes=new Map<string,WarpNode>(),amounts:number[]=[];
 paths.forEach((path,field)=>{let list=root;for(const process of path){
  const key=process.type+':'+process.id;let node=nodes.get(key);
  if(!node){if(nodes.size>=128)throw Error('At most 128 active native coordinate processes.');const slot=process.type==='composition'?amounts.length:-1;if(slot>=128)throw Error('At most 128 active visual composition processes.');if(slot>=0)amounts.push(process.type==='composition'?process.amount:0);
   node={process,slot,transform:process.type==='geometry'?field*8+process.index:-1,branches:[[],[]]};nodes.set(key,node);list.push(node);}
  list=node.branches[process.type==='composition'?process.branch:0];
 }list.push({field});});
 const definitions:string[]=[];let serial=0;
 const emit=(list:WarpItem[]):string=>{
  const steps:string[]=[];
  for(const item of list){if('field'in item){steps.push(`acc=addLayer(acc,sampleField(${item.field},p));`);continue;}
   const left=emit(item.branches[0]),right=emit(item.branches[1]),process=item.process;
   if(process.type==='geometry'){steps.push(`acc=${left}(acc,transformAt(p,transforms[${item.transform}]));`);continue;}
   const amount=`amounts[${Math.floor(item.slot/4)}].${'xyzw'[item.slot%4]}`;
   if(process.kind==='W'){
    steps.push(`{float amount=${amount};if(amount==0.){acc=${left}(acc,p);}else{vec2 driver=${right}(vec2(0.),p);vec2 at=p-vec2(amount*(2.*driver.x-driver.y),0.);vec2 moved=${left}(acc,at);acc=dot(at,at)>1.?acc:moved;}}`);
   }else{
    const value=process.kind==='O'?`a*${amount}`:process.kind==='K'?`a*mix(1.,b.x,${amount})`:`mix(a,vec2(abs(a.x-b.x),max(a.y,b.y)),${amount})`;
    steps.push(`{vec2 a=${left}(vec2(0.),p),b=${right}(vec2(0.),p);acc=overLayer(acc,${value});}`);
   }
  }
  const name=`warpBody${serial++}`;definitions.push(`vec2 ${name}(vec2 acc,vec2 p){${steps.join('\n')}return acc;}`);return name;
 };
 const main=emit(root),functions=definitions.join('\n'),glsl=`vec2 result=${main}(vec2(0.),p);`;return {root,amounts,key:functions+'\n'+glsl,functions,glsl};
}
export function evaluateWarp(plan:WarpPlan,sample:(field:number,p:[number,number])=>Layer,p:[number,number]):Layer{
 const apply=(items:WarpItem[],acc:Layer,at:[number,number]):Layer=>{
  for(const item of items){if('field'in item){acc=addLayer(acc,sample(item.field,at));continue;}
   const process=item.process;
   if(process.type==='geometry'){acc=apply(item.branches[0],acc,visualCoordinate(...at,[{kind:process.kind,value:process.value,strength:process.strength}]));continue;}
   const amount=plan.amounts[item.slot];
   if(process.kind==='W'){const driver=apply(item.branches[1],[0,0],at),next=displacedCoordinate(at,amount,driver);if(next[0]**2+next[1]**2<=1)acc=apply(item.branches[0],acc,next);}
   else acc=overLayer(acc,composeLayer(process.kind as Exclude<CompositionKind,'W'>,apply(item.branches[0],[0,0],at),apply(item.branches[1],[0,0],at),amount));
  }return acc;
 };return apply(plan.root,[0,0],p);
}
