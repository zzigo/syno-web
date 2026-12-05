// SPDX-License-Identifier: 0BSD
// x&[prompt] · a recursive director for WORLD scenes.
// One prompt sets intention, content and dramatic curve. Each step the model reads the current
// scene and answers with bounded operations (JSON). Code — never the model — validates them,
// writes them as ordinary syNo between two marks, and the compiler checks the result before it is
// adopted at the next loop. The score stays the world's memory: the state (cast, character sheets,
// synopsis) and a hash-chained log live in comments inside the block, so any step can be read,
// edited, replayed or reverted. Form is code's: the arc sets music, default prosody, cutting rate
// and (with "day") the light; the model writes content.
import {ENV_ALIASES,ENV_PRESETS,type EnvName} from '../../packages/world/env-presets';
import {SHOT_KINDS,type ShotKind} from '../../packages/world/model';
import {BUNDLED_ASSETS} from '../../packages/world/asset-store';
import {KOKORO_VOICES,DEFAULT_VOICE,PROSODY,parseLang,parseVoice,lyricVoiceTag,type VoiceLang,type Prosody} from '../../core/voices';
import {lyricDuration} from '../../core/lyrics';

export const DIRECTOR_OPEN='#&{ x& director';
export const DIRECTOR_CLOSE='#&} x& director';
export const ROOM:[number,number,number]=[8,4,6];
export const DOOR:[number,number]=[.4,ROOM[2]/2];
export const MAX_CAST=4,MAX_OPS=14,MAX_LINES=5,MAX_TEXT=140,SYNOPSIS_EVERY=5;
export const CLIPS=['atem','marsch','kreisel','geste','kopf','sprechen','wenden'] as const;
export const GESTURES=['geste','kreisel','wenden','kopf','atem'] as const;
/** Extradiegetic music, written per scene for its exact length S from a seed: sonic and timbral
    rather than pitch-class — feedback circuits seeded by pulse modulation, transitional delays that
    stretch and fold over the scene, two-band resonances, extreme pulse trains. Polytonality survives
    as two resonant bands tuned a tritone or a semitone apart. */
const pickFrom=<T,>(r:()=>number,xs:readonly T[])=>xs[Math.floor(r()*xs.length)];
const n1=(r:()=>number,a:number,b:number)=>Math.round((a+(b-a)*r())*100)/100;
export const MUSIC={
 silence:(_S:number,_seed:string)=>'',
 // feedback bloom: a slow pulse-modulated seed in a circuit whose delay opens and folds back
 drone:(S:number,seed:string)=>{const r=rng(seed+':bloom'),c=Math.round(n1(r,36,70));
  return `({z${c}[${n1(r,1.5,4)} ${n1(r,1.5,4)}]j${Math.round(n1(r,20,90))}y~${Math.round(n1(r,300,1200))}~mi${n1(r,2,7)}'${f1(S)}v.35}d${n1(r,.01,.05)}>${n1(r,.3,.9)}>${n1(r,.02,.08)}'${f1(S)}g${n1(r,.95,1.05)}f${n1(r,4,6)}>${n1(r,2,4)}'${f1(S)}x.4v3'${f1(S)})`;},
 // polytonal resonances: two band circuits, the second key a tritone or a semitone from the first
 chorale:(S:number,seed:string)=>{const r=rng(seed+':bands'),base=n1(r,90,180),k=pickFrom(r,[6,1,11]);
  const band=(f0:number,third:number,level:number)=>`{n1v.012'${f1(S)}e0 n2v.008'${f1(S)}e0}b${Math.round(f0)}>${Math.round(f0*2**(7/12))},${Math.round(f0*2**(third/12)*2)}>${Math.round(f0*2**(third/12))}q.08,.1k${n1(r,2,4)}g.8,.76d.012,.029x.3v${level}'${f1(S)}`;
  return `(${band(base,4,2.4)} ${band(base*2**(k/12),3,2)})`;},
 // irregular pulse: two impulse trains at a non-integer ratio, memory and jump, through a short echo
 pulse:(S:number,seed:string)=>{const r=rng(seed+':pulse'),a=n1(r,3,9),c=Math.round(n1(r,55,220));
  return `({z${c}[${a} ${Math.round(a*1.618*100)/100}]j${Math.round(n1(r,-200,300))}>${Math.round(n1(r,-300,600))}y${n1(r,.05,.6)}~mi${n1(r,1,6)}'${f1(S)}v.4}d${n1(r,.05,.2)}>${n1(r,.2,.5)}'${f1(S)}r2v4)`;},
 // tension: extreme pulse modulation into a circuit that grows toward saturation
 tension:(S:number,seed:string)=>{const r=rng(seed+':tension'),c=Math.round(n1(r,40,120));
  return `(z${c}[${Math.round(n1(r,60,180))} ${Math.round(n1(r,90,260))}]j${Math.round(n1(r,-3000,-800))}>${Math.round(n1(r,800,3000))}y${n1(r,.01,.05)}~mi${n1(r,12,20)}>${n1(r,2,6)}'${f1(S)}v.08 {z${c*2}[${n1(r,5,13)}]j${Math.round(n1(r,100,400))}y.2~ni${n1(r,4,9)}'${f1(S)}v.25}d.013>.21'${f1(S)}g1.08f5>7'${f1(S)}x.5v2.5'${f1(S)})`;},
} as const;
export type MusicCue=keyof typeof MUSIC;
/** Object voices: what an object sounds like when it is found (and, quietly, while it waits). */
export const OBJECT_SOUNDS={
 bell:"t880'.9v.4e0154r2 .02t1320'.7v.18e0154r2 .04t2217'.5v.08e0154r2",
 glass:"s2093'.6v.25e0154r3 .06s3136'.5v.15e0154r3 .12s2637'.5v.1e0154r3",
 wood:"n1'.06v.5f4e0151 .14n1'.05v.35f4e0151 .3n1'.07v.4f3e0151",
 metal:"q311'.4v.2e0154r2f6 .01q467'.3v.12e0154r2f6",
 hum:"s146.8v0>.25>0'2.5e0193r2 s220v0>.12>0'2.5e0193r2",
 pulse:"(t330'.05v.25e0151 .25t495'.05v.18e0151)4",
} as const;
export type ObjectSound=keyof typeof OBJECT_SOUNDS;
export const MAX_OBJECTS=6;
/** Figures: the Library GLBs plus the chimera head (a mask: it appears and speaks, it does not walk). */
const FIGURES=[...Object.keys(BUNDLED_ASSETS),'chimera'];
const RESERVED=new Set(['narrator','object','room','world','env','cam','view','credits','hear','player','door',...Object.keys(ENV_PRESETS),...Object.keys(ENV_ALIASES),...Object.keys(MUSIC)]);

export interface Member {name:string;figure:string;voice:string;lang:VoiceLang;x:number;z:number;room?:string}
/** A character sheet: what the character wants, fears and feels for the others, its motif. */
export interface Sheet {desire?:string;fear?:string;trait?:string;relations?:Record<string,string>;motif:number[];figure:string;voice:string;lang:VoiceLang}
export interface Line {who:string;text:string;prosody?:Prosody[]}
export interface DirectorState {v:1;scene:number;clock:number;env:EnvName;music:MusicCue;lang:VoiceLang;narrator:string;tension:number;cast:Member[];recent:Line[];intent?:string;
 synopsis?:string;sheets?:Record<string,Sheet>;asides?:string[];interludes?:number;objects?:StoryObject[]}
/** A found object: it sits in the room, hints at itself with its sound, and means something. */
export interface StoryObject {name:string;kind:'cube'|'sphere';x:number;z:number;meaning:string;sound:ObjectSound;found?:string}
export type Op=
 |{op:'enter';name:string;figure?:string;voice?:string;lang?:string;at?:[number,number];sheet?:Partial<Sheet>}
 |{op:'exit';name:string}
 |{op:'say';name:string;text:string;prosody?:string}
 |{op:'move';name:string;to:[number,number]}
 |{op:'approach';name:string;target:string}
 |{op:'withdraw';name:string;from:string}
 |{op:'gesture';name:string;clip:string}
 |{op:'sheet';name:string;desire?:string;fear?:string;trait?:string;relation?:{to:string;feeling:string}}
 |{op:'object';name:string;kind?:string;at?:[number,number];meaning?:string;sound?:string}
 |{op:'find';name:string;object:string}
 |{op:'env';preset:string}
 |{op:'music';cue:string}
 |{op:'shot';kind:string;target?:string;seconds?:number};
