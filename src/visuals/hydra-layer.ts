import {hasHydraDirector} from '../core/hydra-scenes';
import type {NativeVisualMaster} from './native-master';
import {hydraReads,type HydraProgram} from '../core/hydra';
import type {HydraRenderer} from './hydra-frame';
import type {NativeVisualTexture} from './native-texture';
import {readHydraSignal,nativeHydraInput} from './hydra-bridge';

/**
 * One Hydra renderer per displaying Growth pod, hosted in a transparent same-origin /hydra.html frame.
 * Hydra (AGPL, separate chunk) loads only there, on demand. The frame reads the FOLD canvas and the
 * signal bridge directly from this document; it never receives code, only h[] data.
 */
export class HydraLayer {
  private director?:NativeVisualMaster;private directorLoading=false;private directorMode=false;
  private native?:NativeVisualTexture;private nativeLoading=false;
  readonly frameElement:HTMLIFrameElement;private renderer?:HydraRenderer;private starting=false;private disposed=false;failure='';
  constructor(private host:HTMLElement,private fold:HTMLCanvasElement){
    const frame=host.ownerDocument.createElement('iframe');frame.className='hydra-canvas';frame.src='/hydra.html';frame.title='Hydra visual layer';
    frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.setAttribute('allowtransparency','true');
    frame.setAttribute('allow','camera; microphone; display-capture');  // Hydra external sources s0.initCam()/initScreen() ask the browser for permission
    this.frameElement=frame;host.prepend(frame);
  }
  get document(){return this.frameElement.ownerDocument;}
  apply(program:HydraProgram){
    const input=nativeHydraInput(0);
    if(hasHydraDirector(input.score)){
      this.directorMode=true;this.frameElement.style.display='none';
      if(!this.director&&!this.directorLoading){this.directorLoading=true;void import('./native-master').then(async({NativeVisualMaster})=>{if(this.disposed)return;const director=new NativeVisualMaster(512,this.host,'gpu');await director.ready;if(this.disposed){director.dispose();return;}director.canvas.className='hydra-canvas';director.canvas.style.objectFit='contain';this.host.prepend(director.canvas);this.director=director;}).catch(error=>{this.failure=String(error);});}
      return;
    }
    if(this.directorMode){this.directorMode=false;this.director?.canvas.remove();this.director?.dispose();this.director=undefined;this.directorLoading=false;this.frameElement.style.display='';this.renderer?.reset();}

    if(hydraReads(program,'v')&&!this.native){
      if(!this.nativeLoading){this.nativeLoading=true;void import('./native-texture').then(async({NativeVisualTexture})=>{if(this.disposed)return;const native=new NativeVisualTexture(512,'gpu');await native.ready;if(this.disposed){native.dispose();return;}this.native=native;this.renderer?.setNativeSource(native.canvas);}).catch(error=>{this.failure='Native Hydra source: '+String(error);});}
      return;
    }
    if(this.renderer){const failure=this.renderer.apply(program);if(failure!==''||this.failure.startsWith('Hydra:'))this.failure=failure;return;}
    const api=(this.frameElement.contentWindow as unknown as {synoHydra?:{start(fold:HTMLCanvasElement,read:(name:string)=>number,size?:{width:number;height:number},native?:HTMLCanvasElement):Promise<HydraRenderer>}}|null)?.synoHydra;
    if(!api||this.starting)return;this.starting=true;
    api.start(this.fold,readHydraSignal,undefined,this.native?.canvas).then(renderer=>{if(this.disposed)renderer.dispose();else {this.renderer=renderer;if(this.native)renderer.setNativeSource(this.native.canvas);}}).catch(error=>{this.failure='Hydra could not start: '+(error instanceof Error?error.message:String(error));console.warn(this.failure);});
  }
  /** time: score seconds as heard (or free time while stopped); Hydra never keeps its own clock. */
  frame(time:number,dtMs:number,bpm:number){if(this.directorMode){if(this.director){const input=nativeHydraInput(time);try{this.director.render(input.score,input.time,60);this.failure='';}catch(error){this.failure=String(error);}}return;}if(this.native){const input=nativeHydraInput(time);if(!input.score.diagnostics.length)this.native.render(input.score.visual??[],input.time,input.score.seed);}this.renderer?.frame(time,dtMs,bpm);}
  dispose(){this.disposed=true;this.director?.canvas.remove();this.director?.dispose();this.native?.dispose();this.renderer?.dispose();this.renderer=undefined;this.frameElement.remove();}
}
