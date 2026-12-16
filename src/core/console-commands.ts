// SPDX-License-Identifier: 0BSD
/** The editor console: one prompt line, SC-style `.set` on controls ($name=[=number]), written as syNo. */
/** A glide time: seconds, or a figure n4 / n4. / b2 resolved with the score tempo !b. */
export type ConsoleDuration={seconds:number}|{figure:'n'|'b';value:number;dotted:boolean};
/** `from` jumps first (a in a>b); `dur` is the glide ('…). */
export type ConsoleMove={from?:number;dur?:ConsoleDuration};
export type ConsoleCommand =
  | {kind:'set';values:Record<string,number>;lag?:number;moves?:Record<string,ConsoleMove>}
  | {kind:'query';names:string[]}
  | {kind:'keep'}
  | {kind:'params'}
  | {kind:'action';name:'play'|'stop'|'loop'|'clear'|'help'}
  | {kind:'error';message:string};

const NUMBER=/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e-?\d+)?$/i,NAME=/^[A-Za-z_][A-Za-z_0-9]*$/;
export const CONSOLE_COMMANDS=['set','params','listParameters','keep','play','stop','loop','clear','help'];
export const CONSOLE_HELP="name.12 · name.12'2 · name.12>1'n1 · $name=value · ~x.set(\\name, value) · a; b · ? · params · keep · play · stop · loop · clear · Tab completes";

/** `names` (the running controls) split `subFreq36` into subFreq 36. */
export function parseConsole(line:string,names:readonly string[]=[]):ConsoleCommand{
  const text=line.trim().replace(/;$/,'').trim();
  if(!text)return {kind:'error',message:'Empty line.'};
  // SuperCollider literal, pasted as written: ~synth.set(\name, value, \name, value)
  const sc=text.match(/^~?\w*\.set\((.*)\)$/s);
  if(sc){
    const parts=sc[1].split(',').map(p=>p.trim());
    if(parts.length%2)return {kind:'error',message:'.set takes \\name, value pairs.'};
    const list:string[]=[];for(let i=0;i<parts.length;i+=2)list.push(parts[i].replace(/^\\|^'|'$/g,'')+'='+parts[i+1]);
    return assignments(list.join(' '),names);
  }
  const [head,...rest]=text.split(/\s+/);
  if(head==='set')return assignments(rest.join(' '),names);
  if(head==='?'){const q=rest.map(n=>n.replace(/^\$/,''));return q.every(n=>NAME.test(n))?{kind:'query',names:q}:{kind:'error',message:'? takes control names.'};}
  if(head==='keep'&&!rest.length)return {kind:'keep'};
  if((head==='params'||head==='listParameters'||head==='list')&&!rest.length)return {kind:'params'};
  if((head==='play'||head==='stop'||head==='loop'||head==='clear'||head==='help')&&!rest.length)return {kind:'action',name:head};
  // Anything else is a set without the word: `switchRate.12`, `$a=1 b 2`.
  const set=assignments(text,names);
  return set.kind==='error'&&!/[\d.=>']/.test(text)?{kind:'error',message:`Unknown command "${head}". ${CONSOLE_HELP}`}:set;
}

/** Several commands on one line (or one #> block), split on `;` outside parentheses. */
export function parseConsoleLine(line:string,names:readonly string[]=[]):ConsoleCommand[]{
  const parts:string[]=[];let depth=0,from=0;
  for(let i=0;i<line.length;i++){const c=line[i];if(c==='(')depth++;else if(c===')')depth=Math.max(0,depth-1);else if(c===';'&&!depth){parts.push(line.slice(from,i));from=i+1;}}
  parts.push(line.slice(from));
  return parts.map(p=>p.trim()).filter(Boolean).map(p=>parseConsole(p,names));
}

const NUM='-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e-?\\d+)?';
const VALUE=new RegExp(`^(${NUM})?(?:>(${NUM}))?(?:'(?:([nb])(\\d+(?:\\.\\d+)?)(\\.?)|(${NUM})))?\\]?`,'i');
/** `a.12 b=2 $c 3 \\d 4 e.1>1'n1 f>2'3 g=[=5] lag 2` — one scan, syNo spelling. */
function assignments(text:string,names:readonly string[]):ConsoleCommand{
  const values:Record<string,number>={},moves:Record<string,ConsoleMove>={};let lag:number|undefined,i=0;
  const known=[...names].sort((a,b)=>b.length-a.length);
  const skip=()=>{while(i<text.length&&/\s/.test(text[i]))i++;};
  skip();if(i>=text.length)return {kind:'error',message:'set needs name value pairs.'};
  while(i<text.length){
    if(text[i]==='$'||text[i]==='\\')i++;
    const id=text.slice(i).match(/^[A-Za-z_][A-Za-z_0-9]*/);if(!id)return {kind:'error',message:`Expected a control name at "${text.slice(i,i+12)}".`};
    let name=id[0];
    // subFreq36: a known control followed by digits.
    if(!known.includes(name)){const k=known.find(n=>name.startsWith(n)&&/^\d/.test(name.slice(n.length)));if(k)name=k;}
    i+=name.length;skip();if(text[i]==='='){i++;skip();if(text.startsWith('[=',i))i+=2;}
    const m=text.slice(i).match(VALUE)!;
    if(!m[0]||m[0]===']'||m[1]===undefined&&m[2]===undefined)return {kind:'error',message:`${name} needs a number (name.12, name=.12, name.12>1'n1).`};
    i+=m[0].length;skip();
    if(name==='lag'){lag=Number(m[1]);if(!(lag>=0&&lag<=60))return {kind:'error',message:'lag is 0…60 seconds.'};continue;}
    values[name]=Number(m[2]??m[1]);
    const dur:ConsoleDuration|undefined=m[3]?{figure:m[3].toLowerCase() as 'n'|'b',value:Number(m[4]),dotted:m[5]==='.'}:m[6]!==undefined?{seconds:Number(m[6])}:undefined;
    if(dur&&('seconds' in dur?!(dur.seconds>=0&&dur.seconds<=600):!(dur.value>0)))return {kind:'error',message:`${name}: the glide time is 0…600 s or a figure n1…n64, b1….`};
    const from=m[2]!==undefined&&m[1]!==undefined?Number(m[1]):undefined;
    if(from!==undefined||dur)moves[name]={...(from!==undefined?{from}:{}),...(dur?{dur}:{})};
  }
  if(!Object.keys(values).length)return {kind:'error',message:'set needs at least one control.'};
  return Object.keys(moves).length?{kind:'set',values,lag,moves}:{kind:'set',values,lag};
}
/** Seconds of a glide time at a tempo, as figures resolve in the score (n4 = 1 s at 60 BPM). */
export const durationSeconds=(d:ConsoleDuration,bpm=60)=>'seconds' in d?d.seconds:(d.figure==='n'?4/d.value:d.value)*(60/bpm)*(d.dotted?1.5:1);

/** `keep`: write values into the score's `$name=[=number]` lines; names without such a line are returned. */
export function keepControls(source:string,values:Record<string,number>){
  let text=source;const missing:string[]=[];
  for(const [name,value] of Object.entries(values)){
    const pattern=new RegExp(`(\\$${name}=\\[=\\s*)-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e-?\\d+)?(\\s*\\])`,'i');
    if(!pattern.test(text)){missing.push(name);continue;}
    text=text.replace(pattern,`$1${formatValue(value)}$2`);
  }
  return {text,missing};
}
/** Short numbers as syNo writes them: .35, -2, 1e-4. */
export const formatValue=(v:number)=>{const s=String(Number(v.toPrecision(6)));return s.replace(/^(-?)0\./,'$1.');};
/** ⌃C toggles the console (⌃` is macOS dictation). Ctrl+C is copy off macOS, so a selection keeps it. */
export const isConsoleKey=(e:{ctrlKey:boolean;metaKey:boolean;altKey:boolean;key:string;code:string},hasSelection=false)=>e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.code==='KeyC'||e.key.toLowerCase()==='c')&&!hasSelection;

