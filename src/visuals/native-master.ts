import {validateDomeWorld} from '../packages/world/surface';
// SPDX-License-Identifier: 0BSD
import type {CompiledScore} from '../core/types';
import type {HydraCue} from '../core/hydra';
import {HYDRA_SIMULATION_FPS,hydraSceneAt,hydraSceneClock} from '../core/hydra-scenes';
import type {HydraRenderer} from './hydra-frame';
import {quiltSignals} from '../core/quilt';
import {obtainDevice} from './webgpu-device';
import type {QuiltDraw} from './webgpu-quilt';
import {NativeVisualTexture} from './native-texture';
import {ShaderLayer} from './shader-layer';
import {shaderSignals} from './shader-signals';
import {hasHydraMaster,validateNativeHydra} from './native-hydra';
import {domeSignal} from '../capture/dome';
interface Slot {renderer:HydraRenderer;iframe:HTMLIFrameElement;cue?:HydraCue}
interface Transition {slot?:number;cue?:HydraCue;native:boolean;start:number;duration:number}

/** Score-clock director. Two reusable Hydra states support live scene crossfades.
 * Simulation always runs at 60 Hz; output frames only sample the resulting history. */
export class NativeVisualMaster {
 readonly canvas:HTMLCanvasElement;
 private native:NativeVisualTexture;
 private shaderLayer?:ShaderLayer;private shaderSource='';private picture?:HTMLCanvasElement;
 private world?:import('../packages/world/three-renderer').ThreeWorldRenderer;private worldLoading?:Promise<import('../packages/world/three-renderer').ThreeWorldRenderer|undefined>;private mixed:HTMLCanvasElement;
 private context:CanvasRenderingContext2D;
 private opaque:HTMLCanvasElement;
 private slots:Slot[]=[];
 private loading?:Promise<void>;
 private cancelLoads=new Set<()=>void>();
 private failure?:unknown;
 private disposed=false;
 private score?:CompiledScore;
 private time=0;
 private key='';
 private frame=-1;
 private activeIndex=-1;
 private activeSlot=0;
 private activeCue?:HydraCue;
 private transition?:Transition;
 private direct=false;
 readonly ready:Promise<void>;
 constructor(private size:number,private host:HTMLElement,backend:'webgl'|'gpu'='webgl'){
  this.native=new NativeVisualTexture(size,backend);this.ready=this.native.ready;this.canvas=host.ownerDocument.createElement('canvas');this.canvas.width=this.canvas.height=size;this.context=this.canvas.getContext('2d')!;
  this.opaque=host.ownerDocument.createElement('canvas');this.opaque.width=this.opaque.height=size;this.mixed=host.ownerDocument.createElement('canvas');this.mixed.width=this.mixed.height=size;
 }
 get device(){return this.native.device;}
 private quiltAt(score:CompiledScore,time:number):QuiltDraw|undefined{return score.quilt?{program:score.quilt,signals:quiltSignals(score,time)}:undefined;}
 /** The field texture when this frame is the native picture itself. Composites stay on the canvas. */
 fieldTexture(){return this.direct?this.native.gpuTexture:undefined;}
 async prepare(score:CompiledScore){
  await this.ready;
  if(score.shader){this.shaderLayer??=new ShaderLayer(this.size);this.shaderLayer.compile(score.shader.source);this.shaderSource=score.shader.source;this.picture=this.shaderLayer.canvas;}
  else this.picture=undefined;
  if(score.world?.dome){
   validateDomeWorld(score.world,!!score.visual?.length,!!score.hydra?.length);
   if(!this.world&&!this.disposed){
    this.worldLoading??=import('../packages/world/three-renderer').then(({ThreeWorldRenderer})=>this.disposed?undefined:new ThreeWorldRenderer(this.host.ownerDocument.createElement('canvas'),message=>{this.failure=Error(message);})).catch(error=>{this.worldLoading=undefined;this.failure=error;throw error;});
    const created=await this.worldLoading;
    // The quilt's canvas copy lands after its GPU submit. Draw once before publishing the renderer, so the first master frame already has the stripe.
    if(created&&score.world.props.some(prop=>prop.texture?.source==='q')){created.drawDome(this.size,score.world,0,score.seed,{},this.quiltAt(score,0));const device=await obtainDevice();await device?.queue.onSubmittedWorkDone();}
    if(!this.disposed&&created)this.world=created;
   }
  }

  if(!hasHydraMaster(score))return;validateNativeHydra(score);if(this.failure)throw this.failure;
  const required=score.hydra?.some(c=>c.transition)?2:1;
  if(this.slots.length>=required||this.disposed)return;
  if(!this.loading)this.loading=(async()=>{while(this.slots.length<required&&!this.disposed)await this.loadSlot();})().catch(error=>{this.failure=error;throw error;}).finally(()=>{this.loading=undefined;});
  await this.loading;if(!this.disposed&&this.slots.length<required)await this.prepare(score);
 }
 private async loadSlot(){
  const iframe=this.host.ownerDocument.createElement('iframe');iframe.hidden=true;iframe.title='Hydra scene processor';
  let cancel:()=>void=()=>{};
  const loaded=new Promise<void>((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Hydra scene processor did not load.')),30000);cancel=()=>{clearTimeout(timer);iframe.remove();reject(Error('Hydra scene processor disposed.'));};this.cancelLoads.add(cancel);
   iframe.onload=()=>{clearTimeout(timer);resolve();};iframe.onerror=()=>{clearTimeout(timer);reject(Error('Hydra scene processor failed to load.'));};
  });
  iframe.src='/hydra.html';this.host.append(iframe);
  try{
   await loaded;if(this.disposed)return;
   const api=(iframe.contentWindow as unknown as {synoHydra:{start(fold:HTMLCanvasElement,read:(name:string)=>number,size:{width:number;height:number},native:HTMLCanvasElement):Promise<HydraRenderer>}}).synoHydra;
   const empty=this.host.ownerDocument.createElement('canvas');empty.width=empty.height=2;
   let slot:Slot|undefined;
   const renderer=await api.start(empty,name=>domeSignal(this.score!,this.time,name,slot?.cue),{width:this.size,height:this.size},this.native.canvas);
   slot={renderer,iframe};if(this.disposed){renderer.dispose();iframe.remove();}else this.slots.push(slot);
  }catch(error){iframe.remove();throw error;}finally{this.cancelLoads.delete(cancel);if(this.disposed)iframe.remove();}
 }
 private clear(){for(const slot of this.slots)slot.renderer.reset();this.activeIndex=-1;this.activeSlot=0;this.activeCue=undefined;this.transition=undefined;}
 private beginPicture(){const ctx=this.context;ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,this.size,this.size);ctx.save();ctx.beginPath();ctx.arc(this.size/2,this.size/2,this.size/2,0,Math.PI*2);ctx.clip();}
 private copy(source:HTMLCanvasElement,hydra=false){
  if(this.score?.world?.dome)source=this.world!.drawDome(this.size,this.score.world,this.time,this.score.seed,{v:this.picture??this.native.canvas,...(hydra?{h:source}:{})},this.quiltAt(this.score,this.time));
  this.beginPicture();this.context.drawImage(source,0,0);this.context.restore();
 }
 private blend(old:HTMLCanvasElement|undefined,next:HTMLCanvasElement,amount:number){
  const flat=this.opaque.getContext('2d')!;flat.fillStyle='#000';flat.fillRect(0,0,this.size,this.size);flat.drawImage(next,0,0);
  const ctx=this.mixed.getContext('2d')!;ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,this.size,this.size);if(old)ctx.drawImage(old,0,0);ctx.globalAlpha=Math.max(0,Math.min(1,amount));ctx.drawImage(this.opaque,0,0);ctx.globalAlpha=1;this.copy(this.mixed,true);
 }
 private renderSlot(index:number,cue:HydraCue){
  const slot=this.slots[index];slot.cue=cue;const failure=slot.renderer.apply(cue.program);if(failure)throw Error(failure);
  const clock=hydraSceneClock(this.score!.hydra,cue,this.time,this.score!.duration);
  slot.renderer.frame(cue.dur!==undefined?clock.elapsed:this.time,1000/HYDRA_SIMULATION_FPS,this.score!.tempos?.[0]?.bpm??120);
 }
 private step(index:number){
  const score=this.score!;this.time=index/HYDRA_SIMULATION_FPS;this.native.render(score.visual??[],this.time,score.seed,!score.world?.dome);
  if(this.transition&&this.time>=this.transition.start+this.transition.duration-1e-9)this.transition=undefined;
  const scene=hydraSceneAt(score.hydra,this.time),nextIndex=scene?.index??-1;
  if(nextIndex!==this.activeIndex){
   if(!scene)this.clear();
   else{
    const previous=this.activeCue,previousSlot=this.activeSlot;
    if(scene.cue.transition){
     this.activeSlot=previous?1-previousSlot:this.activeSlot;this.slots[this.activeSlot].renderer.reset();
     this.transition={...(previous?{slot:previousSlot,cue:previous}:{}),native:!previous&&this.time>0,start:scene.cue.t,duration:scene.cue.transition};
    }else{this.transition=undefined;if(scene.cue.memory==='reset'||!previous)this.slots[this.activeSlot].renderer.reset();}
    this.activeIndex=nextIndex;this.activeCue=scene.cue;
   }
  }
  if(!scene){this.copy(this.native.canvas);return;}
  this.activeCue=scene.cue;this.renderSlot(this.activeSlot,scene.cue);
  if(this.transition){
   const old=this.transition;if(old.cue&&old.slot!==undefined)this.renderSlot(old.slot,old.cue);
   const source=old.slot!==undefined?this.slots[old.slot].renderer.canvas:old.native?this.native.canvas:undefined;
   this.blend(source,this.slots[this.activeSlot].renderer.canvas,(this.time-old.start)/old.duration);
  }else this.copy(this.slots[this.activeSlot].renderer.canvas,true);
 }
 render(score:CompiledScore,time:number,_fps=60,budget=8){
  if(this.disposed)throw Error('Visual master is disposed.');
  if(!Number.isFinite(time)||time<0||!Number.isInteger(budget)||budget<1)throw Error('Invalid visual time or replay budget.');
  this.score=score;
  if(score.shader){
   if(!this.shaderLayer){void this.prepare(score).catch(()=>{});return {ready:false,time:0,frame:-1};}
   if(this.shaderSource!==score.shader.source){this.shaderLayer.compile(score.shader.source);this.shaderSource=score.shader.source;}
   this.time=time;this.direct=false;this.picture=this.shaderLayer.canvas;this.shaderLayer.render(time,shaderSignals(score,time));this.copy(this.picture);this.key='';this.frame=-1;return {ready:true,time,frame:Math.floor(time*HYDRA_SIMULATION_FPS)};
  }
  if(score.world?.dome){if(this.failure)throw this.failure;if(!this.world){void this.prepare(score).catch(()=>{});return {ready:false,time:0,frame:-1};}}
  if(!hasHydraMaster(score)){this.time=time;this.direct=!score.world?.dome;this.copy(this.native.render(score.visual??[],time,score.seed,!score.world?.dome));this.key='';this.frame=-1;return {ready:true,time,frame:Math.floor(time*HYDRA_SIMULATION_FPS)};}
  this.direct=false;
  validateNativeHydra(score);if(this.failure)throw this.failure;
  const required=score.hydra?.some(c=>c.transition)?2:1;
  if(this.slots.length<required){void this.prepare(score).catch(()=>{});return {ready:false,time:0,frame:-1};}
  const target=Math.max(0,Math.floor(time*HYDRA_SIMULATION_FPS+1e-7)),key=score.canonical+'\n'+score.seed;
  if(key!==this.key||target<this.frame){this.clear();this.frame=-1;this.key=key;}
  this.score=score;
  for(let steps=0;this.frame<target&&steps<budget;steps++){const index=this.frame+1;this.step(index);this.frame=index;}
  return {ready:this.frame===target,time:this.frame/HYDRA_SIMULATION_FPS,frame:this.frame};
 }
 renderFrame(score:CompiledScore,index:number,fps:number,from=0){
  if(!Number.isInteger(index)||index<0||!Number.isInteger(fps)||fps<1||fps>60)throw Error('Invalid visual frame.');
  const result=this.render(score,from+index/fps,fps,Math.ceil(HYDRA_SIMULATION_FPS/fps)+1);
  if(!result.ready)throw Error(`Sequential visual frames required; replay is at simulation frame ${result.frame}, requested time ${index/fps}.`);return this.canvas;
 }
 dispose(){this.disposed=true;for(const cancel of this.cancelLoads)cancel();this.cancelLoads.clear();for(const slot of this.slots){slot.renderer.dispose();slot.iframe.remove();}this.shaderLayer?.dispose();this.native.dispose();this.world?.dispose();}
}
