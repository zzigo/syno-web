<script lang="ts">
 import {onDestroy,untrack} from 'svelte';
 import {session} from '../state.svelte';
 import {saveBlob} from '../audio/render-file';
 import {directoryDestination,zipDestination,exportDome,exportName,type DomeFiles} from '../capture/dome-export';
 import {TEXTURE_EXPORT} from '../visuals/texture-budget';
 let {fps=60,onclose}:{fps?:number;onclose:()=>void}=$props();
 let name=$state((session.title||'domemaster').replace(/[^\p{L}\p{N}_ -]/gu,'').trim()||'domemaster'),size=$state(TEXTURE_EXPORT),rate=$state(untrack(()=>fps)),folder=$state<FileSystemDirectoryHandle>(),busy=$state(false),status=$state(''),completed=$state(false);
 let start=$state(0),end=$state(untrack(()=>session.score.duration||0));
 let files=$state<DomeFiles>({video:true,surround:true,images:true,stereo:true,score:true});
 let controller:AbortController|undefined;
 const picker=(window as unknown as {showDirectoryPicker?:(options:{mode:string})=>Promise<FileSystemDirectoryHandle>}).showDirectoryPicker;
 function close(){if(busy)controller?.abort();onclose();}
 async function chooseFolder(){try{folder=await picker!.call(window,{mode:'readwrite'});status='';}catch(error){if((error as DOMException).name!=='AbortError')status=String(error);}}
 async function render(){
  const request={source:session.source,seed:session.seed,master:session.master,name,size,fps:rate,files:{...files},start,end};
  try{exportName(name);if(!Object.values(files).some(Boolean))throw Error('Select at least one output.');if(!(end>start))throw Error('Choose an interval with end after start.');if(picker&&!folder)throw Error('Choose an export folder.');}catch(error){status=String(error);return;}
  controller=new AbortController();busy=true;completed=false;status='Preparing export…';
  try{const destination=folder?await directoryDestination(folder,name):await zipDestination(name,saveBlob);await exportDome(request,destination,controller.signal,message=>status=message);completed=true;}
  catch(error){status=controller.signal.aborted?'Export cancelled.':String(error);}finally{busy=false;}
 }
 onDestroy(()=>controller?.abort());
