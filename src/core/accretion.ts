import {audibleIdentity} from './audible-identity';
import {compactAgentNumbers} from './agent-numbers';
import {compile,eventData} from './parser';
import {filterHz} from '../audio/effects';
import {buildHydraContext} from '../agents/context/hydra';
import {TIMING_RULES} from '../agents/context/capabilities';
import type {MutationRegion} from './mutation';
import type {HybridAdmission} from './hybrid-agent';
export const HYDRA_MINI_MANUAL = buildHydraContext(false);

/** Model output is a data-only insertion. Existing text and musical events are immutable. */
export function parseAddition(text:string):string|undefined {
 try{const value=JSON.parse(text);return typeof value.append==='string'&&value.append.trim()?value.append.trim():undefined;}catch{
  const match=text.match(/^\s*\{\s*"append"\s*:\s*("(?:[^"\\]|\\.)*")/);
  if(match)try{const value=JSON.parse(match[1]);return typeof value==='string'&&value.trim()?value.trim():undefined;}catch{}
  return undefined;
 }
}
export function accretionCapacity(source:string,region:MutationRegion,seed:number,limit=12){
 const effectiveLimit=region.maxExpressions??limit;
 const score=compile(source,seed);
 const countFrom=region.generatedFrom??region.from;
 const keys=new Set<string>();
 for(const e of score.events){
  const r=e.exprRange??e.soundRange??e;
  if(r.from>=countFrom&&r.to<=region.to)keys.add(`${r.from}:${r.to}`);
 }
 const expressions=keys.size;
 return {expressions,limit:effectiveLimit,full:expressions>=effectiveLimit||score.events.length>=512};
}
export function accretionLevels(source:string,region:MutationRegion,seed:number){
 const score=compile(source,seed),inRegion=score.events.filter(e=>e.from>=region.from&&e.to<=region.to),events=inRegion.length?inRegion:score.events,peak=Math.max(.1,...events.map(e=>Math.max(e.volume.start,e.volume.end,...e.volume.points?.map(p=>p.value)??[])));
 return {min:Math.max(.01,Math.min(.3,peak*.15)),max:Math.max(.5,Math.min(3,peak*1.25)),suggested:[Math.max(.1,peak*.5),Math.min(3,peak)],presence:Math.min(.5,score.duration*.15)};
}
export function validateAccretion(source:string,region:MutationRegion,addition:string,seed:number,limit=12,hybrid?:HybridAdmission){
 addition=compactAgentNumbers(addition);
 const reject=(error:string)=>({ok:false as const,error});
 if(!addition.trim()||addition.length>6000)return reject('Write 1–6000 characters of new syNo material.');
 const before=compile(source,seed,hybrid?.cycle??0,hybrid?.elapsed??0);if(before.diagnostics.length)return reject('The current score must be valid.');
 const authored=before.mutations?.find(r=>r.from===region.from&&r.to===region.to);
 if(authored?.hybrid){
  if(!hybrid||JSON.stringify(authored.hybrid)!==JSON.stringify(region.hybrid))return reject('Hybrid growth requires a host-owned admission ticket.');
  const reason=hybrid.host.check(hybrid.ticket,source,seed,hybrid.time);
  if(reason)return reject('Hybrid admission: '+reason);
  if(hybrid.ticket.process!==region.hybrid!.process||hybrid.ticket.regime!==region.hybrid!.regime)return reject('Hybrid ticket belongs to another regime.');
  const layer=compile(addition,seed);
  if(layer.diagnostics.length||layer.generator||layer.hybrids?.length||layer.mutations?.length||layer.world||layer.visual?.length||layer.hydra?.length||layer.agentConfig||layer.midiInstruments?.length||layer.title||layer.tempos?.length||/(?:^|\s)[a-z_][A-Za-z_0-9]*\s*=/.test(addition))return reject('Hybrid accretion accepts finite audio layers; keep authored growth operators, definitions, context and policy unchanged.');
 }else if(region.hybrid)return reject('Hybrid region is no longer authored.');
 const insert='\n'+addition.trim()+'\n',candidate=source.slice(0,region.to)+insert+source.slice(region.to);
 if(candidate.length>64000)return reject('The score has reached its text limit.');
 const after=compile(candidate,seed,hybrid?.cycle??0,hybrid?.elapsed??0);if(after.diagnostics.length)return reject(after.diagnostics[0].message);
 const enlarged=after.mutations?.find(r=>r.from===region.from&&r.to===region.to+insert.length&&r.algorithm===region.algorithm&&r.agent===region.agent);
 // A sound-suffix agent (s200&3) has no closing delimiter: its marker sits at the
 // end of the sound, so the inserted layer becomes a parallel statement after it.
 // The scope check still applies to every delimited &(…) body; for the suffix the
 // line/section is the scope, and the event-preservation checks below do the rest.
 const locusText=region.locus?source.slice(region.locus.from,region.locus.to):'';
 const soundSuffix=!!locusText&&locusText.startsWith('&')&&region.to>=locusText.length&&source.slice(region.to-locusText.length,region.to)===locusText;
 if((!enlarged||after.mutations?.length!==before.mutations?.length)&&!soundSuffix)return reject('The addition must stay inside the original mutable growth scope.');
 if(after.seed!==before.seed||after.period!==before.period||Math.abs(after.duration-before.duration)>1e-8)return reject('Keep the original seed, loop duration and pulse. Use shorter new layers.');
 if(after.events.length>512||after.duration>120)return reject('Growth reached the event or duration budget.');
 if(after.feedback.length<before.feedback.length)return reject('Preserve all existing feedback circuits.');
 const previous=eventData(before),next=eventData(after),byId=new Map(after.events.map((e,i)=>[e.id,i]));
 for(let i=0;i<before.events.length;i++){
  const index=byId.get(before.events[i].id);
  if(index===undefined||JSON.stringify(previous[i])!==JSON.stringify(next[index])){
   const e=before.events[i];
   return reject(`The addition changes the existing event at ${e.t.toFixed(2)} s (${e.wave}${Math.round(e.freq.start)}); keep earlier voices and timing intact. Use a new onset or a new section instead of restacking it.`);
  }
  if(region.hybrid&&JSON.stringify([before.events[i].node,before.events[i].growthInstance,before.events[i].hybrid])!==JSON.stringify([after.events[index].node,after.events[index].growthInstance,after.events[index].hybrid]))return reject('Preserve the existing hybrid and growth-node genealogy.');
 }
 const ids=new Set(before.events.map(e=>e.id)),added=after.events.filter(e=>!ids.has(e.id));
 if(region.hybrid&&added.some(e=>e.hybrid?.process!==region.hybrid!.process||e.hybrid.regime!==region.hybrid!.regime))return reject('New hybrid voices must remain in the active regime.');
 const known=new Set(before.events.map((e,i)=>audibleIdentity(e,previous[i])));
 for(const {event,music}of after.events.map((event,i)=>({event,music:next[i]})).filter(({event})=>!ids.has(event.id))){const key=audibleIdentity(event,music);if(known.has(key))return reject('Rejected duplicate descendant: this voice already exists. Explicit defaults, variable names or volume-only changes are not a new musical gesture.');known.add(key);}
 if(!added.length||!added.some(e=>Math.max(e.volume.start,e.volume.end,...e.volume.points?.map(p=>p.value)??[])>0))return reject('Add at least one audible new event.');
 if(added.some(e=>e.inputChannel||e.feedbackBus!==undefined))return reject('New layers must use internal sound atoms outside feedback returns.');
 const levels=accretionLevels(source,region,seed),peaks=added.map(e=>Math.max(e.volume.start,e.volume.end,...e.volume.points?.map(p=>p.value)??[]));
 if(peaks.some(v=>v>levels.max))return reject(`New layer volume must be at most v${levels.max.toFixed(2)}, relative to the existing voices.`);
 const audible=added.map((e,i)=>{const cutoff=e.filter?filterHz(Math.max(e.filter.start,e.filter.end,...e.filter.points?.map(p=>p.value)??[]),48000):Infinity;return peaks[i]*(e.wave==='n'?1:Math.min(1,(cutoff/Math.min(e.freq.start,e.freq.end))**2));});
 if(!audible.some(v=>v>=levels.min)||added.reduce((total,e)=>total+e.dur,0)<levels.presence)return reject('The addition is too quiet or too brief to form an audible layer. Match the existing voice levels, keep the filter open enough for its fundamental, and develop the gesture.');
 const capacity=accretionCapacity(candidate,enlarged??{...region,to:region.to+insert.length},seed,limit);if(capacity.expressions>capacity.limit)return reject('Growth reached its sound-expression limit.');
 return {ok:true as const,source:candidate,addedEvents:added.length,addedIds:added.map(e=>e.id),expressions:capacity.expressions};
}
/** Reject an incompatible envelope as soon as its first key is streamed. Never interpret prose as music. */
export function additionProtocolError(text:string,expected:'append'|'daughter'='append'):string|undefined {
 const first=text.match(/^\s*\{\s*"((?:[^"\\]|\\.)*)"\s*:/);
 if(!first)return undefined;
 let key:string;try{key=JSON.parse('"'+first[1]+'"');}catch{return undefined;}
 if(expected==='daughter'&&(key==='daughter'||key==='parent'))return undefined;
 if(key!==expected)return `Expected {"${expected}":${expected==='append'?'"syNo code"':'{...}'}}; received key "${key.slice(0,60)}". Return executable notation data, not a song description or metadata. No music was changed.`;
 return undefined;
}
/** The composer's three laws: music first, then the human material, then its survival. */
export const THREE_LAWS = `THREE LAWS OF THE AGENTIC SCORE (priority order):
1. Keep making music: never stop the transport, never leave the score silent, and never refuse to grow because a proposal failed. A rejection is corrected, not a reason to pause.
2. Compose with the human formulas: preserve the written material, tuning, tempo, loop, effects and the performer's instructions unless they conflict with law 1.
3. Protect the music's existence and its formal growth: never delete earlier events, never reduce the score to nothing, and never escape the mutable region unless law 1 or law 2 requires it.`;

