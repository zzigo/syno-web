<script lang="ts">
  // Local-only bridge to the sco package: loaded by Workspace in the dev server only.
  import { tick } from 'svelte';
  import { session, engine } from '../state.svelte';
  import { parseSco, renderScore, scoreHTML, pageSize } from '../packages/sco/index';
  import { scoToSyno } from '../packages/sco/sound';
  import { scoBlocks, setScoVoice } from '../packages/sco-block';
  import { synoRealizer } from '../core/sco-realize';
  import fontPath from '../packages/sco/fonts/Bravura.otf?url';
  // Absolute, so the font also resolves in the print frame and in a popout window.
  const font=new URL(fontPath,location.href).href;
  /** The first sco[ … ] block of the active document; syNo code around it keeps sounding. */
  const block=$derived(scoBlocks(session.source)[0]);
  const score=$derived.by(()=>{
    if(!block)return undefined;
    const parsed=parseSco(session.source.slice(block.bodyFrom,block.bodyTo),{line:block.line,realize:synoRealizer(session.seed)});
    if(!block.closed)parsed.diagnostics.unshift({line:block.line,message:'Close the sco[ block with ].'});
    return parsed;
  });
  const pages=$derived(score?renderScore(score,{font}):[]);
  // PLAY sounds the score: while the pod is open, syNo's compiler reads each block as syNo lines (sound.ts).
  $effect(()=>{
    const realize=synoRealizer(session.seed),memo=new Map<string,string>();
    setScoVoice((body,line)=>{let lines=memo.get(body);if(lines===undefined){lines=scoToSyno(parseSco(body,{line,realize}));memo.clear();memo.set(body,lines);}return lines;});
    return()=>setScoVoice(undefined);
  });
  // Playhead: each system carries its time map (g.sco-time); a line follows the cycle time while playing.
  $effect(()=>{
    const el=box;if(!el)return;
    let frame=0;
    const draw=()=>{
      el.querySelectorAll('.sco-playhead').forEach(n=>n.remove());
      if(engine.running){
        const t=engine.audibleCycleTime;
        for(const g of el.querySelectorAll<SVGGElement>('g.sco-time')){
          const t0=Number(g.dataset.t),dur=Number(g.dataset.dur);
          if(t<t0||t>=t0+dur)continue;
          const xs=g.dataset.x!.split(',').map(Number),k=(t-t0)/dur*(xs.length-1),i=Math.min(xs.length-2,Math.floor(k)),x=xs[i]+(xs[i+1]-xs[i])*(k-i);
          const line=document.createElementNS('http://www.w3.org/2000/svg','line');
          line.setAttribute('class','sco-playhead');line.setAttribute('x1',String(x));line.setAttribute('x2',String(x));line.setAttribute('y1',g.dataset.y0!);line.setAttribute('y2',g.dataset.y1!);
          g.ownerSVGElement?.append(line);
          break;
        }
      }
      frame=requestAnimationFrame(draw);
    };
    frame=requestAnimationFrame(draw);
    return()=>cancelAnimationFrame(frame);
  });
  /** 1 = pages fit the pod's width. */
  let zoom=$state(1),box=$state<HTMLDivElement>();
  const clamp=(z:number)=>Math.max(.25,Math.min(8,z));
  /** Zoom keeping the point under (cx, cy) still; scrolling pans. */
  async function zoomAt(next:number,cx?:number,cy?:number){
    if(!box)return;
    const r=box.getBoundingClientRect(),px=(cx??r.left+r.width/2)-r.left,py=(cy??r.top+r.height/2)-r.top;
    const x=box.scrollLeft+px,y=box.scrollTop+py,k=clamp(next)/zoom;
    zoom=clamp(next);await tick();
    box.scrollLeft=x*k-px;box.scrollTop=y*k-py;
  }
  function fitPage(){
    if(!box||!score)return;
    const [W,H]=pageSize(score),width=box.clientWidth-28,height=box.clientHeight-28;
    zoom=clamp(Math.min(1,height/(width*H/W)));
  }
  $effect(()=>{
    const el=box;if(!el)return;
    // Trackpad pinch arrives as ctrl+wheel (Chrome, Firefox) or gesture events (Safari).
    const wheel=(e:WheelEvent)=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();void zoomAt(zoom*Math.exp(-e.deltaY*.01),e.clientX,e.clientY);};
    let base=1;
    const gestureStart=(e:Event)=>{e.preventDefault();base=zoom;};
    const gestureChange=(e:Event)=>{e.preventDefault();const g=e as Event&{scale:number;clientX:number;clientY:number};void zoomAt(base*g.scale,g.clientX,g.clientY);};
    // Two-finger touch pinch; one finger keeps native scrolling.
    let distance=0;
    const span=(t:TouchList)=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
    const touchStart=(e:TouchEvent)=>{if(e.touches.length===2){distance=span(e.touches);base=zoom;}};
    const touchMove=(e:TouchEvent)=>{if(e.touches.length!==2||!distance)return;e.preventDefault();void zoomAt(base*span(e.touches)/distance,(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2);};
    const touchEnd=(e:TouchEvent)=>{if(e.touches.length<2)distance=0;};
    el.addEventListener('wheel',wheel,{passive:false});
    el.addEventListener('gesturestart',gestureStart);el.addEventListener('gesturechange',gestureChange);
    el.addEventListener('touchstart',touchStart,{passive:true});el.addEventListener('touchmove',touchMove,{passive:false});el.addEventListener('touchend',touchEnd);
    return()=>{el.removeEventListener('wheel',wheel);el.removeEventListener('gesturestart',gestureStart);el.removeEventListener('gesturechange',gestureChange);el.removeEventListener('touchstart',touchStart);el.removeEventListener('touchmove',touchMove);el.removeEventListener('touchend',touchEnd);};
  });
  /** Print through a hidden frame: Chrome's dialog saves the PDF at the score's paper size. */
  function printPdf(){
    if(!score)return;
    const frame=document.createElement('iframe');frame.style.cssText='position:fixed;width:0;height:0;border:0';
    frame.onload=()=>{void frame.contentDocument?.fonts.ready.then(()=>frame.contentWindow?.print());setTimeout(()=>frame.remove(),60000);};
    frame.srcdoc=scoreHTML(score,{font});document.body.append(frame);
  }
