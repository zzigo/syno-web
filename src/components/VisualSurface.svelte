<script lang="ts">
 import {onMount} from 'svelte';
 import {session,engine} from '../state.svelte';
 import {hasHydraMaster} from '../visuals/native-hydra';
 import {patchLink} from '../core/shared-patch';
 import type {CompiledScore} from '../core/types';
 let {score}:{score:CompiledScore}=$props();
 let container:HTMLDivElement,flat:HTMLCanvasElement,dome:HTMLCanvasElement;
 let mode=$state<'flat'|'dome'>('dome'),error=$state(''),time=$state(0),seek=$state(0),seat=$state(0),fps=$state(60),resetVersion=0;
 let renderPending=$state(false);
 let save:()=>void=()=>{};
 async function exportMaster(){const url=new URL(await patchLink(new URL('/fulldome.html',location.href).href,{version:1,grammar:2,title:session.title,source:session.source,seed:score.seed,loop:false}));url.searchParams.set('fps',String(fps));window.open(url.href,'_blank','noopener');}
 function stepFrame(direction:number){seek=Math.max(0,Math.min(Math.max(0,score.duration-1/fps),(Math.round(seek*fps)+direction)/fps));}
 $effect(()=>{session.activeDocumentId;seek=0;});
 $effect(()=>{if(seek>=score.duration)seek=Math.max(0,score.duration-1/fps);});
 const playing=()=>session.playing&&engine.running&&session.playbackDocumentId===session.activeDocumentId&&session.playbackOwner==='editor';
 onMount(()=>{
  let disposed=false,frame=0,cleanup=()=>{};
  (async()=>{
   const [THREE,{NativeVisualMaster},{domeSurface}]=await Promise.all([import('three'),import('../visuals/native-master'),import('../visuals/native-texture')]);if(disposed)return;
   const master=new NativeVisualMaster(1024,container),texture=new THREE.CanvasTexture(master.canvas);texture.colorSpace=THREE.SRGBColorSpace;
   const renderer=new THREE.WebGLRenderer({canvas:dome,antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));
   const scene=new THREE.Scene(),geometry=domeSurface(),material=new THREE.MeshBasicMaterial({map:texture,side:THREE.BackSide,toneMapped:false});scene.add(new THREE.Mesh(geometry,material));
   const camera=new THREE.PerspectiveCamera(100,1,.01,100),ctx=flat.getContext('2d')!;
   let yaw=0,pitch=.6,lastReset=resetVersion,pointer:{x:number;y:number}|undefined;
   const down=(e:PointerEvent)=>{pointer={x:e.clientX,y:e.clientY};dome.setPointerCapture(e.pointerId);};
   const move=(e:PointerEvent)=>{if(!pointer)return;yaw-=(e.clientX-pointer.x)*.005;pitch=Math.max(.02,Math.min(1.55,pitch+(e.clientY-pointer.y)*.005));pointer={x:e.clientX,y:e.clientY};};
   const up=()=>{pointer=undefined;};
   dome.addEventListener('pointerdown',down);dome.addEventListener('pointermove',move);dome.addEventListener('pointerup',up);dome.addEventListener('pointercancel',up);
   save=()=>{const a=document.createElement('a');a.download=`visual-master-${time.toFixed(3)}s.png`;a.href=master.canvas.toDataURL('image/png');a.click();};
   const draw=()=>{
    if(disposed)return;frame=requestAnimationFrame(draw);if(!container.checkVisibility())return;
    const current=playing()?engine.currentScore??score:score,t=playing()?engine.audibleCycleTime:seek;time=t;
    const full=playing()&&current.playbackRange&&current.playbackRange.index>=0?session.playbackScore??current:current;
    const sourceTime=t+(full!==current?(current.playbackRange?.from??0):0);
    try{const result=master.render(full,sourceTime,fps);renderPending=!result.ready;error='';}catch(e){error=String(e);return;}
    if(mode==='flat'){if(flat.width!==1024){flat.width=flat.height=1024;}ctx.drawImage(master.canvas,0,0);}
    else {if(lastReset!==resetVersion){yaw=0;pitch=.6;lastReset=resetVersion;}texture.needsUpdate=true;
     const width=Math.max(1,dome.clientWidth),height=Math.max(1,dome.clientHeight);if(dome.width!==Math.floor(width*renderer.getPixelRatio())||dome.height!==Math.floor(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();camera.position.set(seat*1.2,.3,0);camera.lookAt(camera.position.x+Math.sin(yaw)*Math.cos(pitch),camera.position.y+Math.sin(pitch),camera.position.z-Math.cos(yaw)*Math.cos(pitch));renderer.render(scene,camera);
    }
   };draw();
   cleanup=()=>{cancelAnimationFrame(frame);dome.removeEventListener('pointerdown',down);dome.removeEventListener('pointermove',move);dome.removeEventListener('pointerup',up);dome.removeEventListener('pointercancel',up);master.dispose();texture.dispose();geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();};
  })().catch(e=>{error=String(e);});
  return ()=>{disposed=true;cleanup();};
 });
</script>
<div class="visual-surface" bind:this={container}>
 <div class="toolbar" aria-label="Visual preview">
  <button class:active={mode==='dome'} onclick={()=>mode='dome'}>Dome</button><button class:active={mode==='flat'} onclick={()=>mode='flat'}>Master</button>
  {#if mode==='dome'}<select aria-label="Spectator seat" bind:value={seat}><option value={0}>Centre seat</option><option value={-1}>Left seat</option><option value={1}>Right seat</option></select><button onclick={()=>resetVersion++} title="Reset spectator camera">R</button>{/if}
  <button onclick={()=>save()} disabled={renderPending||!!error}>Save PNG</button><select aria-label="Preview frame rate" bind:value={fps}><option value={30}>30 fps</option><option value={60}>60 fps</option></select>
  {#if score.speakerLayout?.key==='5.1'}<button onclick={()=>void exportMaster()}>Export</button>{/if}
 </div>
 {#if hasHydraMaster(score)}<span class="pipeline">{score.visual?.length?'v[] → Hydra → master':'Hydra scenes → master'}{renderPending?' · Rebuilding feedback…':''}</span>{/if}
 <div class="picture"><canvas class:hide={mode!=='flat'} class="master" bind:this={flat} aria-label="Native visual domemaster, front at bottom"></canvas><canvas class:hide={mode!=='dome'} bind:this={dome} aria-label="Virtual dome spectator preview. Drag to look around."></canvas></div>
 <div class="timeline"><label>Time <input type="range" min="0" max={Math.max(0,score.duration-.001)} step={1/fps} bind:value={seek} disabled={playing()}/></label><button onclick={()=>stepFrame(-1)} disabled={playing()} aria-label="Previous preview frame">−</button><button onclick={()=>stepFrame(1)} disabled={playing()} aria-label="Next preview frame">+</button><span>{time.toFixed(3)} / {score.duration.toFixed(3)} s</span></div>
 {#if error}<div class="error" role="alert">{error}</div>{/if}
</div>
<style>
 .visual-surface{position:absolute;inset:0;background:#000;color:#dab4cf;display:flex;flex-direction:column;font:11px var(--mono)}
 .pipeline{padding:2px 6px;color:#b4cdbb;font-size:10px}
 .toolbar{min-height:36px;display:flex;gap:5px;align-items:center;padding:4px;flex-wrap:wrap}button,select{font:inherit;color:inherit;background:#21121e;border:1px solid #61435a;padding:5px;cursor:pointer}button.active{background:#59364f}
 .picture{flex:1;min-height:0;display:grid;place-items:center;overflow:hidden}canvas{width:100%;height:100%;min-height:0;touch-action:none}canvas.master{object-fit:contain}.hide{display:none}
 .timeline{min-height:30px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:4px}.timeline label{display:flex;align-items:center;gap:5px;flex:1}.timeline input{width:100%;min-width:40px;accent-color:#d5a0c3}.timeline span{white-space:nowrap}.error{position:absolute;inset:60px 10px auto;color:#ffafaf}
</style>
