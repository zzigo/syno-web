// SPDX-License-Identifier: 0BSD
import type {CompiledScore} from '../core/types';
import type {HydraRenderer} from './hydra-frame';
import {NativeVisualTexture} from './native-texture';
import {hasNativeHydra,validateNativeHydra} from './native-hydra';
import {domeSignal} from '../capture/dome';

/** Fixed-step render graph: native texture -> optional Hydra processing -> circular final master.
 * Replay is bounded per UI frame; offline callers request every frame sequentially. */
export class NativeVisualMaster {
 readonly canvas:HTMLCanvasElement;
 private native:NativeVisualTexture;
 private context:CanvasRenderingContext2D;
 private iframe?:HTMLIFrameElement;
 private hydra?:HydraRenderer;
 private loading?:Promise<void>;
 private cancelLoad?:()=>void;
 private failure?:unknown;
 private disposed=false;
 private score?:CompiledScore;
 private time=0;
 private key='';
 private frame=-1;
 constructor(private size:number,private host:HTMLElement){
  this.native=new NativeVisualTexture(size);this.canvas=host.ownerDocument.createElement('canvas');this.canvas.width=this.canvas.height=size;this.context=this.canvas.getContext('2d')!;
 }
 async prepare(score:CompiledScore){
  if(!hasNativeHydra(score))return;validateNativeHydra(score);
  if(this.hydra)return;if(this.failure)throw this.failure;
  if(!this.loading)this.loading=this.loadHydra().catch(error=>{this.failure=error;throw error;});
  await this.loading;
 }
 private async loadHydra(){
  const iframe=this.host.ownerDocument.createElement('iframe');this.iframe=iframe;iframe.hidden=true;iframe.title='Hydra processing for native visuals';
  const loaded=new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Hydra bridge did not load.')),30000);this.cancelLoad=()=>{clearTimeout(timer);reject(Error('Hydra bridge disposed.'));};iframe.onload=()=>{clearTimeout(timer);resolve();};iframe.onerror=()=>{clearTimeout(timer);reject(Error('Hydra bridge failed to load.'));};});
  iframe.src='/hydra.html';this.host.append(iframe);await loaded;this.cancelLoad=undefined;if(this.disposed)return;
  const api=(iframe.contentWindow as unknown as {synoHydra:{start(fold:HTMLCanvasElement,read:(name:string)=>number,size:{width:number;height:number},native:HTMLCanvasElement):Promise<HydraRenderer>}}).synoHydra;
  const empty=this.host.ownerDocument.createElement('canvas');empty.width=empty.height=2;
  const hydra=await api.start(empty,name=>domeSignal(this.score!,this.time,name),{width:this.size,height:this.size},this.native.canvas);
  if(this.disposed)hydra.dispose();else this.hydra=hydra;
 }
 private copy(source:HTMLCanvasElement){
  const ctx=this.context;ctx.fillStyle='#000';ctx.fillRect(0,0,this.size,this.size);ctx.save();ctx.beginPath();ctx.arc(this.size/2,this.size/2,this.size/2,0,Math.PI*2);ctx.clip();ctx.drawImage(source,0,0);ctx.restore();
 }
 render(score:CompiledScore,time:number,fps=60,budget=8){
  if(this.disposed)throw Error('Visual master is disposed.');
  if(!hasNativeHydra(score)){this.copy(this.native.render(score.visual??[],time,score.seed));this.key='';this.frame=-1;return {ready:true,time,frame:Math.floor(time*fps)};}
  validateNativeHydra(score);if(this.failure)throw this.failure;
  if(!this.hydra){void this.prepare(score).catch(()=>{});return {ready:false,time:0,frame:-1};}
  const target=Math.max(0,Math.floor(time*fps+1e-7)),key=score.canonical+'\n'+score.seed+'\n'+fps;
  if(key!==this.key||target<this.frame){this.hydra.reset();this.frame=-1;this.key=key;}
  this.score=score;
  for(let steps=0;this.frame<target&&steps<budget;steps++){
   const index=this.frame+1;this.time=index/fps;this.native.render(score.visual??[],this.time,score.seed);
   const cue=[...(score.hydra??[])].reverse().find(c=>c.t<=this.time+1e-9);
   if(cue){const failure=this.hydra.apply(cue.program);if(failure)throw Error(failure);this.hydra.frame(this.time,1000/fps,score.tempos?.[0]?.bpm??120);this.copy(this.hydra.canvas);}
   else this.copy(this.native.canvas);
   this.frame=index;
  }
  return {ready:this.frame===target,time:this.frame/fps,frame:this.frame};
 }
 renderFrame(score:CompiledScore,index:number,fps:number){
  if(!Number.isInteger(index)||index<0)throw Error('Invalid visual frame.');
  const result=this.render(score,index/fps,fps,1);if(!result.ready)throw Error(`Sequential native/Hydra frames required; replay is at frame ${result.frame}, requested ${index}.`);return this.canvas;
 }
 dispose(){this.disposed=true;this.cancelLoad?.();this.hydra?.dispose();this.iframe?.remove();this.native.dispose();}
}
