<script lang="ts">
  import {session} from '../state.svelte';
  import type {NoteEvent} from '../core/types';
  let {event}:{event:NoteEvent}=$props();
  type Range = {start:number;end:number;direction:'>'|'<'|'^'};
  type Lfo = {wave:'s'|'t'|'a'|'q';frequency:number;amplitude:number};
  type Signal = {base:number;lfos:Lfo[]};
  type Value = number | Range | Signal;
  const isRange=(v:Value):v is Range=>typeof v==='object'&&'start' in v;
  const isSignal=(v:Value):v is Signal=>typeof v==='object'&&'lfos' in v;
  const wave=(kind:Lfo['wave'],phase:number)=>{
    if(kind==='t')return Math.asin(Math.sin(phase))*2/Math.PI;
    if(kind==='a')return ((phase/(Math.PI*2))%1)*2-1;
    if(kind==='q')return Math.sin(phase)>=0?1:-1;
    return Math.sin(phase);
  };
  const valueAt=(value:Value,seconds:number,p=progress)=>{
    if(typeof value==='number')return value;
    if(isRange(value)){
      const start=value.direction==='<'?value.end:value.start,end=value.direction==='<'?value.start:value.end;
      return start+(end-start)*p;
    }
    return value.base+value.lfos.reduce((sum,lfo)=>sum+lfo.amplitude*wave(lfo.wave,Math.PI*2*lfo.frequency*seconds),0);
  };
  const harmonicValue=(value:number|Range,end=false)=>{
    if(typeof value==='number')return value;
    return value.direction==='<'?(end?value.start:value.end):(end?value.end:value.start);
  };
  const spec=$derived(event.tableModulator??event.tableCarrier);
  const progress=$derived.by(()=>{
    if(!session.playing)return .5;
    const span=Math.max(.001,event.dur),local=((session.time-event.t)%span+span)%span;
    return Math.min(1,Math.max(0,local/span));
  });
  const seconds=$derived(progress*event.dur);
  const harmonics=$derived(spec?spec.harmonics.map(h=>({start:harmonicValue(h,false),end:harmonicValue(h,true)})):[]);
  const peak=$derived(Math.max(.001,...harmonics.flatMap(h=>[Math.abs(h.start),Math.abs(h.end)])));
  const frequency=$derived(spec?valueAt(spec.frequency as Value,seconds):0);
  const shifter=$derived(spec?.shifter?valueAt(spec.shifter as Value,seconds):0);
  const scale=$derived(spec?valueAt(spec.scale as Value,seconds):0);
  const curve=(value:Value)=>{
    const points:string[]=[];
    for(let i=0;i<=24;i++){const p=i/24,t=p*event.dur,v=valueAt(value,t,p),y=42-Math.max(-1,Math.min(1,v/200))*36;points.push(`${8+p*214},${y}`);}
    return points.join(' ');
  };
  const currentHarmonic=(h:{start:number;end:number},p:number)=>h.start+(h.end-h.start)*p;
</script>

{#if spec}
  <div class="table-scope" aria-label="TABLE modulator scope">
    <div class="table-head"><span>TABLE</span><b>T[{spec.harmonics.length}]</b><em>{frequency.toFixed(frequency<10?2:1)} Hz</em><i>{progress.toFixed(2)}</i></div>
    <svg width="230" height="76" viewBox="0 0 230 76" role="img">
      {#each harmonics as h,i}
        {@const x=8+i*(214/Math.max(1,harmonics.length))}
        {@const w=Math.max(4,214/Math.max(1,harmonics.length)-3)}
        {@const startY=64-Math.abs(h.start)/peak*22}
        {@const endY=64-Math.abs(h.end)/peak*22}
        {@const nowY=64-Math.abs(currentHarmonic(h,progress))/peak*22}
        <rect x={x} y={Math.min(startY,endY)} width={w} height={Math.max(1,Math.abs(startY-endY))} fill="none" stroke="#c9a7ff66" stroke-width=".8"/>
        <line x1={x} x2={x+w} y1={startY} y2={startY} stroke="#c9a7ff99" stroke-width="1"/>
        <line x1={x} x2={x+w} y1={endY} y2={endY} stroke="#9ad7ff99" stroke-width="1"/>
        <rect x={x} y={nowY} width={w} height={Math.max(1,64-nowY)} fill="#9ad7ff22" stroke="#9ad7ff" stroke-width=".8"/>
      {/each}
      <line x1="8" y1="64" x2="222" y2="64" stroke="#344b38" stroke-width=".7"/>
      <polyline points={curve(spec.frequency as Value)} fill="none" stroke="#9ad7ff" stroke-width=".9" opacity=".9"/>
      <polyline points={curve(spec.scale as Value)} fill="none" stroke="#f0c674" stroke-width=".8" opacity=".7"/>
      {#if spec.shifter}<polyline points={curve(spec.shifter as Value)} fill="none" stroke="#c9a7ff" stroke-width=".8" opacity=".7"/>{/if}
      <line x1={8+progress*214} y1="8" x2={8+progress*214} y2="72" stroke="#f0c674" stroke-width=".8" stroke-dasharray="2 2"/>
    </svg>
    <div class="table-foot"><span>H {harmonics.length}</span>{#if spec.shifter}<span>o {shifter.toFixed(1)}</span>{/if}<span>× {scale.toFixed(1)}</span><span>f {frequency.toFixed(1)}</span></div>
  </div>
{/if}

<style>
  .table-scope{position:absolute;left:10px;bottom:64px;width:246px;max-width:calc(100% - 20px);padding:6px 8px 5px;background:#0b1410d9;border:0;border-radius:3px;color:#c8d2cd;font:8px/1.3 var(--mono);pointer-events:none;z-index:3;box-shadow:0 6px 18px #0006}
  .table-head{display:flex;align-items:baseline;gap:5px;color:#9ad7ff;font-size:8px;letter-spacing:.06em}
  .table-head b{font-weight:400;color:#c9a7ff}.table-head em{font-style:normal;color:#e6eee9}.table-head i{margin-left:auto;font-style:normal;color:#8aa78f}
  .table-foot{display:flex;justify-content:space-between;color:#8aa78f;font-size:7px;border-top:1px solid #344b3877;padding-top:2px}
</style>
