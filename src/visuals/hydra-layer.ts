import type {HydraProgram} from '../core/hydra';
import type {HydraRenderer} from './hydra-frame';
import {readHydraSignal} from './hydra-bridge';

/**
 * One Hydra renderer per displaying Growth pod, hosted in a transparent same-origin /hydra.html frame.
 * Hydra (AGPL, separate chunk) loads only there, on demand. The frame reads the FOLD canvas and the
 * signal bridge directly from this document; it never receives code, only h[] data.
 */
export class HydraLayer {
  readonly frameElement:HTMLIFrameElement;private renderer?:HydraRenderer;private starting=false;private disposed=false;failure='';
  constructor(host:HTMLElement,private fold:HTMLCanvasElement){
    const frame=host.ownerDocument.createElement('iframe');frame.className='hydra-canvas';frame.src='/hydra.html';frame.title='Hydra visual layer';
    frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.setAttribute('allowtransparency','true');
    frame.setAttribute('allow','camera; microphone; display-capture');  // Hydra external sources s0.initCam()/initScreen() ask the browser for permission
    this.frameElement=frame;host.prepend(frame);
  }
  get document(){return this.frameElement.ownerDocument;}
  apply(program:HydraProgram){
    if(this.renderer){const failure=this.renderer.apply(program);if(failure!==''||this.failure.startsWith('Hydra:'))this.failure=failure;return;}
    const api=(this.frameElement.contentWindow as unknown as {synoHydra?:{start(fold:HTMLCanvasElement,read:(name:string)=>number):Promise<HydraRenderer>}}|null)?.synoHydra;
    if(!api||this.starting)return;this.starting=true;
    api.start(this.fold,readHydraSignal).then(renderer=>{if(this.disposed)renderer.dispose();else this.renderer=renderer;}).catch(error=>{this.failure='Hydra could not start: '+(error instanceof Error?error.message:String(error));console.warn(this.failure);});
  }
  /** time: score seconds as heard (or free time while stopped); Hydra never keeps its own clock. */
  frame(time:number,dtMs:number,bpm:number){this.renderer?.frame(time,dtMs,bpm);}
  dispose(){this.disposed=true;this.renderer?.dispose();this.renderer=undefined;this.frameElement.remove();}
}
