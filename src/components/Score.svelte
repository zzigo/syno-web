<script lang="ts">
  import { onMount } from 'svelte';
  import { session } from '../state.svelte';
  import { scoreSections } from '../core/sections';
  import { notationOf, notatable, beatAt, spellHz, type NotationModel } from '../core/notation';
  import { drawNotation, drawSingleChord, playheadGeometry, type ScoreLayout, SCORE_METRICS } from '../visuals/score-svg';
  import { jumpEditorTo, focusEditor } from '../editor/controller';
  let {overlay=false}:{overlay?:boolean}=$props();

  let mode=$state<'event'|'scroll'>('scroll');
  let scope=$state<'marked'|'all'>('marked');
  let host=$state<HTMLDivElement>();
  let scroll=$state<HTMLDivElement>();
  let layout=$state<ScoreLayout>();
  let model=$state<NotationModel>();
  let staticIndex=$state(0);
  let zoom=$state(1);
  let note=$state('');
  let staticNotes=$state<{x:number;y:number}[]>([]);
  let staticWindow={from:0,to:0};
  let error=$state('');
  let glow=$state<{x:number;y:number;key:string}[]>([]);
  let resizeObserver:ResizeObserver|undefined;
  let frame=0;
  let generation=0;

  const useMarks=$derived(scope==='marked');
  const markedEvents=$derived(session.score.events.filter(event=>event.scoreMark).length);
  const stored=$derived(session.playing?(session.playbackScore??session.score):session.score);
  const sheetWidth=$derived(layout?layout.width*zoom:undefined);
  const sheetHeight=$derived(layout?layout.height*zoom:undefined);
  // Overlay shows one whole system: its offset under the section labels plus the tallest system.
  const systemSpan=$derived(layout?(layout.systems[0]?.y??0)+Math.max(240,...layout.systems.map(s=>s.height))+28:0);
  let fitted=false;
  $effect(()=>{if(!overlay||!layout||fitted)return;fitted=true;zoom=Math.max(.5,Math.min(1.6,Math.floor((innerHeight-72)/systemSpan*100)/100));});

  const ALTER_LABEL:Record<string,string>={'none':'','#':'♯','b':'♭','+':'¼♯','d':'¼♭','++':'¾♯','db':'¾♭'};

  // Engrave in logical coordinates, then scale into the current pod width.
  // Zoom therefore changes how many bars fit, not just the size of a fixed sheet.
  function width(){return Math.max(240,(scroll?.clientWidth??720)/zoom);}

  function staticEvents(){
    const score=session.score;
    const marked=score.events.filter(event=>event.scoreMark&&notatable(event));
    return marked.length?marked:score.events.filter(notatable);
  }

  async function render(){
    if(!host)return;
    const current=++generation;
    try{
      error='';
      if(mode==='event'){
        const list=staticEvents();
        if(!list.length){layout=undefined;model=undefined;staticNotes=[];host.innerHTML='';note='Nothing to notate yet.';return;}
        staticIndex=((staticIndex%list.length)+list.length)%list.length;
        const event=list[staticIndex];
        const spelling=spellHz(event.freq.start);
        note=`${event.freq.start.toFixed(2)} Hz · ${spelling.letter}${ALTER_LABEL[spelling.alter]??''}/${spelling.octave} · ${spelling.cents>0?'+':''}${spelling.cents}¢ · ${event.dur.toFixed(2)} s${list.length>1?` · ${staticIndex+1}/${list.length}`:''}`;
        if(current!==generation)return;
        const drawn=await drawSingleChord(host,[spelling],{width:width()});
        staticNotes=drawn.notes;staticWindow={from:event.t,to:event.t+event.dur};
        return;
      }
      note='';staticNotes=[];
      const next=notationOf(session.score,{markedOnly:useMarks,beatsPerSystem:Math.max(4,Math.min(64,Math.floor((width()-86)/SCORE_METRICS.BAR_WIDTH)*4))});
      if(!next.staves.length){layout=undefined;model=undefined;host.innerHTML='';return;}
      const drawn=await drawNotation(host,next,{width:width()});
      if(current!==generation)return;
      model=next;layout=drawn;
    }catch(cause){error=String(cause instanceof Error?cause.message:cause);}
  }

  $effect(()=>{void session.score;void mode;void scope;void staticIndex;void session.codeRevision;void zoom;void render();});

  function currentBeat(){
    if(!session.playing&&!overlay)return undefined;
    const score=stored;
    return beatAt(score,session.playing?session.time+(session.localPlayFrom||score.playbackRange?.from||session.applied?.playbackRange?.from||0):(scoreSections(score)[session.selectedSection]?.t??0));
  }

  const playhead=$derived.by(()=>{
    if(mode!=='scroll'||!layout||!model||!session.playing)return undefined;
    const beat=currentBeat();
    if(beat===undefined)return undefined;
    return playheadGeometry(model,layout,beat);
  });

  $effect(()=>{
    const point=overlay&&layout&&model?playheadGeometry(model,layout,currentBeat()??0):playhead;
    if(!point||!scroll)return;
    // The overlay shows one complete system; the pod retains its scrolling margin.
    const top=overlay?(point.y-10)*zoom:(point.y-scroll.clientHeight*.35)*zoom;
    scroll.scrollTo({top:Math.max(0,top),behavior:overlay?'instant':'smooth'});
  });

  // Sounding-note highlight: overlays follow the transport without re-engraving.
  function tickHighlights(){
    frame=requestAnimationFrame(tickHighlights);
    if(mode!=='scroll'||!layout||!session.playing){if(glow.length)glow=[];return;}
    const beat=currentBeat();
    if(beat===undefined){if(glow.length)glow=[];return;}
    const next:{x:number;y:number;key:string}[]=[];
    for(const drawn of layout.notes){
      if(beat<drawn.beat-1e-6||beat>=drawn.beat+drawn.beats-1e-6)continue;
      drawn.ys.forEach((y,index)=>next.push({x:drawn.x,y,key:`${drawn.beat}:${drawn.x}:${index}`}));
    }
    if(next.length!==glow.length||next.some((item,index)=>item.key!==glow[index]?.key))glow=next;
  }

  onMount(()=>{
    if(scroll&&typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(()=>void render());resizeObserver.observe(scroll);}
    void render();
    frame=requestAnimationFrame(tickHighlights);
    return ()=>{resizeObserver?.disconnect();cancelAnimationFrame(frame);};
  });

  const staticSounding=$derived.by(()=>{
    if(mode!=='event'||!session.playing||!staticNotes.length)return false;
    return session.time>=staticWindow.from&&session.time<staticWindow.to;
  });

  function stepZoom(direction:number){
    zoom=Math.max(.5,Math.min(2.4,Math.round((zoom+direction*.15)*100)/100));
  }

  function activate(event:MouseEvent){
    if(overlay)return;
    if(mode==='event'){
      const list=staticEvents();
      if(list.length>1){staticIndex=(staticIndex+1)%list.length;void render();}
      return;
    }
    if(!layout||!host)return;
    const rect=host.getBoundingClientRect();
    const x=(event.clientX-rect.left)/zoom,y=(event.clientY-rect.top)/zoom;
    let best:ScoreLayout['notes'][number]|undefined,distance=26;
    for(const drawn of layout.notes){const delta=Math.hypot(drawn.x-x,drawn.y-y);if(delta<distance){distance=delta;best=drawn;}}
    if(!best)return;
    const source=session.score.events.find(item=>best!.eventIds.includes(item.id));
    if(source){jumpEditorTo(source.soundRange?.from??source.from);focusEditor();}
  }

  function keyboard(event:KeyboardEvent){
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
      if(mode!=='event')return;
      const list=staticEvents();if(list.length<2)return;
      event.preventDefault();
      staticIndex=(staticIndex+(event.key==='ArrowRight'?1:-1)+list.length)%list.length;void render();return;
    }
    if(event.key==='+'||event.key==='='){event.preventDefault();stepZoom(1);return;}
    if(event.key==='-'||event.key==='_'){event.preventDefault();stepZoom(-1);return;}
    if(event.key==='0'){event.preventDefault();zoom=1;return;}
    if(event.key==='Enter'||event.key===' '){event.preventDefault();activate(event as unknown as MouseEvent);}
  }
