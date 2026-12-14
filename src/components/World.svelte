<script lang="ts">
  import {hasHydraDirector} from '../core/hydra-scenes';
  import {quiltSignals} from '../core/quilt';
  import VisualSurface from './VisualSurface.svelte';
  import type {CompiledScore} from '../core/types';
  let {visualMode='dome',presentation=false}:{visualMode?:'flat'|'dome';presentation?:boolean}=$props();
  import {onMount,untrack} from 'svelte';
  import {session,replaceSource,updateSource,engine} from '../state.svelte';
  import {WORLD_EXAMPLE,type World} from '../packages/world/model';
  import type {Speaker} from '../core/spatial';
  import {rememberWorldView} from '../packages/world/placement';
  import {worldPoint,roomAt} from '../packages/world/geometry';
  import {cameraAt,move,drawWorld,type Camera} from '../packages/world/renderer';
  import {directedFrame} from '../packages/world/camera-direction';
  import {lyricCaption} from '../core/lyrics';
  import {viewState,viewFilter,creditsAt,disruptionSeed} from '../packages/world/view-fx';
  import {envLight,withEnv,skyColour} from '../packages/world/env-presets';
  import {CamTracker,camSignalValues,shotPose} from '../packages/world/camera-signals';
  import {performedWorld,cameraKick,impactsBetween,clearLivePushes,livePushes} from '../packages/world/motion';
  import {foleyImpact,FOLEY_MATERIALS} from '../packages/world/foley';
  import {writeTake} from '../packages/world/take';
  import {groundAt} from '../packages/world/terrain';
  import {voxelAtPoint,voxelNote} from '../packages/world/voxel';
  const hasGround=(w:World)=>w.props.some(p=>p.kind==='terrain'||p.kind==='voxel');
  let canvas:HTMLCanvasElement,webglCanvas:HTMLCanvasElement,viewport:HTMLDivElement;
  let rendererMode=$state<'canvas'|'three'>('three'),fallback=$state(false);
  const canvasMode=$derived(rendererMode==='canvas'||fallback);
  let visualScore=$state.raw<CompiledScore|undefined>();
  let showVisual=$state(true);
  let world=$state.raw<World|undefined>();
  const visualActive=$derived(!!visualScore&&(!world||showVisual||!!world.dome));

  let roomId=$state('');
  let speakers=$state<Speaker[]|undefined>();
  let camera:Camera|undefined;
  let documentId='';
  let seed=$state(3181);
  // cam[] direction drives the view until the viewer takes over (any navigation); C or R gives it back.
  let directed=$state(true),shotLabel=$state('');
  // l_ subtitles move from the main stage into WORLD while this pod is visible.
  const lyric=$derived(world?lyricCaption(session.visualEvents,session.totalTime):'');
  // credits[]: DOM overlay after the film; logos come from the build's brand folder (public/brand/logos).
  let creditFrame=$state<ReturnType<typeof creditsAt>>(),creditsBox=$state(0),creditsContent=$state(0),missingLogos=$state<Record<string,boolean>>({});
  const logoSrc=(name:string)=>'/brand/logos/'+name+'.svg';
  const disruptId='world-disrupt-'+Math.random().toString(36).slice(2,8);
  let turbulence:SVGFETurbulenceElement,displacement:SVGFEDisplacementMapElement;
  const showCaptions=(visible:boolean)=>{if(session.worldCaptions!==visible)session.worldCaptions=visible;};
  function enter(id:string,spawn=false){
    const room=world?.rooms.find(r=>r.id===id);if(!room||!world)return;
    roomId=id;
    camera=cameraAt(worldPoint(world,id,spawn&&world.player.room===id?world.player.position:[room.size[0]*.5,room.size[1]*.5,room.size[2]*.85]));
  }
  function nextRoom(direction:number){
    if(!world)return;
    const index=world.rooms.findIndex(r=>r.id===roomId);
    enter(world.rooms[(index+direction+world.rooms.length)%world.rooms.length].id);
  }
  $effect(()=>{
    const score=session.score,activeDocument=session.activeDocumentId;
    if(score.diagnostics.length)return;
    untrack(()=>{
      visualScore=score.visual?.length||score.shader||hasHydraDirector(score)||score.world?.dome?score:undefined;
      if(activeDocument!==documentId)showVisual=true;
      const next=score.world;
      const keepCamera=next&&world&&camera&&activeDocument===documentId&&
        JSON.stringify(next.player)===JSON.stringify(world.player)&&next.rooms.some(r=>r.id===roomId);
      world=next?$state.snapshot(next) as World:undefined;speakers=score.speakers;documentId=activeDocument;seed=score.seed;rendererMode=score.worldRenderer??'three';fallback=false;
      if(!keepCamera){
        directed=true;
        if(world)enter(world.player.room,true);
        else {roomId='';camera=undefined;}
      }
    });
  });
  const takeOver=()=>{if(world?.camera)directed=false;};
  function step(forward:number,side:number,vertical=0){if(camera){takeOver();move(camera,forward,side,vertical);}}
  function turn(yaw:number,pitch=0){if(camera&&(yaw||pitch)){takeOver();camera.yaw+=yaw;camera.pitch=Math.max(-1.4,Math.min(1.4,camera.pitch+pitch));}}
  function reset(){if(world){enter(world.player.room,true);directed=true;}}
  function toggleDirection(){directed=!directed;}
  onMount(()=>{
    const ctx=canvas.getContext('2d');if(!ctx)return;
    let mounted=true,loading=false,previewTime=0,lastFilter='',lastSky='';const camTrack=new CamTracker(),shotTrack=new CamTracker();let lastStep='',lastBodyTime=0,lastCam:{p:[number,number,number];t:number}|undefined;const playedImpacts=new Set<string>();
    let three:import('../packages/world/three-renderer').ThreeWorldRenderer|undefined;
    const activeCanvas=()=>canvasMode?canvas:webglCanvas;
    let frame=0,last=0;
    let frameWindow=canvas.ownerDocument.defaultView??window;
    const keys=new Set<string>();
    const pointers=new Map<number,{x:number;y:number}>();
    const editing=(target:EventTarget|null)=>!!(target as Element|null)?.closest?.('input,textarea,select,label,[contenteditable="true"],.dome-export,.dome-export-backdrop');
    const keydown=(event:KeyboardEvent)=>{
      if(editing(event.target)||event.ctrlKey||event.metaKey||event.altKey)return;
      const k=event.key.toLowerCase();
      if(k==='shift')keys.add(k);
      else if(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(k))keys.add(k);
      else if(k==='r'){if(!event.repeat)reset();}
      else if(k==='c'){if(!event.repeat&&world?.camera)toggleDirection();}
      else if(k==='t'){if(!event.repeat)keepTake();}
      else if(k==='pageup'||k==='['){if(!event.repeat)nextRoom(-1);}
      else if(k==='pagedown'||k===']'){if(!event.repeat)nextRoom(1);}
      else return;
      event.preventDefault();event.stopPropagation();
    };
    const keyup=(event:KeyboardEvent)=>keys.delete(event.key.toLowerCase());
    const blur=()=>{keys.clear();pointers.clear();};
    const down=(event:PointerEvent)=>{
      if(editing(event.target)||(event.target as Element)?.closest?.('button')||event.pointerType==='mouse'&&event.button!==0)return;
      activeCanvas().focus({preventScroll:true});activeCanvas().setPointerCapture(event.pointerId);
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});event.preventDefault();
    };
    const up=(event:PointerEvent)=>{pointers.delete(event.pointerId);};
    const pointer=(event:PointerEvent)=>{
      const previous=pointers.get(event.pointerId);if(!previous)return;
      const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1];
      const dx=event.clientX-previous.x,dy=event.clientY-previous.y;
      if(other){
        const oldDistance=Math.hypot(previous.x-other.x,previous.y-other.y);
        const newDistance=Math.hypot(event.clientX-other.x,event.clientY-other.y);
        step((newDistance-oldDistance)*.01,dx*.005,-dy*.005);
      }else if(event.shiftKey)step(0,dx*.01,-dy*.01);
      else turn(dx*.006,-dy*.006);
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});event.preventDefault();
    };
    const wheel=(event:WheelEvent)=>{if(editing(event.target))return;event.preventDefault();const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1);step(Math.max(-5,Math.min(5,-delta*.01)),0);};
    const draw=(now:number)=>{
      const win=viewport.ownerDocument.defaultView??window;frameWindow=win;frame=win.requestAnimationFrame(draw);
      const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
      if(!viewport.checkVisibility()){keys.clear();showCaptions(false);return;}
      if(visualActive){keys.clear();showCaptions(false);return;}
      showCaptions(!!world);
      const w=viewport.clientWidth,h=viewport.clientHeight,ratio=Math.min(2,win.devicePixelRatio||1);
      if(!world||!camera){ctx.clearRect(0,0,canvas.width,canvas.height);three?.renderer.clear();return;}
      previewTime+=dt;
      const playing=engine.running&&session.playbackOwner==='editor'&&session.playbackDocumentId===documentId;
      // Film time follows the score cycle (cam, clips, paths, view, credits restart with each loop); Sims stay continuous.
      const cycle=session.score.diagnostics.length?0:session.score.duration;
      const time=playing?engine.audibleCycleTime:(world.camera||world.credits||world.opening||world.env)&&cycle>0?previewTime%cycle:previewTime,simsTime=playing?engine.audibleTime:0;
      const shot=directed?directedFrame(world,time,seed):undefined;
      // view[]: whole-frame image processes on the same clock (light, blur, contrast, colour, invert, strobe).
      // env[]: sky behind the frame, light offset stacked on view[].
      const env=world.env?envLight(world,time):undefined;
      const state=world.view||env?withEnv(viewState(world,time),env):undefined;
      if(state&&state.d>0&&turbulence&&displacement){turbulence.setAttribute('seed',String(disruptionSeed(time)));displacement.setAttribute('scale',(state.d*60).toFixed(1));}
      const credit=world.credits||world.opening?creditsAt(world,time):undefined;if(credit||creditFrame)creditFrame=credit;
      const sky=env?(credit?'#000':skyColour(env)):'';if(sky!==lastSky){lastSky=sky;viewport.style.background=sky;}
      const filter=credit?'brightness(0)':state?viewFilter(state,disruptId):'none';
      if(filter!==lastFilter){lastFilter=filter;for(const target of [canvas,webglCanvas])target.style.filter=filter==='none'?'':filter;}
      if(shot){camera.position=[...shot.camera.position];camera.yaw=shot.camera.yaw;camera.pitch=shot.camera.pitch;}
      // Bodies: the loop starts the flight again; kick[cam] lets this camera push them; a performed world plays its foley live.
      if(playing){
        if(time<lastBodyTime-.5){clearLivePushes();playedImpacts.clear();lastBodyTime=0;}
        if(performedWorld(world)){
          const now=performance.now()/1000,here=[...camera.position] as [number,number,number];
          const vel=lastCam&&now>lastCam.t?here.map((v,i)=>(v-lastCam!.p[i])/Math.max(1/240,now-lastCam!.t)) as [number,number,number]:[0,0,0] as [number,number,number];lastCam={p:here,t:now};
          cameraKick(world,time,here,vel);
          for(const {index,impact} of impactsBetween(world,lastBodyTime,time)){
            const key=index+':'+impact.t.toFixed(3);if(playedImpacts.has(key))continue;playedImpacts.add(key);
            const prop=world.props[index],own=prop.foley&&!FOLEY_MATERIALS.includes(prop.foley.material)?prop.foley.material:undefined;
            const text=foleyImpact(prop,impact,own);if(!text)continue;
            const definition=own?session.source.match(new RegExp('^'+own+'\\s*=.*$','m'))?.[0]:undefined;
            engine.liveFoley(index,own?(definition?definition+'\n'+own:''):text);
          }
          if(playedImpacts.size>4000)playedImpacts.clear();
        }
        lastBodyTime=time;
      }
      // Camera → sound: the camera on screen (cam) and the written one (shot) feed @cam.… / @shot.… mappings.
      if(playing){const keys=engine.camKeysNeeded();if(keys.length){
        const now=performance.now()/1000,written=shotPose(world,time,seed),pose={position:[...camera.position] as [number,number,number],yaw:camera.yaw,pitch:camera.pitch};
        camTrack.update(pose,now,shot?.shot);const shotView=written?.pose??pose;shotTrack.update(shotView,now,written?.shot);
        const values=camSignalValues(world,keys,{cam:{pose,tracker:camTrack},shot:{pose:shotView,tracker:shotTrack}},time,seed,roomId);engine.setCamSignals(values);
        if((import.meta as {env?:{DEV?:boolean}}).env?.DEV)(globalThis as {__synoCam?:Record<string,number>}).__synoCam=values;}}
      shotLabel=world.camera?shot?shot.label:'free · C':'';
      const detected=roomAt(world,camera.position,roomId);if(detected!==roomId)roomId=detected;
      const room=world.rooms.find(r=>r.id===roomId);if(!room)return;
      const forward=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
      const side=Number(keys.has('d'))-Number(keys.has('a')),vertical=Number(keys.has('e'))-Number(keys.has('q'));
      const speed=keys.has('shift')?10:1;
      if(forward||side||vertical)step(forward*dt*speed,side*dt*speed,vertical*dt*speed);
      // On a terrain[] or voxel[] the camera stays above the ground, and its feet play the cells they step on.
      if(hasGround(world)){
        const g=groundAt(world,roomId,camera.position[0],camera.position[2],time).height;if(camera.position[1]<g+.25)camera.position[1]=g+.25;
        let inside=voxelAtPoint(world,camera.position,time,seed);for(let guard=0;inside&&guard<64;guard++){camera.position[1]=inside.top+.25;inside=voxelAtPoint(world,camera.position,time,seed);}
        if(playing){const feet:[number,number,number]=[camera.position[0],camera.position[1]-1.65,camera.position[2]],cell=voxelAtPoint(world,feet,time,seed);
          let key='',note='',owner=-1;
          if(cell){key=cell.index+':'+cell.cell.join(',');note=voxelNote(cell.material,cell.pitch,.7);owner=cell.index;}
          else{const under=groundAt(world,roomId,feet[0],feet[2],time);const t=under.prop?.terrain;
            if(t?.crush&&feet[1]-under.height<.4){const c=t.crush[0],level=Math.round((under.height-(world.rooms.find(r=>r.id===roomId)?.origin?.[1]??0))/t.crush[1]),pent=[0,2,4,7,9];
              key='t:'+Math.floor(feet[0]/c)+','+Math.floor(feet[2]/c);note=voxelNote(t.material,110*Math.pow(2,Math.floor(level/5)+pent[((level%5)+5)%5]/12),.6);owner=world.props.indexOf(under.prop!);}}
          if(key&&key!==lastStep&&owner>=0)engine.liveFoley(owner,note);lastStep=key;}
      }
      turn((Number(keys.has('arrowright'))-Number(keys.has('arrowleft')))*dt*1.8);
      if(canvasMode){
        if(three){three.dispose();three=undefined;}
        if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
        ctx.setTransform(ratio,0,0,ratio,0,0);drawWorld(ctx,w,h,world,room,camera,speakers,time,seed,simsTime);
      }else if(three){const quilt=session.score.quilt?{program:session.score.quilt,signals:quiltSignals(session.score,time)}:undefined;three.draw(w,h,world,room,camera,speakers,time,seed,simsTime,env,playing?(prop:number)=>engine.speechLevel(prop,time):undefined,{},false,quilt);}
      else if(!loading){loading=true;void import('../packages/world/three-renderer').then(module=>{if(mounted&&!canvasMode)three=new module.ThreeWorldRenderer(webglCanvas,text=>session.message=text);}).catch(error=>{if(mounted){fallback=true;session.message='WORLD WebGL unavailable · Canvas fallback · '+String(error);}}).finally(()=>loading=false);}
      rememberWorldView(documentId,{room:roomId,position:camera.position,yaw:camera.yaw});
      if(engine.running&&session.playbackOwner==='editor'&&session.playbackDocumentId===session.activeDocumentId)engine.setWorldListener({room:roomId,position:camera.position,yaw:camera.yaw});
    };
    viewport.addEventListener('keydown',keydown);viewport.addEventListener('keyup',keyup);viewport.addEventListener('blur',blur,true);
    viewport.addEventListener('pointerdown',down);viewport.addEventListener('pointermove',pointer);viewport.addEventListener('pointerup',up);viewport.addEventListener('pointercancel',up);viewport.addEventListener('lostpointercapture',up);
    viewport.addEventListener('wheel',wheel,{passive:false});
    frame=frameWindow.requestAnimationFrame(draw);
    return()=>{mounted=false;showCaptions(false);three?.dispose();frameWindow.cancelAnimationFrame(frame);viewport.removeEventListener('keydown',keydown);viewport.removeEventListener('keyup',keyup);viewport.removeEventListener('blur',blur,true);viewport.removeEventListener('pointerdown',down);viewport.removeEventListener('pointermove',pointer);viewport.removeEventListener('pointerup',up);viewport.removeEventListener('pointercancel',up);viewport.removeEventListener('lostpointercapture',up);viewport.removeEventListener('wheel',wheel);};
  });
  /** T: the camera's kicks of this loop become push[…] in the score — the performance, written. */
  function keepTake(){
    if(!world)return;const written=writeTake(session.source,world,livePushes());
    if(written===undefined){session.message='No kicks to keep yet · kick[cam] bodies with the camera first.';return;}
    clearLivePushes();updateSource(written.source);session.message=`Take kept · ${written.count} push${written.count===1?'':'es'} written into move[]`;
  }
  function insertExample(){replaceSource(session.source.trim()?session.source+'\n'+WORLD_EXAMPLE:WORLD_EXAMPLE,session.title);}