/** A compact real language contract, rather than a menu of precomputed edits. */
export function accretionMessages(body:string,algorithm:string,duration:number,remaining:number,lastError='',controls?:MutationRegion['parameters'],model='',directive=''){
 const region={from:0,to:body.length,algorithm:'A' as const,agent:true},levels=accretionLevels(body,region,3181),parent=compile(body).events.find(e=>e.modulation)||compile(body).events.find(e=>e.wave!=='n');
 const hasHydra=body.includes('h[');
 const characters:Record<string,string>={A:'APOMIXIS: choose ONE existing voice as a clonal parent, retain its recognizable waveform/FM ratio and contour; grow a complete audible daughter gesture. Somatic mutation varies one or two dimensions (FM index, filter contour, onset or register). Dormancy changes onset; rare dispersal uses a fifth or octave. Never simply halve volume or append an unrelated short beep.',G:'PHYLLOTAXIS: progressively distribute related voices in pitch, pan and onset around a shared motif.',S:'STOLON: extend a connected runner gesture, then grow a related offshoot with a displaced onset.',H:'APICAL DOMINANCE: retain the leading voice and develop a subordinate lateral branch with contrasting register.',R:'TROPISM: bend a related voice toward a pitch/filter/pan target with a continuous trajectory.',K:'COLONISATION: fill an unoccupied register, rhythmic gap or stereo region with connected material.',L:'L-SYSTEM: grow a coherent related phrase beside the preserved grammar, not an unrelated isolated note.'};
 if(/smollm/i.test(model)){
  const goals:Record<string,string>={G:'distribute a related voice across pitch and pan',S:'extend a phrase with a delayed offshoot',H:'add a softer side voice below the lead',R:'bend pitch or pan smoothly toward a target',K:'fill a gap in register, time or pan',L:'add a related branching phrase',A:'add a related daughter voice'};
  const seconds=Math.max(.001,Math.min(duration,Math.max(levels.presence,.5))),gain=levels.suggested[0].toFixed(3),hz=parent?.freq.start??220,wave=parent?.wave??'s';
  return [
   {role:'system' as const,content:`You edit executable syNo notation. Output exactly one JSON object with one key "append" whose value is a string of NEW syNo code. No other keys. Keep the music going: if a proposal is rejected, correct it; never leave silence. Time advances with onset prefixes, group counts, gates and ; sections; parallel copies at one onset are duplicates. Never output content, name, genre, type, description, lyrics or a song summary. Preserve the existing music; your code is appended beside it.
Grammar: s/t/a/q followed by Hz are sine/triangle/saw/square; n1/n2/n3 are noise. v is volume, p is pan (-1..1), f is filter (4..9), r reverb (0..9), h chopper (0..9). Apostrophe sets duration in seconds. > makes a continuous transition: p-0.5>0.5'1. e0 bypasses ADSR. FM syntax: s220:s55i2. Whitespace separates simultaneous voices. A numeric prefix delays onset: 0.1s220.
Write ONE audible, related voice with changed pitch, pan or timbre, explicit v${levels.min.toFixed(3)}..${levels.max.toFixed(3)} and duration at least ${levels.presence.toFixed(3)} seconds. Onset + duration <= ${duration} seconds. Do not repeat an existing voice with only a volume change. No headers, definitions, parentheses, agent markers or new growth commands.
Output shape example: ${JSON.stringify({append:`${wave}${hz}v${gain}e0'${seconds}p-0.5>0.5'${seconds}`})}. Compose your own values.`},
   {role:'user' as const,content:`Task: ${goals[algorithm]??'add a related musical layer'}. ${controls?`Variation ${controls.mutation.toFixed(3)}; spread ${controls.spread.toFixed(3)}.`:''} ${directive?`Directive: ${directive}. `:''}
Existing syNo (keep):
${body}
${lastError?'Correction required: '+lastError+'\n':''}Return only {"append":"new syNo code"}.`}
  ];
 }
 return [
 {role:'system' as const,content:`You compose syNo by ACCRETION: write new musical layers beside the existing music, never replace it. Use at most one decimal place in generated syNo numbers (x.x). Return ONLY JSON {"append":"new syNo code"}. No markdown.
TIME: whitespace and newlines are parallel. Advance time with a numeric onset prefix (0.5s220), a finite group count ((s220\'0.5)4), a measured repeat ((cell)n4 n8 n16: each value is one repetition's duration), a gate (s220\'2) and ; sections. Never stack the same sound at the same onset: that is a duplicate, not form.
${THREE_LAWS} The append string is inserted at the END of the provided region. Do not repeat the existing code or close that region. A quieter copy is NOT a new layer: change pitch, timbre, rhythm, pan or effects.
LANGUAGE: s=sine, t=triangle, a=sawtooth, q=square; followed by Hz 20..12000. n1/2/3=white/pink/brown noise. Modifiers: v0..9 gain (NEW VOICES MUST EXPLICITLY USE v${levels.min.toFixed(2)}..${levels.max.toFixed(2)}; aim near v${levels.suggested.map(v=>v.toFixed(2)).join("..")}, relative to the parents), p-1..1 pan, f0..9 lowpass, r0..9 reverb, d0.001..9 echo, h0..9 chopper. e0254 ADSR, e0 bypass. Apostrophe sets seconds: t330v0.2e0254'0.3p0.5. A numeric prefix offsets onset: 0.2s440v0.1'0.2. Colon introduces FM: t330:s82.5i2v0.15'0.3. > and < interpolate parameters, independently timed with apostrophe. Whitespace separates simultaneous expressions. Lists s[220 330 ~ 440] subdivide rhythm; nested [ ] subdivide again; ~ rests. n-prefixed list positions use the current tuning; Hz lists are always valid. Multi-letter definitions: motif=(t330v0.1'0.3), invoke motif. Parentheses repeat finite groups: (s330v0.1'0.2)3. Keep all expression names unique. No new growth headers, agent markers, tempo declarations, input atoms, feedback circuits or global settings. Do not use JavaScript.
Add ONE developed audible layer or TWO complementary layers. Avoid tiny, nearly silent isolated beeps. Use contours or a small rhythmic cell to develop the parent material. Use only a few meaningful modifiers, not a catalogue of effects. Always write an explicit note duration. For pitched daughters omit f or use f4..9 so the filter does not erase the fundamental. ${parent?`A suitable parent has carrier ${parent.freq.start} Hz${parent.modulation?` and modulator ${parent.modulation.start} Hz`:""}, v${parent.volume.start}. Preserve this lineage or transpose the related frequencies together while developing a complete contour.`:"Develop the existing noise or timbral gesture."} Total new note time must be at least ${levels.presence.toFixed(2)} seconds. Keep previous material clearly audible. Total onset+duration of all new material must fit within ${duration} seconds so the loop never changes length. At most ${remaining} new sound expressions.
HIGHER-STAGE OPERATIONS (evolve beyond basic notes as the piece grows!):
- Talea & Rhythm: s[c d e]'[x . X _]'2 (x=hit, X=accent, .=rest, _=tie, [...] subdivide, (..)N repeat), Euclidean '[5, 8], 'strum.02, 'pad.
- Advanced Processing & Buses: ordered output buses {...}f4>8r5h2p-1>1, formant vowel filters f[a e i o u], bandpass fb800,4, local cell FX cd.3r4, cascade FM s220:s55:t27.5i3.
- Feedback & Recursion: {n1v0.02'0.02e0}d0.012g0.8f6x0.35v${levels.suggested[0].toFixed(2)}'${Math.min(duration,4)} (must fit inside ${duration}s), recursive repeats (motif)3, parameterized templates cell=(s*:s*i2v${levels.suggested[0].toFixed(2)}'0.3) cell220,55, or L-system grammars L2:F F>F[+F][-F] @F=cell.
- Lyrics / Vocoder: l[word]:s220w4>8v${levels.suggested[0].toFixed(2)}'${Math.min(duration,2)} or l_[phrase]'[(x . X _)]'${Math.min(duration,2)}.
${TIMING_RULES}
${hasHydra?'\n'+HYDRA_MINI_MANUAL+'\nYou may also evolve h[...] visual layers synchronized to the music.\n':''}Example valid response: {"append":"t330v0.1e0254'0.2p0.5"}. Compose your own coherent addition. Respond with real code, not a mutation choice/index.`},
 {role:'user' as const,content:`Growth character: ${characters[algorithm]??algorithm}. ${controls?`Controls: N=${controls.count} lineage steps, U=${controls.mutation.toFixed(3)} somatic variation, D=${controls.spread.toFixed(3)} spatial spread. Respect these characteristics without adding a static growth header.`:""} ${directive?`Inline fine-tuning directive: "${directive}". `:''}Current music to KEEP unchanged:\n${body}\nCompose new material that grows from its timbre, pitches or rhythm, while leaving room for all existing layers.${lastError?' Previous proposal was rejected: '+lastError+'. Correct that problem.':''} Return {"append":"..."}.`}
 ];}