</script>
<div class="sco-pod">
  {#if !score}
    <p class="sco-hint">Write a <code>sco[ … ]</code> block in the editor to write a score here; syNo code around it keeps sounding.<br>Syntax: <code>src/packages/sco/docs/SYNTAX.md</code> · templates: Library › Scores</p>
  {:else}
    <div class="sco-bar">
      <span class="sco-title">{score.meta.title??'untitled'} · {score.meta.paper} {score.meta.orientation} · {pages.length} p.</span>
      <span class="sco-tools">
        <button onclick={()=>zoomAt(zoom/1.25)} aria-label="Zoom out">−</button>
        <button onclick={()=>zoom=1} title="Fit width" aria-label="Fit width">{Math.round(zoom*100)}%</button>
        <button onclick={()=>zoomAt(zoom*1.25)} aria-label="Zoom in">+</button>
        <button onclick={fitPage} title="Fit page">page</button>
        <button onclick={printPdf}>PDF</button>
      </span>
    </div>
    {#each score.diagnostics as d}<div class="sco-diag">line {d.line} · {d.message}</div>{/each}
    <div class="sco-view" bind:this={box}>
      <div class="sco-sheets" style:width={`${zoom*100}%`}>
        {#each pages as page}<div class="sco-page">{@html page}</div>{/each}
      </div>
    </div>
  {/if}
</div>
<style>
  .sco-pod{height:100%;display:flex;flex-direction:column;background:#2a2f2e}
  .sco-hint{font:12px var(--mono);color:var(--dim);line-height:1.8;padding:14px}
  .sco-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;font:11px var(--mono);color:#c8d2cd;padding:8px 14px}
  .sco-tools{display:flex;gap:4px}
  .sco-bar button{padding:4px 10px;min-width:32px}
  .sco-diag{font:11px var(--mono);color:var(--coral);padding:0 14px 4px}
  .sco-view{flex:1;min-height:0;overflow:auto;padding:0 14px 14px;overscroll-behavior:contain;touch-action:pan-x pan-y}
  .sco-sheets{margin:0 auto;min-width:0}
  .sco-page{margin-bottom:14px;box-shadow:0 2px 10px #0008}
  .sco-page :global(svg){display:block;width:100%;height:auto}
  .sco-page :global(.sco-playhead){stroke:#e0743a;stroke-width:6;opacity:.85}
  @media (max-width:700px),(pointer:coarse){
    .sco-bar button{padding:9px 14px;min-width:44px}
    .sco-view{padding:0 6px 6px}
  }
</style>
