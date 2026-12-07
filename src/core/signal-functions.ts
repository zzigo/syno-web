// SPDX-License-Identifier: 0BSD
import type {ControlExpr,ControlLibrary} from './control-functions';

/** Audio formulas reuse the control AST, but have sample-local state and no random draws. */
export const SIGNAL_FUNCTION_INFO:Record<string,{arity:number;summary:string}>={
 sin:{arity:1,summary:'Returns the sine of an angle in radians.'},
 cos:{arity:1,summary:'Returns the cosine of an angle in radians.'},
 abs:{arity:1,summary:'Returns magnitude without polarity.'},
 min:{arity:2,summary:'Returns the smallest input value.'},
 max:{arity:2,summary:'Returns the largest input value.'},
 clip:{arity:3,summary:'Limits a value between lower and upper bounds.'},
 lag:{arity:2,summary:'Smooths changes with a one-pole filter.'},
 lp:{arity:2,summary:'Attenuates frequencies above the cutoff.'},
 hp:{arity:2,summary:'Attenuates frequencies below the cutoff.'},
 follow:{arity:3,summary:'Tracks amplitude with separate attack and release times.'},
 edge:{arity:3,summary:'Emits an impulse at a threshold crossing, with hysteresis.'},
 decay:{arity:2,summary:'Triggers an exponential decay from one.'},
 hold:{arity:2,summary:'Captures and holds a value on each trigger.'},
 since:{arity:1,summary:'Measures seconds since the latest trigger.'},
 interval:{arity:1,summary:'Holds the elapsed time between successive triggers.'},
};
const arity:Record<string,number>=Object.fromEntries(Object.entries(SIGNAL_FUNCTION_INFO).map(([name,info])=>[name,info.arity]));
/** Public names shared with syntax highlighting; their implementations stay in the DSP kernel. */
export const SIGNAL_FUNCTION_ALIASES={f:'lp',fh:'hp',e:'decay'} as const;
export const SIGNAL_FUNCTION_NAMES=Object.freeze([...Object.keys(arity),...Object.keys(SIGNAL_FUNCTION_ALIASES)]);
export function signalFormula(expression:ControlExpr,library:ControlLibrary,variable:(name:string)=>void):ControlExpr{
  let budget=256;
  const expand=(node:ControlExpr,stack:string[]=[]):ControlExpr=>{
    if(--budget<0||stack.length>32)throw Error('An audio formula expands to at most 256 nodes and 32 named levels.');
    if(node.kind==='number'){if(!Number.isFinite(node.value))throw Error('Audio formula numbers must be finite.');return node;}
    if(node.kind==='variable'){
      variable(node.name);
      return node;
    }
    if(node.kind==='random')throw Error('Audio formulas do not draw ? per sample; use a seeded noise source before the formula.');
    if(node.kind==='name'){
      const constant=node.name==='pi'?Math.PI:node.name==='tau'?2*Math.PI:library.constants?.get(node.name);
      if(constant!==undefined)return {kind:'number',value:constant};
      if(stack.includes(node.name))throw Error('Circular audio formula: '+[...stack,node.name].join(' → '));
      const definition=library.definitions.get(node.name);
      if(!definition)throw Error(`Unknown audio formula '${node.name}'; use a [= ...] definition.`);
      return expand(definition,[...stack,node.name]);
    }
    if(node.kind==='unary'){const value=expand(node.value,stack);return value.kind==='number'?{kind:'number',value:node.op==='-'?-value.value:value.value}:{...node,value};}
    if(node.kind==='binary')return {...node,left:expand(node.left,stack),right:expand(node.right,stack)};
    node={...node,name:SIGNAL_FUNCTION_ALIASES[node.name as keyof typeof SIGNAL_FUNCTION_ALIASES]??node.name};
    const count=arity[node.name];
    if(count===undefined)throw Error(`Unknown audio function '${node.name}'.`);
    if((['min','max'].includes(node.name)?node.args.length<2||node.args.length>16:node.args.length!==count))throw Error(`${node.name} takes ${['min','max'].includes(node.name)?'2–16':count} audio arguments.`);
    const args=node.args.map(a=>expand(a,stack));
    if(['lag','lp','hp','decay'].includes(node.name)&&args[1].kind==='number'&&args[1].value<0)throw Error(`${node.name} needs a nonnegative time or frequency.`);
    if(node.name==='follow'&&args.slice(1).some(a=>a.kind==='number'&&a.value<0))throw Error('follow attack and release are nonnegative seconds.');
    if(['edge','clip'].includes(node.name)&&args[1].kind==='number'&&args[2].kind==='number'){
      if(node.name==='edge'&&args[2].value>=args[1].value)throw Error('edge(signal,high,low) needs low < high.');
      if(node.name==='clip'&&args[1].value>args[2].value)throw Error('clip minimum exceeds maximum.');
    }
    return {...node,args};
  };
  return expand(expression);
}