/**
 * Law 2 repair: keep the human formulas and add a related layer instead of
 * mutating them. The candidate is derived from the region's own parent, then
 * validated by the same accretion checks. Returns undefined when no addition
 * fits (capacity, duration or duplicate rules); the caller may then fall back
 * to a local mutation, because law 1 (keep making music) outranks law 3.
 */
export function safeAccretion(source:string,region:MutationRegion,seed:number,limit=12){
 const score=compile(source,seed);if(score.diagnostics.length)return undefined;
 const events=score.events.filter(e=>e.from>=region.from&&e.to<=region.to&&!e.inputChannel&&e.feedbackBus===undefined);
 const parent=events.find(e=>e.wave!=='n')??events[0];if(!parent)return undefined;
 const levels=accretionLevels(source,region,seed);
 const gate=Math.min(0.8,score.duration,Math.max(0.05,levels.presence));
 if(!(gate>0))return undefined;
 const parentLevel=Math.max(parent.volume.start,parent.volume.end,...(parent.volume.points?.map(p=>p.value)??[]));
 const level=Math.max(levels.min,Math.min(levels.max,parentLevel*0.6||levels.suggested[0]));
 const pan=Math.max(-1,Math.min(1,(parent.pan.start+parent.pan.end)/2+0.3));
 const next:Record<string,string>={s:'t',t:'a',a:'q',q:'s'};
 const num=(v:number)=>String(Math.round(v*10)/10);
 for(const ratio of [1.5,2,4/3,1.25]){
  for(const side of [pan,-pan]){
   const addition=parent.wave==='n'
    ?`n2v${num(level)}p${num(side)}f5'${num(gate)}`
    :`${next[parent.wave]??'s'}${num(parent.freq.start*ratio)}v${num(level)}p${num(side)}e0'${num(gate)}`;
   const checked=validateAccretion(source,region,addition,seed,limit);
   if(checked.ok)return {source:checked.source,addition,description:`safe layer · ${addition}`};
  }
 }
 return undefined;
}