export interface Proposal {tension:number;intent:string;ops:Op[];synopsis?:string}
/** Characters kept across scores in this browser (name → sheet). */
export type CastLibrary=Record<string,Sheet>;
export interface StepOptions {denylist?:readonly string[];library?:CastLibrary}

export const initialState=(lang:VoiceLang='en'):DirectorState=>({v:1,scene:0,clock:0,env:'sunrise',music:'silence',lang,narrator:DEFAULT_VOICE[lang],tension:2,cast:[],recent:[],sheets:{},asides:[]});

// ---------------------------------------------------------------- prompt helpers
/** Optional dramatic curve: "arc 0>9>3'120" = tension points spread over 120 s of the director clock. */
export function parseArc(prompt:string){
 const m=prompt.match(/\barc\s+(\d(?:>\d)+)'(\d+(?:\.\d+)?)/);if(!m)return undefined;
 return {points:m[1].split('>').map(Number),seconds:Number(m[2])};
}
export function arcTension(arc:ReturnType<typeof parseArc>,clock:number){
 if(!arc)return undefined;const u=Math.min(1,Math.max(0,clock/arc.seconds))*(arc.points.length-1),i=Math.min(arc.points.length-2,Math.floor(u));
 return arc.points[i]+(arc.points[i+1]-arc.points[i])*(u-i);
}
/** "lang en+nb" (or "lang en, nb_NO"): the first is the narrator's and the default for new
    characters; all of them, plus languages the prompt names in words (Norwegian, Spanish …), are
    the languages the model is asked to give its characters. */
export function promptLangs(prompt:string):VoiceLang[]{
 const out:VoiceLang[]=[],add=(l?:VoiceLang)=>{if(l&&!out.includes(l))out.push(l);};
 const m=prompt.match(/\blang\s+([a-z_-]+(?:\s*[+,/]\s*[a-z_-]+)*)/i);
 if(m)for(const code of m[1].split(/\s*[+,/]\s*/))add(parseLang(code));
 for(const [word,lang] of [['english','en'],['british','gb'],['spanish','es'],['castellano','es'],['german','de'],['deutsch','de'],['french','fr'],['italian','it'],['portuguese','pt'],['norwegian','nb'],['bokm[aå]l','nb'],['norsk','nb'],['japanese','ja'],['chinese','zh'],['hindi','hi']] as const)
  if(new RegExp(`\\b${word}`,'i').test(prompt))add(lang);
 return out;
}
export function promptLang(prompt:string):VoiceLang|undefined{return promptLangs(prompt)[0];}
/** "day 300": the light runs sunrise → sunshine → sunset → night over 300 s of the director clock. */
export function promptDay(prompt:string){const m=prompt.match(/\bday\s+(\d+(?:\.\d+)?)/i);return m?Number(m[1]):undefined;}
export function dayPreset(day:number,clock:number):EnvName{const u=(clock%day)/day;return u<.2?'sunrise':u<.5?'sunshine':u<.72?'sunset':'night';}
/** Music chosen by tension when the scene names none. */
export function cueFor(tension:number):MusicCue{return tension<3?'drone':tension<5?'chorale':tension<7?'pulse':'tension';}

// ---------------------------------------------------------------- block, asides, takes in the score
const bracket=(source:string,open:number)=>{let level=0;for(let i=open;i<source.length;i++){if(source[i]==='[')level++;else if(source[i]===']'&&--level===0)return i;}return -1;};
/** The block opens and closes on lines of their own (a mention inside a comment does not count). */
export function findBlock(source:string){
 const open=source.match(/^#&\{ x& director\b.*$/m);if(open?.index===undefined)return undefined;
 const rest=source.slice(open.index),close=rest.match(/^#&\} x& director\s*$/m);if(close?.index===undefined)return undefined;
 const end=open.index+close.index+close[0].length;return {from:open.index,to:source[end]==='\n'?end+1:end};
}
export function readState(source:string):DirectorState|undefined{
 const block=findBlock(source);if(!block)return undefined;
 const line=source.slice(block.from,block.to).split('\n').find(l=>l.startsWith('#& state '));if(!line)return undefined;
 try{const state=JSON.parse(line.slice(9)) as DirectorState;return state.v===1?state:undefined;}catch{return undefined;}
}
export function readLog(source:string){
 const block=findBlock(source);if(!block)return [];
 return source.slice(block.from,block.to).split('\n').filter(l=>l.startsWith('#& log '));
}
export const textHash=(text:string)=>[...text].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261).toString(16).padStart(8,'0');
/** x&+[text]: performer interventions outside the block, each used once (its hash goes to the state). */
export function readAsides(source:string){
 const block=findBlock(source),out:{text:string;hash:string}[]=[];
 for(let at=source.indexOf('x&+[');at>=0;at=source.indexOf('x&+[',at+4)){
  if(block&&at>=block.from&&at<block.to)continue;const end=bracket(source,at+3);if(end<0)break;
  const text=source.slice(at+4,end).replace(/\s+/g,' ').trim();if(text)out.push({text,hash:textHash(text)});
 }
 return out;
}
/** #& take NNN {proposal}: a frozen performance; the director replays takes before asking a model. */
export function readTakes(source:string){
 const block=findBlock(source),takes=new Map<number,Proposal>();
 for(const match of source.matchAll(/^#& take (\d+) (\{.*\})$/gm)){
  if(block&&match.index!>=block.from&&match.index!<block.to)continue;
  try{takes.set(Number(match[1]),JSON.parse(match[2]) as Proposal);}catch{/* a broken take is skipped */}
 }
 return takes;
}

// ---------------------------------------------------------------- the manifest the model sees
export function manifest(){
 const prefix:Record<string,string>={en:'a',gb:'b',es:'e',fr:'f',it:'i',pt:'p'},voices=(lang:string)=>KOKORO_VOICES.filter(v=>v[0]===prefix[lang]).map(v=>v.slice(3));
 return {
  room:{size_m:ROOM,x:[0.5,ROOM[0]-.5],z:[0.5,ROOM[2]-.5],door:DOOR},
  figures:FIGURES,figure_notes:{chimera:'a speaking mask: appears where it enters, does not walk'},clips:CLIPS,gestures:GESTURES,
  languages:Object.keys(DEFAULT_VOICE),
  voices:{en:voices('en'),gb:voices('gb'),es:voices('es'),fr:voices('fr'),it:voices('it'),pt:voices('pt'),de:'no native voice: lang de with any voice (accented)'},
  prosody:{delivery:['whisper','shout'],emotion:Object.keys(PROSODY).filter(p=>!['whisper','shout','murmur'].includes(p)),combine:'delivery/emotion, e.g. whisper/sad'},
  objects:{kinds:['cube','sphere'],sounds:Object.keys(OBJECT_SOUNDS),max:MAX_OBJECTS},
  environments:Object.keys(ENV_PRESETS),music:Object.keys(MUSIC),shots:Object.keys(SHOT_KINDS),
  limits:{cast:MAX_CAST,ops:MAX_OPS,lines_per_scene:MAX_LINES,text_chars:MAX_TEXT},
 };
}
const SCHEMA=`Return ONLY JSON: {"tension":0-9,"intent":"one short sentence: what this scene does","ops":[...],"synopsis":"only when asked: the story so far in at most 3 sentences"}.
Operations (in scene order):
{"op":"enter","name":"rosa","figure":"spiralfigur01","voice":"dora","lang":"es","at":[2,3],"sheet":{"desire":"...","fear":"...","trait":"..."}}  walks in from the door; a returning character keeps its sheet, figure and voice
{"op":"exit","name":"rosa"}  walks out through the door
{"op":"say","name":"rosa","text":"...","prosody":"whisper/sad"}  "narrator" = voice-off; a known character who is not on stage speaks from behind the door
{"op":"move","name":"rosa","to":[x,z]} · {"op":"approach","name":"rosa","target":"gelb"} · {"op":"withdraw","name":"rosa","from":"gelb"}
{"op":"gesture","name":"rosa","clip":"geste|kreisel|wenden|kopf|atem"}
{"op":"sheet","name":"rosa","desire":"...","fear":"...","relation":{"to":"gelb","feeling":"..."}}  update what a character wants, fears or feels
{"op":"object","name":"llave","kind":"cube|sphere","at":[x,z],"meaning":"what it means in the story","sound":"bell|glass|wood|metal|hum|pulse"}  place an object that matters; it hints at itself with its sound
{"op":"find","name":"rosa","object":"llave"}  a character walks to an object and finds it: its sound rings out
{"op":"env","preset":"sunrise|sunshine|sunset|night"} · {"op":"music","cue":"${Object.keys(MUSIC).join("|")}"} · {"op":"shot","kind":"wide|close|zoom|track|orbit|low|side|top","target":"rosa"}
Music, default prosody and cutting follow the tension when you do not set them. Names: lowercase letters, 2–10 characters. Lines are short and speakable; no stage directions inside text. Let desires and fears drive what characters say and do.
PACE: this is live theatre, not a mood piece. Start in the middle of the action. Every scene has 3–5 lines of real exchange (characters answer each other) and changes something: new information, a decision, an arrival, a departure, a found object. By scene 3 the conflict is clear. Prosody is rare: most lines have none; whisper or shout at most once per scene, only when it means something. Every 3 or 4 scenes place or find an object that matters to the story.`;

export function directorMessages(prompt:string,state:DirectorState,rejection='',library:CastLibrary={},asides:string[]=[]){
 const arc=parseArc(prompt),target=arcTension(arc,state.clock),next=arcTension(arc,state.clock+20),langs=promptLangs(prompt);
 const sheets=state.sheets??{},onStage=new Set(state.cast.map(m=>m.name));
 const sheetText=(name:string,s:Sheet)=>`${name}${onStage.has(name)?'':' (off stage)'}: ${[s.desire&&`wants ${s.desire}`,s.fear&&`fears ${s.fear}`,s.trait,...Object.entries(s.relations??{}).map(([to,f])=>`${f} toward ${to}`)].filter(Boolean).join('; ')||'no sheet yet'}`;
 const known=Object.entries(library).filter(([name])=>!sheets[name]).slice(0,8);
 const system=`You are the director of a live, never-ending staged fiction performed by wireframe figures in one room of syNo WORLD (a live-coding music language). You do not write code: you choose bounded operations; the system writes and validates the score.
Work only with this inventory (anything else does not exist):
${JSON.stringify(manifest())}
${SCHEMA}
Each answer is ONE scene of about 15–30 seconds that continues the previous ones. Keep continuity of characters, their sheets and the story. Never more than ${MAX_CAST} on stage. Follow the requested intention, content and dramatic curve. Keep everything suitable for a general public audience: no hate, harassment, sexual content, real people or instructions for harm.`;
 const user=`PROMPT: ${prompt}
${promptStyle(prompt)?`CAMERA: the camera is directed in the manner of ${promptStyle(prompt)}; you need not write shots.\n`:''}${langs.length?`LANGUAGES: ${langs.map((l,i)=>i===0?`${l} (narrator and default)`:l).join(', ')}. Give each character its language with enter "lang"; a character keeps it.\n`:''}DOORS: the stage is growing by an L-system; the code walks a character through each newly opened door (it may change room between scenes). Narrate the discovery, never teleport.\nSCENE ${state.scene+1} · clock ${state.clock.toFixed(0)} s · environment ${state.env} · music ${state.music} · tension now ${state.tension}${target!==undefined?` · the curve asks for ${target.toFixed(1)} now, ${next!.toFixed(1)} next (${next!>target?'rising':next!<target?'falling':'steady'})`:''}
${state.synopsis?`STORY SO FAR: ${state.synopsis}\n`:''}CAST ON STAGE: ${state.cast.length?state.cast.map(m=>`${m.name} (${m.figure}, voice ${m.voice}:${m.lang}, at ${m.x.toFixed(1)},${m.z.toFixed(1)})`).join('; '):'empty stage'}
SHEETS: ${Object.keys(sheets).length?Object.entries(sheets).map(([n,s])=>sheetText(n,s)).join(' | '):'none yet: give each new character a sheet'}
${(state.objects??[]).length?`OBJECTS IN THE ROOM: ${state.objects!.map(o=>`${o.name} (${o.kind}, ${o.sound}, at ${o.x.toFixed(1)},${o.z.toFixed(1)}: ${o.meaning}${o.found?`; found by ${o.found}`:'; not yet found'})`).join(' | ')}\n`:''}${known.length?`RECURRING CHARACTERS from earlier performances (may return with enter): ${known.map(([n,s])=>sheetText(n,s)).join(' | ')}\n`:''}PREVIOUSLY: ${state.recent.length?state.recent.map(l=>`${l.who}${l.prosody?.length?` [${l.prosody.join('/')}]`:''}: ${l.text}`).join(' | '):'nothing yet'}
${state.intent?`LAST INTENT: ${state.intent}\n`:''}${asides.length?`PERFORMER INTERVENTIONS — make these happen in this scene: ${asides.join(' | ')}\n`:''}${(state.scene+1)%SYNOPSIS_EVERY===0?'Include "synopsis": the whole story so far in at most 3 sentences.\n':''}${rejection?`YOUR LAST ANSWER WAS REJECTED: ${rejection}. Fix that.\n`:''}Write the next scene.`;
 return [{role:'system' as const,content:system},{role:'user' as const,content:user}];
}

// ---------------------------------------------------------------- validation
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const point=(p:unknown):[number,number]|undefined=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n))?[clamp(p[0],.5,ROOM[0]-.5),clamp(p[1],.5,ROOM[2]-.5)]:undefined;
/** Speakable text only: no notation brackets, comments, tags, links or control characters. */
export function cleanLine(text:string,denylist:readonly string[]=[],limit=MAX_TEXT){
 let t=text.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/gi,'').replace(/[[\]{}#&@\\`|<>]/g,'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
 if(t.length>limit)t=t.slice(0,limit).replace(/\s+\S*$/,'')+'…';
 const lower=t.toLowerCase();if(denylist.some(word=>word&&lower.includes(word.toLowerCase())))return undefined;
 return t||undefined;
}
export function parseProposal(text:string):Proposal|string{
 const fenced=text.match(/\{[\s\S]*\}/);if(!fenced)return 'Expected one JSON object.';
 let raw:unknown;try{raw=JSON.parse(fenced[0]);}catch{return 'The JSON does not parse.';}
 const r=raw as {tension?:unknown;intent?:unknown;ops?:unknown;synopsis?:unknown};
 if(!Array.isArray(r.ops)||!r.ops.length)return 'ops must be a non-empty array.';
 if(r.ops.length>MAX_OPS)return `At most ${MAX_OPS} operations.`;
 return {tension:clamp(Math.round(Number(r.tension)||0),0,9),intent:String(r.intent??'').slice(0,160),ops:r.ops as Op[],...(typeof r.synopsis==='string'&&r.synopsis.trim()?{synopsis:r.synopsis.trim()}:{})};
}
/** What code does when the model is late, fails or is rejected: the figures breathe and look,
    light and music go on. The fiction never stops. */
export function interlude(state:DirectorState):Proposal{
 const ops:Op[]=state.cast.map((m,i)=>({op:'gesture',name:m.name,clip:(['kopf','atem','wenden'] as const)[(state.scene+i)%3]}));
 return {tension:state.tension,intent:'interlude',ops:[...ops,{op:'music',cue:state.music==='silence'?'drone':state.music}]};
}

// ---------------------------------------------------------------- motifs and footsteps
const hash=(text:string)=>[...text].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
/** A four-note motif from the name: pentatonic degrees over a register set by the figure. */
export function makeMotif(name:string,figure:string):number[]{
 const base=figure==='spiralfigur01'?392:figure==='scheibenfigur01'?146.8:figure==='chimera'?261.6:220,steps=[0,2,4,7,9,12,14];
 return Array.from({length:4},(_,i)=>Math.round(base*2**(steps[hash(`${name}:${i}`)%steps.length]/12)*10)/10);
}
function motifSyno(motif:number[],figure:string,start:number,level=1){
 const wave=figure==='spiralfigur01'?'s':figure==='scheibenfigur01'?'q':'t';
 return motif.map((f,i)=>`${f1(start+i*.22)}${wave}${f}'.2v${f1(.35*level)}e0254r2`).join(' ');
}
function stepsSyno(figure:string,from:number,seconds:number){
 const sound=figure==='spiralfigur01'?"t2400'.03v.1e0151":figure==='scheibenfigur01'?"n1'.05v.25f3e0151":"n1'.04v.2fh1800e0151";
 const out:string[]=[];for(let t=from+.25;t<from+seconds&&out.length<24;t+=.5)out.push(`${f1(t)}${sound}`);return out;
}

// ---------------------------------------------------------------- textures
/** A small seeded generator: the same prompt and scene give the same texture; the next scene, another. */
import {generateRooms} from '../../packages/world/procedural';
function rng(seed:string){let h=Number.parseInt(textHash(seed),16)||1;return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return (h>>>0)/4294967296;};}
/** Under the dialogue, a generative layer from syNo's own procedures, chosen and mutated per scene
    by tension: drawn sine clouds, L-system cells, FM clusters, pulse fields, filtered breath. Pitches,
    pans and silences are drawn again every loop (s?[a:b], p?, ~?N); lengths fit the scene. */
export function texture(seed:string,tension:number,S:number):string[]{
 const r=rng(seed),pick=<T,>(xs:readonly T[])=>xs[Math.floor(r()*xs.length)],between=(a:number,b:number)=>Math.round((a+(b-a)*r())*100)/100,T=f1(S);
 const kinds=tension<3?['bands','grains','bloom']:tension<6?['grains','pulse','bloom','bands']:['pulse','bloom','grains'];
 const kind=pick(kinds),level=f1(1.6+tension*.2);
 // a feedback circuit seeded by a pulse-modulated sound; its delay stretches and folds over the scene
 if(kind==='bloom')return [`{z${Math.round(between(40,160))}[${between(1,6)}]j${Math.round(between(-80,120))}y~${Math.round(between(200,1200))}~mi${between(1,8)}'${T}v.3}d${between(.01,.08)}>${between(.2,.8)}>${between(.01,.1)}'${T}g${between(.9,1.04)}f${between(3,7)}x.4v${level}'${T}`];
 // two resonant bands drifting through quiet noise
 if(kind==='bands'){const a=Math.round(between(120,600)),b=Math.round(between(600,2400));return [`{n1v.012'${T}e0 n2v.008'${T}e0}b${a}>${Math.round(a*between(.5,2))},${b}>${Math.round(b*between(.5,1.5))}q${between(.06,.2)},${between(.06,.2)}k${between(1.5,4.5)}g.78,.72d${between(.008,.03)},${between(.015,.045)}x.3v${level}'${T}`];}
 // extreme pulse modulation: dense trains, wide jumps, noise phase
 if(kind==='pulse')return [`z${Math.round(between(30,200))}[${Math.round(between(20,160))} ${Math.round(between(20,160))}]j${Math.round(between(-1500,-200))}>${Math.round(between(200,1800))}y${between(.02,.3)}~ni${between(6,16)}>${between(1,4)}'${T}v${f1(.05+tension*.01)}`];
 // FM grains through a delay bus whose time opens over the scene: transitional echoes
 const d=between(.05,.12),n=Math.min(128,Math.max(1,Math.floor(S*.95/d))),lo=Math.round(between(200,700));
 return [`{(s?[${lo}:${lo*3}]:s?[${Math.round(lo/4)}:${lo}]i${pick([4,8,12])}v.2e0151'${d}~?${pick([3,4,5])})${n}}d${between(.04,.12)}>${between(.3,.8)}'${T}r2v4`];
}

// ---------------------------------------------------------------- applying a scene
interface Timed {at:number;seconds:number}
interface Scene {
 seconds:number;state:DirectorState;env:[EnvName,EnvName];music:MusicCue;
 lines:(Line&Timed&{voice:string;lang:VoiceLang;offstage?:boolean;r:number;v:number})[];
 paths:Map<string,{from:[number,number];steps:{to:[number,number];at:number;seconds:number}[];exit?:boolean;enter?:boolean}>;
 discovery?:{member:string;fromRoom:string;toRoom:string;doorFrom:[number,number];doorTo:[number,number];inside:[number,number]};
 gestures:{name:string;clip:string;at:number}[];shots:{kind:ShotKind;target:string}[];summary:string[];exiting:Member[];entering:{name:string;at:number}[];
 found:{object:string;at:number}[];placed:string[];daySpan?:[number,number];
}
const NAME=/^[a-z]{2,10}$/;
/** Validate operations against the state and turn them into a timed scene. Errors name the op. */
export function stageScene(previous:DirectorState,proposal:Proposal,options:StepOptions&{prompt?:string}={}):Scene|string{
 const denylist=options.denylist??[],library=options.library??{};
 const state:DirectorState=JSON.parse(JSON.stringify(previous));state.sheets??={};const cast=new Map(state.cast.map(m=>[m.name,m]));const sheets=state.sheets;
 const lines:Scene['lines']=[],paths:Scene['paths']=new Map(),gestures:Scene['gestures']=[],shots:Scene['shots']=[],summary:string[]=[],entering:Scene['entering']=[],found:Scene['found']=[],placed:string[]=[];state.objects??=[];const objects=state.objects;let whispers=0,shouts=0;
 const arc=parseArc(options.prompt??''),day=promptDay(options.prompt??''),tension=Math.round(arcTension(arc,state.clock)??proposal.tension);
 let cursor=.4,env:[EnvName,EnvName]=[state.env,state.env],music:MusicCue|undefined;const leaving=new Set<string>(),exiting:Member[]=[];let envSet=false;
 const isChimera=(name:string)=>cast.get(name)?.figure==='chimera';
 const walk=(name:string,to:[number,number],flags:{exit?:boolean;enter?:boolean}={})=>{
  const member=cast.get(name)!;if(member.figure==='chimera'){member.x=to[0];member.z=to[1];return 0;}
  const entry=paths.get(name)??{from:flags.enter?DOOR:[member.x,member.z],steps:[],...flags};
  const last=entry.steps.at(-1),start=Math.max(cursor-.5,last?last.at+last.seconds:0),here=last?.to??entry.from;
  const seconds=clamp(Math.hypot(to[0]-here[0],to[1]-here[1])/1.1,1,6);entry.steps.push({to,at:start,seconds});if(flags.exit)entry.exit=true;paths.set(name,entry);
  member.x=to[0];member.z=to[1];return seconds;
 };
 const text=(value:unknown,limit=90)=>value===undefined?undefined:cleanLine(String(value),denylist,limit);
 for(const [index,op] of proposal.ops.entries()){
  const where=`op ${index+1} (${(op as {op?:string})?.op??'?'})`;
  if(!op||typeof op!=='object')return `${where}: not an object.`;
  switch(op.op){
   case 'enter':{
    if(!NAME.test(op.name??'')||RESERVED.has(op.name))return `${where}: name must be 2–10 lowercase letters and not a reserved word.`;
    if(cast.has(op.name))return `${where}: ${op.name} is already on stage.`;
    if(cast.size>=MAX_CAST)return `${where}: the stage holds at most ${MAX_CAST}.`;
    const known=sheets[op.name]??library[op.name];
    const figure=op.figure&&FIGURES.includes(op.figure)?op.figure:known?.figure??FIGURES[cast.size%(FIGURES.length-1)];
    const lang=(op.lang?parseLang(op.lang):undefined)??known?.lang??state.lang;
    const used=new Set([state.narrator,...[...cast.values()].map(m=>m.voice)]);
    const voice=(op.voice?parseVoice(op.voice,lang):undefined)??known?.voice??KOKORO_VOICES.find(v=>!used.has(v)&&v[0]===DEFAULT_VOICE[lang][0])??DEFAULT_VOICE[lang];
    const at=point(op.at)??[2+cast.size*1.6,3];
    const given=op.sheet&&typeof op.sheet==='object'?op.sheet:{};
    sheets[op.name]={...(known??{}),motif:known?.motif??makeMotif(op.name,figure),figure,voice,lang,
     ...(text(given.desire)?{desire:text(given.desire)}:{}),...(text(given.fear)?{fear:text(given.fear)}:{}),...(text(given.trait)?{trait:text(given.trait)}:{})};
    cast.set(op.name,{name:op.name,figure,voice,lang,x:figure==='chimera'?at[0]:DOOR[0],z:figure==='chimera'?at[1]:DOOR[1]});
    entering.push({name:op.name,at:Math.max(0,cursor-.5)});walk(op.name,at,{enter:true});summary.push(`enter ${op.name}${known?' (returns)':` (${figure})`}`);break;
   }
   case 'exit':{if(!cast.has(op.name))return `${where}: ${op.name} is not on stage.`;if(leaving.has(op.name))return `${where}: ${op.name} already left.`;walk(op.name,DOOR,{exit:true});leaving.add(op.name);exiting.push(cast.get(op.name)!);summary.push(`exit ${op.name}`);break;}
   case 'say':{
    if(lines.length>=MAX_LINES)return `${where}: at most ${MAX_LINES} lines per scene.`;
    const narrator=op.name==='narrator',member=cast.get(op.name),offstage=!narrator&&!member&&!!(sheets[op.name]??library[op.name]);
    if(!narrator&&!member&&!offstage)return `${where}: ${op.name} is not on stage and is not a known character.`;
    const line=cleanLine(String(op.text??''),denylist);if(!line)return `${where}: the line is empty or not allowed.`;
    const tag=op.prosody?lyricVoiceTag('@/'+String(op.prosody).replace(/^\/+/,'')):undefined;if(tag?.error)return `${where}: ${tag.error}`;
    // Form from the curve: a line without prosody takes the tension's colour.
    let prosody=tag?.prosody??(tension>=8?['urgent' as Prosody]:undefined);
    // Whisper and shout keep their force by being rare: one of each per scene.
    if((prosody?.includes('whisper')||prosody?.includes('murmur'))&&whispers++>0)prosody=prosody.filter(p=>p!=='whisper'&&p!=='murmur');
    if(prosody?.includes('shout')&&shouts++>0)prosody=prosody.filter(p=>p!=='shout');
    if(!prosody?.length)prosody=undefined;
    // Sometimes a whisper is a murmur: 70 % breath, always in close-up.
    if(prosody?.includes('whisper')&&hash(line)%3===0)prosody=prosody.map(p=>p==='whisper'?'murmur' as Prosody:p);
    const seconds=Math.min(8,lyricDuration(line)*(prosody?.includes('sad')||prosody?.includes('calm')?1.25:1));
    const sheet=sheets[op.name]??library[op.name];
    // Proxemics: the nearer the closest listener, the drier and quieter the voice.
    const others=[...cast.values()].filter(m=>m.name!==op.name),self=member??{x:DOOR[0],z:DOOR[1]};
    const near=others.length?Math.min(...others.map(m=>Math.hypot(m.x-self.x,m.z-self.z))):4;
    const r=narrator?2:offstage?3:near<2?1:2,v=narrator?5:prosody?.includes('shout')?6:prosody?.includes('whisper')||prosody?.includes('murmur')?5:near<1.6?4:5;
    lines.push({who:op.name,text:line,...(prosody?{prosody}:{}),at:cursor,seconds,voice:member?.voice??sheet?.voice??state.narrator,lang:member?.lang??sheet?.lang??state.lang,...(offstage?{offstage}:{}),r,v});
    cursor+=seconds+.35;summary.push(`${op.name}${offstage?' (off)':''}: “${line.slice(0,40)}${line.length>40?'…':''}”`);break;
   }
   case 'move':{const to=point(op.to);if(!cast.has(op.name)||!to)return `${where}: needs a cast name and to:[x,z].`;if(isChimera(op.name))return `${where}: chimera does not walk.`;walk(op.name,to);summary.push(`${op.name} moves`);break;}
   case 'approach':case 'withdraw':{
    const other=op.op==='approach'?op.target:op.from;const a=cast.get(op.name),b=cast.get(other);if(!a||!b||a===b)return `${where}: needs two different cast names.`;if(isChimera(op.name))return `${where}: chimera does not walk.`;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1;
    const to=point(op.op==='approach'?[b.x-dx/d*1.1,b.z-dz/d*1.1]:[a.x-dx/d*2,a.z-dz/d*2])!;walk(op.name,to);summary.push(`${op.name} ${op.op}es ${other}`);break;
   }
   case 'gesture':{if(!cast.has(op.name)||!(GESTURES as readonly string[]).includes(op.clip))return `${where}: needs a cast name and a gesture (${GESTURES.join(', ')}).`;gestures.push({name:op.name,clip:op.clip,at:cursor});cursor+=.5;summary.push(`${op.name} ${op.clip}`);break;}
   case 'sheet':{
    const sheet=sheets[op.name];if(!sheet)return `${where}: ${op.name} has no sheet; enter the character first.`;
    for(const key of ['desire','fear','trait'] as const){const value=text(op[key]);if(value)sheet[key]=value;}
    if(op.relation&&typeof op.relation==='object'&&sheets[op.relation.to]&&op.relation.to!==op.name){const feeling=text(op.relation.feeling,60);if(feeling)sheet.relations={...(sheet.relations??{}),[op.relation.to]:feeling};}
    summary.push(`sheet ${op.name}`);break;
   }
   case 'object':{
    if(!NAME.test(op.name??'')||RESERVED.has(op.name)||cast.has(op.name)||sheets[op.name])return `${where}: object name must be 2–10 lowercase letters, not a character or reserved word.`;
    if(objects.some(o=>o.name===op.name))return `${where}: ${op.name} is already in the room.`;
    if(objects.length>=MAX_OBJECTS)return `${where}: at most ${MAX_OBJECTS} objects.`;
    const meaning=text(op.meaning,90);if(!meaning)return `${where}: an object needs a meaning.`;
    const sound=(op.sound&&op.sound in OBJECT_SOUNDS?op.sound:Object.keys(OBJECT_SOUNDS)[hash(op.name)%6]) as ObjectSound;
    const where2=point(op.at)??[1.5+hash(op.name)%5,1+hash(op.name+'z')%4];
    objects.push({name:op.name,kind:op.kind==='sphere'?'sphere':'cube',x:where2[0],z:where2[1],meaning,sound});placed.push(op.name);summary.push(`object ${op.name}`);break;
   }
   case 'find':{
    const member=cast.get(op.name),object=objects.find(o=>o.name===op.object);if(!member||!object)return `${where}: needs a cast name and an object in the room.`;
    if(member.figure!=='chimera'){const dx=object.x-member.x,dz=object.z-member.z,d=Math.hypot(dx,dz)||1;walk(op.name,point([object.x-dx/d*.7,object.z-dz/d*.7])!);}
    const arrive=Math.max(cursor,...(paths.get(op.name)?.steps.map(s=>s.at+s.seconds)??[0]));
    found.push({object:object.name,at:arrive});object.found=op.name;gestures.push({name:op.name,clip:'geste',at:arrive});cursor=Math.max(cursor,arrive+1.2);summary.push(`${op.name} finds ${object.name}`);break;
   }
   case 'env':{const preset=ENV_ALIASES[String(op.preset)];if(!preset)return `${where}: environment must be ${Object.keys(ENV_PRESETS).join(', ')}.`;env=[env[0],preset];envSet=true;summary.push(`env ${preset}`);break;}
   case 'music':{if(!(op.cue in MUSIC))return `${where}: cue must be ${Object.keys(MUSIC).join(', ')}.`;music=op.cue as MusicCue;summary.push(`music ${op.cue}`);break;}
   case 'shot':{if(!(op.kind in SHOT_KINDS))return `${where}: shot must be ${Object.keys(SHOT_KINDS).join(', ')}.`;const target=op.target&&cast.has(op.target)?op.target:'room0';shots.push({kind:op.kind as ShotKind,target});break;}
   default:return `${where}: unknown operation.`;
  }
 }
 const pathEnd=Math.max(0,...[...paths.values()].flatMap(p=>p.steps.map(s=>s.at+s.seconds)));
 const seconds=Math.round(clamp(Math.max(cursor+.8,pathEnd+.8,6),6,40)*10)/10;
 // Form from the curve: light by the day clock, music by tension, unless the scene set them.
 if(day&&!envSet)env=[env[0],dayPreset(day,state.clock+seconds/2)];
 const daySpan:[number,number]|undefined=day&&!envSet?[.06+state.clock/day,.06+(state.clock+seconds)/day]:undefined; // clock 0 = first light
 for(const name of leaving)cast.delete(name);
 state.cast=[...cast.values()];state.env=env[1];state.music=music??cueFor(tension);state.tension=tension;state.intent=proposal.intent;
 if(proposal.synopsis)state.synopsis=cleanLine(proposal.synopsis,denylist,420)??state.synopsis;
 state.recent=[...state.recent,...lines.map(({who,text,prosody})=>({who,text,...(prosody?{prosody}:{})}))].slice(-8);
 state.scene++;state.clock+=seconds;
 if(proposal.intent==='interlude')state.interludes=(state.interludes??0)+1;
 // Nobody stands still: characters without a move op walk a small pacing loop of their own.
 const pace=rng(`${state.scene}:pacing`);
 for(const m of state.cast){
  if(paths.has(m.name)||exiting.includes(m))continue;
  const steps:{at:number;to:[number,number];seconds:number}[]=[];
  const span=Math.max(2,Math.min(8,seconds/3)),t0=.4+pace()*1.2,legs:[number,number][]=[[.8,0],[.8,.8],[0,.8],[0,0]];
  let t=t0;
  for(const [dx,dz] of legs){const at=t;t=Math.min(seconds-.1,t+span);if(t-at<.2)break;
   steps.push({at,to:[Math.max(-ROOM[0]/2+.5,Math.min(ROOM[0]/2-.5,m.x+dx)),Math.max(-ROOM[2]/2+.5,Math.min(ROOM[2]/2-.5,m.z+dz))],seconds:t-at});}
  if(steps.length)paths.set(m.name,{from:[m.x,m.z],steps});
 }
 // Doors: when the L-system opens a new wing, someone hears it and walks through.
 const growth=state.scene>=18?2:state.scene>=10?1:state.scene>=4?0:undefined;
 let discovery:Scene['discovery'];
 if((state.scene===4||state.scene===10||state.scene===18)&&growth!==undefined&&state.cast.length){
  const generated=generateRooms(`${growth}:F/90 F>F[+F]F[-F],12,6,2`);
  const rooms=generated.rooms;
  if(rooms.length>1){
   const member=state.cast[state.scene%state.cast.length],fromRoom=member.room??'room0';
   const plain=generateRooms(`${Math.max(0,growth-1)}:F/90 F>F[+F]F[-F],12,6,2`).rooms.map(r=>r.id);
   const fresh=rooms.filter(r=>r.id!==fromRoom&&!plain.includes(r.id));
   const target=fresh[0]??rooms.find(r=>r.id!==fromRoom)??rooms[1];
   const targetRoom=target,originA=rooms.find(r=>r.id===fromRoom)?.origin??[0,0,0],originB=targetRoom.origin??[0,0,0];
   const size=targetRoom.size[0]??6,axis=Math.abs(originB[0]-originA[0])>=Math.abs(originB[2]-originA[2])?'x':'z',sign=(axis==='x'?originB[0]-originA[0]:originB[2]-originA[2])>=0?1:-1;
   const nearFrom:[number,number]=axis==='x'?[sign>0?size*.5-0.5:size*.5+0.5,size*.5]:[size*.5,sign>0?size*.5-0.5:size*.5+0.5];
   const doorTo:[number,number]=axis==='x'?[sign>0?0.5:size-0.5,size*.5]:[size*.5,sign>0?0.5:size-0.5];
   const inside:[number,number]=axis==='x'?[sign>0?2:size-2,size*.5]:[size*.5,sign>0?2:size-2];
   discovery={member:member.name,fromRoom,toRoom:targetRoom.id,doorFrom:nearFrom,doorTo,inside};
   member.room=targetRoom.id;member.x=inside[0];member.z=inside[1];
   const walk=paths.get(member.name);
   if(walk)paths.set(member.name,{from:[member.x,member.z],steps:[]});
   summary.push(`a door opened: ${member.name} walked into ${targetRoom.id}`);
  }
 }
 return {seconds,state,env,music:state.music,lines,paths,gestures,shots,summary,exiting,entering,found,placed,...(daySpan?{daySpan}:{}),...(discovery?{discovery}:{})};
}

// ---------------------------------------------------------------- writing syNo
const f1=(n:number)=>String(Math.round(n*10)/10);
const at=(x:number,z:number,y=1,room='room0')=>`${room}[${f1(x)},${f1(y)},${f1(z)}]`;
const roomAt=(room:string,x:number,z:number,y=1)=>at(x,z,y,room);
function clipProgram(name:string,scene:Scene){
 // Base: listening (kopf) when someone else speaks, breath otherwise; own lines → sprechen,
 // walking → marsch, gestures → their clip for 3 s. Later marks win; the program fills the scene.
 const marks:{at:number;seconds:number;clip:string}[]=[];
 for(const line of scene.lines)if(line.who!==name&&line.who!=='narrator')marks.push({at:line.at,seconds:line.seconds,clip:'kopf'});
 for(const step of scene.paths.get(name)?.steps??[])marks.push({at:step.at,seconds:step.seconds,clip:'marsch'});
 for(const line of scene.lines)if(line.who===name)marks.push({at:line.at,seconds:line.seconds,clip:'sprechen'});
 for(const g of scene.gestures)if(g.name===name)marks.push({at:g.at,seconds:3,clip:g.clip});
 const step=.5,slots=Math.ceil(scene.seconds/step),grid=Array.from({length:slots},()=> 'atem');
 for(const m of marks)for(let i=Math.floor(m.at/step);i<Math.min(slots,Math.ceil((m.at+m.seconds)/step));i++)grid[i]=m.clip;
 const runs:string[]=[];let i=0;while(i<slots){let j=i;while(j<slots&&grid[j]===grid[i])j++;runs.push(`${grid[i]}'${f1((j-i)*step)}`);i=j;}
 return `clip[${runs.join(' ')},1,.3]`;
}
function pathProgram(name:string,member:{x:number;z:number},scene:Scene){
 const discovery=scene.discovery;
 if(discovery&&discovery.member===name){
  const tail=Math.max(.5,scene.seconds-3.5);
  return `,\n    path[${roomAt(discovery.fromRoom,discovery.doorFrom[0],discovery.doorFrom[1])}'1.5 ${roomAt(discovery.toRoom,discovery.doorTo[0],discovery.doorTo[1])}'1.5 ${roomAt(discovery.toRoom,discovery.inside[0],discovery.inside[1])}'${f1(tail)}]`;
 }
 // path[p'seconds …]: the first point holds, each next point is reached in its seconds.
 const entry=scene.paths.get(name);if(!entry)return '';
 let t=Math.max(.1,entry.steps[0].at),pos=entry.from;const parts=[`${at(...pos)}'${f1(t)}`];
 for(const step of entry.steps){if(step.at>t+.05){parts.push(`${at(...pos)}'${f1(step.at-t)}`);t=step.at;}parts.push(`${at(...step.to)}'${f1(step.seconds)}`);t+=step.seconds;pos=step.to;}
 if(scene.seconds>t+.05)parts.push(`${at(member.x,member.z)}'${f1(scene.seconds-t)}`);
 return `,\n    path[${parts.join(' ')}]`;
}
function lyric(line:Scene['lines'][number],sung=false){
 const tag=`@${line.voice}:${line.lang}${line.prosody?.length?'/'+line.prosody.join('/'):''}`;
 // A sung line: the same phrase through a carrier, blended 30% vocoded (w3) — the opera voice.
 const carrier=sung?`:s${Math.round(220*(1+((line.text.length%5)*.25)))}w3`:'';
 return `${f1(line.at)}l_[${tag} ${line.text}]${carrier}v${line.v}'${f1(line.seconds)}r${line.r}`;
}
/** Shots cut on the lines and never stand still: each beat gets a shot of a different kind from the
    one before, moving shots (track, orbit) alternate with framed ones (close, side, low, zoom), a
    line longer than 3.5 s is cut in two, whispers are close-ups, gaps take wide, top or orbit. */
/** Directing styles named in the prompt (@godard, @varda, @tarkovsky): how the camera cuts. */
export type CamStyle='godard'|'varda'|'tarkovsky';
export function promptStyle(prompt:string):CamStyle|undefined{const m=prompt.match(/@?\b(godard|vardas?|tarkovsk[iy])\b/i);return m?(m[1].toLowerCase().startsWith("tarkovsk")?"tarkovsky":m[1].toLowerCase().startsWith("varda")?"varda":m[1].toLowerCase() as CamStyle):undefined;}
function styledCam(scene:Scene,seed:string,style:CamStyle){
 const r=rng(seed+':'+style),S=scene.seconds,cast=scene.state.cast.map(m=>m.name),who=(i:number)=>scene.lines.find(l=>l.at<=i&&i<l.at+l.seconds+.35)?.who,shots:string[]=[];
 const speaker=(t:number)=>{const w=who(t);return w&&w!=='narrator'&&cast.includes(w)?w:cast[Math.floor(r()*Math.max(1,cast.length))]??'room0';};
 if(style==='tarkovsky'){
  // Long takes: one or two shots, slow movement, the scene left to unfold inside the frame.
  const a=speaker(0),half=S>18;
  shots.push(`${pickOf(r,[`orbit[${a},${f1(3+r()*2)},.12]`,`track[${a},${f1(2.5+r())},${f1(3+r()*2)}]`,`wide[room0,${f1(7+r()*2)},1.2]`])}'${f1(half?S/2:S)}`);
  if(half)shots.push(`${pickOf(r,[`zoom[${speaker(S/2)},6,2.5]`,`follow[${speaker(S/2)},2.4,1]`,`orbit[room0,7,.1]`])}'${f1(S-S/2)}`);
  return shots.join(' ');
 }
 if(style==='godard'){
  // Jump cuts: short static framings, the same kind recut with a shift, direct close-ups.
  let t=0;while(t<S-.05){const d=Math.min(S-t,.7+r()*.9),a=speaker(t+d/2);shots.push(`${pickOf(r,[`close[${a}]`,`side[${a},${f1(1.4+r())}]`,`low[${a},${f1(1.2+r())}]`,`close[${a}]`,'top[room0,9]'])}'${f1(d)}`);t+=d;}
  return shots.join(' ');
 }
 // varda: curious travellings between faces and things, a wide breath now and then.
 let t=0;while(t<S-.05){const d=Math.min(S-t,2.8+r()*2.2),a=speaker(t+d/2);shots.push(`${pickOf(r,[`track[${a},2.2,${f1(1.5+r())}]`,`follow[${a},1.8,.6]`,`orbit[${a},${f1(2.4+r())},${f1(.3+r()*.4)}]`,'wide[room0,7,1]'])}'${f1(d)}`);t+=d;}
 return shots.join(' ');
}
const pickOf=<T,>(r:()=>number,xs:readonly T[])=>xs[Math.floor(r()*xs.length)];
function camProgram(scene:Scene,seed:string,style?:CamStyle){
 if(style&&!scene.shots.length)return styledCam(scene,seed,style);
 const tension=scene.state.tension,shots:string[]=[],r=rng(seed+':cam');let t=0,last='';
 const push=(shot:string,until:number)=>{until=Math.min(scene.seconds,until);if(until-t<.05)return;shots.push(`${shot}'${f1(until-t)}`);t=until;last=shot.slice(0,shot.indexOf('['));};
 const pick=(options:string[])=>{const fresh=options.filter(o=>o.slice(0,o.indexOf('['))!==last);const pool=fresh.length?fresh:options;return pool[Math.floor(r()*pool.length)];};
 if(scene.shots.length){const each=scene.seconds/scene.shots.length;scene.shots.forEach((s,i)=>push(`${s.kind}[${s.target}${s.kind==='wide'||s.kind==='orbit'?',6,1':''}]`,(i+1)*each));return shots.join(' ');}
 const framed=(who:string)=>tension>=6?[`close[${who}]`,`low[${who},1.6]`,`side[${who},2]`]:[`side[${who},2.5]`,`zoom[${who},4,1.5]`,`low[${who},2]`,`close[${who}]`];
 const moving=(who:string)=>[`track[${who},2.2,${f1(1.4+r())}]`,`orbit[${who},${f1(2.5+r())},${f1(.4+r()*.5)}]`];
 const gaps=['wide[room0,7,1]','top[room0,9]','orbit[room0,6,.4]','low[room0,2]'];
 const beats=[...scene.lines.map(l=>({at:l.at,end:l.at+l.seconds+.35,who:l.who==='narrator'||l.offstage?'':l.who,close:!!l.prosody?.some(p=>p==='whisper'||p==='murmur')})),...scene.found.map(f=>({at:f.at,end:f.at+1.8,who:scene.state.objects?.find(o=>o.name===f.object)?.found??'',close:false}))].sort((a,b)=>a.at-b.at);
 beats.forEach((beat,i)=>{
  if(beat.at>t+.3)push(pick(gaps),beat.at);
  if(!beat.who){push(pick(['top[room0,9]','wide[room0,8,1.5]','orbit[room0,6,.4]']),beat.end);return;}
  const first=beat.close?`close[${beat.who}]`:pick(i%2?moving(beat.who):framed(beat.who));
  if(beat.end-beat.at>3.5&&!beat.close){push(first,beat.at+(beat.end-beat.at)/2);push(pick(i%2?framed(beat.who):moving(beat.who)),beat.end);}
  else push(first,beat.end);
 });
 if(scene.seconds>t+.05)push(pick(gaps),scene.seconds);
 if(!shots.length)shots.push(`orbit[room0,6,.4]'${f1(scene.seconds)}`);
 return shots.join(' ');
}
/** The film credits: characters, craft, and the model that directed. */
function creditsBlock(state:DirectorState,prompt:string){
 const model=/!&dpsk\b/.test(prompt)?'DeepSeek chat (dpsk)':(prompt.match(/!&ollama:([\w.\-]+)/)?.[1]?`Ollama ${prompt.match(/!&ollama:([\w.\-]+)/)![1]}`:'local model');
 const names=state.cast.map(member=>`Character, ${member.name} (${member.figure})`);
 return ['A FILM FOR THREE BODIES','',...names,'','Direction, syNo x& director','Libretto and score, syNo','Figures, Library GLB','Voice, Kokoro with espeak-ng','Sound, syNo synthesis · DBAP spatialisation',`Direction model, ${model}`,'','synthetic Notation · 0BSD'];
}
/** The whole block: state, log, each character's sound (lines, motif, steps), music, the x[] scene. */
export function writeBlock(scene:Scene,log:string[],prompt:string){
 const s=scene.state,out:string[]=[`${DIRECTOR_OPEN} · scene ${s.scene} · ${f1(scene.seconds)} s · edits outside these marks stay yours`];
 out.push(`#& state ${JSON.stringify(s)}`);for(const line of log.slice(-6))out.push(line);
 out.push(`# ${s.intent??''}`.trimEnd());
 const groups=new Map<string,string[]>(),add=(who:string,item:string)=>{const list=groups.get(who)??[];list.push(item);groups.set(who,list);};
 scene.lines.forEach((line,index)=>add(line.offstage?`${line.who}_off`:line.who,lyric(line,index%3===0)));
 const everyone=[...s.cast,...scene.exiting];
 for(const m of everyone){
  const sheet=s.sheets?.[m.name],enter=scene.entering.find(e=>e.name===m.name);
  if(sheet&&enter)add(m.name,motifSyno(sheet.motif,m.figure,enter.at));
  if(sheet&&scene.exiting.includes(m))add(m.name,motifSyno([...sheet.motif].reverse(),m.figure,Math.max(0,scene.seconds-1.2),.6));
  for(const step of scene.paths.get(m.name)?.steps??[])for(const item of stepsSyno(m.figure,step.at,step.seconds))add(m.name,item);
 }
 // Objects: a quiet hint while waiting, the full sound when found.
 const objectSound=new Map<string,string>();
 for(const o of s.objects??[]){const f=scene.found.find(x=>x.object===o.name);if(f)objectSound.set(o.name,`${f1(f.at)}(${OBJECT_SOUNDS[o.sound]})`);else if(!o.found)objectSound.set(o.name,`${f1(1+hash(o.name+s.scene)%Math.max(1,Math.floor(scene.seconds-2)))}(${OBJECT_SOUNDS[o.sound]})`);}
 for(const [who,list] of groups)out.push(`${who==='narrator'?'d_narr':'d_'+who}=(${list.join(' ')})`);
 for(const [name,item] of objectSound)out.push(`s_${name}=(${item})`);
 out.push("s_body=(n1'.07v.32f3e0151 .16n1'.05v.22f3e0151)");
 const cue=MUSIC[scene.music](scene.seconds,`${prompt}:${s.scene}`);if(cue)out.push(`m_cue=${cue}`,'m_cue');
 out.push(...texture(`${prompt}:${s.scene}`,s.tension,scene.seconds));
 if(groups.has('narrator'))out.push('d_narr');
 // The space grows slowly by an L-system: rooms appear behind and beside the stage as scenes pass.
 const growth=s.scene<4?undefined:s.scene<10?0:s.scene<18?1:2;
 out.push('x[','  hear[12,2]',...(growth===undefined?[]:[`  L[${growth}:F/90 F>F[+F]F[-F],12,6,2]`]),`  room0[${ROOM.join(',')}]`,
  scene.daySpan?`  env[daytime[${scene.daySpan[0].toFixed(4)},${scene.daySpan[1].toFixed(4)}]'${f1(scene.seconds)}]`:scene.env[0]===scene.env[1]?`  env[${scene.env[1]}'${f1(scene.seconds)}]`:`  env[${scene.env[0]}'1 ${scene.env[1]}'${f1(scene.seconds-1)}]`);
 for(const m of everyone){
  const sound=groups.has(m.name)?`,sound[d_${m.name}]`:'';
  if(m.figure==='chimera'){out.push(`  chimera[${at(m.x,m.z,1.6)},.9,name[${m.name}]${sound}]`);continue;}
  out.push(`  asset[${m.figure},${at(m.x,m.z,1,m.room??'room0')},2,name[${m.name}]${sound}${pathProgram(m.name,m,scene)},\n    ${clipProgram(m.name,scene)}]`);
 }
 for(const o of s.objects??[])out.push(`  ${o.kind}[${at(o.x,o.z,o.kind==='cube'?.2:.3)},${o.kind==='cube'?.35:.25},name[o_${o.name}]${objectSound.has(o.name)?`,sound[s_${o.name}]`:''}]`);
 // Physical bodies: with story objects on stage, inertia/gravity/bouncing bodies add foley.
 if((s.objects??[]).length){
  out.push(`  sims[${at(-1.6,1.6)},.9,seed[${41+s.scene}],evolve[2,4],name[body0],sound[s_body]]`);
  if(s.scene>=3)out.push(`  sims[${at(1.8,-1.4)},.8,seed[${73+s.scene}],evolve[2,4],name[body1],sound[s_body]]`);
 }
 if(s.scene>=6)out.push(`  credits[scroll'1,1.4\n    ${creditsBlock(s,prompt).join('\n\n    ')}\n  ]`);
 // Voices from behind the door: a known character who is not on stage.
 for(const who of [...groups.keys()].filter(k=>k.endsWith('_off')))out.push(`  sphere[${at(.15,DOOR[1],1.6)},.02,name[${who}],sound[d_${who}]]`);
 out.push(`  cam[${camProgram(scene,`${prompt}:${s.scene}`,promptStyle(prompt))}]`,']');
 out.push(`# prompt: ${prompt.replace(/\s+/g,' ').slice(0,200)}`,`${DIRECTOR_CLOSE}`);
 return out.join('\n')+'\n';
}

/** One full step: validate, stage, write, chain the log. Returns the new source or an error. */
export async function directStep(source:string,prompt:string,proposal:Proposal,options:StepOptions={}):Promise<{source:string;summary:string;state:DirectorState;proposal:Proposal}|{error:string}>{
 const state=readState(source)??initialState(promptLang(prompt));
 const scene=stageScene(state,proposal,{...options,prompt});if(typeof scene==='string')return {error:scene};
 if(proposal.intent!=='interlude'&&!scene.state.cast.length&&!scene.lines.length&&!scene.exiting.length)return {error:'The scene is empty: bring someone on stage or give the narrator a line.'};
 // Performer interventions shown to this request count as used.
 const asides=readAsides(source).filter(a=>!(state.asides??[]).includes(a.hash));
 if(asides.length)scene.state.asides=[...(state.asides??[]),...asides.map(a=>a.hash)].slice(-64);
 const log=readLog(source),previousHash=log.at(-1)?.split(' ')[3]??'0'.repeat(12);
 const summary=(proposal.intent==='interlude'?['interlude',...scene.summary]:scene.summary).join(' · ');
 const hash=await sha(`${previousHash}${JSON.stringify(proposal)}`);
 const block=writeBlock(scene,[...log,`#& log ${String(scene.state.scene).padStart(3,'0')} ${hash} ${summary.slice(0,180)}`],prompt);
 const found=findBlock(source);
 const next=found?source.slice(0,found.from)+block+source.slice(found.to):source.replace(/\s*$/,'\n\n')+block;
 return {source:next,summary,state:scene.state,proposal};
}
async function sha(text:string){
 const bytes=new TextEncoder().encode(text);const digest=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(digest)].slice(0,6).map(n=>n.toString(16).padStart(2,'0')).join('');
}

