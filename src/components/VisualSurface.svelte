<script lang="ts">
 import {onMount} from 'svelte';
 import {scoreSections} from '../core/sections';
 import {session,engine} from '../state.svelte';
 import DomeExport from './DomeExport.svelte';
 import {TEXTURE_PREVIEW} from '../visuals/texture-budget';
 import type {CompiledScore} from '../core/types';
 let {score,viewMode='dome',presentation=false}:{score:CompiledScore;viewMode?:'flat'|'dome';presentation?:boolean}=$props();
 let container:HTMLDivElement,flat:HTMLCanvasElement,dome:HTMLCanvasElement;
 let mode=$state<'flat'|'dome'>('dome'),error=$state(''),seat=$state<number|'zenith'>(0),fps=$state(60),exportOpen=$state(false),resetVersion=0;
 $effect(()=>{mode=viewMode;});
 const playing=()=>session.playing&&engine.running&&session.playbackDocumentId===session.activeDocumentId&&session.playbackOwner==='editor';
 onMount(()=>{
  let disposed=false,frame=0,cleanup=()=>{};
  (async()=>{
   const [{NativeVisualMaster}]=await Promise.all([import('../visuals/native-master')]);if(disposed)return;
   const master=new NativeVisualMaster(TEXTURE_PREVIEW,container,'gpu');await master.ready;if(disposed){master.dispose();return;}
   const spectator=master.device?new (await import('../visuals/webgpu-spectator')).WebGpuSpectator(dome,master.device):undefined;
   const THREE=spectator?undefined:await import('three');if(disposed){spectator?.dispose();master.dispose();return;}
   const texture=THREE?new THREE.CanvasTexture(master.canvas):undefined;if(texture)texture.colorSpace=THREE!.SRGBColorSpace;
   const renderer=THREE?new THREE.WebGLRenderer({canvas:dome,antialias:true}):undefined;renderer?.setPixelRatio(Math.min(2,devicePixelRatio));
   const scene=THREE?new THREE.Scene():undefined,geometry=THREE?(await import('../visuals/native-texture')).domeSurface():undefined,material=THREE&&texture?new THREE.MeshBasicMaterial({map:texture,side:THREE.BackSide,toneMapped:false}):undefined;
   if(THREE&&scene&&geometry&&material)scene.add(new THREE.Mesh(geometry,material));
   const camera=THREE?new THREE.PerspectiveCamera(100,1,.01,100):undefined,ctx=flat.getContext('2d')!;
   let yaw=0,pitch=seat==='zenith'?Math.PI/2-.0001:.6,lastSeat=seat,lastReset=resetVersion,lastPaint=-Infinity,pointer:{x:number;y:number}|undefined;
   const down=(e:PointerEvent)=>{pointer={x:e.clientX,y:e.clientY};dome.setPointerCapture(e.pointerId);};
   const move=(e:PointerEvent)=>{if(!pointer)return;yaw-=(e.clientX-pointer.x)*.005;pitch=Math.max(.02,Math.min(Math.PI/2-.0001,pitch+(e.clientY-pointer.y)*.005));pointer={x:e.clientX,y:e.clientY};};
   const up=()=>{pointer=undefined;};
   dome.addEventListener('pointerdown',down);dome.addEventListener('pointermove',move);dome.addEventListener('pointerup',up);dome.addEventListener('pointercancel',up);
   const draw=(now=performance.now())=>{
    if(disposed)return;frame=requestAnimationFrame(draw);if(!container.checkVisibility()||exportOpen||now-lastPaint<1000/fps-.5)return;lastPaint=now;
    const current=playing()?engine.currentScore??score:score,t=playing()?engine.audibleCycleTime:(scoreSections(current)[session.selectedSection]?.t??0);
    const full=playing()&&current.playbackRange&&current.playbackRange.index>=0?session.playbackScore??current:current;
    const sourceTime=t+(full!==current?(current.playbackRange?.from??0):0);
    try{master.render(full,sourceTime,fps);error='';}catch(e){error=String(e);return;}
    if(mode==='flat'){if(flat.width!==TEXTURE_PREVIEW){flat.width=flat.height=TEXTURE_PREVIEW;}ctx.drawImage(master.canvas,0,0);}
    else {if(lastReset!==resetVersion||lastSeat!==seat&&(seat==='zenith'||lastSeat==='zenith')){yaw=0;pitch=seat==='zenith'?Math.PI/2-.0001:.6;lastReset=resetVersion;}lastSeat=seat;
     const width=Math.max(1,dome.clientWidth),height=Math.max(1,dome.clientHeight);
     if(spectator){const picture=master.fieldTexture()??spectator.fromCanvas(master.canvas);spectator.draw(picture,width,height,{seat,yaw,pitch});}
     else if(renderer&&camera&&scene&&texture){texture.needsUpdate=true;if(dome.width!==Math.floor(width*renderer.getPixelRatio())||dome.height!==Math.floor(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();camera.position.set((seat==='zenith'?0:seat)*1.2,.3,0);camera.lookAt(camera.position.x+Math.sin(yaw)*Math.cos(pitch),camera.position.y+Math.sin(pitch),camera.position.z-Math.cos(yaw)*Math.cos(pitch));renderer.render(scene,camera);}
    }
   };draw();
   cleanup=()=>{cancelAnimationFrame(frame);dome.removeEventListener('pointerdown',down);dome.removeEventListener('pointermove',move);dome.removeEventListener('pointerup',up);dome.removeEventListener('pointercancel',up);master.dispose();spectator?.dispose();texture?.dispose();geometry?.dispose();material?.dispose();renderer?.dispose();renderer?.forceContextLoss();};
  })().catch(e=>{error=String(e);});
  return ()=>{disposed=true;cleanup();};
 });
</script>
<div class="visual-surface" bind:this={container}>
 {#if !presentation}<div class="toolbar" aria-label="Visual preview">
  <button onclick={()=>mode=mode==='dome'?'flat':'dome'} aria-label={mode==='dome'?'Switch to master':'Switch to dome'} title={mode==='dome'?'Dome · switch to master':'Master · switch to dome'}>{mode==='dome'?'D':'M'}</button>
  {#if mode==='dome'}<select aria-label="Spectator seat" bind:value={seat}><option value={0}>Centre seat</option><option value={-1}>Left seat</option><option value={1}>Right seat</option><option value="zenith">Zenith view</option></select><button onclick={()=>resetVersion++} title="Reset spectator camera">R</button>{/if}
  <select aria-label="Preview frame rate" bind:value={fps}><option value={60}>60 fps</option><option value={30}>30 fps</option></select>
  <button onclick={()=>exportOpen=true} title="Export domemaster" aria-label="Export domemaster">E</button>
 </div>{/if}
 <div class="picture"><canvas class:hide={mode!=='flat'} class="master" bind:this={flat} aria-label="Native visual domemaster, front at bottom"></canvas><canvas class:hide={mode!=='dome'} bind:this={dome} aria-label="Virtual dome spectator preview. Drag to look around."></canvas></div>
 {#if error}<div class="error" role="alert">{error}</div>{/if}
</div>
{#if exportOpen}<DomeExport {fps} onclose={()=>exportOpen=false}/>{/if}
<style>
 .visual-surface{position:absolute;inset:0;background:#000;color:#dab4cf;display:flex;flex-direction:column;font:11px var(--mono)}
 .toolbar{min-height:32px;display:flex;gap:9px;align-items:center;padding:0 8px;flex-wrap:wrap}button,select{font:inherit;color:inherit;background:transparent;border:0;outline-offset:3px;padding:5px 2px;cursor:pointer}select{appearance:none;-webkit-appearance:none}option{background:#101a15;color:#c1d2c5}button:hover,select:hover{color:#fff}
 .picture{flex:1;min-height:0;display:grid;place-items:center;overflow:hidden}canvas{width:100%;height:100%;min-height:0;touch-action:none}canvas.master{object-fit:contain}.hide{display:none}
 .error{position:absolute;inset:60px 10px auto;color:#ffafaf}
</style>
