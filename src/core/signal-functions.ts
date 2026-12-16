// SPDX-License-Identifier: 0BSD
import type {ControlExpr,ControlLibrary} from './control-functions';

/** Audio formulas reuse the control AST, but have sample-local state and no random draws. */
export const SIGNAL_FUNCTION_INFO:Record<string,{arity:[number,number];summary:string}>= {
 sin:{arity:[1,1],summary:'Returns the sine of an angle in radians.'},
 cos:{arity:[1,1],summary:'Returns the cosine of an angle in radians.'},
 abs:{arity:[1,1],summary:'Returns magnitude without polarity.'},
 min:{arity:[2,16],summary:'Returns the smallest input value.'},
 max:{arity:[2,16],summary:'Returns the largest input value.'},
 clip:{arity:[3,3],summary:'Limits a value between lower and upper bounds.'},
 lag:{arity:[2,2],summary:'Smooths changes with a one-pole filter (e-folding time).'},
 settle:{arity:[2,2],summary:'Smooths changes so a step reaches −60 dB in the written time.'},
 lp:{arity:[2,2],summary:'Attenuates frequencies above the cutoff.'},
 hp:{arity:[2,2],summary:'Attenuates frequencies below the cutoff.'},
 bp:{arity:[3,3],summary:'Band-pass; centre Hz and Q (SC BPF uses reciprocal Q).'},
 cleanclip:{arity:[2,3],summary:'Parallel clean + hard-clip sum; regime 0..1, optional distAmt (default .4).'},
 delay:{arity:[2,2],summary:'Delays a signal by the written seconds (0–1); used for the SC right-channel 11 ms path.'},
 follow:{arity:[3,3],summary:'Tracks amplitude with separate attack and release times.'},
 edge:{arity:[3,3],summary:'Emits an impulse at a threshold crossing, with hysteresis.'},
 step:{arity:[1,1],summary:'Heaviside step: 1 when the input is nonnegative, else 0.'},
 cross:{arity:[1,2],summary:'One-sample impulse when the signal crosses a threshold in either direction.'},
 pulse:{arity:[2,2],summary:'Holds 1 for the written seconds after each positive trigger edge.'},
 decay:{arity:[2,2],summary:'Triggers an exponential decay from one.'},
 decay2:{arity:[3,3],summary:'Attack/release difference of two decays from a positive trigger edge.'},
 decay2sc:{arity:[3,3],summary:'SC Decay2: unnormalised attack/decay integrators fed by the input level (a held gate accumulates).'},
 osc:{arity:[1,1],summary:'Sine with accumulated phase, so a moving frequency glides without jumps.'},
 saw:{arity:[1,1],summary:'Sawtooth −1..1 with accumulated phase (SC Saw, not band-limited).'},
 dust:{arity:[1,1],summary:'SC Dust: seeded random impulses of height 0..1, mean density per second.'},
 comb:{arity:[3,3],summary:'SC CombC: delay 0–1 s with feedback reaching −60 dB in the decay time.'},
 allpass:{arity:[3,3],summary:'SC AllpassC: delay 0–1 s, decay time to −60 dB; phase smearing.'},
 formlet:{arity:[4,4],summary:'SC Formlet: resonant formant at Hz with attack and decay times.'},
 hold:{arity:[2,2],summary:'Captures and holds a value on each trigger.'},
 since:{arity:[1,1],summary:'Measures seconds since the latest trigger.'},
 interval:{arity:[1,1],summary:'Holds the elapsed time between successive triggers.'},
 fold:{arity:[3,3],summary:'Folds a value into [low, high] by reflection.'},
 tanh:{arity:[1,1],summary:'Soft saturation.'},
 n:{arity:[2,2],summary:'Seeded interpolated noise of order 0, 1 or 2 at the written rate.'},
 mix:{arity:[3,3],summary:'Crossfades a to b by t (0 = a, 1 = b).'},
 range:{arity:[3,3],summary:'Maps a bipolar −1..1 signal onto lo..hi; written x[lo:hi].'},
 Y:{arity:[5,5],summary:'Regime location 0..n−1 of a 0..1 context: Y950(x) — hysteresis, refractory, memory, plasticity.'},
};
const arity:Record<string,[number,number]>=Object.fromEntries(Object.entries(SIGNAL_FUNCTION_INFO).map(([name,info])=>[name,info.arity]));
/** Public names shared with syntax highlighting; their implementations stay in the DSP kernel. */
export const SIGNAL_FUNCTION_ALIASES={f:'lp',fh:'hp',e:'decay'} as const;
export const SIGNAL_FUNCTION_NAMES=Object.freeze([...Object.keys(arity),...Object.keys(SIGNAL_FUNCTION_ALIASES)]);
export function signalFormula(expression:ControlExpr,library:ControlLibrary,variable:(name:string)=>void,living?:ReadonlySet<string>):ControlExpr{
  let budget=256;
  const expand=(node:ControlExpr,stack:string[]=[]):ControlExpr=>{
    if(--budget<0||stack.length>32)throw Error('An audio formula expands to at most 256 nodes and 32 named levels.');
    if(node.kind==='number'){if(!Number.isFinite(node.value))throw Error('Audio formula numbers must be finite.');return node;}
    if(node.kind==='variable'){
      if(/^[1-9]$/.test(node.name))throw Error(`$${node.name} is a recipe parameter: write name=[= … $${node.name} … ] and call name(…) with enough arguments.`);
      variable(node.name);
      return node;
    }
    if(node.kind==='random')throw Error('Audio formulas do not draw ? per sample; use a seeded noise source before the formula.');
    if(node.kind==='name'){
      const constant=node.name==='pi'?Math.PI:node.name==='tau'?2*Math.PI:library.constants?.get(node.name);
      if(constant!==undefined)return {kind:'number',value:constant};
      if(living?.has(node.name))throw Error(`Living signal $${node.name} is read with $${node.name}, not the bare name.`);
      if(stack.includes(node.name))throw Error('Circular audio formula: '+[...stack,node.name].join(' → '));
      const definition=library.definitions.get(node.name);
      if(!definition)throw Error(`Unknown audio formula '${node.name}'; use a [= ...] definition.`);
      return expand(definition,[...stack,node.name]);
    }
    if(node.kind==='unary'){const value=expand(node.value,stack);return value.kind==='number'?{kind:'number',value:node.op==='-'?-value.value:value.value}:{...node,value};}
    if(node.kind==='binary')return {...node,left:expand(node.left,stack),right:expand(node.right,stack)};
    if(node.name==='lr')throw Error('lr(left,right) belongs in a p±1 voice formula: each side of the pair takes one.');
    const recipe=arity[node.name]===undefined?library.definitions.get(node.name):undefined;
    if(recipe){
      // name(a,b): a recipe whose $1…$9 are replaced by the written arguments before expansion.
      if(stack.includes(node.name))throw Error('Circular audio formula: '+[...stack,node.name].join(' → '));
      const written=node.args;
      const bind=(n:ControlExpr):ControlExpr=>n.kind==='variable'&&/^[1-9]$/.test(n.name)?(written[Number(n.name)-1]??n)
        :n.kind==='unary'?{...n,value:bind(n.value)}:n.kind==='binary'?{...n,left:bind(n.left),right:bind(n.right)}:n.kind==='call'?{...n,args:n.args.map(bind)}:n;
      return expand(bind(recipe),[...stack,node.name]);
    }
    node={...node,name:SIGNAL_FUNCTION_ALIASES[node.name as keyof typeof SIGNAL_FUNCTION_ALIASES]??node.name};
    const count=arity[node.name];
    if(count===undefined)throw Error(`Unknown audio function '${node.name}'.`);
    if(node.args.length<count[0]||node.args.length>count[1])throw Error(`${node.name} takes ${count[0]===count[1]?count[0]:count[0]+'–'+count[1]} audio arguments.`);
    const args=node.args.map(a=>expand(a,stack));
    if(['lag','settle','lp','hp','decay','pulse','delay'].includes(node.name)&&args[1].kind==='number'&&args[1].value<0)throw Error(`${node.name} needs a nonnegative time or frequency.`);
    if(['delay','comb','allpass'].includes(node.name)&&args[1].kind==='number'&&!(args[1].value>=0&&args[1].value<=1))throw Error(`${node.name} time is nonnegative and at most 1 second.`);
    if(node.name==='dust'&&args[0].kind==='number'&&!(args[0].value>=0&&args[0].value<=20000))throw Error('dust density is 0–20000 per second.');
    if(node.name==='Y'&&!(args[1].kind==='number'&&Number.isInteger(args[1].value)&&args[1].value>=2&&args[1].value<=16))throw Error('Y regimes is a whole number 2–16: Y950($x,3).');
    if(node.name==='bp'){
      if(args[1].kind==='number'&&!(args[1].value>0&&args[1].value<=20000))throw Error('bp centre is above 0 and at most 20000 Hz.');
      if(args[2].kind==='number'&&!(args[2].value>0&&args[2].value<=100))throw Error('bp Q is above 0 and at most 100.');
    }
    if(node.name==='cleanclip'&&args[2]?.kind==='number'&&!(args[2].value>=0&&args[2].value<=1))throw Error('cleanclip distAmt is 0–1.');
    if((node.name==='decay2'||node.name==='decay2sc')&&args.slice(1).some(a=>a.kind==='number'&&a.value<0))throw Error(`${node.name} attack and release are nonnegative seconds.`);
    if(node.name==='follow'&&args.slice(1).some(a=>a.kind==='number'&&a.value<0))throw Error('follow attack and release are nonnegative seconds.');
    if(node.name==='n'){
      if(args[0].kind==='number'&&!(args[0].value>0&&args[0].value<=20000))throw Error('n(rate,order) rate is above 0 and at most 20000 Hz.');
      if(args[1].kind==='number'&&![0,1,2].includes(args[1].value))throw Error('n(rate,order) order is 0, 1 or 2.');
    }
    if(['edge','clip','fold'].includes(node.name)&&args[1].kind==='number'&&args[2].kind==='number'){
      if(node.name==='edge'&&args[2].value>=args[1].value)throw Error('edge(signal,high,low) needs low < high.');
      if((node.name==='clip'||node.name==='fold')&&args[1].value>args[2].value)throw Error(`${node.name} minimum exceeds maximum.`);
    }
    return {...node,args};
  };
  return expand(expression);
}
