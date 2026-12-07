// SPDX-License-Identifier: 0BSD
/**
 * The last safety stage before the limiter. Saturating modulation chains and feedback are
 * allowed to explode; a non-finite sample is not: once it reaches the DynamicsCompressor its
 * state stays NaN and the whole output goes silent. The guard replaces NaN with 0, clamps
 * ±Infinity and runaway values to ±8, and reports how many samples it repaired.
 */
const SOURCE=`class SynoGuard extends AudioWorkletProcessor{
 constructor(){super();this.bad=0;this.frames=0;}
 process(inputs,outputs){const input=inputs[0],output=outputs[0];
  for(let c=0;c<output.length;c++){const i=input[c],o=output[c];if(!i){o.fill(0);continue;}
   for(let n=0;n<o.length;n++){const x=i[n];if(x>=-8&&x<=8)o[n]=x;else if(x>8)o[n]=8;else if(x<-8)o[n]=-8;else{o[n]=0;this.bad++;}}}
  this.frames+=128;if(this.frames>=sampleRate/4){if(this.bad)this.port.postMessage(this.bad);this.bad=0;this.frames=0;}
  return true;}}
registerProcessor('syno-guard',SynoGuard);`;
const loaded=new WeakMap<BaseAudioContext,Promise<boolean>>();
async function ensureGuardModule(context:BaseAudioContext){
 let promise=loaded.get(context);
 if(!promise){promise=(async()=>{
  if(!context.audioWorklet?.addModule)return false;
  const url=URL.createObjectURL(new Blob([SOURCE],{type:'text/javascript'}));
  try{await context.audioWorklet.addModule(url);return true;}catch{return false;}finally{URL.revokeObjectURL(url);}
 })();loaded.set(context,promise);}
 return promise;
}
/** Splices the guard between `from` and `to`; leaves the direct connection when AudioWorklet is missing. */
export async function insertOutputGuard(context:BaseAudioContext,from:AudioNode,to:AudioNode,onRepair?:(count:number)=>void):Promise<AudioWorkletNode|undefined>{
 if(!(await ensureGuardModule(context)))return undefined;
 const guard=new AudioWorkletNode(context,'syno-guard',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',channelInterpretation:'speakers'});
 guard.port.onmessage=({data})=>onRepair?.(Number(data)||0);
 from.disconnect(to);from.connect(guard).connect(to);
 return guard;
}