</script>
<div class="world" bind:this={viewport} data-renderer={canvasMode?'canvas':'three'}>
  <canvas hidden={visualActive||!canvasMode} data-renderer="canvas" bind:this={canvas} tabindex="0" aria-label={`WORLD ${roomId}. WASD move, Q E vertical, arrows turn, drag to look, wheel or pinch to travel, two fingers to move sideways/up, R reset, Page Up/Down change room.`}></canvas>
  <canvas hidden={visualActive||canvasMode} data-renderer="three" bind:this={webglCanvas} tabindex="0" aria-label={`WORLD ${roomId}. WASD move, Q E vertical, arrows turn, drag to look, wheel or pinch to travel, two fingers to move sideways/up, R reset, Page Up/Down change room.`}></canvas>
  {#if visualActive&&visualScore}<VisualSurface score={visualScore} viewMode={visualMode} {presentation}/>{/if}
  {#if visualScore&&world&&!world.dome}<button class="source-toggle" onclick={()=>showVisual=!showVisual}>{visualActive?'Scene':'Visual'}</button>{/if}
  {#if !visualActive&&!canvasMode&&world}<span class="crosshair" aria-hidden="true"></span>{/if}
  {#if !visualActive&&world}<button class="reset" onclick={reset} aria-label="Reset world view" title="Reset view · R">R</button>
  {#if world.camera}<button class="shot" class:free={!directed} onclick={toggleDirection} aria-label={directed?'Camera directed by cam[] · free camera':'Free camera · return to cam[] direction'} title="cam[] direction · C">{shotLabel}</button>{/if}
  {:else if !visualActive}<div class="empty"><code>x[]</code><button onclick={insertExample} disabled={session.score.diagnostics.length>0}>Insert world example</button></div>{/if}
  <svg class="fx-defs" aria-hidden="true"><filter id={disruptId} x="-5%" y="-5%" width="110%" height="110%"><feTurbulence bind:this={turbulence} type="fractalNoise" baseFrequency="0.002 0.07" numOctaves="1" seed="1"/><feDisplacementMap bind:this={displacement} in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
  {#if !visualActive&&creditFrame}{@const c=creditFrame.credits}{@const pages=c.mode==='scroll'?[c.pages.flatMap((page,i)=>i?[{title:''},...page]:page)]:[c.pages[creditFrame.page]]}
    <div class="credits" class:scroll={c.mode==='scroll'} bind:clientHeight={creditsBox} aria-label="Credits">
      {#each pages as page}
        <div class="credits-page" bind:clientHeight={creditsContent}
          style:transform={c.mode==='scroll'?`translateY(${creditsBox-(creditsBox+creditsContent)*creditFrame.progress}px)`:''}
          style:opacity={c.mode==='static'?Math.min(1,creditFrame.pageTime/.5,(c.rate-creditFrame.pageTime)/.5):1}>
          {#each page as line}
            {#if line.logos}<div class="credit-logos">{#if line.role}<span class="credit-role">{line.role}</span>{/if}<div class="logo-row">{#each line.logos as name}{#if missingLogos[name]}<span class="logo-name">{name}</span>{:else}<img src={logoSrc(name)} alt={name} onerror={()=>missingLogos={...missingLogos,[name]:true}}/>{/if}{/each}</div></div>
            {:else if line.title!==undefined}<div class="credit-title">{line.title}</div>
            {:else}<div class="credit-line"><span class="credit-role">{line.role}</span><span class="credit-name">{line.name}</span></div>{/if}
          {/each}
        </div>
      {/each}
    </div>
  {/if}
  {#if !visualActive&&lyric}<div class="lyric-cinema world-caption" aria-label="Lyric subtitles">{lyric}</div>{/if}
  {#if session.score.diagnostics.length}<div class="warning" role="status">Invalid score · last valid world retained</div>{/if}
</div>
<style>
 .source-toggle{position:absolute;bottom:40px;right:8px;z-index:3}
 .world{container-type:inline-size;position:relative;height:100%;min-height:0;background:#0b1011;color:#9db7a8;font:10px var(--mono)}
 canvas[hidden]{display:none}
 .crosshair{position:absolute;left:50%;top:50%;width:8px;height:8px;transform:translate(-50%,-50%);pointer-events:none}.crosshair::before,.crosshair::after{content:"";position:absolute;background:#8da394}.crosshair::before{left:0;top:4px;width:8px;height:1px}.crosshair::after{left:4px;top:0;width:1px;height:8px}
 canvas{display:block;width:100%;height:100%;touch-action:none;outline-offset:-2px}
 .reset{position:absolute;top:4px;right:4px;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:0;background:none;color:inherit;font:inherit;opacity:.65;cursor:pointer}
 .reset:hover,.reset:focus-visible{opacity:1}
 .fx-defs{position:absolute;width:0;height:0;overflow:hidden}
 .credits{position:absolute;inset:0;overflow:hidden;display:grid;place-items:center;pointer-events:none;color:#e9e8e2;font:400 clamp(12px,2.6cqi,22px)/1.5 Arial,sans-serif;text-align:center;z-index:1}
 .credits.scroll{display:block}
 .credits.scroll .credits-page{position:absolute;left:0;right:0;top:0}
 .credits-page{display:grid;gap:.9em;padding:0 8%}
 .credit-title{font-size:1.35em;letter-spacing:.06em;min-height:.6em}
 .credit-line{display:grid;grid-template-columns:1fr 1fr;gap:1.2em}
 .credit-role{color:#9db7a8;text-align:right}
 .credit-name{text-align:left}
 .credit-logos{display:grid;gap:.7em;justify-items:center}
 .credit-logos .credit-role{text-align:center}
 .logo-row{display:flex;flex-wrap:wrap;gap:1.6em;justify-content:center;align-items:center}
 .logo-row img{height:2.6em;max-width:9em;object-fit:contain;filter:brightness(0) invert(1)}
 .logo-name{letter-spacing:.12em;text-transform:uppercase;font-size:.8em;color:#9db7a8}
 .world-caption{left:0;right:0;bottom:34px;width:100%;z-index:2;font-size:clamp(14px,3.4cqi,30px)}
 .shot{position:absolute;left:6px;bottom:6px;padding:4px 6px;border:0;background:none;color:inherit;font:inherit;opacity:.6;cursor:pointer;letter-spacing:.04em}.shot.free{color:#769b9e}.shot:hover,.shot:focus-visible{opacity:1}
 .empty{position:absolute;inset:0;display:grid;place-content:center;gap:12px;text-align:center;padding:12px}
 .warning{position:absolute;top:8px;left:8px;color:var(--coral);pointer-events:none}
 @media(pointer:coarse){.reset{width:44px;height:44px}.shot{min-height:44px}}
</style>