type ParamScore=Pick<import('./types').CompiledScore,'livingSignals'|'feedback'|'outputBuses'>;
/** `params` (listParameters): what can move while playing, and how. */
export function listParameters(score:ParamScore,controls:{name:string;value:number}[]){
  const lines:string[]=[],f=formatValue,names=new Set(controls.map(c=>c.name));
  lines.push(controls.length?`controls · set: ${controls.map(c=>`${c.name} ${f(c.value)}`).join('  ')}`:'controls · none: write $name=[=number] to make one');
  if(score.feedback.length)lines.push(`circuits · edit in the score, glides: ${score.feedback.map((c,i)=>`#${i+1} d ${f(c.delay.start)} g ${f(c.gain.start)} v ${f(c.volume.start)}`).join(' · ')}`);
  if(score.outputBuses.length)lines.push(`buses · edit in the score, glides: ${score.outputBuses.map((b,i)=>`#${i+1} ${b.effects.map(e=>`${e.kind} ${f(e.value)}`).join(' ')||'—'}`).join(' · ')}`);
  const formulas=(score.livingSignals??[]).filter(s=>!names.has(s.name)).map(s=>s.name);
  if(formulas.length)lines.push(`signals · formulas, read only (edit = rebuild): ${formulas.join(' ')}`);
  return lines;
}

/** `#>` console lines of the score: the line itself, or with `block` its contiguous run of `#>` lines (SC's ( … ) block). */
export const CONSOLE_LINE=/^\s*#>\s?(.*)$/;
export function scoreCommands(doc:string,fromLine:number,toLine:number,block:boolean){
  const lines=doc.split('\n'),is=(n:number)=>n>=0&&n<lines.length&&CONSOLE_LINE.test(lines[n]);
  let a=fromLine,b=toLine;
  if(block&&a===b&&is(a)){while(is(a-1))a--;while(is(b+1))b++;}
  const picked:string[]=[];for(let n=a;n<=b;n++){const m=lines[n]?.match(CONSOLE_LINE);if(m&&m[1].trim())picked.push(m[1].trim());}
  return picked;
}

/** Tab completion of the word before the caret: controls (with their value) and commands. */
export function completeConsole(line:string,caret:number,controls:{name:string;value:number}[]){
  const m=line.slice(0,caret).match(/(^|[\s;\\$(,])([A-Za-z_][A-Za-z_0-9]*)$/);
  if(!m)return {from:caret,word:'',options:[] as {name:string;value?:number}[],common:''};
  const word=m[2],from=caret-word.length,first=!line.slice(0,from).replace(/[$\\]$/,'').trim()||/;\s*[$\\]?$/.test(line.slice(0,from));
  const options:{name:string;value?:number}[]=[...controls.filter(c=>c.name.startsWith(word)),...(first?CONSOLE_COMMANDS.filter(c=>c.startsWith(word)).map(name=>({name})):[])];
  let common=options[0]?.name??'';for(const o of options)while(!o.name.startsWith(common))common=common.slice(0,-1);
  return {from,word,options,common};
}
