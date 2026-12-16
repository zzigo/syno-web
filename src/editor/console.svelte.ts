// SPDX-License-Identifier: 0BSD
// One console for the editor: the prompt and `#>` lines in the score both run here and post to one log.
import {session,engine,play,stop,toggleLoop,updateSource,requestEditorUpdate,applyHotEdit} from '../state.svelte';
import {isControl} from '../audio/engine';
import {parseConsoleLine,keepControls,formatValue,listParameters,durationSeconds,CONSOLE_HELP,type ConsoleCommand} from '../core/console-commands';

const KEY='syno:console-history';
const loadHistory=():string[]=>{try{return JSON.parse(localStorage.getItem(KEY)??'[]');}catch{return [];}};
export type ConsolePost={text:string;kind:'in'|'out'|'error'|'hint'};
export const consoleState=$state({posts:[{text:CONSOLE_HELP,kind:'hint'}] as ConsolePost[],history:loadHistory(),revision:0});

const post=(text:string,kind:ConsolePost['kind']='out')=>{consoleState.posts=[...consoleState.posts.slice(-199),{text,kind}];consoleState.revision++;};
/** Score controls when nothing plays, the running values when it does. */
export const currentControls=()=>engine.running?engine.controls():(session.score.livingSignals??[]).filter(isControl).map(s=>({name:s.name,value:s.expression.value}));

export function remember(text:string){
  const h=consoleState.history;if(!text.trim()||h.at(-1)===text)return;
  consoleState.history=[...h.slice(-199),text];try{localStorage.setItem(KEY,JSON.stringify(consoleState.history));}catch{}
}
export const echo=(text:string)=>post(text,'in');

/** Run one line or block: commands run in order; a failing command posts its error and the rest still run. */
export function runConsole(text:string,source:'prompt'|'score'='prompt'){
  post((source==='score'?'#> ':'> ')+text.replace(/\n/g,' ⏎ '),'in');
  if(source==='prompt')remember(text);
  const names=currentControls().map(c=>c.name);
  for(const command of parseConsoleLine(text.replace(/\n/g,';'),names))runCommand(command);
}

function runCommand(command:ConsoleCommand){
  if(command.kind==='error')return post(command.message,'error');
  if(command.kind==='set'){
    if(!engine.running)return post('Nothing is playing: ⌘↵ or `play` first.','error');
    const before=new Map(engine.controls().map(c=>[c.name,c.value])),lag=command.lag??.05,bpm=(engine.currentScore??session.score).tempos?.[0]?.bpm??60;
    const moves=Object.fromEntries(Object.entries(command.moves??{}).map(([n,m])=>[n,{from:m.from,seconds:m.dur?durationSeconds(m.dur,bpm):undefined}]));
    const unknown=engine.setControls(command.values,lag,moves);
    if(unknown.length)return post(`No control ${unknown.map(n=>'$'+n).join(', ')}. Controls are $name=[=number] lines: ${[...before.keys()].join(' ')||'none'}`,'error');
    for(const [name,value] of Object.entries(command.values)){const m=moves[name],t=m?.seconds??lag;post(`${name} ${formatValue(m?.from??before.get(name)!)} → ${formatValue(value)}${t?` · ${formatValue(t)} s`:''}`);}
    return;
  }
  if(command.kind==='query'){
    const list=currentControls().filter(c=>!command.names.length||command.names.includes(c.name));
    return post(list.length?list.map(c=>`${c.name} ${formatValue(c.value)}`).join('   '):'No controls. Write $name=[=number] in the score.',list.length?'out':'error');
  }
  if(command.kind==='params'){for(const line of listParameters(engine.running&&engine.currentScore?engine.currentScore:session.score,currentControls()))post(line);return;}
  if(command.kind==='keep'){
    const values=Object.fromEntries(currentControls().map(c=>[c.name,c.value]));
    const {text:next,missing}=keepControls(session.source,values);
    if(next!==session.source){updateSource(next);session.codeRevision++;requestEditorUpdate();if(engine.running)void applyHotEdit();}
    return post(missing.length?`Kept; not found: ${missing.join(' ')}`:'Kept in the score.',missing.length?'error':'out');
  }
  if(command.name==='play')void play();
  else if(command.name==='stop')stop();
  else if(command.name==='loop')post(toggleLoop()?'Loop on':'Loop off');
  else if(command.name==='clear'){consoleState.posts=[];consoleState.revision++;}
  else post(CONSOLE_HELP,'hint');
}