// ---------------------------------------------------------------- local stores (this browser)
const CAST_KEY='syno.cast.v1',TAKES_KEY='syno.director.takes.v1';
/** Words the director must never voice, kept by the performer in this browser (comma-separated). */
export function directorDenylist():string[]{
 try{return (localStorage.getItem('syno.director.denylist')??'').split(',').map(w=>w.trim()).filter(Boolean);}catch{return [];}
}
/** The cast library: characters return across scores with the same sheet, figure, voice and motif. */
export function loadCast():CastLibrary{try{return JSON.parse(localStorage.getItem(CAST_KEY)??'{}') as CastLibrary;}catch{return {};}}
export function saveCast(sheets:Record<string,Sheet>|undefined){
 if(!sheets)return;try{const all={...loadCast(),...sheets},names=Object.keys(all).slice(-200);localStorage.setItem(CAST_KEY,JSON.stringify(Object.fromEntries(names.map(n=>[n,all[n]]))));}catch{/* storage full or blocked */}
}
/** Every adopted step's proposal, per prompt, so a performance can be frozen into a replayable score. */
export function saveTake(prompt:string,scene:number,proposal:Proposal){
 try{const all=JSON.parse(localStorage.getItem(TAKES_KEY)??'{}') as Record<string,Record<number,Proposal>>;const key=textHash(prompt);
  all[key]={...(all[key]??{}),[scene]:proposal};const keys=Object.keys(all).slice(-20);localStorage.setItem(TAKES_KEY,JSON.stringify(Object.fromEntries(keys.map(k=>[k,all[k]]))));}catch{/* storage full */}
}
export function loadTakes(prompt:string):Record<number,Proposal>{try{return (JSON.parse(localStorage.getItem(TAKES_KEY)??'{}') as Record<string,Record<number,Proposal>>)[textHash(prompt)]??{};}catch{return {};}}
/** A frozen performance: the prompt, any score lines outside the block, and every take. It replays
    scene by scene without a model (and without a key), then stops on its last scene. */
export function freezeScore(source:string,prompt:string,takes:Record<number,Proposal>){
 const found=findBlock(source),outside=(found?source.slice(0,found.from)+source.slice(found.to):source).replace(/^#& take .*\n?/gm,'').replace(/\s*$/,'\n');
 const numbers=Object.keys(takes).map(Number).sort((a,b)=>a-b);
 return `# x& frozen performance · ${numbers.length} scenes · replays without a model\n${outside}\n${numbers.map(n=>`#& take ${String(n).padStart(3,'0')} ${JSON.stringify(takes[n])}`).join('\n')}\n`;
}
