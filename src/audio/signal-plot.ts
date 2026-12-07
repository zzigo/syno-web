// SPDX-License-Identifier: 0BSD
import {signal,type ModContext} from './param-mod';
import type {SignalPlotSpec} from '../core/types';

export interface SignalPlotPoint {t:number;low:number;high:number;value:number}
export interface SignalPlotData {label:string;points:SignalPlotPoint[]}
/** Sample extrema per render quantum preserve one-sample edges when drawing a long time span. */
export function observeSignals(spec:SignalPlotSpec,context:ModContext){
  const traces:SignalPlotData[]=spec.traces.map(t=>({label:t.label,points:[]}));
  const nodes:AudioNode[]=[],sink=context.ctx.createGain();sink.gain.value=0;sink.connect(context.ctx.destination);nodes.push(sink);
  let disposed=false;
  spec.traces.forEach((trace,index)=>{
    const source=signal(trace.link,{...context,nodes},0) as AudioWorkletNode;
    source.port.onmessage=({data}:{data:number[][]})=>{
      if(disposed)return;const points=traces[index].points;
      for(const [frame,low,high,value] of data){if([frame,low,high,value].every(Number.isFinite))points.push({t:(frame/context.ctx.sampleRate)-context.at+context.age,low,high,value});}
      const capacity=Math.min(16384,Math.ceil(context.ctx.sampleRate/128*8)+32);if(points.length>capacity)points.splice(0,points.length-capacity);
    };
    source.port.postMessage({capture:true});source.connect(sink);
  });
  return {traces,at:context.at,end:context.end,dispose(){disposed=true;for(const node of nodes){if(node instanceof AudioWorkletNode){node.port.onmessage=null;node.port.close();}node.disconnect();}}};
}
