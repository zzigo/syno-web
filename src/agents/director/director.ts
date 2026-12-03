// SPDX-License-Identifier: 0BSD
// x&[prompt] · a recursive director for WORLD scenes.
// One prompt sets intention, content and dramatic curve. Each step the model reads the current
// scene and answers with bounded operations (JSON). Code — never the model — validates them,
// writes them as ordinary syNo between two marks, and the compiler checks the result before it is
// adopted at the next loop. The score stays the world's memory: the state and a hash-chained log
// live in comments inside the block, so any step can be read, edited, replayed or reverted.
import {ENV_ALIASES,ENV_PRESETS,type EnvName} from '../../packages/world/env-presets';
import {SHOT_KINDS,type ShotKind} from '../../packages/world/model';
import {BUNDLED_ASSETS} from '../../packages/world/asset-store';
import {KOKORO_VOICES,DEFAULT_VOICE,PROSODY,parseLang,parseVoice,lyricVoiceTag,type VoiceLang,type Prosody} from '../../core/voices';
import {lyricDuration} from '../../core/lyrics';

export const DIRECTOR_OPEN='#&{ x& director';
export const DIRECTOR_CLOSE='#&} x& director';
export const ROOM:[number,number,number]=[8,4,6];
export const MAX_CAST=4,MAX_OPS=12,MAX_LINES=5,MAX_TEXT=140;
export const CLIPS=['atem','marsch','kreisel','geste','kopf','sprechen','wenden'] as const;
export const GESTURES=['geste','kreisel','wenden','kopf','atem'] as const;
export const MUSIC={
 silence:'',
 drone:"(s55v.12'8.4e0r8f[o u] s82.5v.06'8.4e0r8p.4 t110v0>.05>0'8.4e0r9p-.4)",
 pulse:"((t220'.08v.18e0p-.3 .5t330'.06v.12e0p.3 1t220'.08v.14e0p-.2 1.5t165'.1v.16e0)4 s55v.08'8.4e0r6)",
 chorale:"(s[220 277.2 330]v.14'4e0264r8 4s[196 246.9 293.7]v.14'4.4e0264r8)",
 tension:"(z55[3 3.01]j40y.2~ni2>5'8.4v.05x6,5,4,5,2 s[110 116.5]v.08'8.4e0r6)",
} as const;
export type MusicCue=keyof typeof MUSIC;
const FIGURES=Object.keys(BUNDLED_ASSETS);
const RESERVED=new Set(['narrator','room','world','env','cam','view','credits','hear','player',...Object.keys(ENV_PRESETS),...Object.keys(ENV_ALIASES),...Object.keys(MUSIC)]);

export interface Member {name:string;figure:string;voice:string;lang:VoiceLang;x:number;z:number}
export interface Line {who:string;text:string;prosody?:Prosody[]}
export interface DirectorState {v:1;scene:number;clock:number;env:EnvName;music:MusicCue;lang:VoiceLang;narrator:string;tension:number;cast:Member[];recent:Line[];intent?:string}
export type Op=
 |{op:'enter';name:string;figure?:string;voice?:string;lang?:string;at?:[number,number]}
 |{op:'exit';name:string}
 |{op:'say';name:string;text:string;prosody?:string}
 |{op:'move';name:string;to:[number,number]}
 |{op:'approach';name:string;target:string}
 |{op:'withdraw';name:string;from:string}
 |{op:'gesture';name:string;clip:string}
 |{op:'env';preset:string}
 |{op:'music';cue:string}
 |{op:'shot';kind:string;target?:string;seconds?:number};
export interface Proposal {tension:number;intent:string;ops:Op[]}

export const initialState=(lang:VoiceLang='en'):DirectorState=>({v:1,scene:0,clock:0,env:'sunshine',music:'silence',lang,narrator:DEFAULT_VOICE[lang],tension:2,cast:[],recent:[]});

