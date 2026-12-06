import {hasNativeHydra} from '../visuals/native-hydra';
import {patchFromHash} from '../core/shared-patch';
import type {NativeVisualMaster} from '../visuals/native-master';
// SPDX-License-Identifier: 0BSD
import {compile} from '../core/parser';
import {activeHydraCue} from '../core/hydra';
import {AudioEngine} from '../audio/engine';
import {encodeWav,protectPeak} from '../audio/render-file';
import {encodeMonoWav} from '../audio/mono-wav';
import {DOME_CHANNELS,domeOptions,domeSignal,exactAudio,frameTime,validateDomeScore,type DomeOptions} from './dome';
import type {CompiledScore} from '../core/types';
import type {HydraRenderer} from '../visuals/hydra-frame';
import './dome.css';

const main=document.createElement('main');
main.innerHTML=`<header><a href="/">syNo</a><span>Fulldome · exportación offline</span></header><p>Partitura fija · hemisfera 180° · frente abajo · audio L / R / C / LFE / Ls / Rs</p><label>Partitura .syn <input id="file" type="file" accept=".syn,.txt"></label><textarea id="score" aria-label="Partitura" spellcheck="false" placeholder="Abrí la partitura del piloto o pegá una partitura con spk5.1 y h[]."></textarea><div class="controls"><label>Tamaño <select id="size"><option>512</option><option>2048</option><option selected>4096</option></select></label><label>FPS <select id="fps"><option>30</option><option>60</option></select></label><label>Fotograma <input id="index" type="number" min="0" value="0"></label><button id="preview">Ver fotograma</button><button id="png">Guardar PNG</button></div><p>La secuencia completa y los WAV se exportan con el comando local <code>npm run fulldome -- --help</code>.</p><output id="status" aria-live="polite">Listo para cargar.</output><div id="stage"></div>`;
document.body.append(main);
const element=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const area=element<HTMLTextAreaElement>('score'),status=element<HTMLOutputElement>('status'),stage=element<HTMLDivElement>('stage');
let native:NativeVisualMaster|undefined;
let renderer:HydraRenderer|undefined,iframe:HTMLIFrameElement|undefined,canvas:HTMLCanvasElement|undefined,score:CompiledScore,options:DomeOptions,source='',time=0,nextFrame=0,channels:Float32Array[]|undefined,metadata:Record<string,unknown>;
const base64=(blob:Blob)=>new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve((reader.result as string).split(',')[1]);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
async function load(text:string,input:Partial<DomeOptions>={},seed=3181){
 const nextScore=compile(text,seed),settings=domeOptions({duration:nextScore.duration,...input});validateDomeScore(nextScore,settings);
 native?.dispose();native=undefined;renderer?.dispose();renderer=undefined;iframe?.remove();stage.replaceChildren();channels=undefined;
 source=text;score=nextScore;options=settings;time=0;nextFrame=0;area.value=text;
 if(score.visual?.length){const {NativeVisualMaster}=await import('../visuals/native-master');native=new NativeVisualMaster(options.size,stage);await native.prepare(score);}else{
 iframe=document.createElement('iframe');iframe.src='/hydra.html';iframe.title='Motor visual';iframe.className='renderer';stage.append(iframe);
 await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Hydra frame did not load.')),30000);iframe!.onload=()=>{clearTimeout(timer);resolve();};iframe!.onerror=()=>{clearTimeout(timer);reject(Error('Hydra frame failed to load.'));};});
 const api=(iframe.contentWindow as unknown as {synoHydra:{start(fold:HTMLCanvasElement,read:(name:string)=>number,size:{width:number;height:number}):Promise<HydraRenderer>}}).synoHydra;
 const empty=document.createElement('canvas');empty.width=empty.height=2;
 renderer=await api.start(empty,name=>domeSignal(score,time,name),{width:options.size,height:options.size});
 }
 canvas=document.createElement('canvas');canvas.width=canvas.height=options.size;canvas.setAttribute('aria-label','Domemaster, frente abajo');stage.append(canvas);
 const sourceHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source))),b=>b.toString(16).padStart(2,'0')).join('');
 metadata={version:1,sourceHash,visualPipeline:hasNativeHydra(score)?'native→Hydra':score.visual?.length?'native':'Hydra',feedbackStepSeconds:score.hydra?.length?1/options.fps:undefined,seed:score.seed,master:options.master,width:options.size,height:options.size,fps:options.fps,duration:options.duration,frames:Math.round(options.duration*options.fps),projection:'180-degree equidistant azimuthal fisheye',orientation:{front:'bottom',right:'right',zenith:'centre'},audio:{sampleRate:48000,bitDepth:24,channels:DOME_CHANNELS,channelMask:score.speakerLayout!.channelMask},colour:{encoding:'8-bit RGB PNG',transfer:score.visual?.length?'Native display RGB; venue colour validation pending':'Hydra display RGB; venue colour validation pending'},diagnostic:!!options.diagnostic,venueValidated:false};
 status.textContent=`${options.duration}s · ${options.size} × ${options.size} · ${options.fps} fps · semilla ${score.seed}`;
 return metadata;
}
function diagnostic(ctx:CanvasRenderingContext2D,index:number){
 const size=options.size,c=size/2;ctx.strokeStyle='#507080';ctx.lineWidth=Math.max(1,size/1024);
 for(const r of [.25,.5,.75,.99]){ctx.beginPath();ctx.arc(c,c,c*r,0,Math.PI*2);ctx.stroke();}
 for(let a=0;a<Math.PI*2;a+=Math.PI/4){ctx.beginPath();ctx.moveTo(c,c);ctx.lineTo(c+Math.cos(a)*c,c+Math.sin(a)*c);ctx.stroke();}
 ctx.textAlign='center';ctx.fillStyle='#b3c1c6';ctx.font=`${size/30}px sans-serif`;ctx.fillText('FRONT · L       R',c,size*.86);ctx.fillText('BACK',c,size*.14);ctx.fillText('ZENITH',c,size*.44);
 const starts=[.5,3,5.5,8,10.5,13],active=starts.findIndex(at=>time>=at&&time<at+1);
 const sync=index===Math.round(.5*options.fps)||index===19*options.fps;
 if(active>=0){ctx.font=`${size/12}px sans-serif`;ctx.fillText(`${active+1} · ${DOME_CHANNELS[active]}`,c,size*.62);}
 if(sync){ctx.fillStyle='#b0b0b0';ctx.fillRect(size*.46,size*.46,size*.08,size*.08);}
}
function renderFrame(index:number){
 if((!renderer&&!native)||!canvas)throw Error('Load a score before rendering.');
 if(index!==nextFrame)throw Error(`Sequential render required: expected ${nextFrame}, got ${index}. Reload to restart feedback.`);
 time=frameTime(index,options);
 if(native)native.renderFrame(score,index,options.fps);else{const cue=activeHydraCue(score.hydra,time)!;const failure=renderer!.apply(cue.program);if(failure)throw Error(failure);renderer!.frame(time,1000/options.fps,score.tempos?.[0]?.bpm??120);}
 const ctx=canvas.getContext('2d')!;ctx.fillStyle='#000';ctx.fillRect(0,0,options.size,options.size);if(native)ctx.drawImage(native.canvas,0,0);ctx.save();ctx.beginPath();ctx.arc(options.size/2,options.size/2,options.size/2,0,Math.PI*2);ctx.clip();if(!native)ctx.drawImage(renderer!.canvas,0,0);
 if(options.diagnostic)diagnostic(ctx,index);ctx.restore();nextFrame++;
 return canvas.toDataURL('image/png').split(',')[1];
}
async function audio(){
 const result=await new AudioEngine().render(score,true,options.master,message=>{status.textContent=message;});
 channels=exactAudio(Array.from({length:6},(_,i)=>result.buffer.getChannelData(i)),Math.round(options.duration*48000));
 const protection=protectPeak(channels);metadata={...metadata,peakProtection:protection,audioFrames:channels[0].length};return metadata;
}
async function audioFile(index:number){
 if(!channels)throw Error('Render audio first.');
 if(index===-1)return base64(encodeWav(channels,48000,score.speakerLayout!.channelMask));
 if(!Number.isInteger(index)||index<0||index>5)throw Error('Invalid channel.');
 return base64(encodeMonoWav(channels[index]));
}
const api={load,frame:renderFrame,audio,audioFile,metadata:()=>metadata};
(window as unknown as {synoDome:typeof api}).synoDome=api;
element<HTMLInputElement>('file').onchange=async event=>{const file=(event.target as HTMLInputElement).files?.[0];if(file)area.value=await file.text();};
element<HTMLButtonElement>('preview').onclick=async()=>{try{const index=Number(element<HTMLInputElement>('index').value);await load(area.value,{size:Number(element<HTMLSelectElement>('size').value),fps:Number(element<HTMLSelectElement>('fps').value)});for(let i=0;i<=index;i++)renderFrame(i);}catch(error){status.textContent=String(error);}};
element<HTMLButtonElement>('png').onclick=()=>{if(!canvas)return;const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=`dome_${String(Math.max(0,nextFrame-1)).padStart(6,'0')}.png`;a.click();};

const requestedFps=new URL(location.href).searchParams.get('fps');if(requestedFps==='30'||requestedFps==='60')element<HTMLSelectElement>('fps').value=requestedFps;
void patchFromHash(location.hash).then(async patch=>{if(!patch)return;area.value=patch.source;try{await load(patch.source,{size:512,fps:Number(element<HTMLSelectElement>('fps').value)},patch.seed);renderFrame(0);}catch(error){status.textContent=String(error);}}).catch(error=>{status.textContent=String(error);});
