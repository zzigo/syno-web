<script lang="ts">
  import { onMount } from 'svelte';
  import { session } from '../state.svelte';
  import { notationOf, staticNotation, beatAt, type NotationModel } from '../core/notation';
  import { drawNotation, playheadGeometry, type ScoreLayout } from '../visuals/score-svg';
  import { cursorEvent } from '../core/envelope';
  import { jumpEditorTo, focusEditor } from '../editor/controller';

  let mode=$state<'static'|'dynamic'>('dynamic');
  let host=$state<HTMLDivElement>();
  let scroll=$state<HTMLDivElement>();
  let layout=$state<ScoreLayout>();
  let model=$state<NotationModel>();
  let note=$state('');
  let error=$state('');
  let resizeObserver:ResizeObserver|undefined;

  const currentEvent=$derived(cursorEvent(session.score,session.source,session.envelopeCursor));
  const stored=$derived(session.playing?(session.playbackScore??session.score):session.score);

  function width(){return Math.max(320,(scroll?.clientWidth??720)-24);}

  function render(){
    if(!host)return;
    try{
      error='';
      const next=mode==='static'?(currentEvent?staticNotation(session.score,currentEvent):undefined):notationOf(session.score);
      if(!next){model=undefined;layout=undefined;host.innerHTML='';note='No pitched event at the caret.';return;}
      model=next;note='';
      layout=drawNotation(host,next,{width:width()});
    }catch(cause){error=String(cause instanceof Error?cause.message:cause);}
  }

  $effect(()=>{void session.score;void mode;void session.codeRevision;render();});

  function playheadGeometryValue(){
    if(!layout||!model||mode!=='dynamic')return undefined;
    const scope=stored;
    const beat=beatAt(scope,session.time+(scope.playbackRange?.from??0));
    return playheadGeometry(model,layout,beat);
  }
  const playhead=$derived(session.playing?playheadGeometryValue():undefined);

  $effect(()=>{
    const point=playhead;if(!point||!scroll)return;
    const top=Math.max(0,point.y-scroll.clientHeight*0.35);
    scroll.scrollTo({top,behavior:'smooth'});
  });

  onMount(()=>{
    if(scroll&&typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(()=>render());resizeObserver.observe(scroll);}
    render();
    return ()=>resizeObserver?.disconnect();
  });

  function click(event:MouseEvent){
    if(mode!=='dynamic'||!layout||!host)return;
    const rect=host.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    let best:ScoreLayout['notes'][number]|undefined,distance=26;
    for(const drawn of layout.notes){const delta=Math.hypot(drawn.x-x,drawn.y-y);if(delta<distance){distance=delta;best=drawn;}}
    if(!best)return;
    const source=session.score.events.find(item=>best!.eventIds.includes(item.id));
    if(source){jumpEditorTo(source.soundRange?.from??source.from);focusEditor();}
  }

  function keyboard(event:KeyboardEvent){
    if(event.key!=='Enter'&&event.key!==' ')return;
    event.preventDefault();
    const target=mode==='static'?currentEvent:(layout?.notes[0]?session.score.events.find(item=>layout!.notes[0].eventIds.includes(item.id)):undefined);
    if(target){jumpEditorTo(target.soundRange?.from??target.from);focusEditor();}
  }

  const caption=$derived.by(()=>{
    if(mode!=='static'||!currentEvent)return '';
    const spelling=currentEvent.freq.start;
    return `${spelling.toFixed(2)} Hz · ${currentEvent.dur.toFixed(2)} s · ${currentEvent.wave}`;
  });
</script>
<div class="pod-body score-pod">
  <div class="score-head">
    <div class="eyebrow">STAFF NOTATION</div>
    <div class="score-modes" role="group" aria-label="Score mode">
      <button class:active={mode==='static'} onclick={()=>mode='static'} title="One event, from the caret">1 event</button>
      <button class:active={mode==='dynamic'} onclick={()=>mode='dynamic'} title="The whole piece, scrolling with playback">scroll</button>
    </div>
  </div>
  {#if mode==='static'}<p class="score-caption">{caption}{#if currentEvent?.modal} · {currentEvent.modal.modes.length} modes{/if}</p>{/if}
  {#if error}<p class="score-error">{error}</p>{/if}
  {#if note}<p class="score-caption">{note}</p>{/if}
  {#if mode==='dynamic'&&model&&!model.exact}<p class="score-caption muted">Quantised to sixteenths; Stocky shows the exact timing.</p>{/if}
  <div class="score-scroll" bind:this={scroll}>
    <div class="score-sheet">
      <div class="score-host" bind:this={host} role="button" tabindex="0" aria-label="Staff notation. Click a note to jump to its syNo notation." onclick={click} onkeydown={keyboard}></div>
      {#if playhead}<div class="score-playhead" style={`left:${playhead.x}px;top:${playhead.y}px;height:${playhead.height}px`}></div>{/if}
    </div>
  </div>
  {#if mode==='dynamic'&&model}<p class="score-caption muted">{model.staves.length} staff{model.staves.length===1?'':'s'} · {model.beats} beats · {model.beatsPerSystem} per system{#if model.skipped} · {model.skipped} unpitched or extra events not drawn{/if}</p>{/if}
</div>
<style>
  .score-pod{display:flex;flex-direction:column;min-height:0;height:100%;padding:12px 14px 10px;gap:8px}
  .score-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .score-modes{display:flex;gap:4px}
  .score-modes button{font:10px ui-monospace,monospace;letter-spacing:.08em;color:#9fb3a5;background:#15231b;border:1px solid #33503f;border-radius:2px;padding:4px 8px;cursor:pointer}
  .score-modes button.active{color:#d7f0c8;border-color:#7fae6a;background:#1d3325}
  .score-caption{margin:0;font:10px ui-monospace,monospace;color:#8fa79a;letter-spacing:.04em}
  .score-caption.muted{color:#5f7a6b}
  .score-error{margin:0;font:11px ui-monospace,monospace;color:#e6a08a}
  .score-scroll{flex:1;min-height:0;overflow:auto;background:#0d1712;border:1px solid #22362b}
  .score-sheet{position:relative;min-width:100%}
  .score-playhead{position:absolute;width:1.5px;background:#b6f08a;box-shadow:0 0 8px #7ccf6a80;pointer-events:none}
</style>
