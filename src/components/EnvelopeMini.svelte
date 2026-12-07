<script lang="ts">
 import {session} from '../state.svelte';
 import {compile} from '../core/parser';
 import {cursorEvent,previewEnvelope,adsrPoints,isWindow,WINDOWS} from '../core/envelope';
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
 // The arpeggio is just the contour of its order numbers, as in the original player.
 const arpPath=$derived.by(()=>{
  const order=arpOrder;if(!arp||!order.length)return '';
  const top=Math.max(1,arp.spec.span),steps=order.length;
  const x=(i:number)=>steps===1?48:2+i/(steps-1)*92;
  const y=(value:number)=>24-Math.min(1,value/top)*21;
  return order.map((value,i)=>`${i?'L':'M'}${x(i).toFixed(2)},${y(value).toFixed(2)}`).join(' ');
 });
 const arpLabel=$derived(arp?`arp ${arp.spec.span}${arp.spec.mode}`:'');
 const time=$derived(event?(event.dur<1?event.dur.toFixed(3):event.dur.toFixed(2))+'s':'');
 const description=$derived.by(()=>{
  if(arp)return `${arpLabel} · order ${arpOrder.join(' ')}${arp.spec.random?(arp.spec.obbligato?` · first ${arp.spec.obbligato} fixed, rest seeded random`:' · seeded random'):''} · ${arpOrder.length} steps per cycle`;
  if(!event)return 'Envelope at cursor · place the cursor in a sound expression';
  if(event.envelope==='off')return `e0 · intensity contour · T ${time} · ADSR bypassed`;
  if(isWindow(event.envelope))return `e${event.envelope} · ${WINDOWS[event.envelope]} window · T ${time}`;
  const p=adsrPoints(event.envelope,event.dur);return `e${event.envelope} · A ${((p[1].time-p[0].time)*1000).toFixed(1)} ms · D ${((p[2].time-p[1].time)*1000).toFixed(1)} ms · S ${(p[2].value*100).toFixed(0)}% · R ${((p[4].time-p[3].time)*1000).toFixed(1)} ms · T ${time}`;
 });
</script>
<div class="envelope-mini" class:empty={!event&&!arp} class:arp={!!arp} role="img" aria-label={description} title={description} data-envelope={event?.envelope??'none'}>
 <svg viewBox="0 0 96 34" aria-hidden="true">
  <path class="envelope-baseline" d="M2 24H94"/>
  {#if arp}
   <path class="envelope-line arp" d={arpPath}/>{#each arpOrder as value, index}<circle class="envelope-dot arp" cx={arpOrder.length===1?48:2+index/(arpOrder.length-1)*92} cy={24-Math.min(1,value/Math.max(1,arp.spec.span))*21} r=".8"/>{/each}<text x="2" y="32">{arpLabel}<tspan x="94" text-anchor="end">{arpOrder.length}</tspan></text>
  {:else if event}
   <path class="envelope-fill" d={`${path} L94,24 L2,24 Z`}/><path class="envelope-line" d={path}/><text x="2" y="32">{event.envelope==='off'?'v / e0':'e'+event.envelope}<tspan x="94" text-anchor="end">{time}</tspan></text>
  {:else}<text x="48" y="18" text-anchor="middle">ADSR · T</text>{/if}
 </svg>
</div>