</script>
<div class="dome-export-backdrop" role="presentation" onclick={event=>{if(event.target===event.currentTarget)close();}}>
 <section class="dome-export" role="dialog" aria-modal="true" aria-label="Export domemaster" tabindex="-1" onkeydown={event=>{if(event.key==='Escape'){event.preventDefault();close();}}}>
 <header><span>EXPORT DOMEMASTER</span><button onclick={close} aria-label={busy?'Cancel export':'Close export'}>×</button></header>
 <fieldset>
  <label class="field">Name<input aria-label="Export name" bind:value={name}/></label>
  <div class="settings"><label>Size<select aria-label="Export size" bind:value={size}><option value={512}>512 × 512</option><option value={2048}>2048 × 2048</option><option value={TEXTURE_EXPORT}>{TEXTURE_EXPORT} × {TEXTURE_EXPORT}</option></select></label><label>FPS<select aria-label="Export frame rate" bind:value={rate}><option value={30}>30 fps</option><option value={60}>60 fps</option></select></label></div><div class="settings"><label>From<input aria-label="Export start seconds" type="number" min="0" step="0.1" bind:value={start}/></label><label>To<input aria-label="Export end seconds" type="number" min="0" step="0.1" bind:value={end}/></label></div>
  <div class="outputs"><div class="output-presets"><button type="button" onclick={()=>files={video:true,surround:false,images:false,stereo:false,score:false}}>Only MP4</button><button type="button" onclick={()=>files={video:true,surround:true,images:true,stereo:true,score:true}}>All</button></div>
   <button type="button" class="output" class:on={files.video} aria-pressed={files.video} onclick={()=>files.video=!files.video}><span>{files.video?'✓':'·'}</span>MP4 · domemaster + stereo audio</button>
   <button type="button" class="output" class:on={files.surround} aria-pressed={files.surround} onclick={()=>files.surround=!files.surround}><span>{files.surround?'✓':'·'}</span>WAV · 5.1</button>
   <button type="button" class="output" class:on={files.images} aria-pressed={files.images} onclick={()=>files.images=!files.images}><span>{files.images?'✓':'·'}</span>PNG · image sequence</button>
   <button type="button" class="output" class:on={files.stereo} aria-pressed={files.stereo} onclick={()=>files.stereo=!files.stereo}><span>{files.stereo?'✓':'·'}</span>WAV · stereo reduction</button>
   <button type="button" class="output" class:on={files.score} aria-pressed={files.score} onclick={()=>files.score=!files.score}><span>{files.score?'✓':'·'}</span>Score · .syn</button>
  </div>
  {#if picker}<button class="folder" onclick={chooseFolder}>{folder?(folder.name||'Selected folder'):'Choose / create folder…'}</button><p>{folder?`${folder.name||'Selected folder'} / ${name}`:'A new folder with the export name will be created inside your chosen folder.'}</p>{:else}<p>Your browser will download a ZIP containing the named export folder.</p>{/if}
 </fieldset>
 <p>180° equidistant fisheye · front at bottom<br/>H.264 / HEVC + AAC stereo · WAV PCM24 / 48 kHz<br/>One full score execution · current master level</p>
 <footer><button class="start" onclick={render} disabled={busy||!Object.values(files).some(Boolean)}>{busy?'Exporting…':completed?'Export again':'Export'}</button>{#if busy}<button onclick={()=>controller?.abort()}>Cancel</button>{/if}</footer>
 <output aria-live="polite">{status}</output>
 </section>
</div>
<style>
 .dome-export-backdrop{position:fixed;inset:0;z-index:1000;background:#050a08b8;display:grid;place-items:center;padding:16px;overflow:auto}.dome-export{position:relative;width:min(420px,100%);box-sizing:border-box;max-height:calc(100dvh - 32px);overflow:auto;background:#101a15;color:#c1d2c5;border:1px solid #3c5143;padding:22px;font:12px var(--mono);box-shadow:0 16px 80px #0009}
 header{display:flex;justify-content:space-between;align-items:center;letter-spacing:.12em;margin-bottom:18px}header button{border:0;background:transparent;padding:4px;font-size:18px}
 fieldset{border:0;padding:0;margin:0;min-width:0}label{display:flex;align-items:center;gap:9px}.field{justify-content:space-between}.field input{min-width:0;width:65%}.settings{display:flex;gap:18px;margin:16px 0}.settings label{flex:1;justify-content:space-between}.outputs{display:grid;gap:9px;margin:22px 0}.output-presets{display:flex;gap:8px}.output-presets button{flex:1}.output-presets button:hover{background:#20372a}.output{display:flex;align-items:center;gap:10px;text-align:left;padding:9px 10px;background:#101a15;border:1px solid #2c4033;color:#91a496}.output span{width:14px;color:#4d6355}.output.on{border-color:#6d9f79;color:#d7e8da;background:#16271c}.output.on span{color:#a6d6b1}.output:hover{background:#1a2d20}.outputs input{accent-color:#a6d6b1}
 button,input,select{font:inherit;color:inherit;background:#15231b;border:1px solid #3c5143;padding:7px;border-radius:0}button{cursor:pointer}.folder{width:100%;text-align:left}p{font-size:10px;color:#91a496;line-height:1.7;overflow-wrap:anywhere}footer{display:flex;gap:10px}.start{flex:1}output{display:block;margin-top:12px;line-height:1.6;overflow-wrap:anywhere}button:disabled,fieldset:disabled{opacity:.5}
 @media(max-width:420px){.dome-export{padding:16px}.settings{gap:10px}.settings label{display:grid;gap:6px}}
</style>
