<script lang="ts">
  import {onMount} from 'svelte';
  import {session} from '../state.svelte';
  import {WORLD_EXAMPLE,type World} from '../packages/world/model';
  import {cameraAt,move,drawWorld,type Camera} from '../packages/world/renderer';
  import {replaceSource} from '../state.svelte';
  let canvas:HTMLCanvasElement;
  let world=$state<World|undefined>();
  let roomId=$state('');
  let camera:Camera|undefined;
  let coords=$state('');
  function enter(id:string,spawn=false){
    const room=world?.rooms.find(r=>r.id===id);if(!room||!world)return;
    roomId=id;camera=cameraAt(room,spawn&&world.player.room===id?world.player.position:[.5,.5,.85]);
  }
  $effect(()=>{
    const score=session.score;
    if(score.diagnostics.length)return;
    world=score.world;
    if(world)enter(world.player.room,true);else {roomId='';camera=undefined;}
  });
  function step(f:number,s:number,v=0){const room=world?.rooms.find(r=>r.id===roomId);if(room&&camera)move(camera,room,f,s,v);}
  function turn(amount:number){if(camera)camera.yaw+=amount;}
  function reset(){if(world)enter(world.player.room,true);}
  onMount(()=>{
    const ctx=canvas.getContext('2d');if(!ctx)return;
    let frame=0,last=0,drag=false;
    const keys=new Set<string>();
    const keydown=(event:KeyboardEvent)=>{if(event.ctrlKey||event.metaKey||event.altKey)return;const k=event.key.toLowerCase();if(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);event.preventDefault();event.stopPropagation();}};
    const keyup=(event:KeyboardEvent)=>keys.delete(event.key.toLowerCase());
    const blur=()=>{keys.clear();drag=false;};
    const down=(e:PointerEvent)=>{canvas.focus();canvas.setPointerCapture(e.pointerId);drag=true;};
    const up=()=>{drag=false;};
    const pointer=(e:PointerEvent)=>{if(drag&&camera){camera.yaw+=e.movementX*.006;camera.pitch=Math.max(-1.4,Math.min(1.4,camera.pitch-e.movementY*.006));}};
    const draw=(now:number)=>{
      const win=canvas.ownerDocument.defaultView??window;frame=win.requestAnimationFrame(draw);
      const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
      const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2,win.devicePixelRatio||1);
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
      ctx.setTransform(ratio,0,0,ratio,0,0);
      if(!world||!camera){ctx.clearRect(0,0,w,h);return;}
      const room=world.rooms.find(r=>r.id===roomId);if(!room)return;
      const f=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),s=Number(keys.has('d'))-Number(keys.has('a')),v=Number(keys.has('e'))-Number(keys.has('q'));
      if(f||s||v)step(f*dt,s*dt,v*dt);
      turn((Number(keys.has('arrowright'))-Number(keys.has('arrowleft')))*dt*1.8);
      drawWorld(ctx,w,h,world,room,camera);
      const next=camera.position.map(x=>x.toFixed(2)).join(' · ');if(next!==coords)coords=next;
    };
    canvas.addEventListener('keydown',keydown);canvas.addEventListener('keyup',keyup);canvas.addEventListener('blur',blur);
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',pointer);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
    const win=canvas.ownerDocument.defaultView??window;frame=win.requestAnimationFrame(draw);
    return()=>{(canvas.ownerDocument.defaultView??win).cancelAnimationFrame(frame);canvas.removeEventListener('keydown',keydown);canvas.removeEventListener('keyup',keyup);canvas.removeEventListener('blur',blur);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',pointer);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);};
  });
  function insertExample(){replaceSource(session.source.trim()?session.source+'\n'+WORLD_EXAMPLE:WORLD_EXAMPLE,session.title);}
</script>
<div class="world">
  <header><span>WORLD · 01</span>{#if world}<select aria-label="Room" value={roomId} onchange={e=>enter(e.currentTarget.value)}>{#each world.rooms as room}<option value={room.id}>{room.id}</option>{/each}</select><button onclick={reset}>Reset</button>{/if}</header>
  <div class="viewport">
    <canvas bind:this={canvas} tabindex="0" aria-label="First-person wireframe world. WASD move, Q E vertical, arrows turn, drag to look."></canvas>
    {#if !world}<div class="empty"><code>x[room0 cube[room0] player[room0]]</code><button onclick={insertExample} disabled={session.score.diagnostics.length>0}>Insert world example</button></div>{/if}
    {#if session.score.diagnostics.length}<div class="warning">Invalid score · last valid world retained</div>{/if}
  </div>
  {#if world}<footer><span>{roomId} · {coords} m</span><div class="controls"><button aria-label="Turn left" onclick={()=>turn(-.2)}>↶</button><button aria-label="Forward" onclick={()=>step(.2,0)}>↑</button><button aria-label="Backward" onclick={()=>step(-.2,0)}>↓</button><button aria-label="Turn right" onclick={()=>turn(.2)}>↷</button><button aria-label="Move left" onclick={()=>step(0,-.2)}>←</button><button aria-label="Move right" onclick={()=>step(0,.2)}>→</button><button aria-label="Move up" onclick={()=>step(0,0,.2)}>+</button><button aria-label="Move down" onclick={()=>step(0,0,-.2)}>−</button></div></footer>{/if}
</div>
<style>
 .world{height:100%;display:flex;flex-direction:column;background:#0b1011;color:#9db7a8;font:10px var(--mono)}
 header,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 8px;border-bottom:1px solid var(--line)}
 footer{border-top:1px solid var(--line);border-bottom:0;justify-content:space-between}
 button,select{font:inherit;padding:5px 8px;min-height:28px}
 .viewport{position:relative;flex:1;min-height:0}
 canvas{display:block;width:100%;height:100%;touch-action:none;outline-offset:-2px}
 .empty{position:absolute;inset:0;display:grid;place-content:center;gap:12px;text-align:center;padding:12px}
 .warning{position:absolute;top:8px;left:8px;color:var(--coral);pointer-events:none}
 .controls{display:flex;gap:3px;flex-wrap:wrap}
</style>