// ---------------------------------------------------------------- prompt helpers
/** Optional dramatic curve in the prompt: "arc 0>9>3'120" = tension points spread over 120 s. */
export function parseArc(prompt:string){
 const m=prompt.match(/\barc\s+(\d(?:>\d)+)'(\d+(?:\.\d+)?)/);if(!m)return undefined;
 return {points:m[1].split('>').map(Number),seconds:Number(m[2])};
}
export function arcTension(arc:ReturnType<typeof parseArc>,clock:number){
 if(!arc)return undefined;const u=Math.min(1,Math.max(0,clock/arc.seconds))*(arc.points.length-1),i=Math.min(arc.points.length-2,Math.floor(u));
 return arc.points[i]+(arc.points[i+1]-arc.points[i])*(u-i);
}
/** Language named in the prompt as "lang es" (else the score default). */
export function promptLang(prompt:string):VoiceLang|undefined{const m=prompt.match(/\blang\s+([a-z-]+)/i);return m?parseLang(m[1]):undefined;}

// ---------------------------------------------------------------- block in the score
export function findBlock(source:string){
 const from=source.indexOf(DIRECTOR_OPEN);if(from<0)return undefined;
 const close=source.indexOf(DIRECTOR_CLOSE,from);if(close<0)return undefined;
 const end=source.indexOf('\n',close);return {from,to:end<0?source.length:end+1};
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

// ---------------------------------------------------------------- the manifest the model sees
export function manifest(){
 const prefix:Record<string,string>={en:'a',gb:'b',es:'e',fr:'f',it:'i',pt:'p'},voices=(lang:string)=>KOKORO_VOICES.filter(v=>v[0]===prefix[lang]).map(v=>v.slice(3));
 return {
  room:{size_m:ROOM,x:[0.5,ROOM[0]-.5],z:[0.5,ROOM[2]-.5],door:[0.4,ROOM[2]/2]},
  figures:FIGURES,clips:CLIPS,gestures:GESTURES,
  languages:Object.keys(DEFAULT_VOICE),
  voices:{en:voices('en'),gb:voices('gb'),es:voices('es'),fr:voices('fr'),it:voices('it'),pt:voices('pt'),de:'no native voice: lang de with any voice (accented)'},
  prosody:{delivery:['whisper','shout'],emotion:Object.keys(PROSODY).filter(p=>p!=='whisper'&&p!=='shout'),combine:'delivery/emotion, e.g. whisper/sad'},
  environments:Object.keys(ENV_PRESETS),music:Object.keys(MUSIC),shots:Object.keys(SHOT_KINDS),
  limits:{cast:MAX_CAST,ops:MAX_OPS,lines_per_scene:MAX_LINES,text_chars:MAX_TEXT},
 };
}
const SCHEMA=`Return ONLY JSON: {"tension":0-9,"intent":"one short sentence: what this scene does","ops":[...]}.
Operations (in scene order):
{"op":"enter","name":"rosa","figure":"spiralfigur01","voice":"dora","lang":"es","at":[2,3]}  a new character walks in from the door
{"op":"exit","name":"rosa"}  walks out through the door and leaves the cast
{"op":"say","name":"rosa","text":"...","prosody":"whisper/sad"}  name "narrator" = voice-off, outside the scene
{"op":"move","name":"rosa","to":[x,z]} · {"op":"approach","name":"rosa","target":"gelb"} · {"op":"withdraw","name":"rosa","from":"gelb"}
{"op":"gesture","name":"rosa","clip":"geste|kreisel|wenden|kopf|atem"}
{"op":"env","preset":"sunrise|sunshine|sunset|night"}  light and soundscape of the scene
{"op":"music","cue":"silence|drone|pulse|chorale|tension"}  extradiegetic music under the scene
{"op":"shot","kind":"wide|close|zoom|track|orbit|low|side|top","target":"rosa"}  optional; without shots the camera follows the dialogue
Names: lowercase letters, 2–10 characters, unique. Lines are short and speakable; no stage directions inside text.`;

export function directorMessages(prompt:string,state:DirectorState,rejection=''){
 const arc=parseArc(prompt),target=arcTension(arc,state.clock),next=arcTension(arc,state.clock+20);
 const system=`You are the director of a live, never-ending staged fiction performed by wireframe figures in one room of syNo WORLD (a live-coding music language). You do not write code: you choose bounded operations; the system writes and validates the score.
Work only with this inventory (anything else does not exist):
${JSON.stringify(manifest())}
${SCHEMA}
Each answer is ONE scene of about 15–30 seconds that continues the previous ones. Keep continuity: use the cast as it is, let characters enter and leave when the drama needs it, never more than ${MAX_CAST} on stage. Follow the requested intention, content and dramatic curve. Keep everything suitable for a general public audience: no hate, harassment, sexual content, real people or instructions for harm.`;
 const user=`PROMPT: ${prompt}
SCENE ${state.scene+1} · clock ${state.clock.toFixed(0)} s · environment ${state.env} · music ${state.music} · tension now ${state.tension}${target!==undefined?` · the curve asks for ${target.toFixed(1)} now, ${next!.toFixed(1)} next (${next!>target?'rising':next!<target?'falling':'steady'})`:''}
CAST: ${state.cast.length?state.cast.map(m=>`${m.name} (${m.figure}, voice ${m.voice}:${m.lang}, at ${m.x.toFixed(1)},${m.z.toFixed(1)})`).join('; '):'empty stage'}
PREVIOUSLY: ${state.recent.length?state.recent.map(l=>`${l.who}${l.prosody?.length?` [${l.prosody.join('/')}]`:''}: ${l.text}`).join(' | '):'nothing yet'}
${state.intent?`LAST INTENT: ${state.intent}`:''}${rejection?`\nYOUR LAST ANSWER WAS REJECTED: ${rejection}. Fix that.`:''}
Write the next scene.`;
 return [{role:'system' as const,content:system},{role:'user' as const,content:user}];
}

// ---------------------------------------------------------------- validation
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const point=(p:unknown):[number,number]|undefined=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n))?[clamp(p[0],.5,ROOM[0]-.5),clamp(p[1],.5,ROOM[2]-.5)]:undefined;
/** Speakable text only: no notation brackets, comments, tags, links or control characters. */
export function cleanLine(text:string,denylist:readonly string[]=[]){
 let t=text.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/gi,'').replace(/[[\]{}#&@\\`|<>]/g,'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
 if(t.length>MAX_TEXT)t=t.slice(0,MAX_TEXT).replace(/\s+\S*$/,'')+'…';
 const lower=t.toLowerCase();if(denylist.some(word=>word&&lower.includes(word.toLowerCase())))return undefined;
 return t||undefined;
}
export function parseProposal(text:string):Proposal|string{
 const fenced=text.match(/\{[\s\S]*\}/);if(!fenced)return 'Expected one JSON object.';
 let raw:unknown;try{raw=JSON.parse(fenced[0]);}catch{return 'The JSON does not parse.';}
 const r=raw as {tension?:unknown;intent?:unknown;ops?:unknown};
 if(!Array.isArray(r.ops)||!r.ops.length)return 'ops must be a non-empty array.';
 if(r.ops.length>MAX_OPS)return `At most ${MAX_OPS} operations.`;
 return {tension:clamp(Math.round(Number(r.tension)||0),0,9),intent:String(r.intent??'').slice(0,160),ops:r.ops as Op[]};
}

// ---------------------------------------------------------------- applying a scene
interface Timed {at:number;seconds:number}
interface Scene {
 seconds:number;state:DirectorState;env:[EnvName,EnvName];music:MusicCue;
 lines:(Line&Timed&{voice:string;lang:VoiceLang})[];
 paths:Map<string,{from:[number,number];steps:{to:[number,number];at:number;seconds:number}[];exit?:boolean;enter?:boolean}>;
 gestures:{name:string;clip:string;at:number}[];shots:{kind:ShotKind;target:string}[];summary:string[];exiting:Member[];
}
const NAME=/^[a-z]{2,10}$/;
/** Validate operations against the state and turn them into a timed scene. Errors name the op. */
export function stageScene(previous:DirectorState,proposal:Proposal,denylist:readonly string[]=[]):Scene|string{
 const state:DirectorState=JSON.parse(JSON.stringify(previous));const cast=new Map(state.cast.map(m=>[m.name,m]));
 const lines:Scene['lines']=[],paths:Scene['paths']=new Map(),gestures:Scene['gestures']=[],shots:Scene['shots']=[],summary:string[]=[];
 let cursor=1,env:[EnvName,EnvName]=[state.env,state.env],music=state.music;const leaving=new Set<string>(),exiting:Member[]=[];
 const door:[number,number]=[.4,ROOM[2]/2];
 const walk=(name:string,to:[number,number],flags:{exit?:boolean;enter?:boolean}={})=>{
  const member=cast.get(name)!;const entry=paths.get(name)??{from:flags.enter?door:[member.x,member.z],steps:[],...flags};
  const last=entry.steps.at(-1),start=Math.max(cursor-.5,last?last.at+last.seconds:0),here=last?.to??entry.from;
  const seconds=clamp(Math.hypot(to[0]-here[0],to[1]-here[1])/1.1,1,6);entry.steps.push({to,at:start,seconds});if(flags.exit)entry.exit=true;paths.set(name,entry);
  member.x=to[0];member.z=to[1];return seconds;
 };
 for(const [index,op] of proposal.ops.entries()){
  const where=`op ${index+1} (${(op as {op?:string}).op??'?'})`;
  if(!op||typeof op!=='object')return `${where}: not an object.`;
  switch(op.op){
   case 'enter':{
    if(!NAME.test(op.name??'')||RESERVED.has(op.name))return `${where}: name must be 2–10 lowercase letters and not a reserved word.`;
    if(cast.has(op.name))return `${where}: ${op.name} is already on stage.`;
    if(cast.size>=MAX_CAST)return `${where}: the stage holds at most ${MAX_CAST}.`;
    const figure=op.figure&&FIGURES.includes(op.figure)?op.figure:FIGURES[cast.size%FIGURES.length];
    const lang=(op.lang?parseLang(op.lang):undefined)??state.lang;
    const used=new Set([state.narrator,...[...cast.values()].map(m=>m.voice)]);
    const voice=(op.voice?parseVoice(op.voice,lang):undefined)??KOKORO_VOICES.find(v=>!used.has(v)&&v[0]===DEFAULT_VOICE[lang][0])??DEFAULT_VOICE[lang];
    const at=point(op.at)??[2+cast.size*1.6,3];
    cast.set(op.name,{name:op.name,figure,voice,lang,x:door[0],z:door[1]});walk(op.name,at,{enter:true});summary.push(`enter ${op.name} (${figure})`);break;
   }
   case 'exit':{if(!cast.has(op.name))return `${where}: ${op.name} is not on stage.`;if(leaving.has(op.name))return `${where}: ${op.name} already left.`;walk(op.name,door,{exit:true});leaving.add(op.name);exiting.push(cast.get(op.name)!);summary.push(`exit ${op.name}`);break;}
   case 'say':{
    if(lines.length>=MAX_LINES)return `${where}: at most ${MAX_LINES} lines per scene.`;
    const narrator=op.name==='narrator';if(!narrator&&!cast.has(op.name))return `${where}: ${op.name} is not on stage.`;
    const text=cleanLine(String(op.text??''),denylist);if(!text)return `${where}: the line is empty or not allowed.`;
    const tag=op.prosody?lyricVoiceTag('@/'+String(op.prosody).replace(/^\/+/,'')):undefined;if(tag?.error)return `${where}: ${tag.error}`;
    const seconds=Math.min(8,lyricDuration(text)*(tag?.prosody?.includes('sad')||tag?.prosody?.includes('calm')?1.25:1));
    const member=cast.get(op.name);
    lines.push({who:op.name,text,...(tag?.prosody?{prosody:tag.prosody}:{}),at:cursor,seconds,voice:member?.voice??state.narrator,lang:member?.lang??state.lang});
    cursor+=seconds+.6;summary.push(`${op.name}: “${text.slice(0,40)}${text.length>40?'…':''}”`);break;
   }
   case 'move':{const to=point(op.to);if(!cast.has(op.name)||!to)return `${where}: needs a cast name and to:[x,z].`;walk(op.name,to);summary.push(`${op.name} moves`);break;}
   case 'approach':case 'withdraw':{
    const other=op.op==='approach'?op.target:op.from;const a=cast.get(op.name),b=cast.get(other);if(!a||!b||a===b)return `${where}: needs two different cast names.`;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1;
    const to=point(op.op==='approach'?[b.x-dx/d*1.1,b.z-dz/d*1.1]:[a.x-dx/d*2,a.z-dz/d*2])!;walk(op.name,to);summary.push(`${op.name} ${op.op}es ${other}`);break;
   }
   case 'gesture':{if(!cast.has(op.name)||!(GESTURES as readonly string[]).includes(op.clip))return `${where}: needs a cast name and a gesture (${GESTURES.join(', ')}).`;gestures.push({name:op.name,clip:op.clip,at:cursor});cursor+=.5;summary.push(`${op.name} ${op.clip}`);break;}
   case 'env':{const preset=ENV_ALIASES[String(op.preset)];if(!preset)return `${where}: environment must be ${Object.keys(ENV_PRESETS).join(', ')}.`;env=[env[0],preset];summary.push(`env ${preset}`);break;}
   case 'music':{if(!(op.cue in MUSIC))return `${where}: cue must be ${Object.keys(MUSIC).join(', ')}.`;music=op.cue as MusicCue;summary.push(`music ${op.cue}`);break;}
   case 'shot':{if(!(op.kind in SHOT_KINDS))return `${where}: shot must be ${Object.keys(SHOT_KINDS).join(', ')}.`;const target=op.target&&cast.has(op.target)?op.target:'room0';shots.push({kind:op.kind as ShotKind,target});break;}
   default:return `${where}: unknown operation.`;
  }
 }
 const pathEnd=Math.max(0,...[...paths.values()].flatMap(p=>p.steps.map(s=>s.at+s.seconds)));
 const seconds=Math.round(clamp(Math.max(cursor+1.5,pathEnd+1.5,12),12,40)*10)/10;
 for(const name of leaving)cast.delete(name);
 state.cast=[...cast.values()];state.env=env[1];state.music=music;state.tension=proposal.tension;state.intent=proposal.intent;
 state.recent=[...state.recent,...lines.map(({who,text,prosody})=>({who,text,...(prosody?{prosody}:{})}))].slice(-8);
 state.scene++;state.clock+=seconds;
 return {seconds,state,env,music,lines,paths,gestures,shots,summary,exiting};
}

// ---------------------------------------------------------------- writing syNo
const f1=(n:number)=>String(Math.round(n*10)/10);
const at=(x:number,z:number)=>`room0[${f1(x)},1,${f1(z)}]`;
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
 // path[p'seconds …]: the first point holds, each next point is reached in its seconds.
 const entry=scene.paths.get(name);if(!entry)return '';
 let t=Math.max(.1,entry.steps[0].at),pos=entry.from;const parts=[`${at(...pos)}'${f1(t)}`];
 for(const step of entry.steps){if(step.at>t+.05){parts.push(`${at(...pos)}'${f1(step.at-t)}`);t=step.at;}parts.push(`${at(...step.to)}'${f1(step.seconds)}`);t+=step.seconds;pos=step.to;}
 if(scene.seconds>t+.05)parts.push(`${at(member.x,member.z)}'${f1(scene.seconds-t)}`);
 return `,\n    path[${parts.join(' ')}]`;
}
function lyric(line:Scene['lines'][number],start:number){
 const tag=`@${line.voice}:${line.lang}${line.prosody?.length?'/'+line.prosody.join('/'):''}`;
 const v=line.prosody?.includes('shout')?6:line.prosody?.includes('whisper')?6:5;
 return `${f1(line.at-start)}l_[${tag} ${line.text}]v${v}'${f1(line.seconds)}r6`;
}
function camProgram(scene:Scene){
 const shots:string[]=[];const tension=scene.state.tension;
 if(scene.shots.length){const each=scene.seconds/scene.shots.length;for(const s of scene.shots)shots.push(`${s.kind}[${s.target}${s.kind==='wide'||s.kind==='orbit'?',6,1':''}]'${f1(each)}`);return shots.join(' ');}
 let t=0;const establishing=tension>=6?2:4;shots.push(`wide[room0,7,1]'${f1(establishing)}`);t=establishing;
 for(const line of scene.lines){
  if(line.at>t+.2){shots.push(`${tension>=5?'side':'orbit'}[room0,6,.5]'${f1(line.at-t)}`);t=line.at;}
  const target=line.who==='narrator'?'room0':line.who;
  shots.push(line.who==='narrator'?`top[room0,9]'${f1(line.seconds+.6)}`:`${tension>=7?'close':tension>=4?'zoom':'track'}[${target}${tension>=7?'':',5,2'}]'${f1(line.seconds+.6)}`);t+=line.seconds+.6;
 }
 if(scene.seconds>t+.2)shots.push(`wide[room0,8,1.5]'${f1(scene.seconds-t)}`);
 return shots.join(' ');
}
/** The whole block: state, log, dialogue definitions, music, the x[] scene. */
export function writeBlock(scene:Scene,log:string[],prompt:string){
 const s=scene.state,out:string[]=[`${DIRECTOR_OPEN} · scene ${s.scene} · ${f1(scene.seconds)} s · edits outside these marks stay yours`];
 out.push(`#& state ${JSON.stringify(s)}`);for(const line of log.slice(-6))out.push(line);
 out.push(`# ${s.intent??''}`.trimEnd());
 const speakers=new Map<string,string[]>();
 for(const line of scene.lines){const list=speakers.get(line.who)??[];list.push(lyric(line,0));speakers.set(line.who,list);}
 for(const [who,list] of speakers)out.push(`${who==='narrator'?'d_narr':'d_'+who}=(${list.join(' ')})`);
 const repeats=Math.max(1,Math.ceil(scene.seconds/8.4));
 if(MUSIC[scene.music])out.push(`m_cue=${MUSIC[scene.music]}`,`(m_cue)${repeats}`);
 if(speakers.has('narrator'))out.push('d_narr');
 out.push('x[','  hear[12,2]',`  room0[${ROOM.join(',')}]`,
  scene.env[0]===scene.env[1]?`  env[${scene.env[1]}'${f1(scene.seconds)}]`:`  env[${scene.env[0]}'1 ${scene.env[1]}'${f1(scene.seconds-1)}]`);
 for(const m of [...s.cast,...scene.exiting]){
  out.push(`  asset[${m.figure},${at(m.x,m.z)},2,name[${m.name}]${speakers.has(m.name)?`,sound[d_${m.name}]`:''}${pathProgram(m.name,m,scene)},\n    ${clipProgram(m.name,scene)}]`);
 }
 out.push(`  cam[${camProgram(scene)}]`,']');
 out.push(`# prompt: ${prompt.replace(/\s+/g,' ').slice(0,200)}`,`${DIRECTOR_CLOSE}`);
 return out.join('\n')+'\n';
}

