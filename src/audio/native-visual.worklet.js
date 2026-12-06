// SPDX-License-Identifier: 0BSD
// fieldValue is supplied from the shared native field kernel when this module is loaded.
class NativeVisualAudio extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [
  {name:'frequency',defaultValue:12,minValue:.001,maxValue:512,automationRate:'a-rate'},
  {name:'modFrequency',defaultValue:0,minValue:0,maxValue:512,automationRate:'a-rate'},
  {name:'phase',defaultValue:0,minValue:-36000,maxValue:36000,automationRate:'a-rate'},
  {name:'modPhase',defaultValue:0,minValue:-36000,maxValue:36000,automationRate:'a-rate'},
  {name:'index',defaultValue:0,minValue:0,maxValue:32,automationRate:'a-rate'},
 ];}
 constructor(options){
  super();const spec=options.processorOptions;
  this.startFrame=spec.startFrame;this.stopFrame=spec.stopFrame;this.age=spec.age??0;
  this.wave=spec.wave;this.modWave=spec.modWave;this.seed=spec.seed;
  this.port.onmessage=({data})=>{if(Number.isFinite(data.stopFrame))this.stopFrame=Math.min(this.stopFrame,data.stopFrame);};
 }
 process(_inputs,outputs,parameters){
  const channel=outputs[0][0];
  for(let i=0;i<channel.length;i++){
   const frame=currentFrame+i;if(frame<this.startFrame||frame>=this.stopFrame){channel[i]=0;continue;}
   const frequency=parameters.frequency.length===1?parameters.frequency[0]:parameters.frequency[i];
   const modFrequency=parameters.modFrequency.length===1?parameters.modFrequency[0]:parameters.modFrequency[i];
   const index=parameters.index.length===1?parameters.index[0]:parameters.index[i];
   const phase=parameters.phase?(parameters.phase.length===1?parameters.phase[0]:parameters.phase[i]):0;
   const modPhase=parameters.modPhase?(parameters.modPhase.length===1?parameters.modPhase[0]:parameters.modPhase[i]):0;
   const coordinate=this.age+(frame-this.startFrame)/sampleRate;
   channel[i]=fieldValue(coordinate,frequency,modFrequency,index,this.wave,this.modWave,this.seed,phase,modPhase);
  }
  if(currentFrame+channel.length>=this.stopFrame){this.port.postMessage({ended:true});return false;}
  return true;
 }
}
registerProcessor('native-visual',NativeVisualAudio);
