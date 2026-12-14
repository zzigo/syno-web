// SPDX-License-Identifier: 0BSD
import {controlRamp,CONTROL_FUNCTION_NAMES,type ControlExpr,type ControlLibrary} from '../core/control-functions';
import {VisualError,type VisualControl} from './native';
import type {Ramp} from '../core/types';
const math=new Set(CONTROL_FUNCTION_NAMES);
/** Reuse the control evaluator while keeping offline visuals independent of live/event state. */
export function visualControlRamp(control:VisualControl,duration:number,origin:number,library:ControlLibrary,morph?:Record<string,number>):Ramp{
 const fail=(message:string):never=>{throw new VisualError(control.from,control.to,message);};
 let budget=4096,table=false;const definitions=new Map<string,ControlExpr>();
 const visit=(node:ControlExpr,stack:string[]):ControlExpr=>{
  if(--budget<0||stack.length>32)fail('Visual control dependency budget exceeded.');
  if(node.kind==='random')return fail('Visual temporal functions do not draw ?. Use a seeded n field.');
  if(node.kind==='variable'){
   if(node.name==='e')return {kind:'binary',op:'-',left:{kind:'variable',name:'t'},right:{kind:'number',value:origin}};
   if(morph&&Object.hasOwn(morph,node.name))return {kind:'number',value:morph[node.name]};
   if(node.name!=='t'&&node.name!=='u')fail(`Visual controls support $t, $e and $u; $${node.name} is unavailable.`);
   return node;
  }
  if(node.kind==='binary')return {...node,left:visit(node.left,stack),right:visit(node.right,stack)};
  if(node.kind==='unary')return {...node,value:visit(node.value,stack)};
  if(node.kind==='name'||node.kind==='call'){
   const name=node.name,definition=library.definitions.get(name);
   if(definition){
    if(stack.includes(name))fail('Circular visual control definition: '+[...stack,name].join(' → '));
    if(!definitions.has(name))definitions.set(name,visit(definition,[...stack,name]));
   }else if(library.tables.has(name))table=true;
   else if(node.kind==='call'?!math.has(name):!['pi','tau'].includes(name)&&!library.constants?.has(name))fail(`Unknown visual control '${name}'. Define it before v[].`);
   if(node.kind==='call')return {...node,args:node.args.map(a=>visit(a,stack))};
  }
  return node;
 };
 let expression=visit(control.expression,[]);
 // A bare GEN table varies with normalized owner time even without an explicit $u argument.
 if(table)expression={kind:'binary',op:'+',left:expression,right:{kind:'binary',op:'*',left:{kind:'number',value:0},right:{kind:'variable',name:'u'}}};
 try{
  const ramp=controlRamp(expression,{seed:0,cycle:0,event:0,time:origin,duration,random:new Map()}, {...library,definitions},'visual');
  if([ramp.start,ramp.end,...(ramp.points?.map(p=>p.value)??[])].some(v=>!Number.isFinite(v)||v<control.lo||v>control.hi))fail(`Visual control is outside ${control.lo}–${control.hi}; use clip(value,min,max).`);
  return ramp;
 }catch(error){if(error instanceof VisualError)throw error;return fail(error instanceof Error?error.message:String(error));}
}