/** One full step: validate, stage, write, chain the log. Returns the new source or an error. */
export async function directStep(source:string,prompt:string,proposal:Proposal,denylist:readonly string[]=[]):Promise<{source:string;summary:string;state:DirectorState}|{error:string}>{
 const state=readState(source)??initialState(promptLang(prompt));
 const scene=stageScene(state,proposal,denylist);if(typeof scene==='string')return {error:scene};
 if(!scene.state.cast.length&&!scene.lines.length&&!scene.exiting.length)return {error:'The scene is empty: bring someone on stage or give the narrator a line.'};
 const log=readLog(source),previousHash=log.at(-1)?.split(' ')[3]??'0'.repeat(12);
 const summary=scene.summary.join(' · ');
 const hash=await sha(`${previousHash}${JSON.stringify(proposal)}`);
 const block=writeBlock(scene,[...log,`#& log ${String(scene.state.scene).padStart(3,'0')} ${hash} ${summary.slice(0,180)}`],prompt);
 const found=findBlock(source);
 const next=found?source.slice(0,found.from)+block+source.slice(found.to):source.replace(/\s*$/,'\n\n')+block;
 return {source:next,summary,state:scene.state};
}
async function sha(text:string){
 const bytes=new TextEncoder().encode(text);const digest=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(digest)].slice(0,6).map(n=>n.toString(16).padStart(2,'0')).join('');
}

/** Words the director must never voice, kept by the performer in this browser (comma-separated). */
export function directorDenylist():string[]{
 try{return (localStorage.getItem('syno.director.denylist')??'').split(',').map(w=>w.trim()).filter(Boolean);}catch{return [];}
}
