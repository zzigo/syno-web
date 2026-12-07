import type {SpectralSpec} from '../core/types';

const loaded=new WeakMap<BaseAudioContext,Promise<boolean>>();
/** Load the STFT worklet once per context; a missing AudioWorklet leaves the voice dry. */
export async function ensureSpectralWorklet(context:BaseAudioContext){
  let promise=loaded.get(context);
  if(!promise){promise=(async()=>{if(!context.audioWorklet?.addModule)return false;try{await context.audioWorklet.addModule(new URL('./spectral.worklet.js',import.meta.url));return true;}catch{return false;}})();loaded.set(context,promise);}
  return promise;
}
export function createSpectral(context:BaseAudioContext,spec:SpectralSpec,seed:number,at=0,duration=0){
  if(!context.audioWorklet)return undefined;
  const node=new AudioWorkletNode(context,'syno-spectral',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit',processorOptions:{seed}});
  const names=['freeze','blur','stack','morph','scatter'] as const;
  for(const name of names){
    const param=node.parameters.get(name);if(!param)continue;
    const start=Math.max(0,Math.min(1,spec[name]));
    const end=spec[`${name}End` as keyof SpectralSpec] as number|undefined;
    param.setValueAtTime(start,at);
    if(end!==undefined&&duration>0&&end!==start)param.linearRampToValueAtTime(Math.max(0,Math.min(1,end)),at+duration);
  }
  return {input:node,output:node,node};
}