</script>
<div class="score-pod" class:overlay style:height={overlay&&layout?`${systemSpan*zoom+32}px`:undefined}>
  <div class="score-scroll" bind:this={scroll} role="button" tabindex="0" aria-label="Staff notation. Click to step through marked events, or click a note to jump to its syNo notation." onclick={activate} onkeydown={keyboard}>
    <div class="score-sheet" style={`width:${sheetWidth??0}px;height:${sheetHeight??0}px`}>
      <div class="score-host" bind:this={host} style={`transform:scale(${zoom})`}></div>
      {#if playhead}<div class="score-playhead" style={`left:${playhead.x*zoom}px;top:${playhead.y*zoom}px;height:${playhead.height*zoom}px`}></div>{/if}
      {#if mode==='event'&&staticSounding}{#each staticNotes as item,index (index)}<div class="score-glow" style={`left:${(item.x-7)*zoom}px;top:${(item.y+5)*zoom}px;width:${14*zoom}px;height:${2*zoom}px`}></div>{/each}{/if}
      {#each glow as item (item.key)}<div class="score-glow" style={`left:${(item.x-7)*zoom}px;top:${(item.y+5)*zoom}px;width:${14*zoom}px;height:${2*zoom}px`}></div>{/each}
    </div>
    {#if error}<p class="score-note">{error}</p>{/if}
    {#if mode==='event'&&note}<p class="score-note score-pitch">{note}</p>{/if}
    {#if mode==='scroll'&&!markedEvents&&scope==='marked'}<p class="score-note">Nothing is notated yet: send a line with s_ / k_ / ban_ / gt_.</p>{/if}
  </div>
  <div class="score-controls">
  {#if !overlay}<div class="score-bar" role="group" aria-label="Score modes">
    <button class:on={mode==='event'} title="One event at a time (E)" onclick={()=>mode='event'}>E</button>
    <button class:on={mode==='scroll'} title="Scroll the notated piece (S)" onclick={()=>mode='scroll'}>S</button>
    <span class="gap"></span>
    <button class:on={scope==='marked'} title="Only marked lines (M)" onclick={()=>scope='marked'}>M</button>
    <button class:on={scope==='all'} title="Every pitched line (A)" onclick={()=>scope='all'}>A</button>
  </div>{/if}
  <div class="score-zoom" role="group" aria-label="Zoom">
    <button title="Zoom out (−)" aria-label="Zoom out" disabled={zoom<=.5} onclick={()=>stepZoom(-1)}>−</button>
    <button title="Zoom in (+)" aria-label="Zoom in" disabled={zoom>=2.4} onclick={()=>stepZoom(1)}>+</button>
  </div>
  </div>
</div>
<style>
  .score-pod{position:relative;height:100%;min-height:0;display:flex;flex-direction:column;background:transparent;outline:none}
  .score-pod.overlay{max-height:65dvh}
  .score-scroll{flex:1;min-height:0;overflow:auto;padding:0;margin:0;outline:none}
  .score-sheet{position:relative;min-width:100%}
  .score-host{transform-origin:0 0}
  .score-playhead{position:absolute;width:1px;background:#b6f08a;pointer-events:none}
  .score-glow{position:absolute;border-radius:1px;background:#c2fbaa;box-shadow:0 0 5px #b6f29a99;pointer-events:none}
  .score-note{margin:6px 12px 8px;font:10px ui-monospace,monospace;letter-spacing:.04em;color:#7d9486}
  .score-pitch{margin-top:0;color:#a8bda9}
  .score-controls{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:30px;padding:0 8px;flex-shrink:0;z-index:2}
  .score-bar{display:flex;align-items:center;gap:10px;font:11px ui-monospace,monospace;letter-spacing:.12em;user-select:none}
  .score-bar .gap{width:10px}
  .score-bar button,.score-zoom button{all:unset;cursor:pointer;color:#4f6659;padding:2px 0}
  .score-bar button:hover,.score-zoom button:hover{color:#9fc0a8}
  .score-bar button.on{color:#d7f0c8}
  .score-zoom{display:flex;gap:8px;margin-left:auto;font:16px ui-monospace,monospace;user-select:none}
  .score-zoom button{width:26px;height:26px;text-align:center;color:#c8d8ca}
  .score-zoom button:disabled{opacity:.35;cursor:default}
</style>
