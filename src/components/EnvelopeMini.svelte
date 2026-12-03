<script lang="ts">
 import {session} from '../state.svelte';
 import {compile} from '../core/parser';
 import {cursorEvent,previewEnvelope,adsrPoints} from '../core/envelope';
 import {arpeggioAt,arpeggioBase} from '../core/arpeggio';
 const source=$derived(session.envelopeOwner==='agent'?session.envelopeAgentSource:session.source);
 const score=$derived(session.envelopeOwner==='agent'?compile(source,session.seed):session.score);
 const selected=$derived(cursorEvent(score,source,session.envelopeCursor));
 const arp=$derived(arpeggioAt(source,session.envelopeCursor));
 const arpOrder=$derived(arp?arpeggioBase(arp.spec):[]);
 const event=$derived.by(()=>{
  if(!selected)return;
  if(session.playing&&session.playbackOwner===session.envelopeOwner&&!(session.envelopeOwner==='editor'&&session.dirty)){
   const live=session.visualEvents.find(e=>e.from===selected.from&&e.to===selected.to&&e.envelope===selected.envelope&&(!selected.soundRange||e.soundRange?.from===selected.soundRange.from));if(live)return live;
  }
  return selected;
 });
 const points=$derived(event?previewEnvelope(event):[]);
 const path=$derived(event?points.map((p,i)=>`${i?'L':'M'}${(2+p.time/event.dur*92).toFixed(2)},${(24-p.value*21).toFixed(2)}`).join(' '):'');
 // One cycle of the arpeggio as an attack train: each chord tone is a short ADSR spike.
 const arpPath=$derived.by(()=>{
  const order=arpOrder;if(!arp||!order.length)return '';
  const steps=order.length,part:string[]=['M2,24'];
  for(let i=0;i<steps;i++){
   const x0=2+i/steps*92,x1=2+(i+.07)/steps*92,x2=2+(i+.9)/steps*92;
   part.push(`L${x0.toFixed(2)},24`,`L${x1.toFixed(2)},3`,`L${x2.toFixed(2)},24`);
  }
  part.push('L94,24');return part.join(' ');
 });
 const arpLabel=$derived(arp?`arp ${arp.spec.span}${arp.spec.mode}`:'');
 const time=$derived(event?(event.dur<1?event.dur.toFixed(3):event.dur.toFixed(2))+'s':'');
 const description=$derived.by(()=>{
  if(arp)return `${arpLabel} · order ${arpOrder.join(' ')}${arp.spec.random?(arp.spec.obbligato?` · first ${arp.spec.obbligato} fixed, rest seeded random`:' · seeded random'):''} · ${arpOrder.length} attacks per cycle`;
  if(!event)return 'Envelope at cursor · place the cursor in a sound expression';
  if(event.envelope==='off')return `e0 · intensity contour · T ${time} · ADSR bypassed`;
  const p=adsrPoints(event.envelope,event.dur);return `e${event.envelope} · A ${((p[1].time-p[0].time)*1000).toFixed(1)} ms · D ${((p[2].time-p[1].time)*1000).toFixed(1)} ms · S ${(p[2].value*100).toFixed(0)}% · R ${((p[4].time-p[3].time)*1000).toFixed(1)} ms · T ${time}`;
 });
</script>
<div class="envelope-mini" class:empty={!event&&!arp} class:arp={!!arp} role="img" aria-label={description} title={description} data-envelope={event?.envelope??'none'}>
 <svg viewBox="0 0 96 34" aria-hidden="true">
  <path class="envelope-baseline" d="M2 24H94"/>
  {#if arp}
   <path class="envelope-fill arp" d={`${arpPath} L94,24 L2,24 Z`}/><path class="envelope-line arp" d={arpPath}/><text x="2" y="32">{arpLabel}<tspan x="94" text-anchor="end">{arpOrder.length}</tspan></text>
  {:else if event}
   <path class="envelope-fill" d={`${path} L94,24 L2,24 Z`}/><path class="envelope-line" d={path}/><text x="2" y="32">{event.envelope==='off'?'v / e0':'e'+event.envelope}<tspan x="94" text-anchor="end">{time}</tspan></text>
  {:else}<text x="48" y="18" text-anchor="middle">ADSR · T</text>{/if}
 </svg>
</div>
