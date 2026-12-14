import {DOME_FUNCTIONS} from './dome-materials';
import {evaluateHydraExpr,hydraReads,type HydraArg,type HydraCall,type HydraProgram} from '../core/hydra';

/* eslint-disable @typescript-eslint/no-explicit-any -- hydra-synth ships without types. */
type Synth=Record<string,any>;
/**
 * Runs inside /hydra.html, a same-origin frame with its own CSP: Hydra's WebGL layer (regl) compiles
 * its draw commands with Function, which the main application's CSP forbids. Score text is never
 * evaluated here either: h[] arrives as data and is rebuilt from whitelisted synth methods.
 */
export interface HydraRenderer {readonly canvas:HTMLCanvasElement;apply(program:HydraProgram):string;frame(time:number,dtMs:number,bpm:number):void;reset():void;setNativeSource(canvas:HTMLCanvasElement):void;dispose():void}
async function start(fold:HTMLCanvasElement,read:(name:string)=>number,fixedSize?:{width:number;height:number},native?:HTMLCanvasElement):Promise<HydraRenderer>{
  const {default:Hydra}=await import('hydra-synth');
  const canvas=document.createElement('canvas');document.body.append(canvas);
  const size=()=>{if(fixedSize)return [fixedSize.width,fixedSize.height];const ratio=Math.min(devicePixelRatio||1,2)*(innerWidth<700?.5:.75);return [Math.max(2,Math.round(innerWidth*ratio)),Math.max(2,Math.round(innerHeight*ratio))];};
  let [width,height]=size();canvas.width=width;canvas.height=height;
  // s0–s3 remain external inputs; internal s4 carries FOLD and s5 carries the native visual master.
  const hydra:any=new Hydra({canvas,width,height,precision:native?'highp':undefined,numSources:6,autoLoop:false,makeGlobal:false,detectAudio:false,enableStreamCapture:false}),synth:Synth=hydra.synth;
  for(const definition of DOME_FUNCTIONS)synth.setFunction(definition);
  // Explicitly clear both ping-pong buffers so every new offline run starts identically.
  for(const output of hydra.o)for(const framebuffer of output.fbos)hydra.regl.clear({framebuffer,color:[0,0,0,0]});
  if(native)synth.s5.init({src:native,dynamic:true},{premultiplyAlpha:true});
  synth.s4.init({src:fold,dynamic:true});let key='';const sourceKeys:Record<string,string>={};
  const resize=(w:number,h:number)=>{width=w;height=h;canvas.width=w;canvas.height=h;hydra.width=w;hydra.height=h;synth.width=w;synth.height=h;hydra.o.forEach((o:any)=>o.resize(w,h));hydra.s.forEach((s:any)=>s.resize(w,h));hydra.regl._refresh();};
  return {
    canvas,
    setNativeSource(canvas){if(native===canvas)return;native=canvas;synth.s5.init({src:canvas,dynamic:true},{premultiplyAlpha:true});key='';},
    reset(){for(const output of hydra.o){for(const framebuffer of output.fbos)hydra.regl.clear({framebuffer,color:[0,0,0,0]});output.pingPongIndex=0;}},
    apply(program){
      if(hydraReads(program,'v')&&!native)return 'Hydra: src(v) needs a connected native visual master.';
      const next=JSON.stringify(program.statements);if(next===key)return '';key=next;
      // Upload the FOLD canvas to the GPU only when the material reads it.
      synth.s4.dynamic=hydraReads(program,'fold');synth.s5.dynamic=hydraReads(program,'v');
      // Initialise external sources (camera/screen/image/video) only when their statement changes, so an
      // unrelated edit never re-prompts for the camera. initCam/initScreen ask the browser for permission.
      for(const statement of program.statements)if(statement.k==='source'){const sk=JSON.stringify(statement);if(sourceKeys[statement.id]!==sk){sourceKeys[statement.id]=sk;try{const src=synth[statement.id];if(statement.method==='initImage'||statement.method==='initVideo')src[statement.method](statement.arg);else src[statement.method](statement.arg!==undefined?Number(statement.arg):undefined);}catch{/* permission denied or unsupported */}}}
      const value=(arg:HydraArg):unknown=>{switch(arg.k){
        case 'num':return arg.v;
        case 'sig':case 'bin':case 'neg':case 'path':case 'clamp':return ()=>evaluateHydraExpr(arg,read);
        case 'arr':{let array:any=[...arg.values];for(const method of arg.methods)array=array[method.name](...method.args);return array;}
        case 'chain':return chain(arg.calls);
        case 'ref':return arg.name==='fold'?synth.s4:arg.name==='v'?synth.s5:synth[arg.name];}};
      const chain=(calls:HydraCall[])=>{let result=synth[calls[0].name](...calls[0].args.map(value));for(const call of calls.slice(1))result=result[call.name](...call.args.map(value));return result;};
      try{
        const written=new Set<string>();let render:string|undefined|null=null;synth.speed=1;
        for(const statement of program.statements){
          if(statement.k==='chain'){chain(statement.calls).out(synth[statement.out]);written.add(statement.out);}
          else if(statement.k==='render')render=statement.out;else if(statement.k==='speed')synth.speed=statement.value;
        }
        for(const out of ['o0','o1','o2','o3'])if(!written.has(out))synth.solid(0,0,0,0).out(synth[out]);
        synth.render(render===null?synth.o0:render===undefined?undefined:synth[render]);return '';
      }catch(error){key='';return 'Hydra: '+(error instanceof Error?error.message:String(error));}
    },
    frame(time,dtMs,bpm){
      const [w,h]=size();if(w!==width||h!==height)resize(w,h);
      // Hydra advances time by dt·speed inside tick(); start from the target so the frame lands exactly on the score clock.
      const speed=synth.speed??1;synth.bpm=bpm;synth.time=(time-dtMs/1000)*speed;hydra.tick(dtMs);
    },
    dispose(){try{hydra.regl.destroy();}catch{}canvas.remove();}
  };
}
(window as unknown as {synoHydra:{start:typeof start}}).synoHydra={start};
